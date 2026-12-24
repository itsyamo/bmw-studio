// Verification for an X-axis slerp around a translating pivot. The shell
// and the rod are one joint. The pin, piston and all other parts are tested
// in the translating frame of the second solid for every glTF interval.
readonly struct PoseX {
    public readonly V O,D;
    public readonly double Angle,C,S;
    public PoseX(V o,V d,double angle){
        O=o;D=d;Angle=angle;
        (S,C)=Math.SinCos(angle);
    }
    public V Apply(V x){
        V d=x-O;
        return O+D+new V(d.X,d.Y*C-d.Z*S,d.Y*S+d.Z*C);
    }
    public Face Apply(in Face f)=>new(Apply(f.A),Apply(f.B),Apply(f.C));
    public void Bound(ref Bounds b,in Bounds input){
        V c=(input.Lo+input.Hi)*.5,h=(input.Hi-input.Lo)*.5;
        V width=new(h.X,Math.Abs(C)*h.Y+Math.Abs(S)*h.Z,Math.Abs(S)*h.Y+Math.Abs(C)*h.Z);
        V p=Apply(c);
        b.Include(p-width);b.Include(p+width);
    }
}

readonly struct Arc {
    public readonly PoseX Start,End;
    readonly double error;
    public Arc(PoseX start,PoseX end){
        Start=start;End=end;
        double angle=end.Angle-start.Angle;
        error=angle*angle/8;
    }
    // A coordinate between two samples deviates from its secant by at
    // most max|f''| / 8. On this path it is <= r * deltaAngle^2 / 8.
    // Translation is a straight line and therefore contributes no error.
    public double Error(in Bounds bounds) {
        V high=bounds.Hi-Start.O,low=bounds.Lo-Start.O;
        return error*(Math.Max(Math.Abs(high.Y),Math.Abs(low.Y))+
                      Math.Max(Math.Abs(high.Z),Math.Abs(low.Z)));
    }
    public bool Meet(in Bounds a,in Bounds b) {
        double e=Error(a)+Window.Eps;
        var all=new Bounds();
        Start.Bound(ref all,a);End.Bound(ref all,a);
        return all.Lo.X<=b.Hi.X+e && all.Hi.X>=b.Lo.X-e &&
               all.Lo.Y<=b.Hi.Y+e && all.Hi.Y>=b.Lo.Y-e &&
               all.Lo.Z<=b.Hi.Z+e && all.Hi.Z>=b.Lo.Z-e;
    }
    static void Project(in Face f,V axis,out double lo,out double hi){
        double a=V.Dot(f.A,axis),b=V.Dot(f.B,axis),c=V.Dot(f.C,axis);
        lo=Math.Min(a,Math.Min(b,c));hi=Math.Max(a,Math.Max(b,c));
    }
    static bool Apart(in Face left,in Face right,in Face b,V axis,double error){
        double l=axis.Sq;
        if(l<1e-26)return false;
        double eps=(error-Window.Eps)*Math.Sqrt(l);
        Project(left,axis,out double a0,out double a1);
        Project(right,axis,out double c0,out double c1);
        Project(b,axis,out double b0,out double b1);
        return Math.Max(a1,c1)+eps<b0||Math.Min(a0,c0)-eps>b1;
    }
    public bool Touch(in Face a,in Face b,double start,double end,int depth,out double time){
        time=.5*(start+end);
        Face l=Start.Apply(a);
        var w=new Window();
        if(End.Angle==Start.Angle){
            if(!l.Crosses(b,default,End.D-Start.D,ref w))return false;
            time=start+(end-start)*.5*(w.Lo+w.Hi);return true;
        }
        Face r=End.Apply(a);
        double eps=Error(a.Box);
        if(Apart(l,r,b,V.Cross(b.B-b.A,b.C-b.A),eps)||
           Apart(l,r,b,V.Cross(l.B-l.A,l.C-l.A),eps)||
           Apart(l,r,b,V.Cross(r.B-r.A,r.C-r.A),eps))return false;
        for(int i=0;i<3;i++)
            for(int j=0;j<3;j++)
                if(Apart(l,r,b,V.Cross(l.Edge(i),b.Edge(j)),eps)||
                   Apart(l,r,b,V.Cross(r.Edge(i),b.Edge(j)),eps))return false;
        var mid=new PoseX(Start.O,(Start.D+End.D)*.5,(Start.Angle+End.Angle)*.5);
        Face m=mid.Apply(a);
        // Conservative stop. Report an unresolved interval as a collision
        // even if its midpoint is clean. Never infer clearance by sampling.
        if(m.Crosses(b,default,default,ref w)||depth>=28)return true;
        double h=.5*(start+end);
        return new Arc(Start,mid).Touch(a,b,start,h,depth+1,out time)||
               new Arc(mid,End).Touch(a,b,h,end,depth+1,out time);
    }
}

sealed partial class Tree {
    public bool Revolve(Tree b,in Arc arc,double lo,double hi,out double time)=>
        Swing(b,0,0,arc,lo,hi,out time);
    bool Swing(Tree b,int i,int j,in Arc arc,double lo,double hi,out double hit) {
        ref readonly Node left=ref nodes[i];
        ref readonly Node right=ref b.nodes[j];
        hit=0;
        if(!arc.Meet(left.Box,right.Box))return false;
        if(left.Leaf&&right.Leaf){
            for(int u=left.Start;u<left.End;u++){
                ref readonly Face p=ref faces[u];
                for(int v=right.Start;v<right.End;v++){
                    ref readonly Face q=ref b.faces[v];
                    if(arc.Meet(p.Box,q.Box)&&arc.Touch(p,q,lo,hi,0,out hit))return true;
                }
            }
            return false;
        }
        if(right.Leaf||!left.Leaf&&left.Box.Extent>right.Box.Extent)
            return Swing(b,left.Left,j,arc,lo,hi,out hit)||Swing(b,left.Right,j,arc,lo,hi,out hit);
        return Swing(b,i,right.Left,arc,lo,hi,out hit)||Swing(b,i,right.Right,arc,lo,hi,out hit);
    }
}
