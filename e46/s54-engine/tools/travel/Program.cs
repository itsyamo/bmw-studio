// Run after model/withdraw.py. No external packages, input and output stay local.
using System.Text;
using System.Diagnostics;
using System.Collections.Concurrent;

record Entry(string Name,string Host,string Family,string Kind,int First,int Rank,int Phase,double Order,
             double OwnOrder,V Anchor,(double T,V D,double R)[] Path,Tree Tree){
    public static Entry Read(BinaryReader r){
        string Label()=>Encoding.UTF8.GetString(r.ReadBytes(r.ReadInt32()));
        string name=Label(),host=Label(),family=Label(),kind=Label();
        int first=r.ReadInt32(),rank=r.ReadInt32(),phase=r.ReadInt32();
        double order=r.ReadDouble(),own=r.ReadDouble();
        int steps=r.ReadInt32(),nv=r.ReadInt32(),nt=r.ReadInt32();
        V anchor=V.Read(r);
        var path=new (double,V,double)[steps];
        for(int i=0;i<steps;i++)path[i]=(r.ReadDouble(),V.Read(r),r.ReadDouble());
        V[] pos=new V[nv];
        for(int i=0;i<nv;i++)pos[i]=V.Read(r);
        Face[] faces=new Face[nt];
        for(int i=0;i<nt;i++)faces[i]=new(pos[r.ReadInt32()],pos[r.ReadInt32()],pos[r.ReadInt32()]);
        return new(name,host,family,kind,first,rank,phase,order,own,anchor,path,new Tree(faces));
    }
    public V Shift(double t) {
        if(Path.Length==0)return default;
        for(int i=1;i<Path.Length;i++){
            var pair=Path[i];
            if(t<=pair.T){
                var prior=Path[i-1];
                return prior.D+(pair.D-prior.D)*((t-prior.T)/(pair.T-prior.T));
            }
        }
        return Path[^1].D;
    }
}

