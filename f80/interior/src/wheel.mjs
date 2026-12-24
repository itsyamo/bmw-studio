import {K,TAU,F,along,transform,emit,lat,disc,border,skin,box,mark,ink,chrome} from './common.mjs'
const {sin,cos,exp,PI,abs,max,min,rad,rod,facing,rrect,rpoly,curve,sheet,nrm,sub,crs,add,mul}=K
export const hub=facing([300,893,-362],rad(24))
const G=(x,r)=>Math.exp(-((x/r)**2))
const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
const seams=[rad(43),rad(137),rad(261),rad(279)]
const rimPoint=(a,t,out=0)=>{
  // Flatten the driver's thumb rests and swell the inner edge above them.
  const lobe=(deg,w)=>G(diff(a,rad(deg)),w)
  const thumb=lobe(25,.111)+lobe(155,.111)
  const shoulder=lobe(9,.12)+lobe(171,.12)
  const swell=2.15*(lobe(21,.36)+lobe(159,.36))
  const cross=seams.reduce((v,x)=>v+G(diff(a,x),.0068),0)
  const groove=G(diff(t,PI),.062)*.69+cross*.83
  const inside=Math.max(-cos(t),0),bulge=10.3*thumb-3.0*shoulder
  const r=169.8+cos(t)*(17.85+.87*swell+inside*bulge+out-groove)
  const z=sin(t)*(18.65+swell-.69*thumb+out-groove)+1.76*thumb-1.79*shoulder
  return hub.at(cos(a)*r,sin(a)*r,z)
}
function rim(){
  emit('rim',sheet(388,42,(u,v)=>rimPoint(u*TAU,v*TAU),{cu:true,cv:true}))
  for(const a of seams){
    const P=Array.from({length:60},(_,i)=>rimPoint(a,i*TAU/60,.33))
    emit('crease',rod(P,.51,{n:7,closed:true,up:hub.w}))
    for(const s of [-1,1]){
      const outer=P.map((p,i)=>rimPoint(a+s*.0069,i*TAU/60,.19))
      emit('rim',rod(outer,.27,{n:5,closed:true,up:hub.w}))
    }
  }
  // Two leather lips and alternating diagonal passes of waxed M thread.
  for(const [start,end] of [[8,172],[189,260],[280,351]]){
    const span=rad(end-start),n=Math.round(span*151/4.85)
    const p=(i,v,h=.48)=>rimPoint(rad(start)+span*i/n,PI+v*.134,h)
    for(const s of [-1,1]){
      emit('rim',rod(Array.from({length:n+1},(_,i)=>p(i,s,.02)),.53,{n:6,up:hub.w}))
      for(let i=0;i<n;i++){
        const mat=s===1?'stC':'stA'
        emit(mat,rod([p(i+.03,s),p(i+.29,s,.66),p(i+.84,s,.64),p(i+.99,s,.35)],.34,{n:5,cap:false,up:hub.w}))
      }
    }
    for(let i=0;i<n;i++){
      const sign=i%2?1:-1
      emit(i%2?'stB':'stA',rod([p(i+.13,sign,.48),p(i+.31,sign*.4,.66),p(i+.57,-sign*.46,.66),p(i+.79,-sign,.48)],.31,{n:5,cap:false,up:hub.w}))
    }
  }
}
function centre(){
  const f=F(hub,0,-2)
  // The factory airbag is circular with a shallow, recessed medallion.
  lat('column',f,[[0,-85],[54,-85],[61,-66],[71,-43],[80,-36],[81,-21],[78,9],[76,16],[73,17],[0,16]],92)
  lat('crease',f,[[76,1],[76,23],[74,25.7],[70,27],[69,26],[66,23],[0,21]],108)
  lat('airbag',f,[[68,13],[71,20],[71.25,24],[70.6,28.4],[69.5,31.3],[67.2,33.4],[63,35.85],[56,38.7],
    [44,41.6],[34,43.4],[26,44.1],[24.45,44.05],[23.45,43.6],[22.9,42.5],[22.7,40.7],[19,40.4],[0,40.3]],128)
  lat('crease',f,[[24.4,42.7],[24.1,43.32],[23.5,43.5],[22.6,43.2],[22.32,42],[18,42]],96)
  lat('chromeEdge',f,[[22.44,41.8],[22.42,43.48],[22.21,43.9],[21.88,44.1],[21.1,44.1],[20.93,43.9]],112)
  lat('roundel',f,[[21.2,43.75],[20.95,44.03],[19.7,44.25],[16,44.58],[12,44.84],[8,45.03],[4,45.11],[0,45.13]],96,
    {uv:(x,y)=>[.5+x/42.36,.5+y/42.36]})
  for(const s of [-1,1]){
    // Molded horn symbols follow the convex cover instead of casting
    // rectangular shadows from suspended labels.
    const horn=path=>emit('engrave',rod(path.map(([u,v])=>{
      const x=(45.5+u)*s,y=4+v
      return f.at(x,y,41.69-.204*(Math.hypot(x,y)-44))
    }),.26,{n:6,up:f.w}))
    horn([[-3,.8],[-1.8,.8],[2.6,2.05],[2.6,-2.05],[-1.8,-.8],[-3,-.8],[-3,.8]])
    for(const dy of [-1.42,0,1.42])horn([[3.34,dy],[4.8,dy*1.52]])
  }
  // Small debossed AIRBAG legend follows the pad's changing tangent.
  const lower=K.frame(f.at(0,-51,39.96),f.u,nrm(add(f.v,mul(f.w,.29))))
  mark(lower,0,0,.46,24,4.7,'AIRBAG','#454649','emboss')
  // Ribbed lower spoke, with a silver tuning-fork insert and black center.
  const base=rpoly([[-55,-41,7],[-34,-76,10],[-27,-163,8],[-24,-176,5],[24,-176,5],[27,-163,8],[34,-76,10],[55,-41,7]],4,5)
  skin('rim',f,base,-24,10,5.5,{base:true})
  const spine=rpoly([[-33,-64,9],[-18,-87,9],[-11,-156,5],[11,-156,5],[18,-87,9],[33,-64,9]],5,5)
  skin('key',f,spine,9.2,15.6,1.7)
  // Satin aluminum wraps over the side of the airbag then converges at
  // the foot of the open lower spoke. A curved cross section catches the
  // window light differently from the flat inset that it encloses.
  const outside=curve([[73.8,28],[78,15],[78.2,-3],[74,-25],[61.5,-48],[43.5,-64],[25.8,-75],[19,-85],[16.4,-99],[13.8,-120],[11.7,-138],[10.3,-152]],5)
  const inside=curve([[70.7,27],[73.2,15],[73.9,-3],[69.8,-25],[57.3,-46],[39.4,-62],[21,-70],[10,-73.1],[6.0,-82],[5.1,-111],[4.1,-137],[3.5,-151]],5)
  const ring=[[0,-9],[0,-1],[.04,-.14],[.13,.17],[.52,.72],[.89,.46],[.97,.19],[1,-.55],[1,-8]]
  for(const s of [-1,1]){
    emit('aluminium',sheet(outside.length-1,ring.length-1,(u,v)=>{
      const k=Math.round(u*(outside.length-1)),[t,h]=ring[Math.round(v*(ring.length-1))]
      const [x,y]=outside[k].map((el,j)=>el*(1-t)+inside[k][j]*t)
      return f.at(s*x,y,h+25+1.67*sin(u*5)+1.8*t*sin(u*4))
    },{flip:s>0}))
  }
  box('aluminium',f,0,-150.8,20.7,5.3,1.52,15,23.46,.76)
  box('key',f,0,-113.3,9.79,69.6,2,11,22.14,.74)
  box('satinDark',f,0,-164.4,25.7,12.1,1.2,15.6,19.9,.55)
  box('piano',f,0,-164.4,24,10.9,1.1,19.7,20.2,.26)
  mark(f,0,-164.4,20.33,21.4,9.8,'@M')
}
function multifunction(side){
  const s=side,f=F(hub,0,-1.6)
  const points=(P,r=1.6)=>rpoly(P.map(([x,y,v])=>[s*x,y,v]),r,4)
  const carrier=points([[62,35,7],[138,15,6],[157,21,6],[169,7,6],[165,-20,8],[155,-31,6],[70,-35,7]],6)
  skin('rim',f,carrier,-22.6,14,5.5,{base:true})
  skin('key',f,points([[71,31],[136,13],[146,2],[137,-22],[70,-31]],5),9.8,19.6,1.6)
  skin('crease',f,points([[77,27],[127,12],[139,0],[129,-18],[77,-26]],4),18.9,20.25,1)
  function pad(P,material='control',top=22.15){
    skin(material,f,points(P,1.38),19.8,top,.67)
  }
  pad([[79,25.4],[102,18.4],[102,7.1],[79,8.4]])
  pad([[103.45,18.05],[127.5,11.5],[131.4,5.2],[103.45,7.05]])
  pad([[79,-9.6],[102,-9.2],[102,-21.45],[79,-24]])
  pad([[103.45,-9.12],[131.5,-7.48],[127,-17.38],[103.45,-21.3]])
  pad([[78.8,7.1],[131.9,3.76],[136.6,0],[132.6,-6.19],[78.8,-8.23]],'aluminium',22.3)
  const l=(x,y,w,h,txt,color=ink,mat='letters')=>mark(f,s*x,y,22.64,w,h,txt,color,mat)
  if(s<0){
    l(90.5,14,11.72,7.1,'M1');l(115.8,11.44,11,5.21,'SET')
    l(91.6,-16,11.72,7.1,'M2');l(115.52,-14.22,12,9.5,'@cruise')
    l(122,-1.26,11.5,5.4,'RES','#17181b','emboss')
  }else{
    l(90.3,14,15.5,5.24,'MODE');l(115,11.34,13,9.1,'@cross')
    l(90.3,-16.15,14.3,10.5,'@voice');l(116.55,-13.9,13.7,8,'@less')
    l(121,-1.15,15.6,8.9,'@phone','#16181b','emboss')
  }
  // Textured thumb roller, recessed within a fine metal surround.
  box('crease',f,s*95,-.8,23.8,13.7,3.7,21.58,22.85,.47)
  const roll=K.frame(f.at(s*95,-.8,19.05),f.v,f.w,f.u)
  lat('rubberButton',roll,[[0,-9.7],[5.54,-9.7],[6.85,-8.35],[7.1,-7.8],[7.1,7.8],[6.85,8.35],[5.54,9.7],[0,9.7]],44)
  for(let i=-4;i<=4;i++)box('control',f,s*95,i*1.48-.8,16.2,.61,.284,21.9,19.05+Math.sqrt(51.2-(i*1.48)**2)+.22,.24,2)
}
function stalks(){
  for(const s of [-1,1]){
    const base=hub.at(s*58,4,-86),p=hub.at(s*151,6,-75),end=hub.at(s*185,7,-72)
    emit('column',rod([base,hub.at(s*104,.62,-90),p,end],7,{n:13,up:hub.v}))
    const f=F(hub,153*s,6,-74)
    skin('control',f,rpoly([[-32,-12],[33,-12],[36,5],[22,12],[-21,12]],5,6),-15,10,3.9,{base:true})
    box('crease',f,s*26,0,1.2,20,.43,8.8,10.13,.2)
    mark(f,-s*9,0,10.2,17,14,s<0?'@lamp':'@defrost')
    mark(f,s*11,0,10.2,s<0?11.7:15,6,s<0?'BC':'AUTO')
  }
}
export function wheel(){
  rim();centre();multifunction(-1);multifunction(1);stalks()
}
