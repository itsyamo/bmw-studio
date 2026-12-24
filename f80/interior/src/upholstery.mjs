// Project the piping and short stitches onto the actual supplied surface.
// Query during authoring. Nothing here runs when loading the finished car.
import {readFileSync} from 'node:fs'
import {K,emit,lat,disc,border,F,box,mark,skin,transform} from './common.mjs'
const {nrm,sub,mul,add,crs,rod,stitch,facing,rrect,rpoly}=K
const {abs,sin,cos,PI,hypot,max,min}=Math
const source=JSON.parse(readFileSync(new URL('../../cabin.json',import.meta.url),'utf8'))
const b=Buffer.from(source.bin,'base64')
function part(name){
  const o=source.parts.find(o=>o.m===name)
  const p=Array.from({length:o.nv},(_,i)=>o.lo.map((l,j)=>(l+b.readUInt16LE(o.off+6*i+2*j)*o.sc[j]/65535)*1000))
  const base=o.off+((o.nv*6+3)&~3)+o.nv*(o.uv?12:4)
  return Array.from({length:o.ni/3},(_,i)=>[0,1,2].map(j=>p[b.readUIntLE(base+(i*3+j)*o.w,o.w)]))
}
function projector(faces,axis,sign,skip=()=>false){
  const a=axis===0?1:0,b=3-a-axis,list=[]
  for(const [p,q,r] of faces){
    if(skip(p,q,r))continue
    const u=sub(q,p),v=sub(r,p),d=u[a]*v[b]-v[a]*u[b]
    if(abs(d)<1e-6)continue
    const n=nrm(crs(u,v))
    list.push([p,u,v,1/d,min(p[a],q[a],r[a]),max(p[a],q[a],r[a]),min(p[b],q[b],r[b]),max(p[b],q[b],r[b]),n[axis]*sign<0?mul(n,-1):n])
  }
  return (x,y)=>{
    let best=-1e5,hit
    for(const [p,u,v,inv,x0,x1,y0,y1,n] of list){
      if(x<x0||x>x1||y<y0||y>y1)continue
      const dx=x-p[a],dy=y-p[b],s=(dx*v[b]-dy*v[a])*inv,t=(dy*u[a]-dx*u[b])*inv
      if(s<-.0001||t<-.0001||s+t>1.0001)continue
      const h=p[axis]+s*u[axis]+t*v[axis]
      if(sign*h>best){
        best=sign*h
        hit={p:add(add(p,mul(u,s)),mul(v,t)),n}
      }
    }
    return hit
  }
}
const seat=part('seat')
const upper=projector(seat,0,1,p=>p[0]>-115)
const pad=projector(seat,1,1,p=>p[1]>538)
const head=projector(part('black'),1,1,p=>p[1]<861||p[0]<400)
const thread=(points,normals,w=.395)=>{
  emit('suture',stitch(points,normals,{len:3.26,gap:1.25,w,h:w*.78,lift:.095,tilt:.028}))
}
function outline(proj,coords,move,flip,c,dark=true,visible=true){
  const P=[],N=[]
  function finish(){
    if(P.length>1){
      if(dark)emit('piping',rod(P.map((p,i)=>add(p,mul(N[i],-.46))),.93,{n:6}))
      if(visible)thread(P.map((p,i)=>add(p,mul(N[i],.35))),N,.43)
    }
    P.length=N.length=0
  }
  for(let j=1;j<coords.length;j++){
    const [x,y]=coords[j-1],[a,b]=coords[j]
    const len=max(1,Math.ceil(hypot(a-x,b-y)/3.2))
    for(let i=j===1?0:1;i<=len;i++){
      const sample=proj(x+(a-x)*i/len,y+(b-y)*i/len)
      if(!sample){finish();continue}
      const n=sample.n.slice(),p=sample.p.slice()
      n[2]*=flip;p[2]=p[2]*flip+move
      if(P.length&&hypot(...sub(P.at(-1),p))>8.3)finish()
      if(!P.length||hypot(...sub(P.at(-1),p))>.26){P.push(p);N.push(n)}
    }
  }
  finish()
}
function seatPiping(){
  for(const side of [-1,1]){
    const badge=facing([-400.69,956.2,side*372],.218,PI)
    box('crease',badge,0,0,74.51,24.21,8.21,-5,1.69,1.48,7)
    box('steel',badge,0,0,71.84,22.12,7.52,1.42,3.27,1.57,7)
    box('piano',badge,0,0,68.53,20.02,7.21,2.87,3.63,.58,7)
    mark(badge,-3.6,0,3.87,34.42,13.48,'@M')
    mark(transform(badge,16.22,-.33,3.86,-.11),0,0,0,10.53,14.11,'3')
    for(const s of [-1,1]){
      const edge=(sample,P,inset=3.2)=>{
        for(const j of [0,1])outline(sample,P.map(([x,y])=>[x,(y-j*inset)*s]),372*side,-side,null,!j,!!j)
      }
      edge(upper,[[511,105],[650,93],[732,83],[801,78],[850,108],[906,128],[963,126],[993,113],[1008,91],[1019,50],[1021,0]])
      edge(upper,[[1054,90],[1088,98],[1140,99],[1194,96],[1219,83],[1236,61],[1241,36],[1242,0]],3.61)
      edge(pad,[[-130,115],[-60,125],[65,141],[168,150],[209,151],[247,145],[277,147]])
      edge(pad,[[-162,202],[-12,214],[108,220],[177,217],[238,210],[271,201]])
    }
    for(const x of [109,113])outline(pad,[[-0+x,-143],[x,0],[x,143]],372*side,-side,null,x===109,x===113)
    // Release buttons sit at the inboard rear corners of the cushions.
    const base=facing([-168,486,110*side],PI/2+.174)
    box('crease',base,0,0,42,51,8,-116,2.86,3.32)
    box('control',base,0,0,43,54,7,-46,5.7,3.41)
    box('beltLatch',base,0,10,35,22.6,4.49,3,7.8,2.01)
    box('well',base,0,-8,28,5.9,2.11,5.51,5.91,.24)
  }
}
function dashTop(){
  const latch=facing([447.41,778.9,346],-.448,-.081)
  const edge=rpoly([[-44,-20,8],[47,-20,10],[43,11,6],[-42,11,6]],6)
  skin('steel',latch,edge,-11,1.86,1.3)
  emit('crease',K.raise(edge,[[-1.6,.45],[-2.04,2.36],[-2.79,2.78]],latch))
  box('key',latch,-2,-2.28,76.87,20.69,3.23,2.31,4.39,1.02)
  disc('satinDark',latch,-23,-2.69,7.13,5.92,2.48,.88,38)
  disc('key',latch,-23,-2.69,5.08,6.27,1.37,.57,38)
  box('aluminium',latch,-23,-2.69,6.74,1.1,.54,5.53,6.58,.29)
  const path=[[436,811,232],[435,803,243],[439,791,292],[441,790,347],[446,794,426],[450,797,490],[461,793,594],[477,780,672]]
  emit('crease',rod(path,.85,{n:6}))
  thread(path.map(q=>add(q,[-.74,4.11,0])),path.map(()=>[-1,0,0]))
  // A second pair wraps the armrest padding.
  const arm=projector(part('leather'),1,1,p=>p[1]<635||p[1]>690||p[0]<-362||p[0]>-68)
  for(const side of [-1,1])for(const offset of [0,4.3]){
    const line=[[-319,73],[-300,76],[-144,76],[-119,74],[-103,70],[-95,62],[-89,54],[-85,40],[-85,12],[-85,0]]
    outline(arm,line.map(([x,z])=>[x-offset,(z-offset)*side-10]),0,1,null,!offset,true)
  }
  for(const off of [0,4.07]){
    const q=[[534,155],[519,210],[508,293],[509,360],[514,400],[525,443],[539,485],[550,580],[553,642]]
    outline(head,q.map(([x,z])=>[x+off,z]),0,1,null,off===0,true)
    const left=[[525,-499],[521,-537],[514,-590],[515,-652]]
    outline(head,left.map(([x,z])=>[x+off,z]),0,1,null,off===0,true)
  }
}
export function upholstery(){
  seatPiping()
  dashTop()
}
