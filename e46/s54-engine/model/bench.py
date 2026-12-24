"""Secondary teardown on the stand.

Coordinates are in engine axes, relative to the part's most recent pose.
Keep each operation explicit so the export and the interference check use
the same events. Members that occur again travel with an earlier operation.
An empty path unloads a compliant retainer or a flexible seal.
"""
from fnmatch import fnmatchcase
import numpy as np
from motion import release
from solids import v


class RotatePlate:
    """Turn each split spindle with its throttle plate still attached."""
    def apply(self,program,q,at,label):
        joint='INT_spindle_'+q.name.rsplit('_',1)[-1]
        sequence=np.arange(1,31)*3.
        program.shift(q,at,[(0,0,0)]*len(sequence),host=joint,turns=sequence,
                      label=label,drop=False)


class Stretch:
    """Unload a rubber mount off its seat before a rigid withdrawal."""
    def __init__(self,scale):
        self.scale=v(scale)

    def apply(self,program,q,at,label):
        p,r,s=program.pose(q)
        samples=[(f,p,r,s*(1+f*(self.scale-1))) for f in np.linspace(0.,1.,17)]
        program.add(q,at,q.name,label,samples)


def bench(program,host,group):
    recipe=RECIPES[host.name]
    if callable(recipe):recipe=recipe(host,group)
    rest={q.name:q for q in group}
    active=[]
    for label,mask,path in recipe:
        picked=[q for q in group if any(fnmatchcase(q.name,pattern) for pattern in mask.split())]
        if picked:active.append((label,picked,path))
    for i,(label,picked,path) in enumerate(active,1):
        at=release(host)+.00001*i
        for q in picked:
            drop=all(q not in later for _,later,_ in active[i:])
            assert q.name in rest
            moves=path(q) if callable(path) else path
            if isinstance(moves,RotatePlate):
                assert not drop
                moves.apply(program,q,at,label)
                continue
            if isinstance(moves,Stretch):
                assert not drop and q.material in ('rubber','hose','spring')
                moves.apply(program,q,at,label)
                continue
            if moves is None:moves=[v(q.direction)*q.distance]
            elif not moves:
                assert q.flexible and drop, q.name
            elif np.ndim(moves)==1:moves=[moves]
            program.shift(q,at,moves,label=label,drop=drop)
            if drop:del rest[q.name]
    assert not rest,(host.name,tuple(rest))


