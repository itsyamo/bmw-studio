// Continuous intersection queries for straight rigid withdrawals, in millimetres.
// Only motion relative to the other part matters within a time interval.
using System.Runtime.CompilerServices;

readonly record struct V(double X, double Y, double Z) {
    public static V Read(BinaryReader r) => new(r.ReadDouble(),r.ReadDouble(),r.ReadDouble());
    public static V Min(V a,V b)=>new(Math.Min(a.X,b.X),Math.Min(a.Y,b.Y),Math.Min(a.Z,b.Z));
    public static V Max(V a,V b)=>new(Math.Max(a.X,b.X),Math.Max(a.Y,b.Y),Math.Max(a.Z,b.Z));
    public static V operator +(V a,V b)=>new(a.X+b.X,a.Y+b.Y,a.Z+b.Z);
    public static V operator -(V a,V b)=>new(a.X-b.X,a.Y-b.Y,a.Z-b.Z);
    public static V operator *(V a,double b)=>new(a.X*b,a.Y*b,a.Z*b);
    public static V Cross(V a,V b)=>new(a.Y*b.Z-a.Z*b.Y,a.Z*b.X-a.X*b.Z,a.X*b.Y-a.Y*b.X);
    public static double Dot(V a,V b)=>a.X*b.X+a.Y*b.Y+a.Z*b.Z;
    public double Sq=>Dot(this,this);
    public double this[int i]=>i==0?X:i==1?Y:Z;
}

struct Window {
    // Tolerances concern numerical coplanarity, not mechanical clearances.
    public const double Eps=1e-7;
    public double Lo,Hi;
    public Window(){Lo=0;Hi=1;}
    [MethodImpl(MethodImplOptions.AggressiveInlining)]
    public bool Limit(double a0,double a1,double b0,double b1,double motion,double tol) {
        double enter=b0-a1+tol,leave=b1-a0-tol;
        if(Math.Abs(motion)<1e-13)return enter<0&&leave>0;
        if(motion<0)(enter,leave)=(leave,enter);
        Lo=Math.Max(Lo,enter/motion);
        Hi=Math.Min(Hi,leave/motion);
        return Lo<Hi;
    }
}

struct Bounds {
    public V Lo,Hi;
    public Bounds() {
        Lo=new(double.MaxValue,double.MaxValue,double.MaxValue);
        Hi=new(double.MinValue,double.MinValue,double.MinValue);
    }
    public void Include(V p){Lo=V.Min(Lo,p);Hi=V.Max(Hi,p);}
    public void Include(Bounds b){Lo=V.Min(Lo,b.Lo);Hi=V.Max(Hi,b.Hi);}
    public readonly double Extent => (Hi-Lo).Sq;
    // The broad phase is deliberately closed, allowing zero width triangles.
    [MethodImpl(MethodImplOptions.AggressiveInlining)]
    public readonly bool Meet(in Bounds b,V p,V vel,ref Window w) =>
        w.Limit(Lo.X+p.X,Hi.X+p.X,b.Lo.X,b.Hi.X,vel.X,-Window.Eps) &&
        w.Limit(Lo.Y+p.Y,Hi.Y+p.Y,b.Lo.Y,b.Hi.Y,vel.Y,-Window.Eps) &&
        w.Limit(Lo.Z+p.Z,Hi.Z+p.Z,b.Lo.Z,b.Hi.Z,vel.Z,-Window.Eps);
}

