// Manual US-market dashboard. Face angles follow the mounting points
// of the retained F80 dash and the sweep toward the driver's seat.
import {K,TAU,F,along,transform,emit,lat,disc,border,skin,box,mark,ink,chrome,seam,ridges,tile} from './common.mjs'
const {sin,cos,PI,abs,max,min,sqrt}=Math
const {facing,rpoly,rrect,rod,frame,add,mul,crs,nrm}=K
function roller(f,x,y,w=10){
  box('well',f,x,y,w+3.53,38.8,4,-2,2.35,.88,4)
  const g=F(f,x,y,0),curve=t=>-19.95+sqrt(25*25-t*t)
  emit('key',K.sheet(3,22,(u,v)=>g.at((u-.5)*w,(v-.5)*31,curve((v-.5)*31))))
  for(let i=-4;i<=4;i++){
    const height=curve(i*3.43)
    box('control',g,0,i*3.43,w+1.03,2.83,.79,height-.46,height+.79,.43,2)
    box('aluminium',g,0,i*3.43,w*.45,1.09,.42,height+.61,height+.91,.22,2)
  }
}
function fins(f,w,h,skew=0){
  const shape=rpoly([[-w/2,-h/2],[w/2,-h/2],[w/2+skew,h/2],[-w/2+skew,h/2]],2.54)
  skin('well',f,shape,-13,.78,.69)
  for(let j=-3;j<=3;j++){
    const x=j*w/8+skew*.5
    const q=transform(f,x,0,0,-Math.atan2(skew,h))
    box('key',q,0,0,1.52,h-.53,.66,0,5.72,.52,2)
  }
  for(let j=-1.5;j<=1.5;j++){
    const x=skew*(.5+j*.205),y=j*h*.213
    box('control',f,x,y,w-1.13,2.33,.94,.37,9.73,.64,3)
    box('thumb',f,x,y+.41,w-2.71,.69,.3,9.31,9.98,.24,2)
  }
  const tab=F(f,.45*skew,-3.25,6)
  const pad=rpoly([[-14.3,-7.51],[14.3,-7.51],[18.15,6.27],[-18.15,6.27]],2.48)
  skin('key',tab,pad,-1.7,10.7,1.48)
  box('control',tab,0,.43,28.45,7.87,3.01,10.12,11.73,.93)
  box('steel',tab,0,-1.37,25.9,4.48,1.91,10.46,12.19,.95,5)
  box('chromeEdge',tab,0,-2.64,23.73,1.27,.62,11.61,12.57,.48,3)
}
function centerVents(){
  const f=facing([475.2,902.1,-1.6],.536,.099)
  const outer=rpoly([[-168.4,-34.13,3.9],[168.4,-34.13,3.9],[157.72,32.96,9.78],[68,34.92,18],[-66,34.92,18],[-157.72,32.96,9.78]],5.51,6)
  skin('satinDark',f,outer,-17,3.13,1.03)
  emit('aluminium',K.raise(outer,[[-.18,.6],[-.47,3.33],[-1.22,4.26],[-3.33,4.56],[-3.63,3.15]],f))
  emit('control',K.raise(outer,[[-3.12,3],[-3.17,4.76],[-4.02,5.25]],f,{fill:9}))
  for(const s of [-1,1]){
    const vent=F(f,78.06*s,.21,5.67)
    fins(vent,110.1,55.71,-s*4.63)
    roller(F(f,0,0,5.31),146.86*s,2.1,9.39)
  }
  const hub=F(f,0,0,5.17)
  box('key',hub,0,.81,55.46,59.41,3.27,-.55,6.03,1.38)
  box('well',hub,0,8.51,25.85,36.4,6.68,5,6.63,.91)
  for(const s of [-1,1]){
    const y=8.37+8.73*s
    box('control',hub,0,y,22.29,16.63,3.33,5.69,8.5,1.29)
    mark(hub,0,y,8.6,15.83,13.73,s===1?'@triangle':'@lock',s===1?'#ff453d':ink,'backlight')
  }
  const a=transform(hub,0,-19.18,6.24,PI/2)
  roller(a,0,0,8.29)
  for(let j=-4;j<=4;j++){
    const h=-19.95+sqrt(25*25-(j*3.43)**2)
    box(j===0?'aluminium':j<0?'redLed':'coolBlue',a,0,j*3.43,(2.53+abs(j)*.76),1.43,.31,h+.82,h+1.25,.23,2)
  }
}
function sideVent(s){
  const left=s<0
  const f=facing(left?[486.39,895,-606.2]:[487.7,912.4,599.1],left?.553:.519,left?.207:-.173)
  const poly=rpoly([[-78,-34,6],[78,-34,6],[66+s*8,36,8],[-66+s*8,36,8]],8,7)
  // The passenger opening continues behind the end of the garnish.
  if(!left){
    const gasket=rpoly([[-99,-34,5],[83,-33,5],[80,47,8],[-91,45,8],[-105,8,11]],6)
    skin('column',f,gasket,-51,-2,2.61)
  }
  skin('steel',f,poly,-18,3.73,1.54)
  emit('aluminium',K.raise(poly,[[-.41,2],[-1.14,4.1],[-1.97,4.82],[-4.02,4.88],[-4.65,4.24]],f))
  emit('key',K.raise(poly,[[-4,3],[-4.28,4.96],[-5.77,5.87]],f,{fill:7}))
  fins(F(f,9.6*s,0,5.98),102,57,7*s)
  roller(F(f,-54.62*s,0,5.77),0,0)
}
function button(f,x,y,w,h,k,size=12,lineHeight=9,mat='key',color=ink){
  box(mat,f,x,y,w,h,1.34,-1,1.69,.97,3)
  if(k)mark(f,x,y+.26,1.82,size,lineHeight,k,color)
}
function ring(f,r,l,b=0){
  lat('key',f,[[r-.94,b-.6],[r,b+.44],[r,b+1.52],[r-.42,b+2],[r-1.8,b+2.42],[0,b+2.42]],48)
  ridges('rubberButton',f,r-1.67,l-2.76,b+1.66,40,.31)
  lat('aluminium',f,[[r-1.84,b+l-1.6],[r-1.1,b+l-.86],[r-1.12,b+l+.56],[r-1.64,b+l+1.07],[r-2.84,b+l+1.14],[r-3.57,b+l+.61],[r-3.73,b+l-.46]],62)
  disc('key',f,0,0,r-3.26,b+l+.93,3.81,.59)
  return b+l+1.05
}
function radio(){
  const f=facing([442.3,839.41,-1.53],.291,.094)
  const outer=rpoly([[-141,-18.5,8.4],[-36,-19.3,5],[36,-19.3,5],[141,-18.5,8.4],[153,17.68,8.2],[0,19.46,4.42],[-153,17.68,8.2]],4)
  skin('aluminium',f,outer,-11,1.76,.86)
  emit('satinDark',K.raise(outer,[[-1.41,1],[-2.23,2.3],[-3.54,2.67]],f))
  emit('key',K.raise(outer,[[-5.31,1],[-6.18,3.01],[-6.71,3.12]],f))
  const g=F(f,0,0,3.07)
  for(const [i,k] of ['FM/AM','MODE'].entries())button(g,-126.59,-7.87+i*15.7,24.51,14.69,k,17.2,5.2,'control')
  const q=F(f,-99.02,2.43,3.2)
  ring(q,10.38,8.21)
  border('satinDark',q,K.circ(12.07),1.58,.43)
  mark(g,-109.7,-11.17,1.21,10.24,7.99,'@power')
  for(let j=0;j<8;j++)button(g,-76.7+j*22.83,8.39,22.3,15.18,String(j+1),4.68,5.16,'control')
  for(const s of [-1,1])button(g,117.73+10.74*s,8.15,20.62,14.71,s>0?'@right':'@left',12.08,11.06,'control')
  button(g,124.65,-7.71,21.87,14.4,'@eject',12,11.1)
  box('control',g,15.67,-7.53,193.83,14.01,1.55,-1.1,.92,.73,3)
  box('well',g,15.03,-7.52,150,6.46,1.64,.18,1.07,.41)
  box('crease',g,15.03,-7.52,147.55,2.83,1,1,1.13,.09)
  box('steel',g,15.03,-10.85,148.06,.61,.3,.88,1.28,.21,3)
}