class Program {
    static void SelfCheck() {
        var fixedFace=new Face(new(-2,0,-2),new(2,0,-2),new(0,0,2));
        var probe=new Face(new(-1,-2,0),new(1,-2,0),new(0,-1,0));
        var w=new Window();
        var flat=new Face(new(-2,-2,-2),new(0,-2,2),new(2,-2,-2));
        if(!flat.Crosses(fixedFace,default,new(0,3,0),ref w)||Math.Abs(w.Lo-2.0/3)>1e-6)
            throw new Exception("Parallel entry check failed");
        w=new Window();
        if(flat.Crosses(fixedFace,new(0,2,0),new(0,-3,0),ref w))
            throw new Exception("Parallel lift check failed");
        w=new Window();
        if(!probe.Crosses(fixedFace,default,new(0,4,0),ref w)||Math.Abs(w.Lo-.25)>1e-6||Math.Abs(w.Hi-.5)>1e-6)
            throw new Exception("Swept crossing check failed");
        w=new Window();
        if(probe.Crosses(fixedFace,default,new(0,1,0),ref w))throw new Exception("Final touch failed");
        w=new Window();
        if(probe.Crosses(fixedFace,new V(8,0,0),new(0,4,0),ref w))throw new Exception("Side miss failed");
    }
    // Each angular event in this model is a pair of rigidly joined parts.
    // Simultaneous rods occupy disjoint X intervals. Assert that premise.
    static bool Swings(Entry a,Entry b,bool same,ref int tested,out double t) {
        t=0;
        if(same&&b.Kind=="angular"){
            if(a.Host==b.Host&&a.Anchor==b.Anchor&&a.Path.SequenceEqual(b.Path))return false;
            if(a.Path.All(p=>Math.Abs(p.D.X)<1e-12)&&b.Path.All(p=>Math.Abs(p.D.X)<1e-12)&&
               (a.Tree.Box.Lo.X>b.Tree.Box.Hi.X||a.Tree.Box.Hi.X<b.Tree.Box.Lo.X))return false;
            static double Radius(Entry e) {
                V hi=e.Tree.Box.Hi-e.Anchor,lo=e.Tree.Box.Lo-e.Anchor;
                double y=Math.Max(Math.Abs(hi.Y),Math.Abs(lo.Y)),z=Math.Max(Math.Abs(hi.Z),Math.Abs(lo.Z));
                return Math.Sqrt(y*y+z*z)+e.Path.Max(p=>Math.Sqrt(p.D.Y*p.D.Y+p.D.Z*p.D.Z));
            }
            V sep=a.Anchor-b.Anchor;
            if(Math.Sqrt(sep.Y*sep.Y+sep.Z*sep.Z)>Radius(a)+Radius(b))return false;
            throw new Exception($"Unsupported simultaneous rotations {a.Name}/{b.Name}");
        }
        if(same&&b.Path.Skip(1).SkipLast(1).Any(p=>!a.Path.Any(step=>step.T==p.T)))
            throw new Exception($"Additional angle keys required for {a.Name}/{b.Name}");
        var start=new PoseX(a.Anchor,default,0);
        for(int i=1;i<a.Path.Length;i++){
            var step=a.Path[i];
            var end=new PoseX(a.Anchor,step.D-(same?b.Shift(step.T):default),step.R);
            var arc=new Arc(start,end);
            if(arc.Meet(a.Tree.Box,b.Tree.Box)){
                tested++;
                if(a.Tree.Revolve(b.Tree,arc,a.Path[i-1].T,step.T,out t))return true;
            }
            start=end;
        }
        return false;
    }
    static void Main(string[] args) {
        SelfCheck();
        var watch=Stopwatch.StartNew();
        using var r=new BinaryReader(new FileStream(args[0],FileMode.Open,FileAccess.Read,FileShare.Read,1<<20));
        if(r.ReadInt32()!=3)throw new Exception("Check format of input");
        int n=r.ReadInt32();
        var parts=new Entry[n];
        var match=args.Skip(2).ToArray();
        for(int i=0;i<n;i++)parts[i]=Entry.Read(r);
        Console.WriteLine($"Loaded {n} parts in {watch.Elapsed.TotalSeconds:F1}s");
        int evaluated=0,candidates=0,turnPairs=0,turnTests=0;
        var hits=new ConcurrentBag<(int i,int j,double t)>();
        Parallel.For(0,n,new ParallelOptions{ MaxDegreeOfParallelism=4 },i=>{
            Entry a=parts[i];
            if(a.Kind is "flex" or "fixed"||match.Length>0&&!match.Any(s=>a.Host.StartsWith(s)||a.Name.StartsWith(s)))return;
            int seen=0,tested=0;
            if(a.Kind=="angular"){
                for(int j=0;j<n;j++) {
                    Entry b=parts[j];
                    if(a.Rank<b.First||a.Rank>b.Rank||i==j||a.Rank==b.Rank&&b.Kind=="flex")continue;
                    seen++;
                    if(Swings(a,b,a.Rank==b.Rank,ref tested,out double hit))hits.Add((i,j,hit));
                }
                Interlocked.Add(ref turnPairs,seen);Interlocked.Add(ref turnTests,tested);
                return;
            }
            for(int j=0;j<n;j++){
                Entry b=parts[j];
                bool same=a.Rank==b.Rank;
                if(a.Rank<b.First||a.Rank>b.Rank||same&&(i>=j||b.Kind!="linear"))continue;
                seen++;
                var keys=a.Path.Select(x=>x.T);
                if(same&&b.Path.Length>2)keys=keys.Concat(b.Path.Select(x=>x.T)).Distinct().Order();
                double last=0;
                V left=default;
                foreach(double t in keys){
                    if(t==0)continue;
                    V right=a.Shift(t)-(same?b.Shift(t):default),vel=right-left;
                    var window=new Window();
                    if(vel.Sq>1e-15&&a.Tree.Box.Meet(b.Tree.Box,left,vel,ref window)){
                        tested++;
                        if(a.Tree.Overlap(b.Tree,left,vel,out var hit)){
                            hits.Add((i,j,last+(t-last)*.5*(hit.Lo+hit.Hi)));
                            break;
                        }
                    }
                    last=t;left=right;
                }
            }
            Interlocked.Add(ref evaluated,seen);
            Interlocked.Add(ref candidates,tested);
        });
        using var output=new StreamWriter(args[1],false,new UTF8Encoding(false));
        output.WriteLine("step,order,mover,service_unit,mover_master,blocker,blocker_unit,blocker_master,blocked_until,same_event,t");
        var sorted=hits.OrderBy(q=>q.i).ThenBy(q=>q.j);
        foreach(var (i,j,t) in sorted){
            var a=parts[i];var b=parts[j];
            output.WriteLine($"{a.Phase},{a.Order},{a.Name},{a.Host},{a.Family},{b.Name},{b.Host},{b.Family},{b.Order},{(a.Rank==b.Rank?1:0)},{t:G12}");
        }
        Console.WriteLine($"{turnPairs:N0} angular pairs, {turnTests:N0} moving intervals");
        Console.WriteLine($"{evaluated:N0} rigid pairs, {candidates:N0} moving boxes, {hits.Count:N0} crossing pairs in {watch.Elapsed.TotalSeconds:F2}s");
        foreach(var group in sorted.GroupBy(p=>parts[p.i].Phase)){
            var rows=group.Select(p=>(parts[p.i].Host,parts[p.j].Host)).Distinct().Count();
            Console.WriteLine($"Step {group.Key} has {group.Count()} part pairs in {rows} unit pairs");
        }
    }
}