RECIPES={
    'OIL_pump':[
        ('Remove the pump cover screws','OIL_pumpcoverbolt_*',(-39,0,0)),
        ('Lift the pump end plate','OIL_pumpcover',(-67,0,0)),
        ('Withdraw the drive spindle','OIL_spindle',(-133,0,0)),
        ('Release the scavenge rotors','OIL_scavenge_*',(-83,0,0)),
        ('Remove the chamber divider','OIL_divider',(-83,0,0)),
        ('Release the main supply rotors','OIL_supply_*',(-97,0,0)),
        ('Release the internal snap ring','OIL_regulatorclip',()),
        ('Withdraw the relief sleeve','OIL_regulatorplug OIL_regulatorseal',(0,-39,0)),
        ('Take the seal off the sleeve','OIL_regulatorseal',()),
        ('Remove the pressure control spring','OIL_regulatorspring',(0,-53,0)),
        ('Slide out the relief piston','OIL_regulator',(0,-77,0)),
        ('Bare oil pump casting','OIL_pump',(0,0,-72))],
    'OIL_mainpickup':[
        ('Separate the sump strainer','OIL_mainpickup_screen',(0,0,-54)),
        ('Release the pickup seal','OIL_pickupseal',()),
        ('Main suction pipe','OIL_mainpickup',(42,0,0))],
    'OIL_frontpickup':[
        ('Separate the scavenge strainer','OIL_frontpickup_screen',(0,0,-51)),
        ('Front suction pipe','OIL_frontpickup',(0,-32,0))],
    'COL_coupling':[
        ('Remove the fan screws','COL_fanscrew_*',(51,0,0)),
        ('Separate the fan from its clutch','COL_fan',(99,0,0)),
        ('Viscous fan coupling','COL_coupling',(-42,0,0))],
    'COL_pump':[
        ('Press the impeller off the spindle','COL_impeller',(71,0,0)),
        ('Remove the steel pump gasket','COL_pumpseal',(61,0,0)),
        ('Press the spindle out of the bearing','COL_pumpshaft',(-126,0,0)),
        ('Water pump casting','COL_pump',(-49,0,0))],
    'TIM_case':[
        ('Drive out the front crank seal','TIM_frontseal',(-84,0,0)),
        ('Bare timing cover','TIM_case',(-58,0,0))],
    'BLK_rearcarrier':[
        ('Drive out the rear crank seal','BLK_rearseal',(84,0,0)),
        ('Rear seal carrier','BLK_rearcarrier',(39,0,0))],
    'ROT_crankshaft':[
        ('Unbolt the crank trigger wheel','ROT_wheelbolt_*',(51,0,0)),
        ('Draw the trigger wheel over the flange','ROT_impulsewheel_c6',(99,0,0)),
        ('Bare crankshaft','ROT_crankshaft',(0,0,-116))],
    'VAN_solenoidpack':[
        ('Extract the pressure regulator','VAN_regulator* VAN_screen',(0,-63,0)),
        ('Release the regulator seals','VAN_regulatorseal_*',()),
        ('Remove the filter screen','VAN_screen',(0,31,0)),
        ('Remove the sealing plate','VAN_plate',(0,0,31)),
        ('Disconnect the solenoid socket','VAN_socket',(0,36,0)),
        ('Remove the coil pack screws','VAN_packbolt_*',(0,0,-48)),
        ('Slide out the solenoid carrier','VAN_coilcover VAN_solenoid_*',(0,0,-62)),
        ('Separate the four coils','VAN_solenoid_*',(0,0,-62)),
        ('Solenoid distribution block','VAN_solenoidpack',(-46,0,0))],
    'VAN_housing':[
        ('Extract the pressure reducer','VAN_reducer*',(52,0,0)),
        ('Lift off both reducer seals','VAN_reducerseal*',()),
        ('Remove all eight cover screws','VAN_capbolt_*',(-49,0,0)),
        ('Open both VANOS chambers','VAN_cover_*',(-48,0,0)),
        ('Extract the control pistons','VAN_piston*',(-91,0,0)),
        ('Release the piston seals','VAN_pistonseal_*',()),
        ('Draw the high-pressure pump out of the bore','VAN_radial* VAN_track',(81,0,0)),
        ('Separate the eccentric ring','VAN_track',(49,0,0)),
        ('Release the four pump pistons','VAN_radialpiston_*',None),
        ('Pump disc','VAN_radialpump',(41,0,0)),
        ('Bare VANOS casting','VAN_housing',(-59,0,0))],
    'INT_collector':[
        ('Remove the dipstick bobbin','INT_stickpost',(0,-63,0)),
        ('Unscrew the two collector feet','INT_mount_*',(0,0,-66)),
        ('Intake plenum and internal trumpets','INT_collector',(0,-95,0))],
    'INT_idlebracket':[
        ('Slide out the idle valve and its mount','INT_idlevalve INT_idlerubber',(134,0,0)),
        ('Stretch the isolation sleeve','INT_idlerubber',Stretch((1,1.05,1.05))),
        ('Release the rubber mount','INT_idlerubber',(-81,0,0)),
        ('Idle valve','INT_idlevalve',(47,0,0)),
        ('Idle valve support','INT_idlebracket',(0,-42,0))],
    'INT_purge':[
        ('Stretch the purge valve mount','INT_purgeholder',Stretch((1,1.18,1.18))),
        ('Slide the vent valve out of its support','INT_purge',(-59,0,0)),
        ('Rubber mounting ring','INT_purgeholder',(0,-37,0))],
}


def strap_path(q):
    angle=np.deg2rad(72+(int(q.name[-1])-1)*120)
    # Move tangentially until the full tongue fits through the window.
    y=2*np.cos(angle)-7.33*np.sin(angle)
    z=2*np.sin(angle)+7.33*np.cos(angle)
    return [(0,y,z),(-54,y,z)]


