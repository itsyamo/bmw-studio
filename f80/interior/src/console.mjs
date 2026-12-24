// F80 six-speed manual, US layout. Cast the leather out to a rounded,
// asymmetric opening. The rear corners pull the gaiter off its center.
import {K,TAU,F,along,transform,emit,lat,disc,border,skin,box,mark,ink,chrome,seam,ridges,tile} from './common.mjs'
const {PI,sin,cos,exp,hypot,atan2,sqrt,pow,min,max}=Math
const {crs,nrm,add,mul,sub,rpoly,rrect,facing,frame,rod,sheet,stitch}=K
const bell=(v,w)=>exp(-v*v/(w*w))
const mix=(a,b,t)=>a+(b-a)*t
const wedge=rpoly([[-48,-57,12],[-30,-67,25],[31,-81,10],[65,77,9],[-53,77,10]],9,14)
const c=[228,619.7,-13],u=nrm([.00188,-.024,1]),v=nrm([1,.078,0]),deck=frame(c,u,v)
function radius(poly,a){
  const dx=cos(a),dy=sin(a)
  let r=1e5
  for(let i=0;i<poly.length;i++){
    const [x,y]=poly[i],[X,Y]=poly[(i+1)%poly.length],x1=X-x,y1=Y-y
    const den=dx*y1-dy*x1,s=(x*dy-y*dx)/den
    if(s<-.00001||s>1.00001)continue
    const d=(x*y1-y*x1)/den
    if(d>0)r=min(r,d)
  }
  if(r>200)throw Error('No intersection with manual surround')
  return r
}
function bellows(){
  const angle=(a,b)=>atan2(sin(a-b),cos(a-b))
  const stitchA=t=>-2.259-.095*sin(PI*t)-.16*t
  const stitchB=t=>.943+.13*sin(PI*t)+.053*t
  // One continuous surface. A low fold returns under the outer lip,
  // two long diagonals run into the bound collar and gather up there.
  function point(a,t){
    const edge=radius(wedge,a),l=stitchA(t),r=stitchB(t)
    const k=(b,w)=>bell(angle(a,b),w)
    const side=sin(PI*t),low=bell(t-.19,.17),gather=bell(t-.71,.23)
    const shoulder=12*k(l,.43)+8.7*k(r,.39)+9.4*k(-1.24+.46*t,.36)+5.3*k(2.19+.19*t,.39)
    const hollow=6.4*k(l+.34+.27*t,.228)+4.9*k(r+.58,.242)+6.4*k(-.68+.59*t,.28)+3.1*k(-2.999,.28)
    const ripple=3.6*sin(5*a+3.2*t+.93*sin(2*a-2*t))+2.2*cos(8*a+7.2*t)+1.21*sin(9*a-2.11*t)+.58*sin(11*a+13*t)
    const skirt=(shoulder-hollow)*side*(.79+.54*low)
    const hem=.87*bell(t-.042,.031)-1.27*bell(t-.122,.066)
    const cuff=.99*bell(t-.68-.05*sin(2*a),.06)-1.01*bell(t-.755-.05*sin(2*a),.068)
    const rad=mix(16.72,edge,pow(1-t,1.51))
    const seam=min(Math.abs(angle(a,l)),Math.abs(angle(a,r)))*rad
    const welt=1.02*bell(seam,1.68)-.97*bell(seam,.33)-.26*bell(seam-1.89,.56)
    const wrinkled=ripple*side*side
    const d=rad+side*(.57*skirt+gather*1.53)+(.32+.29*gather)*wrinkled+(welt+cuff)*t
    const h=2.68+51.42*pow(t,1.78)+skirt*.77+hem+welt*(1-t)+wrinkled*.49+1.42*cuff+sin(a)*1.22*(1-t)*t
    const raised=2.78+.5*(h-2.78+sqrt((h-2.78)**2+2.8))
    return deck.at(d*cos(a)-2.2*t*t,d*sin(a)+4*t,raised)
  }
  emit('gaiter',sheet(192,60,(a,t)=>point(a*TAU,t),{cu:true}))
  for(const line of [stitchA,stitchB]){
    const path=[],normals=[]
    for(let i=0;i<56;i++){
      const t=.029+i/55*.951,a=line(t)
      const tangent=sub(point(a+.002,t),point(a-.002,t)),up=sub(point(a,t+.001),point(a,t-.001))
      path.push(point(a,t));normals.push(nrm(crs(tangent,up)))
    }
    emit('crease',rod(path,.23,{n:5}))
    for(const side of [-1,1]){
      const line=path.map((p,i)=>{
        const d=nrm(sub(path[min(55,i+1)],path[max(0,i-1)]))
        return add(add(p,mul(nrm(crs(d,normals[i])),1.31*side)),mul(normals[i],.14))
      })
      emit('threadDark',stitch(line,normals,{w:.26,h:.24,len:2.36,gap:.79,lift:.08}))
    }
  }
  // Wrapping hides the end of the folded skin. The shift diagram sits
  // under a clear curved insert, separate from the leather knob.
  const knob=facing(deck.at(-2,4,51.4),PI/2-.128)
  lat('seam',knob,[[14,-5.3],[16.1,-4.8],[17.7,-2],[18.4,.2],[18.2,1.45],[17.51,2.21],[15.5,3.43],[14,4]],68)
  lat('satinDark',knob,[[14,-1.4],[16.3,.69],[16.57,1.58],[16.26,4],[15.72,8],[15.72,15.9],[16.15,18.29],[15.42,19.2],[13.46,19.29]],72)
  lat('steel',knob,[[16.31,.82],[16.65,1.04],[16.6,1.71],[16.32,2],[16,2.02]],72)
  lat('crease',knob,[[15.35,16.8],[16.45,17.68],[16.29,20.79],[14.4,21]],64)
  const shape=[[14,18.23],[16.15,18.24],[17.12,18.78],[17.54,20.52],[17.77,24.8],[18.68,30.5],[20.51,36.82],[23.11,43.36],[24.77,49.51],[25.58,55.38],[25.84,60.67],[25.47,65.04],[24.34,68.65],[22.21,71.08],[19.49,72.52],[17.06,72.67],[16.12,72.11],[15.88,71.36]]
  const at=(a,t)=>{
    const j=t*(shape.length-1),k=min(shape.length-2,Math.floor(j)),z=mix(shape[k][1],shape[k+1][1],j-k)
    const seam=bell(angle(a,-1.62),.026)+bell(angle(a,1.52),.026)
    const r=mix(shape[k][0],shape[k+1][0],j-k)-seam*.63
    return knob.at(r*cos(a),r*sin(a)*(1+.102*sin(t*PI)**2),z)
  }
  emit('knobHide',sheet(128,34,(a,t)=>at(TAU*a,t),{cu:true}))
  for(const a of [-1.62,1.52])emit('crease',rod(Array.from({length:41},(_,i)=>at(a,i/40)),.22,{n:6}))
  lat('steel',knob,[[15.8,70.9],[16.67,71.81],[16.53,72.66],[16.21,73.04],[15.97,73.24],[15.36,73.2],[14.97,72.87],[14.41,71.24]],84)
  const top=[[15.59,72],[15.49,72.96],[15.19,73.36],[14.62,73.67],[13,74.1],[11.5,74.4],[9.1,74.83],[6.2,75.11],[3.5,75.26],[0,75.36]]
  lat('piano',knob,top,84)
  const icon=tile('@6mt',22.6,25.5)
  lat('backlight',knob,top.slice(2).map(([r,z])=>[r,z+.057]),84,{uv:(x,y)=>icon(Math.max(-.492,min(.492,x/22.6)),Math.max(-.494,min(.494,y/25.5)))})
}
function shiftPlate(){
  const bed=rpoly([[-85,76,7],[-81,-20,19],[-80,-39,12],[-69,-52,13],[-49,-65,23],[-9,-78,28],[36,-89,13],[74,84,10],[-86,84,6]],6)
  skin('crease',deck,bed,-8,1.48,1)
  emit('column',K.raise(bed,[[-.65,-1.8],[-.62,.96],[-1.43,2],[-3.31,2.51],[-4.1,2.52]],deck,{fill:5}))
  emit('well',K.raise(wedge,[[5,2.44],[4.2,2.94],[2,3.12],[0,.96],[-1,.76]],deck,{fill:4}))
  emit('key',K.raise(wedge,[[4.7,2.52],[4.1,3.21],[2.55,3.78],[1.49,3.78],[.54,3.31],[.2,2.03],[-.5,1.43]],deck))
  border('bead',deck,wedge,2.62,.44)
  // A bank of five manual drive-mode switches alongside the boot.
  const panel=transform(deck,-65.19,21.7,2.45,.086)
  box('well',panel,0,0,25.6,117.4,5,-2,.6,.41)
  const icons=['@wheel','@sport','@suspension','@steer','@parking']
  for(let i=0;i<5;i++){
    const y=44.5-i*22.4
    box('control',panel,0,y,22.6,21.32,2.45,-.89,2.47,1.25)
    box('key',panel,0,y,20.16,18.92,1.74,1.87,2.63,.57)
    mark(panel,0,y+(i===0?2.63:0),2.74,i===0?14.3:16.3,i===0?10.89:14.57,icons[i])
    if(!i)mark(panel,0,y-4.03,2.74,8.09,3.63,'OFF')
    if(i===4)box('crease',panel,0,y+6.5,7,.99,.42,2.58,2.8,.12)
    if(i<4)box('satinDark',panel,0,y-11.14,19.6,.69,.3,1.22,1.88,.25)
  }
  bellows()
}


