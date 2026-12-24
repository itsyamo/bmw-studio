"""TDC connected chamber estimate, from the actual cutter profiles.

We close at the top-ring land, the four 45-degree sealing faces and the
projecting plug body. Crevice space behind rings, threads and press fits,
surface finish, hot expansion and gasket compression are not resolved.
"""
from top import *
from bottom import piston

def volumes(offset=ROOF_OFFSET):
    top=E.deck
    low=B.rodLength+R+GROOVE_TOP+.025
    gauge=cyl(B.bore/2,top-low,(0,0,(low+top)/2),n=BORE_N)
    above=(gauge-piston().translate((0,0,B.rodLength+R))).volume()/1000
    mls=(cyl(44,E.gasket,(0,0,top+E.gasket/2),n=BORE_N)-gasket_shape()).volume()/1000
    boundaries=[chamber(offset),cyl(6.055,PLUG_TIP_Z-BASE,(0,0,(BASE+PLUG_TIP_Z)/2),n=40)]
    walls=[]
    for side in VALVE_SIDES:
        for hand in (-1,1):
            p=seat(1,side,hand)
            direction=valve_dir(side)
            boundaries.append(along(cyl(SEAT_OUT[side]+.026,14.09,(0,0,-7.045),n=fit(72 if FULL else 48,24)),direction,p))
            walls.extend([along(valve_body(side),direction,p),along(valve_seat(side),direction,p)])
    # Physical plug, or the identical envelope before ignition is installed.
    from ignition import firing_end
    walls.append(firing_end().translate((0,0,PLUG_TIP_Z)))
    space=cut(union(*boundaries).trim_by_plane(Z,BASE),*walls)
    head=space.volume()/1000
    clearance=head+above+mls
    swept=pi*B.bore**2*B.stroke/4000
    return dict(head_cc=head,above_crown_cc=above,gasket_cc=mls,clearance_cc=clearance,
                target_cc=swept/(B.compression-1),compression=1+swept/clearance,displacement_cc=swept*6)