RECIPES.update({
    'INT_operatingshaft':[
        ('Unscrew the rear shield studs','INT_guardstud_*',(0,0,-46)),
        ('Unclip the six throttle links','INT_link_*',[(8,0,0),(8,-72,0)]),
        ('Undo the lever lock nuts','INT_clampnut_*',lambda q:[(0,0,9),(0,-44,9)] if q.name.endswith('_7') else (0,0,-36)),
        ('Release the lever pinch bolts','INT_pinchbolt_*',lambda q:(0,0,-46) if q.name.endswith('_7') else [(0,0,23),(0,-58,23)]),
        ('Expand the shaft circlip','INT_circlip',Stretch((1,1.18,1.18))),
        ('Free the shaft circlip','INT_circlip',(-58,0,0)),
        ('Draw out the throttle operating shaft','INT_operatingshaft',(-584,0,0)),
        ('Remove seven operating levers','INT_operatinglever_*',(0,0,-63)),
        ('Undo the twelve plate screws','INT_platescrew_*',(0,-79,0)),
        ('Rotate the six butterflies to full throttle','INT_butterfly_* INT_spindle_*',RotatePlate()),
        ('Slide the throttle plates out of the slots','INT_butterfly_*',(0,-83,0)),
        ('Space the bodies for spindle removal','INT_housing_c[135] INT_spindle_c[135]',(0,-153,0)),
        ('Draw the six spindles out of the bodies','INT_spindle_*',(91,0,0)),
        ('Bare individual throttle bodies','INT_housing_*',(0,0,69))],
    'REA_pressurecover':[
        ('Separate the pressure ring','REA_pressureplate',(-68,0,0)),
        ('Lift the three drive straps from their windows','REA_returnstrap_*',strap_path),
        ('Release the diaphragm spring','REA_diaphragm',(-71,0,0)),
        ('Lift the compensation ring','REA_adjuster',(-54,0,0)),
        ('Extract the three adjusters','REA_adjustspring_* REA_adjustguide_*',(-66,0,0)),
        ('Take the springs off the guides','REA_adjustspring_*',()),
        ('Adjuster guides','REA_adjustguide_*',(-41,0,0)),
        ('Pressure plate cover','REA_pressurecover',(50,0,0))],
    'REA_clutch':[
        ('Separate the splined hub','REA_clutchhub',(66,0,0)),
        ('Riveted clutch disc with both linings','REA_clutch REA_facing*',(55,0,0))],
    'REA_flywheel':[
        ('Remove the cover alignment pins','REA_coverpin_*',(63,0,0)),
        ('Release the six secondary plate rivets','REA_flywheelrivet_*',(52,0,0)),
        ('Draw the second mass off its support','REA_secondary',(88,0,0)),
        ('Separate both arc springs','REA_arcspring_*',(61,0,0)),
        ('Remove the flywheel bearing','REA_flywheelbearing',(51,0,0)),
        ('Withdraw the locating pin','REA_flywheelpin_*',(-44,0,0)),
        ('Press off the starter ring gear','REA_ringgear',(-61,0,0)),
        ('Primary mass','REA_flywheel',(64,0,0))],
    'ACC_damper':[
        ('Separate the damper hub','ACC_damper',(-59,0,0)),
        ('Inertia ring','ACC_inertiaring',(-51,0,0)),
        ('Torsional isolator','ACC_isolator',(-41,0,0))],
    'ACC_compressor':[
        ('Magnetic clutch armature','ACC_clutchface',(-52,0,0)),
        ('Remove the compressor pulley','ACC_acpulley',(-68,0,0)),
        ('Remove the electromagnetic coil','ACC_magnet',(-65,0,0)),
        ('Withdraw the compressor through bolts','ACC_accase_*',(-162,0,0)),
        ('Compressor housing','ACC_compressor',(-75,0,0))],
    'ACC_alternator':[
        ('Release the shaft nut','ACC_altnut',(-37,0,0)),
        ('Draw off the alternator pulley','ACC_altpulley',(-74,0,0)),
        ('Remove the B+ terminal','ACC_altpost',(61,0,0)),
        ('Lift off the rectifier shield','ACC_altcover',(88,0,0)),
        ('Remove the through screws','ACC_altcasebolt_*',(-121,0,0)),
        ('Lift the slip ring end frame','ACC_altrear',(103,0,0)),
        ('Withdraw the claw-pole rotor','ACC_altrotor',(137,0,0)),
        ('Separate the stator winding','ACC_stator',(116,0,0)),
        ('Alternator frame','ACC_alternator',(-62,0,0))],
    'ELE_starter':[
        ('Separate the starter nose and drive','ELE_starternose ELE_pinion',(77,0,0)),
        ('Withdraw the starter drive','ELE_pinion',(58,0,0)),
        ('Nose housing','ELE_starternose',(0,-41,0)),
        ('Starter motor','ELE_starter',(-46,0,0))],
    'TIM_tensioner':[
        ('Draw out the tensioner piston','TIM_tensionpiston',(0,-58,0)),
        ('Release the spring','TIM_tensionspring',(0,-52,0)),
        ('Hydraulic tensioner body','TIM_tensioner',(0,52,0))],
    'COL_thermostat':[
        ('Release the thermostat retaining shoe','COL_statfoot',(0,0,-38)),
        ('Separate the spring carrier','COL_statbridge',(0,0,-57)),
        ('Thermostat spring','COL_statspring',(0,0,-59)),
        ('Wax element','COL_wax',(0,0,-45)),
        ('Thermostat valve','COL_thermostat',(0,0,52))],
})