function controller(){
  const f=facing([122,631,62],PI/2-.009)
  const edge=rpoly([[-30,-47,8],[0,-51,52],[28.8,-48,8],[32.2,-6,31],[31,30,15],[27.7,64,8],[0,67,44],[-26,64,7],[-30.6,28,25],[-32,0,30]],8)
  skin('satinDark',f,edge,-8,2.91,1.86)
  emit('steel',K.raise(edge,[[-.28,2],[-1,3.52],[-2.18,3.78],[-2.61,2.95]],f))
  emit('crease',K.raise(edge,[[-2.28,1],[-2.35,3.73],[-3.43,4.37]],f))
  const keys=[[-17.32,53,14.84,15.37,'MEDIA'],[0,53,18.1,16.9,'MENU'],[17.32,53,14.84,15.37,'MAP'],[-18.52,36.1,15.77,16.45,'COM'],[18.52,36.1,15.77,16.45,'NAV'],[-12.91,-37.16,24.64,14.41,'BACK'],[12.91,-37.16,24.64,14.41,'OPTION']]
  for(const [x,y,w,h,text] of keys){
    box('key',f,x,y,w,h,1.9,3.79,6.17,.81)
    mark(f,x,y+Math.sign(y)*.49,6.23,min(w-1.36,text.length*2.94),4.41,text)
  }
  box('key',f,0,38.15,19.55,18,1.9,3.9,6.17,.98)
  box('key',f,0,47.3,18.1,23.24,1.54,5.4,6.22,.23)
  box('aluminium',f,0,42.2,11.7,1.25,.51,5.31,6.91,.61)
  lat('crease',f,[[27,0],[29,4.25],[28.48,6.22],[27,7],[24,7]],72)
  lat('key',f,[[23.4,4],[25.13,5.21],[25.39,8.33],[24.13,9.23],[23,9.99]],72)
  lat('steel',f,[[25,8],[26.91,8.74],[27.8,9.73],[27.73,10.47],[26.44,11.41],[24,12.3]],72)
  ridges('rubberButton',f,27.12,12.46,10.56,97,.39)
  lat('aluminium',f,[[26.6,21.64],[27.81,22.41],[28,23.53],[27.65,24.66],[26.49,25.51],[25.63,25.54],[24.94,24.73],[24.61,23.68]],80)
  lat('piano',f,[[25.21,23],[25.2,25.04],[24.84,25.65],[24.1,25.79],[21.6,25.82],[20.1,25.29],[19.2,24.33],[0,24.33]],80)
  disc('key',f,0,0,20.2,25.77,1.48,.56,76)
  border('bead',f,K.circ(20.39,74),25.49,.14)
  for(const [x,y,s] of [[0,22.61,'up'],[-22.61,0,'left'],[22.61,0,'right'],[0,-22.61,'down']])mark(f,x,y,25.94,6.37,5.3,'@'+s,chrome)
}
function lid(){
  const f=frame([369,628.78,-8.6],u,v)
  const poly=rpoly([[-78,-50,8],[74.4,-50,8],[82,45,8],[-83,45,8]],8)
  skin('well',f,poly,-22,1.25,1.07)
  border('satinDark',f,poly,1.36,.95,10)
  for(let i=0;i<14;i++){
    const y=-43.15+i*6.46
    box('column',f,0,y,145.6+i*.74,6.23,1.3,.94,2.14,.6)
  }
  box('crease',f,0,-34,55,13,4.46,1.53,2.83,.7)
  box('steel',f,0,-37.84,57.62,6.26,2.48,2,6.14,1.25)
  box('satinDark',f,0,-38.3,51.5,2.17,.64,6.1,6.21,.08)
}
function pedals(){
  // Narrow clutch and brake pads share a curved face, with their
  // original separate levers. The longer pedal pivots at floor level.
  for(const center of [-482,-387]){
    const f=facing([712.3,457,center],.287)
    box('key',f,0,0,58,72.7,8,-14.3,1.25,2.68,7)
    box('rubber',f,0,0,61.2,73.8,8.9,-7,3,2.82,6)
    for(let j=-3;j<=3;j++){
      const y=j*9,h=6.8,w=52-.72*j*j
      for(const s of [-1,1]){
        const q=transform(f,s*(w*.25+1.05),y,0,s*.087)
        box('rubberButton',q,0,0,w*.5-1.16,h,1.43,2.31,6.17-.17*j*j,1.08,3)
      }
    }
  }
  const f=facing([696,431,-245],.525)
  box('crease',f,0,0,54,189,5.38,-14,.96,1.96)
  box('control',f,0,0,53.61,180,5.36,.79,3.63,1.64)
  for(let i=-3;i<=3;i++)box('rubber',f,i*6.5,1,4.55,171-2*i*i,2.23,2.97,5.26,.97)
  box('key',f,0,-95,58,15,4,-47,1,2.7)
  const rest=facing([662,404,-605],.772)
  box('key',rest,0,0,95,228,14,-61,4.51,3.16)
  box('aluminium',rest,0,0,86.3,213,11.8,3.45,6.32,1.88)
  box('rubber',rest,0,-11,75.6,176,8.68,5.94,7.72,.97)
  for(let j=-4;j<=4;j++)box('rubberButton',rest,j*7.54,-11,5.27,161-j*j*.72,2.51,7.54,9.04,.95,3)
  box('crease',rest,0,89.5,42,14,1.69,6.24,6.72,.26)
  mark(rest,.85,89,6.82,30.6,12.24,'@M')
}
function handbrake(){
  const f=frame([-5,536,-54],[0,0,1],[1,0,0])
  box('crease',f,0,-6,63.45,205,14,-29,-1,4.3,7)
  const q=facing([-21,591.26,-53.3],.129,PI)
  const point=(a,t)=>{
    const w=30.67*(1-t)+16.54*t
    const length=76*(1-t)+17*t
    const fold=(2.42*sin(5*a+t*1.81)+2.2*cos(3*a-t*3.1)+1.63*cos(9*a+t*6.3))*sin(PI*t)
    return f.at(cos(a)*(w+fold),-19+sin(a)*length+8.27*t,(-10+63*t)+(1.18*fold+3.61*sin(a*2-.5))*sin(PI*t))
  }
  emit('gaiter',sheet(79,26,(u,v)=>point(TAU*u,v),{cu:true}))
  lat('gaiter',q,[[11,-63],[15,-50],[19,-27],[21,-6],[19,6],[16.3,12],[14,13]],50)
  lat('satinDark',q,[[14,6],[18.83,7],[19.44,9],[19.6,12.16],[18.41,13.89],[16,14.48]],54)
  lat('rim',q,[[14.7,12.59],[18.79,13.87],[20.03,16.03],[20.43,23.52],[19.61,34.2],[17.97,56.17],[17.39,84.22],[18.14,99.16],[18.07,113.64],[17.79,118.91],[16.11,121.02],[12.54,122.38],[10.09,121.89],[8.76,119.73],[0,119.73]],65)
  lat('steel',q,[[7.02,116],[7.71,120.2],[7.56,126.97],[6.87,128.14],[5.91,128.51],[0,128.85]],41)
  for(const s of [-1,1]){
    const line=[[15,20.03],[24,20.43],[34,19.61],[56,17.97],[84,17.39],[99,18.14],[114,18.07],[119,17.68]].map(([a,b])=>q.at(s*2.66,b-.06,a))
    emit('threadDark',stitch(line,line.map(()=>q.v),{w:.31,h:.28,len:3,gap:1.08,lift:.13}))
  }
}
export function console(){
  handbrake()
  shiftPlate()
  controller()
  lid()
  pedals()
}
