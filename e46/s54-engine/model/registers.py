"""Mating sleeves keyed by diameter. Installed locations are reconstruction estimates."""
from hardware import *

BL='01-BLK-engine-block:'
BLOCK='BLK_block'


def install(a):
    # Each sleeve has one solid, centred on its joint plane. Counterbores
    # are cut into both castings and the intervening gasket (where fitted).
    def locate(name,point,out,diameter,inner,length,hosts,number,title,extra=(),step=14.33):
        axis='xyz'[int(np.argmax(np.abs(out)))]
        seat=cyl(diameter/2+.09,length+.72,point,axis,24)
        for item in (BLOCK,*hosts):
            machine(a,item,drill=[seat])
        key='BLK_register_'+name
        sleeve=disc(diameter/2,length,axis=axis,bevel=.15,inner=inner/2,n=24)
        dims={'[K] OD':diameter,'[K] width' if diameter==8.5 else 'width':length,'ID':inner}
        a.add(key,title,sleeve,point,'steel','Alignment sleeves',step,out,52,blocked=list(hosts),
              cat=[BL+str(number),*extra],family='BLK_sleeve_'+str(diameter).replace('.','_'),dims=dims,
              note='Sleeve allocation, length where unspecified, and mating faces estimated from the two block diagrams.')
        a.parts[BLOCK].blocks.append(key)
    for i,s in enumerate((-1,1),1):
        locate('rear_'+str(i),(520,s*72,-41),X,10.5,8.5,10,('BLK_rearcarrier','BLK_reargasket'),
               13,'Rear seal housing dowel '+str(i),['01-BLK-mounting-parts:6'])
        # Lower transmission lugs must clear the starter and the 287 mm gear.
        pos=(534.65,143*s,-52)
        ear=hull(disc(12.6,14.65,(527.325,143*s,-52),'x',bevel=.78,n=28),
                 disc(9,14.65,(527.325,105*s,-49.5),'x',bevel=.71,n=22))
        rib=hull(disc(9.5,10.8,(517.8,101*s,-49.5),'x',bevel=.8,n=22),
                 disc(9.4,7,(515.5,88*s,-45),'x',bevel=.85,n=22))
        rib-=box((14,188,85),(526.95,0,-36))
        machine(a,BLOCK,[ear,rib],[cyl(6.12,35,(522,143*s,-52),'x',20),
                            cyl(3.17,22,(510,107*s,-51),n=16)])
        locate('gearbox_'+str(i),pos,X,14.5,12.3,12,('BLK_rearplate',),14,
               'Gearbox locating sleeve '+str(i))
    if a.stage>=4:
        damper_register(a)
        for i,(x,y) in enumerate(((98,-107),(423,107)),1):
            locate('sump_'+str(i),(x,y,-60.),NZ,8.5,6.64,5.5,('OIL_pan','OIL_pangasket'),
                   15,'Sump rail dowel '+str(i))
        # BMW TIS 11 41 000 R11 2249 shows sleeves on both forward
        # oil-pump mounts. Their diameters are matched to the M8 bolts.
        for i,y in enumerate((-80.,80.),1):
            locate('pump_'+str(i),(-27.,y,-60.),NZ,10.5,8.5,10,('OIL_pump',),
                   13,'Oil pump bridge locating sleeve '+str(i))
    if a.stage>=6:
        for i,(x,z) in enumerate(((-29,47),(52,-20)),1):
            locate('ac_'+str(i),(x,108,z),Y,10.5,8.5,10,('ACC_acbracket',),13,
                   'Compressor support dowel '+str(i))


def damper_register(a):
    """BMW TIS 11 31 019, photo R11 1497. The tool is not a fitted part."""
    case='TIM_case'
    cat='03-TIM-timing-case:'
    sub='TDC register'
    # A pair of thin supports is listed against the same position. Spigot
    # length, lamination, screw location and the pin diameter are inferred.
    face=-144.36
    axes=[(30.,98.5),(54.,88.)]
    bore=(39.,67.55)
    towers=[]
    holes=[]
    pilots=[]
    for i,(y,z) in enumerate(axes,1):
        towers.extend([disc(8.06,43.56,(face+21.78,y,z),'x',.76,n=28),
                       disc(9.57,11.3,(-106.25,y,z),'x',1.25,n=24)])
        holes.extend([cyl(4.36,6.1,(face+2.15,y,z),'x',24),
                      cyl(3.17,18,(face+8,y,z),'x',20)])
        pin=f'TIM_dowel_{i+2}'
        pilots.append(pin)
        a.add(pin,f'TDC bracket sleeve {i}',disc(4.25,9,axis='x',bevel=.24,inner=3.19,n=24),
              (face-.11,y,z),'steel',sub,9.825,NX,72,blocked=['TIM_tdcinner','ACC_damper'] if a.stage>=6
              else ['TIM_tdcinner'],cat=cat+'3',family='TIM_dowel8x9',dims={'[K] OD':8.5,'[K] width':9})
    machine(a,case,towers,holes)
    a.parts[case].blocks.extend(pilots)
    pitch=-2.63
    for i,(name,label) in enumerate([('TIM_tdcinner','Inner'),('TIM_tdcouter','Outer')]):
        x=face+pitch*(i+.5)
        plate=hull(*(disc(r,2.56,(x,y,z),'x',.28,n=24) for (y,z),r in
                      [(axes[0],7.82),(axes[1],7.82),(bore,9.58)]))
        lip=(disc(7.66,4.91,(x-1.24,*bore),'x',.38,n=32) if i else
             disc(7.68,3.44,(x+.42,*bore),'x',.31,n=32))
        plate=cut(plate+lip,*(cyl(4.37,8,(x,y,z),'x',24) for y,z in axes),
            cyl(5.14,14,(x,*bore),'x',32),cyl(1.64,10,(x,32.05,77.35),'x',n=18),
            box((12,7,3.23),(x,28.55,77.35),r=.7,axis='x'))
        a.add(name,label+' TDC pin support',plate,(x+1.28,*bore),'zinc',sub,9.742 if i else 9.744,
              NX,94,world=True,cat=cat+'9',blocked=['TIM_tdcouter'] if not i else [],
              note='Reference at approximately 11 o’clock on the vibration damper. Paired construction is provisional.')
    a.screw('TIM_tdcbolt','TIM_tdcouter',(face+2*pitch+.035,*axes[0]),6,20,NX,step=9.74,
            sub=sub,cat=cat+'10',title='TDC bracket screw · M6 × 20')
    a.parts['TIM_tdcinner'].fasteners.append('TIM_tdcbolt')
    if a.stage>=6:
        for key in ('TIM_tdcouter','TIM_tdcbolt'):
            a.parts[key].blocks.append('ACC_crankpulley')
        a.parts['ACC_damper'].blocks.append('TIM_tdcinner')
        machine(a,'ACC_inertiaring',drill=[
            cyl(5.09,36,(-132,*bore),'x',32),
            box((2.42,13.04,.94),(-142.7,0,0)).rotate((60,0,0)).translate((0,41.98,72.72))])
    a.log('TIM_tdcouter','bore Y / Z, spigot diameter, layers',[*bore,10.28,2],
          'BMW TIS 11 31 019 R11 1497, Beisan TDC photos and ETK 11_2989 timing case. Position and dimensions estimated')
