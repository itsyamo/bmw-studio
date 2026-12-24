// Reduce each closed master in its native millimetre coordinates. Removing a
// point may move each incident triangle only towards the interior, never out
// through a neighbouring part. Every accepted point is an original point.
// Static, swept and manifold checks are run independently on the output.
using System.Diagnostics;
using System.Runtime.CompilerServices;

using var reader = new BinaryReader(Console.OpenStandardInput());
using var writer = new BinaryWriter(Console.OpenStandardOutput());
var count = reader.ReadInt32();
for (int i = 0; i < count; ++i)
{
    double tolerance = reader.ReadDouble(), cosine = reader.ReadDouble();
    int rounds = reader.ReadInt32(), np = reader.ReadInt32(), nt = reader.ReadInt32();
    var p = new Vec[np];
    var t = new Face[nt];
    for (int j = 0; j < p.Length; j++)
        p[j] = new(reader.ReadDouble(), reader.ReadDouble(), reader.ReadDouble());
    for (int j = 0; j < t.Length; j++)
        t[j] = new(reader.ReadInt32(), reader.ReadInt32(), reader.ReadInt32());
    var reducer = new Reducer(p, t, tolerance, cosine);
    for (int k = 0; k < rounds && reducer.Step() > 0; ++k) { }
    writer.Write(reducer.faces.Length);
    foreach (var f in reducer.faces)
    {
        writer.Write(f.a); writer.Write(f.b); writer.Write(f.c);
    }
}

readonly record struct Vec(double x, double y, double z)
{
    public static Vec operator -(Vec a, Vec b) => new(a.x-b.x, a.y-b.y, a.z-b.z);
    public static Vec operator *(Vec a, double b) => new(a.x*b, a.y*b, a.z*b);
    public static double Dot(Vec a, Vec b) => a.x*b.x + a.y*b.y + a.z*b.z;
    public static Vec Cross(Vec a, Vec b) => new(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x);
    public double Length() => Math.Sqrt(Dot(this, this));
}

readonly record struct Face(int a, int b, int c)
{
    public (int, int) Others(int i) => i == a ? (b,c) : i == b ? (c,a) : (a,b);
    public Face Map(int[] r) => new(r[a],r[b],r[c]);
    public bool Valid() => a != b && b != c && a != c;
}

class Reducer
{
    readonly Vec[] p;
    public Face[] faces;
    readonly double tolerance, cosine;
    readonly List<int>[] around;
    readonly bool[] anchor;
    readonly int[] marked;
    Vec[] n;
    int iteration;

    public Reducer(Vec[] points, Face[] source, double limit, double minimum)
    {
        p = points;
        faces = source;
        tolerance = limit;
        cosine = minimum;
        anchor = new bool[p.Length];
        marked = new int[p.Length];
        n = new Vec[faces.Length];
        around = new List<int>[p.Length];
        for (int i = 0; i < p.Length; i++) around[i] = new(6);
    }

    // Test the volume swept by replacing vertex v with vertex w. The two
    // removed triangles adjoin that edge. For all surviving triangles check
    // both forward and reverse distances between the old and new planes.
    double Cost(int v, int w)
    {
        double maxDepth = 0, minCos = 1;
        var d = p[w]-p[v];
        foreach (int k in around[v])
        {
            (int a, int b) = faces[k].Others(v);
            if (a == w || b == w) continue;
            double dist = Vec.Dot(d,n[k]);
            if (dist > 1e-9 || dist < -tolerance) return double.PositiveInfinity;
            var after = Vec.Cross(p[a]-p[w],p[b]-p[w]);
            double len = after.Length();
            if (len < 1e-9) return double.PositiveInfinity;
            after *= 1/len;
            double alignment = Vec.Dot(after,n[k]);
            if (alignment < cosine) return double.PositiveInfinity;
            double depth = -Vec.Dot(d,after);
            if (depth < -1e-9 || depth > tolerance) return double.PositiveInfinity;
            maxDepth = Math.Max(maxDepth, Math.Max(depth,-dist));
            minCos = Math.Min(minCos,alignment);
        }
        return maxDepth + tolerance*(1-minCos) + d.Length()*1e-5;
    }

    // Apart from the two opposite vertices, the one-rings may not share
    // another edge. Never eliminate a tetrahedron or a closed component.
    bool Link(int v, int w)
    {
        if (around[v].Count + around[w].Count < 7) return false;
        ++iteration;
        foreach (int k in around[v]) marked[faces[k].Others(v).Item1] = iteration;
        int common = 0;
        foreach (int k in around[w])
            if (marked[faces[k].Others(w).Item1] == iteration) ++common;
        return common == 2;
    }

    public int Step()
    {
        foreach (var list in around) list.Clear();
        for (int k = 0; k < faces.Length; ++k)
        {
            var (a,b,c) = faces[k];
            Vec normal = Vec.Cross(p[b]-p[a],p[c]-p[a]);
            n[k] = normal*(1/normal.Length());
            around[a].Add(k); around[b].Add(k); around[c].Add(k);
        }
        var queue = new List<(double error,int v,int w)>();
        for (int i = 0; i < p.Length; i++)
        {
            if (anchor[i] || around[i].Count < 3) continue;
            foreach (int k in around[i])
            {
                int j = faces[k].Others(i).Item1;
                double error = Cost(i,j);
                if (double.IsFinite(error) && Link(i,j)) queue.Add((error,i,j));
            }
        }
        queue.Sort();
        var busy = new bool[p.Length];
        var map = Enumerable.Range(0,p.Length).ToArray();
        int removed = 0;
        foreach (var (_,v,w) in queue)
        {
            if (busy[v] || busy[w]) continue;
            map[v] = w;
            anchor[w] = true;
            // Disjoint vertex stars in a pass. A later pass rebuilds links.
            busy[v] = busy[w] = true;
            foreach (int k in around[v]) busy[faces[k].Others(v).Item1] = true;
            ++removed;
        }
        if (removed > 0)
        {
            int target = faces.Length-2*removed;
            faces = faces.Select(f => f.Map(map)).Where(f => f.Valid()).ToArray();
            if (faces.Length != target) throw new InvalidDataException("Nonmanifold input");
        }
        return removed;
    }
}