readonly struct Face {
    public readonly V A,B,C;
    public Face(V a,V b,V c){A=a;B=b;C=c;}
    public double Center(int dim)=>(A[dim]+B[dim]+C[dim])/3;
    public Bounds Box => new(){Lo=V.Min(A,V.Min(B,C)),Hi=V.Max(A,V.Max(B,C))};
    public V Edge(int i)=>i==0?B-A:i==1?C-B:A-C;

    [MethodImpl(MethodImplOptions.AggressiveInlining)]
    bool Test(in Face b,V axis,V p,V vel,ref Window w) {
        double length2=axis.Sq;
        if(length2<1e-23)return true;
        double u=V.Dot(A,axis),v=V.Dot(B,axis),t=V.Dot(C,axis);
        double offset=V.Dot(p,axis);
        double a0=Math.Min(u,Math.Min(v,t))+offset;
        double a1=Math.Max(u,Math.Max(v,t))+offset;
        u=V.Dot(b.A,axis);v=V.Dot(b.B,axis);t=V.Dot(b.C,axis);
        double b0=Math.Min(u,Math.Min(v,t)),b1=Math.Max(u,Math.Max(v,t));
        return w.Limit(a0,a1,b0,b1,V.Dot(vel,axis),Window.Eps*Math.Sqrt(length2));
    }

    public bool Crosses(in Face b,V p,V vel,ref Window w) {
        V na=V.Cross(B-A,C-A),nb=V.Cross(b.B-b.A,b.C-b.A);
        if(na.Sq<1e-20||nb.Sq<1e-20)return false;
        // The strict 3D axes below intentionally ignore grazing touches.
        // Opposing, parallel faces are the one exception. They can enter
        // coincidentally, e.g. a key filling an equal-width straight slot.
        if(V.Dot(na,nb)<0&&V.Cross(na,nb).Sq<1e-25*na.Sq*nb.Sq) {
            double speed=V.Dot(na,vel);
            if(speed<=Window.Eps*Math.Sqrt(na.Sq))return false;
            double t=V.Dot(b.A-A-p,na)/speed;
            if(t < -1e-9 || t < w.Lo-1e-9 || t>w.Hi+1e-9 || t>=1-1e-9)return false;
            V at=p+vel*t;
            var ws=new Window();
            for(int j=0;j<3;j++)
                if(!Test(b,V.Cross(na,Edge(j)),at,default,ref ws)||
                   !Test(b,V.Cross(na,b.Edge(j)),at,default,ref ws))return false;
            w.Lo=w.Hi=Math.Max(0,t);
            return true;
        }
        if(!Test(b,na,p,vel,ref w)||!Test(b,nb,p,vel,ref w))return false;
        for(int i=0;i<3;i++){
            V e=Edge(i);
            for(int j=0;j<3;j++)
                if(!Test(b,V.Cross(e,b.Edge(j)),p,vel,ref w))return false;
        }
        return w.Hi-w.Lo>1e-10;
    }
}

sealed partial class Tree {
    readonly Face[] faces;
    readonly Node[] nodes;
    int count;
    public ref readonly Bounds Box=>ref nodes[0].Box;
    struct Node {
        public Bounds Box;
        public int Start,End,Left,Right;
        public readonly bool Leaf=>Left==0;
    }
    public Tree(Face[] faces) {
        this.faces=faces;
        nodes=new Node[Math.Max(4,2*faces.Length)];
        Build(0,faces.Length);
    }
    int Build(int start,int end) {
        int index=count++;
        ref var n=ref nodes[index];
        n.Start=start;n.End=end;
        n.Box=new();
        for(int i=start;i<end;i++)n.Box.Include(faces[i].Box);
        if(end-start<=6)return index;
        V d=n.Box.Hi-n.Box.Lo;
        int dim=d.X>d.Y?(d.X>d.Z?0:2):(d.Y>d.Z?1:2);
        double center=(n.Box.Hi[dim]+n.Box.Lo[dim])*.5;
        int split=start;
        for(int i=start;i<end;i++){
            if(faces[i].Center(dim)<center){
                (faces[split],faces[i])=(faces[i],faces[split]);
                split++;
            }
        }
        if(split<=start+(end-start)/16||split>=end-(end-start)/16)split=(start+end)/2;
        n.Left=Build(start,split);n.Right=Build(split,end);
        return index;
    }
    public bool Overlap(Tree other,V shift,V velocity,out Window hit) {
        hit=new Window();
        return Check(other,0,0,shift,velocity,ref hit);
    }
    bool Check(Tree b,int left,int right,V p,V vel,ref Window hit) {
        ref readonly Node aNode=ref nodes[left];
        ref readonly Node bNode=ref b.nodes[right];
        Window w=hit;
        if(!aNode.Box.Meet(bNode.Box,p,vel,ref w))return false;
        if(aNode.Leaf&&bNode.Leaf){
            for(int i=aNode.Start;i<aNode.End;i++){
                ref readonly Face a=ref faces[i];
                Bounds box=a.Box;
                for(int j=bNode.Start;j<bNode.End;j++){
                    ref readonly Face f=ref b.faces[j];
                    Window pair=w;
                    if(!box.Meet(f.Box,p,vel,ref pair))continue;
                    if(a.Crosses(f,p,vel,ref pair)){hit=pair;return true;}
                }
            }
            return false;
        }
        if(bNode.Leaf||!aNode.Leaf&&aNode.Box.Extent>bNode.Box.Extent)
            return Check(b,aNode.Left,right,p,vel,ref hit)||Check(b,aNode.Right,right,p,vel,ref hit);
        return Check(b,left,bNode.Left,p,vel,ref hit)||Check(b,left,bNode.Right,p,vel,ref hit);
    }
}
