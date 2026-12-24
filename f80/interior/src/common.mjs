// New F80 cabin surfaces. The source body axes are +X forward, +Y up, +Z right.
// The model is authored in millimeters and converted once by the packer.
import * as K from '../../../e46/cabin/src/kit.mjs'
import {createRequire} from 'node:module'
const sharp=createRequire(new URL('../../../e46/s54-engine/package.json',import.meta.url))('sharp')
const {sin,cos,PI,crs,frame,nrm,add,sub,mul,rrect,raise,flat,rod,lathe,rad,facing}=K
export {K}
export const TAU=2*PI
export const bodies=new Map()
export function emit(key,...meshes){
  if(!bodies.has(key))bodies.set(key,[])
  for(const m of meshes.flat(8)){
    if(!m?.i?.length)continue
    if(!m.n||m.n.length!==m.p.length||m.p.some(x=>!Number.isFinite(x))||m.n.some(x=>!Number.isFinite(x)))throw Error('Bad mesh '+key)
    bodies.get(key).push(m)
  }
}
export const F=(f,x=0,y=0,z=0)=>frame(f.at(x,y,z),f.u,f.v,f.w)
export const transform=(f,x=0,y=0,z=0,a=0)=>{
  const c=cos(a),s=sin(a)
  return frame(f.at(x,y,z),add(mul(f.u,c),mul(f.v,s)),add(mul(f.u,-s),mul(f.v,c)),f.w)
}
export const along=(o,n,hint=[0,1,0])=>{
  const w=nrm(n),u=nrm(crs(hint,w))
  return frame(o,u,crs(w,u),w)
}
export function skin(mat,f,poly,base,top,round=.55,opts={}){
  const r=Math.min(round,(top-base)*.94)
  const g=raise(poly,[[0,base],[0,top-r],[-r*.21,top-.34*r],[-r*.61,top-.078*r],[-r,top]],f,{deg:52,...opts})
  emit(mat,g)
}
export function box(mat,f,x,y,w,h,r,base,top,soft=.44,steps=4){
  const poly=rrect(w,h,Math.min(r,w*.491,h*.491),steps,x,y)
  skin(mat,f,poly,base,top,soft)
}
export function border(mat,f,poly,z,r=.48,n=7){
  emit(mat,rod(poly.map(p=>f.at(p[0],p[1],z)),r,{closed:true,n,up:f.w}))
}
export function lat(mat,f,profile,n=52,o={}){
  emit(mat,lathe(profile,f,n,{deg:42,...o}))
}
export function disc(mat,f,x,y,r,z,depth=1,round=.42,res=52){
  const b=Math.min(round,depth*.98,r*.8)
  lat(mat,F(f,x,y),[[r,z-depth],[r,z-b],[r-.29*b,z-.29*b],[r-b,z],[0,z]],res)
}
export function seam(mat,f,points,z,w=.47,l=3.25,g=1.24,d=0){
  const line=points.map(([x,y,h=z])=>f.at(x,y,h))
  emit(mat,K.stitch(line,line.map(()=>f.w),{len:l,gap:g,w,h:w*.7,lift:.095,tilt:d}))
}
export function ridges(mat,f,r,h,z,count,amp=.32){
  emit(mat,K.sheet(count*4,3,(u,v)=>{
    const a=TAU*u,d=r+amp*cos(a*count)-.23*Math.pow(2*v-1,4)
    return f.at(cos(a)*d,sin(a)*d,z+h*v)
  },{cu:true}))
}
export const ink='#e3e6e8',chrome='#b7bcc1'
const paths={
  sound:'M-34 -7H-20L0 -23V23L-20 7H-34ZM11 -11Q22 0 11 11M20 -19Q37 0 20 19',
  voice:'M-23 22L-18 12L-25 4L-20 -6Q-27 -27 -5 -26Q14 -23 4 -7L-3 0L3 8L-2 22M10 -7Q22 0 10 7M19 -14Q36 0 19 14M28 -22Q49 0 28 22',
  phone:'M-21 13C-12 -17 12 -17 21 13L32 9L30 -4Q0 -24 -30 -4L-32 9Z',
  cruise:'M-25 14A25 25 0 1 1 25 14M0 6L17 -16M-19 -9L-14 -6M-3 -20L-2 -15M-9 6H9',
  horn:'M-24 -8H-10L16 -19V19L-10 8H-24ZM24 -10L34 -17M24 0H36M24 10L34 17',
  triangle:'M0 -25L-29 21H29ZM0 -9L-10 9H10Z',
  lock:'M-14 -2V-10A14 14 0 0 1 14 -10V-2M-22 -2H22V23H-22ZM0 7V15',
  air:'M-30 -9H8L0 -17M0 -1L8 -9M-30 13H28L20 5M20 21L28 13',
  seat:'M-30 -22L-16 17H24M-11 -22Q-15 -15 -10 -10T-8 4M3 -22Q-1 -15 4 -10T6 4M17 -22Q13 -15 18 -10T20 4',
  fan:'M2 -4Q9 -36 23 -26Q36 -13 4 -2Q36 9 26 23Q13 36 2 4Q-9 36 -23 26Q-36 13 -4 2Q-36 -9 -26 -23Q-13 -36 -2 -4Z',
  climate:'M-19 8A5 5 0 1 1 -19 7M-13 0L-5 -16M-10 -6H9L17 16M-12 -20L-24 -4H-33M14 -8H28M23 -13L29 -8L23 -3M19 5L28 16M20 16H28V8',
  recirc:'M-30 19V-1L-11 -17H12L24 -4L30 -2V19H-30ZM-12 12H9Q21 2 6 0H-13L-6 -6M-6 6L-13 0',
  power:'M-13 -14A19 19 0 1 0 13 -14M0 -24V-3',
  rearHeat:'M-34 -22H34V22H-34ZM-15 15Q-20 8 -15 -3V-12M0 15Q-5 8 0 -3V-12M15 15Q10 8 15 -3V-12M-19 -7L-15 -12L-11 -7M-4 -7L0 -12L4 -7M11 -7L15 -12L19 -7',
  defrost:'M-24 22L-35 -15Q0 -34 35 -15L24 22ZM-14 15V-6M0 15V-10M14 15V-6M-18 1L-14 -6L-10 1M-4 -3L0 -10L4 -3M10 1L14 -6L18 1',
  parking:'M-30 22V-23H-17Q-2 -23 -2 -10T-17 2H-30M4 0H12M14 -15Q25 0 14 15M23 -23Q40 0 23 23',
  suspension:'M0 -25V-16M0 16V25M-14 -17L14 -10L-14 -4L14 4L-14 11L14 18',
  steer:'M-23 0A23 23 0 1 0 23 0A23 23 0 1 0 -23 0M-21 -5H21M-13 -4L0 7L13 -4M0 6V21',
  sport:'M-27 -11H-9L-1 -20H20V-6H31V14H17L5 22H-16L-24 8H-31V-8',
  lamp:'M-6 -19V19Q26 19 26 0Q26 -19 -6 -19ZM-15 -12L-36 -8M-15 0L-36 4M-15 12L-36 16',
  lampAuto:'M-35 -22H35M-24 22L-16 -12H16L24 22M-13 8H13',
  fog:'M-6 -19V19Q26 19 26 0Q26 -19 -6 -19ZM-15 -12H-36M-15 0H-36M-15 12H-36M-24 -23Q-35 -12 -24 0T-24 23',
  lockWindow:'M-25 17V-3L-11 -17H24V17ZM-25 22H24M-31 -23L30 23',
  mirror:'M-8 16L-22 9L-25 -8Q-8 -21 11 -15L18 -3L16 9L-8 16ZM20 7L27 14M-3 -19Q22 -29 27 -8L19 -12M27 -8L33 -16',
  window:'M-25 17V-3L-11 -17H24V17ZM-25 22H24',
  wheel:'M-23 -5H23L16 -19H-16ZM-25 -4V8H25V-4M-19 8L-27 14L-16 22M19 8L11 14L22 22',
  eject:'M-22 6L0 -17L22 6ZM-22 16H22',
  forward:'M-23 -14L0 0L-23 14ZM0 -14L23 0L0 14ZM25 -14V14',
  back:'M23 -14L0 0L23 14ZM0 -14L-23 0L0 14ZM-25 -14V14',
  music:'M-18 12V-14L20 -22V10M-18 -5L20 -13M-18 12A7 6 0 1 0 -18 13M20 10A7 6 0 1 0 20 11',
  cross:'M-20 0H20M0 -20V20',
  less:'M-20 0H20',
  left:'M10 -15L-10 0L10 15Z',right:'M-10 -15L10 0L-10 15Z',up:'M-15 10L0 -10L15 10Z',down:'M-15 -10L0 10L15 -10Z'
}
const tiles=[],byName=new Map(),size=2048,atlasHeight=4096
let x=8,y=8,line=0
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const text=(label,x,y,sz,color=ink,weight=600)=>`<text x="${x}" y="${y}" font-size="${sz}" fill="${color}" font-weight="${weight}" text-anchor="middle" font-family="Arial, sans-serif">${esc(label)}</text>`
const logo=`<g transform="skewX(-22)"><path fill="#58a4ea" d="M-50 -17H-39V17H-50Z"/><path fill="#153d87" d="M-36 -17H-25V17H-36Z"/><path fill="#e63143" d="M-22 -17H-11V17H-22Z"/><path fill="#f4f7fc" d="M-8 -17H7L15 4L25 -17H41V17H30V-3L20 17H9L2 -3V17H-8Z"/></g>`
function artwork(k,color,width,height){
  if(k==='@M')return logo
  if(k==='@6mt')return `<path d="M-37 -32V-12H37M-13 -32V7M12 -32V7M37 -32V7" stroke="#f6f6fa" stroke-width="2.4" fill="none" stroke-linecap="round"/>${['R','1','3','5','2','4','6'].map((t,i)=>text(t,[-37,-13,12,37,-13,12,37][i],i<4?-36:23,16)).join('')}<g transform="translate(1,42) scale(.52)">${logo}</g>`
  if(k.startsWith('@'))return `<path stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" d="${paths[k.substring(1)]||''}"/>`
  const h=height/width*100,sz=Math.min(.98*h,151/Math.max(.9,k.length))
  return text(k,0,.35*sz,sz,color,600)
}
export function tile(k,w,h,color=ink){
  const name=[k,Math.round(w/h*100),color].join('-')
  if(byName.has(name))return byName.get(name)
  const W=k==='@6mt'?384:k==='@M'?196:Math.max(84,Math.min(268,Math.round(w*17)))
  const H=Math.round(Math.max(44,W*h/w))
  if(x+W+10>size){x=8;y+=line+10;line=0}
  if(y+H+10>atlasHeight)throw Error('Legend atlas full at '+k)
  tiles.push(`<g transform="translate(${x+W/2} ${y+H/2}) scale(${W/100})">${artwork(k,color,w,h)}</g>`)
  const cell={x,y,w:W,h:H},map=(a,b)=>[(cell.x+(.5+a)*cell.w)/size,(cell.y+(.5-b)*cell.h)/atlasHeight]
  byName.set(name,map)
  x+=W+12;line=Math.max(line,H)
  return map
}
export function mark(f,x,y,z,w,h,k,color=ink,m='letters'){
  const uv=tile(String(k),w,h,color)
  emit(m,flat([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],f,z,(a,b)=>uv((a-x)/w,(b-y)/h)))
}
export async function atlas(file){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${atlasHeight}">${tiles.join('')}</svg>`
  await sharp(Buffer.from(svg)).webp({lossless:true}).toFile(file)
  console.log(tiles.length,'legends, used height',y+line)
}
