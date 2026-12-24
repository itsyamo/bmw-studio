"""Bench order and accessible lift paths for the S54 stand, in engine axes.

A service unit travels as one piece. Each of its solids still has its own
pivot, service sequence, local separation direction and independent node.
Off-stand teardown is explorable with the individual-part controls.
"""
from math import radians,sin,cos
import numpy as np
from solids import X,Y,Z,NX,NY,NZ,station,unit


def align(a):
    parts=a.parts
    def pick(*names):
        for name in names:
            if name in parts:yield parts[name]
    def carry(host,*ids):
        if host in parts:
            for q in pick(*ids):q.service=host
    def at(time,*ids):
        for q in pick(*ids):q.order=time
    def short(distance,*ids):
        for q in pick(*ids):q.distance=distance
    def path(name,*points,stops=()):
        for q in pick(name):
            q.waypoints=points
            if stops:
                assert len(stops)==len(points) and stops[-1]==1 and min(np.diff((0,*stops)))>0
                q.stops=stops
            q.distance=round(sum(np.linalg.norm(np.subtract(y,x))
                         for x,y in zip(((0,0,0),*points[:-1]),points)),4)
            q.direction=tuple(unit(next(p for p in points if any(p))))
    def after(name,*ids):
        for q in pick(name):
            q.blocks.extend(i for i in ids if i in parts and i not in q.blocks)
    def free(name,*ids):
        for q in pick(name):q.blocks=[i for i in q.blocks if i not in ids]
    def move(direction,*ids):
        for q in pick(*ids):q.direction=direction

    # Electrical plugs detach with their own insulated lead. Disconnect
    # the engine side first, then unclip the sensor leads from the cover.
    path('VAN_holder',(0,0,1.9),(-47,0,1.9),(-47,0,122))
    at(7.063,'TIM_shortrail')
    short(13,'ELE_altterminal')
    for suffix in ('preplug_b1','preplug_b2','postplug_b1','postplug_b2','temperatureplug_b2'):
        key='EXH_'+suffix
        host=key.replace('plug','lead')
        at(1.026,key)
        at(1.039,host)
        carry(host,key)
    short(24,'CCV_linebolt_2','REA_shieldbolt_2')
    short(30,'ACC_steerback')
    carry('ACC_actension','ACC_actensbolt_1','ACC_actensbolt_2')
    for side in ('intake','exhaust'):
        carry('HED_camsensor_'+side,'HED_sensororing_'+side)
    # Pull the rigid ends while the wires / flexible hose are slack.
    # Keep the poppet inside the drain valve as a captive assembly.
    # The scoop limits access above the vent screw. Slide the quick
    # coupling forward first, then lift the bleeder off its seat.
    carry('COL_upperhose','COL_bleeder')
    path('COL_upperhoselock',(-97,0,0),(-97,0,0),stops=(.62,1.))
    path('COL_bleeder',(-97,0,0),(-97,0,47),stops=(.62,1.))
    short(88,'CCV_poppet','CCV_checkvalve')
    # The distribution rail sits just above the throttle switch.
    path('ELE_switchsocket',(0,0,4.5),(-25,0,4.5),(-25,0,38))
    short(22,'ELE_motorsocket')
    short(13,'ELE_idlesocket','ELE_temperatureplug_b2')
    short(22,'EXH_temperatureplug_b2')
    at(1.008,'ELE_starterterminal_2')
    after('ELE_starterlug','ELE_starterterminal_2')
    for q in pick('COL_socket'):q.flexible=False
    short(38,'COL_socket')
    for i in range(1,7):
        short(10,f'ELE_injectorplug_c{i}')
        short(18,f'ELE_coilplug_c{i}')
    # The mounting arms clear the sump sideways once the dipstick and
    # the exhaust-side pressure reservoir are out of the way.
    for side,t in [('left',2.316),('right',5.124)]:
        bolts=[f'REA_armbolt_{side}_{i}' for i in range(1,5)]
        at(t,*bolts)
        key='REA_bracket_'+side
        at(t+.004,key)
        for i in bolts:after(i,*(['OIL_dipsticktube'] if side=='left' else
                               ['VAN_bracket','EXH_header_front']))
    short(44,'REA_armbolt_right_4')
    short(58,'OIL_filterbolt_6')
    if 'INT_collector' in parts:
        at(2.333,'OIL_filterhousing')
        after('OIL_filterhousing','INT_collector')
        at(2.34,'OIL_filtergasket')
        at(2.324,*(f'OIL_filterbolt_{i}' for i in range(1,7)))
    path('OIL_filtercap',(0,0,6),(-24,0,6),(-24,0,114))
    short(22,'COL_heaterpipe')
    short(19,'COL_reservoirpipe')
    # The two-ended coolant union must clear both counterbores.
    at(5.171,'COL_statbolt_1','COL_statbolt_2','COL_statbolt_3')
    at(5.176,'COL_statstay')
    at(5.18,'COL_stathousing')
    at(5.19,'COL_thermostat')
    at(5.191,'COL_statseal')
    at(5.197,'COL_statspring')
    at(5.198,'COL_wax')
    after('COL_statspring','COL_statbridge')
    after('COL_wax','COL_statspring')
    # Synchronized independent trajectories. Stow the union in the front
    # socket, clear the collector, then draw the union out of the housing.
    free('COL_statpipe','COL_stathousing')
    at(2.941,'COL_statpipe')
    at(2.943,'COL_pipeoring_1','COL_pipeoring_2')
    path('COL_statpipe',(-20.5,0,0),(-20.5,0,0),(118,0,0),stops=(.16,.69,1.))
    path('COL_return',(0,0,0),(0,-231,0),(0,-231,0),stops=(.18,.67,1.))
    after('COL_stathousing','COL_statpipe')
    for q in pick('COL_statpipe'):q.note='Retract into the housing to release the collector, then pull out to the rear.'
    for k in ('COL_statbolt_1','COL_statbolt_2','COL_statbolt_3'):after(k,'VAN_housing')
    path('COL_stathousing',(0,0,22),(-10,0,22),(-10,0,42),(-166,0,42))
    carry('COL_pump','COL_pumpseal')

    # Airbox, ITBs, fuel gallery and the oil level tube.
    at(1.002,'INT_vacband_2')
    at(1.004,'INT_vacuumreturn')
    after('INT_guardlid','INT_vacuumreturn')
    after('ELE_harness','INT_guardlid')
    after('REA_lifteye_rear_bolt_1','INT_guardbase')
    after('REA_lifteye_rear','INT_guardbase')
    short(28,'INT_mountnut_1','INT_mountnut_2')
    carry('OIL_dipsticktube','OIL_tubebracket','OIL_tubewasher','OIL_pangasket_dip')
    at(2.339,'INT_idlebend')
    after('INT_idlebend','INT_collector')
    for i in range(1,7):
        k=f'INT_sleeve_c{i}'
        free(k,'INT_collector')
        at(2.309,k)
        after('INT_collector',k)
        short(13,f'INT_nut_c{i}_1',f'INT_nut_c{i}_2')
    path('INT_collector',(0,0,34),(0,-344,34))
    short(45,'INT_railbolt_1','INT_railbolt_2')
    for q in pick('FUE_feedspring'):q.flexible=True
    path('ELE_starter',(-61,0,0),(-61,-274,0))
    move(NX,'INT_mainrod')
    short(29,'INT_mainrod')
    free('INT_mainlever','INT_pot','INT_mainrod')
    at(2.654,'INT_mainlever')
    after('INT_mainrod','INT_mainlever')
    after('INT_pot','INT_mainlever')
    carry('INT_idlebracket','INT_idlerubber','INT_idlevalve')
    path('INT_idlebracket',(0,-48,0),(-170,-48,0))
    short(22,'INT_supportbolt_1')
    carry('INT_motorbracket','INT_motorbasebolt_1')
    # Stainless manifolds, heat shield, secondary air valve and ignition.
    short(33,'EXH_airvalve','EXH_airseal')
    for i in range(1,5):short(24,f'EXH_shieldscrew_{i}')
    for i in range(1,7):
        short(10,f'EXH_nut_c{i}_3')
        carry('EXH_header_'+('front' if i<=3 else 'rear'),f'EXH_gasket_c{i}')
        carry(f'IGN_coil_c{i}',f'IGN_latch_c{i}')
    short(52,'HED_grommet_15')
    # Unload the cam drive and secure the slack chain away from the head.
    # It stays on the crank gear until the front case is off at step 11.
    for q in parts.values():
        if q.service=='TIM_chain_001':q.stow_order=5.415
    path('VAN_solenoidpack',(0,0,-4.81),(-5,55,-4.81),(-130,55,-4.81),(-208,55,24))
    short(30.4,'VAN_coilbolt_4','VAN_coilbolt_5')
    path('VAN_housing',(-15.5,0,0),(-15.5,0,43),(-215,0,43))
    for side in ('intake','exhaust'):
        carry('TIM_hub_'+side,'VAN_shaft_'+side)
        for j in range(1,7):
            bolt=f'TIM_hubbolt_{side}_{j}'
            free(bolt,'VAN_shaft_'+side)
            after(bolt,'VAN_housing')
        # Accessible through the centre of the duplex wheel after the hub.
        fast=[f'VAN_sleevebolt_{side}_{j}' for j in range(1,7)]
        for k in fast:
            free(k,'TIM_backplate_'+side)
            after(k,'TIM_hub_'+side)
        at(5.636,*fast)
        free('VAN_sleeve_'+side,'TIM_backplate_'+side)
        at(5.642,'VAN_sleeve_'+side)
        after('TIM_sprocket_'+side,'VAN_sleeve_'+side)
        move(Z,'TIM_sprocket_'+side)
    move(Z,'TIM_shortrail')
    short(35.6,'HED_bridgebolt_2')
    path('HED_flange_lower',(-11,0,0),(-11,0,237))

    # Damper, two-stage sump return pipes and drive.
    for i in range(1,7):short(48,f'ACC_pulleybolt_{i}')
    # R11 2245–47. Slacken the drive ahead of the pickup tubes.
    at(10.395,'OIL_nut')
    at(10.4,'OIL_pinclip')
    at(10.41,'OIL_tensioner')
    at(10.415,'OIL_tensionpin','OIL_tensiondowel')
    for q in parts.values():
        if q.service=='OIL_chain_001':q.order=10.42
    at(10.435,'OIL_sprocket')
    carry('OIL_mainpickup','OIL_pickupseal','OIL_mainpickup_screen')
    path('OIL_transfer',(11,0,0),(11,0,-159))
    path('OIL_mainpickup',(15,0,0),(15,0,-171))
    short(18,'OIL_pickupbolt','OIL_returnbolt_1','OIL_returnbolt_2')
    short(55,'OIL_strapbolt_1','OIL_strapbolt_2')
    short(16,'OIL_pinclip','OIL_tensioner','OIL_tensionpin')
    # The through counterbore in the bridge now allows all mounting screws to leave below.
    # Big ends separate along the actual rod axis at TDC1.
    for c in range(1,7):
        angle=radians(station(c)[3])
        ids=[f'ROT_rodbolt_c{c}_{s}' for s in ('intake','exhaust')]
        move((0,sin(angle),-cos(angle)),f'ROT_rodcap_c{c}',*ids)
        short(42,*ids)
        path(f'BLK_squirter_c{c}',(0,0,-7),(0,-34,-7),(0,-34,-191))
    carry('ROT_crankshaft','ROT_impulsewheel_c6',*(f'ROT_wheelbolt_{i}' for i in range(1,4)))