function climate(){
  const f=facing([424.5,783.06,-1.81],.284,.092)
  const poly=rpoly([[-125,-22.74,9.78],[-34,-24.41],[34,-24.41],[125,-22.74,9.78],[139.2,22.88,9.62],[0,24.32],[-139.2,22.88,9.62]],4.22)
  skin('steel',f,poly,-13,2.03,1.04)
  emit('aluminium',K.raise(poly,[[-.34,1.28],[-1.1,2.55],[-2.36,2.89],[-6.03,3.47]],f))
  emit('key',K.raise(poly,[[-6,1.68],[-7.56,3.63],[-8.11,3.89]],f))
  const g=F(f,0,0,3.81)
  button(g,0,10.97,132,20.1,'',9,9,'piano')
  box('piano',g,0,9.98,127,15.72,3.44,1.7,1.87,.08)
  for(const s of [-1,1]){
    const x=s*84.83
    box('control',g,x,0,40.58,44,2.93,-1.9,2.59,1.95)
    const ringFrame=F(g,x,1.26,2.41)
    const h=ring(ringFrame,15.37,9.48)
    for(const side of [-1,1]){
      const pts=Array.from({length:19},(_,i)=>{
        const a=PI/2-side*(.061+1.11*i/18)
        return ringFrame.at(17*cos(a),17*sin(a),1.27)
      })
      emit(side>0?'redLed':'coolBlue',rod(pts,.71,{n:5,up:ringFrame.w}))
    }
    if(s<0){
      mark(ringFrame,0,-.43,h,15.11,4.91,'AUTO')
      box('activeGreen',ringFrame,0,5.61,6.59,1.36,.6,h-.37,h+.15,.25)
      mark(g,x-13.31,-15.56,2.69,10.49,9.7,'@defrost')
    }else{
      mark(ringFrame,0,2.57,h,12.15,4.97,'MAX')
      mark(ringFrame,0,-2.05,h,10.57,4.78,'A/C')
      mark(g,x+13.31,-15.56,2.69,10.49,9.7,'@rearHeat')
    }
    button(g,116.72*s,9.86,21.73,16.2,'@seat',15,10.89)
    button(g,115.52*s,-9.98,18.89,15.21,s>0?'A/C':'@defrost',12.52,s>0?5.17:10.09)
    for(const n of [-1,0,1])box('well',g,s*116.52+n*4.59,19.49,4.09,1.37,.61,.24,1.36,.42,2)
    box(s===1?'activeGreen':'well',g,s*115.86,-.13,6.02,1.29,.52,.64,1.57,.42,2)
    mark(g,s*44.82,10.7,2.02,24.36,10.74,'68.0°','#faf9fc','backlight')
    const q=F(g,s*26.2,10.57,2.09)
    mark(q,0,0,0,12.3,10.63,'@climate','#faf9fc','backlight')
  }
  mark(g,-12.77,10.96,2.24,9.77,9.6,'@fan','#faf9fc','backlight')
  for(let j=0;j<9;j++){
    const q=transform(g,-5+j*2.65,8.52+j*.35,2.11,-.24)
    box(j<5?'aluminium':'thumb',q,0,0,2.17,2.81+j*.72,.34,-.21,.19,.14,2)
  }
  for(const [i,label] of ['@rearHeat','@climate','@fan','@fan','@climate','@recirc'].entries()){
    const x=(i-2.5)*21.42
    button(g,x,-10.39,20.78,18.43)
    const shifted=i===2||i===5,large=i===3
    mark(g,x,-10+(shifted?2.08:0),1.86,large?15.96:13.93,large?13.61:10.13,label)
    if(i===2)mark(g,x,-15.12,1.87,8.15,3.45,'OFF')
    if(i===5)mark(g,x,-15.12,1.87,8.48,3.53,'A M')
  }
  box('satinDark',g,0,.97,128,.77,.3,1,2.16,.31)
}
function start(){
  const f=facing([464.8,801.19,-202],.283,.19)
  box('piano',f,0,8.84,48.54,64.2,13,-16,2.16,2.14)
  disc('satinDark',f,0,0,21.48,4.48,6.13,1.56)
  disc('well',f,0,0,20.21,5.16,3.71,1.33)
  lat('aluminium',f,[[18.11,4.37],[18.86,6.12],[18.05,7.43],[16.73,7.66],[16.23,7.44],[15.74,6.4],[0,6.4]],62)
  disc('key',f,0,0,15.94,8.77,2.9,1.83)
  for(const [j,t] of ['START','STOP','ENGINE'].entries())mark(f,0,5.64-5.38*j,8.87,j===2?17.83:15.6,4.66,t,ink,'backlight')
  box('key',f,0,28.53,35.8,14.9,5.42,1.28,3.73,1)
  mark(f,0,28.21,3.88,17.04,5.85,'Ⓐ OFF')
  box('well',f,0,33.94,8,.92,.42,3.66,3.94,.2)
}
function headlight(){
  const f=facing([460.53,811.8,-604.59],.157,.12)
  box('satinDark',f,0,0,138,64.62,9.04,-14.76,2.87,2.28)
  box('key',f,0,0,134.38,60.5,7.91,2.36,4.61,1.5)
  for(const s of [-1,1]){
    button(F(f,0,0,4.21),-47.2,11.43*s,27.69,20.8,s<0?'@fog':'',14.09,10.36,'control')
  }
  const g=F(f,-5.27,-3.71,4.43)
  disc('well',g,0,0,22.58,2.86,3,1.09)
  disc('steel',g,0,0,19.2,4.77,4.27,.98)
  disc('control',g,0,0,18.38,6.1,2.44,1.11)
  const q=transform(g,0,0,5.61,.73)
  box('key',q,0,0,14.7,33,5.14,-1.24,13.77,2.22)
  box('aluminium',q,0,0,8.58,32.25,3.04,12,14.6,1.25)
  box('key',q,0,0,6.37,28.16,2.82,14,15.09,.98)
  box('aluminium',q,0,9.63,1.21,5,.51,15,15.48,.25)
  for(const [i,key] of ['A','0','@lamp','@fog'].entries()){
    const a=-.77+.6*i
    mark(g,25.6*sin(a),25.6*cos(a),1.09,key.length>1?12.67:6.17,7.22,key)
  }
  roller(F(f,42,0,5.46),0,-2,10)
  mark(f,42.23,21.49,4.78,11.89,9.56,'☼')
}
function instruments(){
  // Instrument centres are in mm on the supplied dash UV plane. The
  // surface normal is the rotation axis used in f80/instruments.js.
  const face=(x,y,z)=>frame([x,y,z],[0,0,1],[.368776,.929518,0],[-.929518,.368776,0])
  const dials=[
    ['Fuel',face(511.643,900.546,-458.207),302,12.77],
    ['Speed',face(520.341,922.472,-401.82),149,35.78],
    ['Tach',face(520.341,922.473,-301.861),149,35.78],
    ['Oil',face(511.642,900.547,-245.235),228,12.77]
  ]
  for(const [id,f,degrees,len] of dials){
    const big=len>20, hub=big?4.1:2.19,w=big?.83:.46, tip=big?.33:.19,z=big?3.65:2.49
    const q=transform(f,0,0,0,-PI*degrees/180)
    const needle=big?'sweep'+id:'pointer'
    disc('well',q,0,0,hub+.39,.81,1.17,.26,44)
    disc('satinDark',q,0,0,hub+.06,z+.7,z+.27,.35,48)
    disc('key',q,0,0,hub,z+1.41,1.79,.69,48)
    disc('column',q,0,0,hub-.54,z+1.55,1.27,.31,48)
    const body=rpoly([[.17,-w],[len,-tip],[len,tip],[.17,w]],.15,3)
    skin(needle,q,body,z-.69,z+.3,.15)
    const counter=big?'sweep'+id+'Tail':'control'
    box(counter,q,-len*.154,0,len*.36,w*2.62,w*.26,z-1.06,z+.18,.19,3)
    if(big){
      const r=39.67,p=Array.from({length:102},(_,j)=>{const a=(145+j*251/101)*PI/180;return f.at(cos(a)*r,-sin(a)*r,4.9)})
      emit('aluminium',rod(p,.61,{n:7,up:q.w}))
    }
  }
}
export function dash(){
  instruments()
  centerVents()
  sideVent(-1)
  sideVent(1)
  radio()
  climate()
  start()
  headlight()
}
