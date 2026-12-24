"""Common crank and accessory interfaces. Pulley planes point toward -X."""
from assembly import *
from interfaces import *
PK=3.56
MAIN_BELT=-221.
AC_BELT=-245.
CRANK_R=59.
AC_R=59.
WATER_R=56.5
STEER_R=58.5
D_ALT=53.2
PULLEY_N=128 if FULL else 72

def sheave(r,nrib,core,left=0,right=0):
    # A PK section with rounded lower lands. Radius r is the running
    # surface. The thin lips clear the belt edges.
    w=nrib*PK*.5
    row=[(core,-w-1.68-left),(r+1.14,-w-1.68-left),(r+1.5,-w-1.28-left),
         (r+1.5,-w-.47),(r+1.18,-w-.21),(r,-w)]
    for i in range(nrib):
        x=-w+i*PK
        row.extend([(r,x+.42),(r-1.73,x+1.33),(r-1.73,x+PK-1.33),(r,x+PK-.42)])
    row+=[(r,w),(r+1.18,w+.21),(r+1.5,w+.47),(r+1.5,w+1.28+right),
          (r+1.14,w+1.68+right),(core,w+1.68+right)]
    return lathe(row,axis='x',n=PULLEY_N)

def spin(r,y,z,ratio=None,axis=0):
    # Use the pitch line rather than the outer lip to set belt speed.
    return {'kind':'spin','ratio':(CRANK_R+1.4)/(r+1.4) if ratio is None else ratio,
           'pivot':(0,y,z),'axis':axis}


PITCH_LINE=1.4     # from the top lands of the grooved pulley
BACK_LINE=2.2      # to the smooth idler surface
ALT_R=(D_ALT-3)/2
AIR_R=(110-3)/2
ALT=(-258.,75.)
DEFLECT=(-181.,135.)
TENSION=(-108.,76.)
ACTENS=(103.,-75.)

def belt_plan(stations):
    # Positive = grooved side. Negative = back of belt. At each free
    # span the common normal is constrained by the two signed radii.
    lines=[]
    for i,(y,z,r) in enumerate(stations):
        u,w,s=stations[(i+1)%len(stations)]
        d=hypot(u-y,w-z)
        tangent=atan2(w-z,u-y)+np.arcsin((r-s)/d)
        lines.append((tangent-pi/2,sqrt(d*d-(r-s)**2)))
    total=0.
    segments=[]
    for i,(y,z,r) in enumerate(stations):
        start=lines[i-1][0]
        s=np.sign(r)
        wrap=(s*(lines[i][0]-start)%(2*pi))*s
        total+=wrap*r+lines[i][1]
        segments.append(((y,z),r,start,wrap))
    return total,segments


def primary(y):
    return [(0,0,CRANK_R+PITCH_LINE),(*TENSION,-35-BACK_LINE),(0,157,WATER_R+PITCH_LINE),
            (*DEFLECT,-40-BACK_LINE),(*ALT,ALT_R+PITCH_LINE),(-y,-46.,STEER_R+PITCH_LINE)]


def climate(y):
    return [(0,0,AC_R+PITCH_LINE),(*ACTENS,-35-BACK_LINE),(y,-52.,AIR_R+PITCH_LINE)]


def close_belt(path,required,lo,hi):
    # The lengths are exact catalog values. Solve the one free accessory
    # coordinate in mm. No pulley or rubber section is rescaled.
    for _ in range(42):
        d=(lo+hi)/2
        length,turns=belt_plan(path(d))
        if length<required:lo=d
        else:hi=d
    assert abs(length-required)<1e-6
    return turns


SERPENTINE=close_belt(primary,1460,163,208)
CLIMATE=close_belt(climate,829,210,226)
STEER=SERPENTINE[-1][0]
AIR=CLIMATE[-1][0]


def belt_mesh(plan,count):
    w=PK*count*.5
    # Each rib has two flanks and a flat crest. Leave a small radial
    # running clearance rather than deforming the belt into a loaded state.
    profile=[(-w+.12,-1.16)]
    for i in range(count):
        x=-w+PK*i
        profile.extend([(x+.50,-1.16),(x+1.39,-2.83),(x+2.17,-2.83),(x+PK-.50,-1.16)])
    profile.extend([(w-.12,-1.16),(w-.12,1.87),(w-.34,2.07),(-w+.34,2.07),(-w+.12,1.87)])
    cross=v(profile)
    stations=[]
    for (cy,cz),r,base,sweep in plan:
        for ang in np.linspace(base,base+sweep,int(abs(sweep)/(.031 if FULL else .072))+2):
            stations.append(np.column_stack((cross[:,0],cy+(r+cross[:,1])*cos(ang),cz+(r+cross[:,1])*sin(ang))))
    return skin(stations,closed=True)
