"""Hardware and local modifications to unrotated casting masters."""
from assembly import *

def machine(a,name,add=(),drill=()):
    p=a.parts[name]
    assert tuple(p.rot)==xyz
    body=union(p.mesh,*(m.translate(tuple(-v(p.p))) for m in add)) if add else p.mesh
    p.mesh=cut(body,*(m.translate(tuple(-v(p.p))) for m in drill)) if drill else body

def saddle(a,x,y,z,d=8,reach=54,depth=19,host='BLK_block'):
    # Blind cast boss on a sidewall. The outer face is the mounting plane.
    r=d*1.32
    side=1 if y>0 else -1
    length=abs(y)-reach
    boss=disc(r,length,(x,y-side*length/2,z),'y',bevel=.85,n=20)
    core=cyl(d/2+.14,depth+1,(x,y-side*(depth-1)/2,z),'y',18)
    machine(a,host,[boss],[core])

@lru_cache(None)
def hose_band(r,w=8,axis='y'):
    band=ring(r+.84,r,w,n=fit(40 if r>24 else 28))
    # Ear and tension screw housing are part of the clamp master.
    band+=box((13.7,4.3,w-.8),(0,r+2.18,0),r=1.65,axis='x',bevel=.45)
    band+=disc(2.67,14,(0,r+3.4,0),'x',bevel=.25,n=14)
    band+=disc(3.3,3.9,(8.7,r+3.4,0),'x',bevel=.28,n=6)
    band-=box((2.2,.85,6),(10.58,r+3.4,0))
    return turn(band,axis)
