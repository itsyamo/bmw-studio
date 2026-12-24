// Door grips, satin release levers, mirror and window switch packs,
// speakers, glovebox and sewn upholstery.
import {K,TAU,F,emit,lat,disc,border,skin,box,mark,ink,chrome,ridges,transform,seam} from './common.mjs'
import {upholstery} from './upholstery.mjs'
const {sin,cos,PI,sqrt}=Math
const {rpoly,rrect,frame,facing,add,mul,nrm,crs,sub,rod,stitch}=K
function doorside(x,y,z,s){
  return frame([x,y,s*z],[-s,0,0],[0,1,0],[0,0,-s])
}
function windows(s){
  const L=s<0, u=nrm([1,.036,0]), v=nrm([-.0128,.355,.935*s])
  const f=frame([207,742.66,676.6*s],u,v,nrm(mul(crs(u,v),-s)))
  const inset=rrect(124.17,39.16,7.23,7)
  skin('crease',f,inset,-21,1.12,.98)
  emit('column',K.raise(inset,[[-.31,.36],[-.63,1.57],[-1.26,2.19],[-4,2.26],[-4.76,2.01],[-5.33,1.53]],f,{fill:5}))
  box('well',f,-1,0,112.77,30.28,5.05,1.44,1.94,.39)
  const window=(x,y,w=14)=>{
    const q=F(f,x,y,2.04)
    box('key',q,-2.17,0,20.55,w,1.35,-.77,2.23,1.11)
    box('control',q,5.61,0,7.52,w-.07,1.37,1.1,4.33,1.18)
    box('aluminium',q,8.6,0,1.76,w-.74,.78,1.97,4.65,.65)
    mark(transform(q,-4.51,0,2.37,PI/2),0,0,0,10.76,10.2,'@window',ink)
  }
  if(!L){
    window(14,0,21.17)
    box('control',f,-26.57,0,56,28,3,1,2.34,.81)
    box('control',f,40.28,0,27.23,28,2.96,1,2.21,.68)
    return
  }
  for(const y of [-7.36,7.36])for(const x of [-24.41,1.81])window(x,y)
  box('control',f,-47.16,0,14.91,27.18,1.1,1.7,3.81,.92)
  mark(transform(f,-46.12,.8,3.93,PI/2),0,0,0,15.6,12.05,'@lockWindow')
  box('crease',f,-52.68,0,1.14,6.91,.51,3.54,3.93,.14)
  box('key',f,21.6,-7.26,13.41,13.67,1.19,1.5,3.76,.94)
  mark(transform(f,21.31,-7.26,3.86,PI/2),0,0,0,14.24,12.75,'@mirror')
  box('key',f,21.42,8.98,9.31,9.81,1.34,1.42,5.62,.76)
  for(let j=-1;j<=1;j++)box('thumb',f,21.42+j*1.96,8.98,.83,8.69,.35,5.44,5.92,.22,2)
  const b=F(f,41.37,0,1.61)
  disc('satinDark',b,0,0,12.96,1.77,1.93,.93,41)
  disc('control',b,0,0,11.96,3.98,3.26,1.63,41)
  for(let j=0;j<4;j++){
    mark(transform(b,0,0,4.08,j*PI/2),0,7.17,0,8.28,7.47,'@up')
  }
}
function handle(s,rear=false){
  const f=doorside(rear?-719:218,rear?824.27:805.27,693.21,s)
  const bowl=rpoly([[-94,-20,9],[-62,-23,12],[81,-19,12],[91,24,8],[-91,24,10]],8)
  skin('key',f,bowl,-21,.24,2.1)
  emit('control',K.raise(bowl,[[-.51,.18],[-.77,1.24],[-3.31,2.1],[-4.76,2.16],[-5.91,.45]],f))
  const profile=t=>{
    const x=-74+145*t,y=-12+8.66*t+.81*sin(PI*t)+3*t**4,z=1.49+12.51*sin(PI*t*.81)**2+2.67*t
    return f.at(-s*x,y,z)
  }
  const points=Array.from({length:24},(_,i)=>profile(i/23))
  const grip=K.rod(points,(t,a)=>{
    const section=1.99+4.1*sin(PI*t*.84)+1.28*t
    return [cos(a)*section*.785,sin(a)*section]
  },{n:18,up:f.v})
  emit('steel',grip)
  emit('aluminium',rod(points.slice(2,22).map((p,i)=>add(p,[-.46*s,3.68*sin((i+2)/23*PI*.84)+1.47,0])),1.11,{n:7}))
  box('satinDark',f,-63*s,-3.26,17.16,14.41,3.24,-1,11.67,2.2)
  box('well',f,-83*s,-4.16,6.61,19.24,2.39,-.82,4.1,1.18)
}
function speaker(f,r){
  disc('crease',f,0,0,r,2,6,1.11)
  disc('satinDark',f,0,0,r-1.5,2.89,1.58,1.09)
  disc('key',f,0,0,r-2.61,3.35,1.72,.76)
  lat('perforations',f,[[r-3.7,3.39],[(r-3.7)*.91,4.04],[(r-3.7)*.68,4.68],[0,5.37]],52)
}
function panel(s){
  const l=s<0
  const f=doorside(33,837.3,693.38,s)
  const points=[[-199,2.77],[-136,-.26],[-68,-1.65],[8,-3.17],[81,-5.26],[128,-5.65]]
  const projected=points.map(([x,y])=>f.at(-x*s,y,1.37))
  emit('crease',rod(projected,.46,{n:5}))
  for(const y of [2.54,5.61])emit('thread',stitch(projected.map(p=>add(p,[0,y,0])),projected.map(()=>f.w),{len:3.46,gap:1.23,w:.42,h:.29,lift:.18}))
  const arm=[[98,680.41,653.51],[120,686.35,652.9],[155,694.14,649.82],[190,704.07,648.51],[217,712.89,647.72],[239,721.17,646.63],[254,730.4,645.68],[270,741.66,643.81],[294,757.72,644.51],[317,781,646.93],[344,825,651.28],[364,848,655.82]]
  const inset=arm.map(([x,y,z])=>[x,y,z*s])
  emit('trim',rod(inset,(t,a)=>[(4+3*sin(PI*t))*cos(a),(5+6*sin(PI*t))*sin(a)],{n:16,up:[0,0,-s]}))
  emit('steel',rod(inset.map(p=>add(p,[0,-5.25,-s*5.25])),.88,{n:6}))
  // Thin paired lockstitch follows the upper edge of the grab handle.
  emit('thread',stitch(inset.map(p=>add(p,[0,4.66,-6.4*s])),inset.map(()=>[0,.31,-.948*s]),{len:3.16,gap:1.12,w:.37,h:.32,lift:.27}))
  const cone=doorside(451,723,688,s)
  speaker(cone,51.19)
  const tweeter=facing([366.3,969.1,s*680.2],.062,s*1.158)
  speaker(tweeter,24.91)
  box('key',tweeter,0,-18.61,36.22,7.09,1.77,1.85,5.19,.83)
  mark(tweeter,0,-18.61,5.29,30.64,4.34,'harman/kardon',chrome)
  const pin=frame([5,944,s*687],[1,0,0],[0,0,-1])
  disc('satinDark',pin,0,0,6.75,1.5,3,.47,27)
  disc('control',pin,0,0,4.18,21.73,22.8,1.92,27)
}
export function doors(){
  for(const s of [-1,1]){
    windows(s)
    handle(s)
    handle(s,true)
    panel(s)
  }
  upholstery()
}
