// Bring the supplied manual Studio cabin into close focus. Small fixtures
// use millimetres in the Studio frame (X right, -Z forward).
import * as T from 'three'
import { manualConsole } from './manual.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, batch, cylinder, decal, paint, ring, V } from './studio/finishes'

const colors = ['#66cdff', '#3150ac', '#fc343a']
function label(c, text, x, y, size, color = '#eff4ff', weight = 550) {
  c.font = weight + ' ' + size + 'px Arial, sans-serif'
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
function bar(c, points, color, width, fill = false) {
  c.beginPath()
  for (const [i, p] of points.entries()) i ? c.lineTo(...p) : c.moveTo(...p)
  if (fill) { c.fillStyle = color; c.fill() }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke() }
}
const ink = '#e2edf9'
function circle(c, x, y, r, color, w, start = 0, finish = 2 * Math.PI) {
  c.beginPath(); c.arc(x, y, r, start, finish)
  c.strokeStyle = color; c.lineWidth = w; c.stroke()
}

// The stock atlas leaves the instrument values blank. Replace just that
// display on its own UVs, following the same shape as the molded binnacle.
// Speed follows the road. The tach and gear are illustrative only.
function display(c, mph) {
  const gear = mph ? 1 + [18, 37, 58, 80, 105].filter(s => mph >= s).length : 0
  const rpm = mph ? Math.max(.9, mph * [0, .216, .133, .091, .068, .056, .047][gear]) : .78
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  const glow = c.createRadialGradient(740, 480, 110, 740, 480, 960)
  glow.addColorStop(0, '#050812'); glow.addColorStop(.52, '#09111c'); glow.addColorStop(1, '#010204')
  c.fillStyle = glow; c.fillRect(0, 0, 1536, 640)
  for (const side of [-1, 1]) {
    function pos(n, extra = 0) {
      return [768 + side * (300 + 50 * Math.cos((n - 4) * .4) + extra), 501 - 52.5 * n]
    }
    const path = (limit, offset) => Array.from({length: 65}, (_, i) => pos(i * limit / 64, offset))
    bar(c, path(8, 14), '#657a93', 3)
    bar(c, path(8, -5), '#213144', 28)
    bar(c, path(rpm, -5), '#f8fbff', 23)
    const hot = Array.from({length: 12}, (_, i) => pos(6.7 + 1.3 * i / 11, 5))
    bar(c, hot, '#fb2735', 16)
    for (let i = 0; i <= 40; i++) {
      const a = i / 5
      bar(c, [pos(a, 18), pos(a, i % 5 ? 11 : 0)], ink, i % 5 ? 1 : 3)
      if (i % 10 === 0) label(c, String(i/5), ...pos(a, -47), 35)
    }
    bar(c, [pos(rpm, 25), pos(rpm, -22)], '#ff382e', 7)
    const x = side > 0 ? 1418 : 118
    const start = side > 0 ? -.78 : 2.48
    circle(c, x - side * 68, 365, 104, '#536475', 5, start, start+1.35)
    circle(c, x - side * 68, 365, 104, ink, 8, start+.18, start+.83)
    bar(c, [[x+side*10,379], [x+side*51,381]], '#ff372f', 5)
    label(c, side > 0 ? '°F' : '½', x, 325, 25)
    label(c, side > 0 ? '210' : '0', x+side*4, 417, 24)
  }
  // Compass and the four drive settings flank the digital speed.
  circle(c, 281, 300, 89, '#516073', 2)
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, x = Math.cos(a), y = Math.sin(a)
    bar(c, [[281 + x*88, 300 + y*88], [281+x*82,300+y*82]], ink, i%3?1:3)
  }
  bar(c, [[281,229],[303,313],[281,296],[258,313]], '#f22436', 0, true)
  bar(c, [[281,372],[302,308],[281,294],[260,308]], '#8995a9', 0, true)
  label(c,'N',281,182,24)
  for (const [j, text] of ['EFFICIENT','COMFORT','COMFORT','COMFORT'].entries()) {
    const y = 205 + j * 58
    label(c, text, 1252, y, 25, ink, 400)
    bar(c, [[1150,y+22],[1345,y+22]],'#334356',4)
    bar(c, [[1150,y+22],[1214,y+22]],'#e91826',5)
    circle(c, 1162, y, 12, ink,2)
    bar(c, [[1156,y],[1168,y-j-4]],ink,3)
  }
  c.save();c.translate(0,50)
  for (const [i,color] of colors.entries()) {
    const x=699+i*16
    bar(c,[[x,133],[x+21,97],[x+34,97],[x+14,133]],color,0,true)
  }
  c.save();c.translate(800,119);c.transform(1,0,-.35,1,0,0);label(c,'M3',0,0,49,'#ffffff',900);c.restore();c.restore()
  label(c, gear || 'N',768,236,84,'#ffffff',600)
  bar(c,[[572,287],[964,287]],'#94adc6',2)
  label(c, String(mph),757,373,113,'#ffffff',650)
  label(c,'mph',892,396,30)
  label(c,'1/min × 1000',768,480,22,'#abbcd7',400)
  label(c,'RANGE   201 mi',258,560,29)
  label(c,'M MODE     ROAD',768,560,24)
  label(c,'+69 °F',1303,560,28)
  c.restore()
}
function instruments(parts) {
  const gauges = parts.find(p => p.style === 'T26')
  const media = parts.find(p => p.style === 'T39')
  const atlas = decal(1536,640,c=>display(c,0))
  if (gauges) {
    const {geo,mesh} = gauges
    const uv = geo.attributes.uv, p = new V()
    mesh.updateWorldMatrix(true,false)
    for(let i=0;i<uv.count;i++){
      p.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mesh.matrixWorld)
      uv.setXY(i, (p.x+.522)/.284, (p.y-.870)/.113)
    }
    uv.needsUpdate=true
    const mat=gauges.stock
    mat.map=null; mat.color.set(0x0a0e15);mat.roughness=.31;mat.metalness=.04
    mat.emissive.set(0xffffff);mat.emissiveMap=atlas;mat.emissiveIntensity=1.08
    mat.vertexColors=false;mat.needsUpdate=true
  }
  if(media){
    const mat=media.stock
    mat.emissiveMap=mat.map;mat.emissive.set(0xffffff);mat.emissiveIntensity=.42
    mat.color.multiplyScalar(.35);mat.roughness=.39;mat.needsUpdate=true
    if(mat.map)mat.map.anisotropy=8
  }
  let last=0
  return speed=>{
    const mph=Math.round((speed||0)/.44704)
    if(mph===last)return
    last=mph;display(atlas.image.getContext('2d'),mph);atlas.needsUpdate=true
  }
}


// One atlas for the raised matte switches, the backlit legends, the etched
// metal dials and the red start key. No photographs are used as overlays.
function controls(car) {
  const g=new T.Group()
  g.name='Manual controls';g.scale.setScalar(.001);car.add(g)
  const cap=paint(0x16191d,.51,.08)
  const piano=paint(0x101317,.21,.23), steel=paint(0xc2c8cf,.29,.88), steelDark=paint(0x737780,.26,.82)
  const atlas=decal(2048,2048,()=>{})
  const c=atlas.image.getContext('2d')
  const legends=new T.MeshStandardMaterial({color:0x404450,map:atlas,emissiveMap:atlas,emissive:0xa7abaf,alphaTest:.19,roughness:.55})
  const face=new V(0,0,1)
  let used=0
  function legend(group,x,y,z,w,h,value,vertical=false,color=ink) {
    const i=used++,tx=i%8,ty=Math.floor(i/8)
    const quad=new T.PlaneGeometry(w,h),uv=quad.attributes.uv
    for(let j=0;j<4;j++)uv.setXY(j,(tx+.04+uv.getX(j)*.92)/8,1-(ty+.96-uv.getY(j)*.92)/8)
    const o=add(group,quad,legends,x,y,z)
    if(!vertical)o.rotation.x=-Math.PI/2
    c.save();c.translate(tx*256+128,ty*256+128);c.scale(236/w,236/h)
    if(typeof value==='function')value(c)
    else label(c,value,0,0,Math.min(h*.82,w*1.61/value.length),color,570)
    c.restore()
  }
  function block(group,m,x,y,z,w,h,d,r=.65) {
    return add(group,new RoundedBoxGeometry(w,h,d,1,Math.min(w*.48,h*.48,d*.48,r)),m,x,y,z)
  }
  function assemble(group){
    batch(group)
    for(const m of group.children.slice()){
      m.updateMatrix();group.updateMatrix()
      m.geometry.applyMatrix4(m.matrix).applyMatrix4(group.matrix)
      m.position.set(0,0,0);m.quaternion.identity()
      g.add(m)
    }
  }
  assemble(manualConsole({block,legend,bar,circle,label}))
  const panel=new T.Group()
  panel.position.set(0,732,-432.3);panel.rotation.y=-.123
  // Radio and media keys sit in the lower piano-black strip.
  for(let i=0;i<8;i++){
    const x=-72+21.9*i
    block(panel,piano,x,0,-.1,21.45,18.2,4)
    legend(panel,x,0,2.06,8.9,7,String(i+1),true)
  }
  for(const x of [104,122]){
    block(panel,piano,x,0,-.35,17.35,18,4)
    legend(panel,x,0,1.8,10,6.4,x===104?'|◀':'▶|',true)
  }
  cylinder(panel,12.3,6,steelDark,new V(-104,0,6),face)
  cylinder(panel,11.1,4,cap,new V(-104,0,10.6),face)
  ring(panel,11.8,.68,steel,new V(-104,0,11.6),face)
  legend(panel,-104,.5,12.8,18,17,c=>{
    label(c,'VOL',0,-3.1,4.1)
    circle(c,0,3,2.9,ink,.73,-1.11,4.23)
    bar(c,[[0,-1.1],[0,2.6]],ink,.84)
  },true)
  assemble(panel)
  const climate=new T.Group()
  climate.position.set(0,794,-457);climate.rotation.order='YXZ';climate.rotation.y=-.128;climate.rotation.x=-.6
  for(const [x,k] of [[-82,'AUTO'],[-104,'MAX'],[80,'A/C'],[103,'SYNC']]){
    block(climate,cap,x,.6,.1,20,18,3.2,1)
    legend(climate,x,.6,1.81,15,6,k,true)
  }
  assemble(climate)
  const lights=new T.Group()
  lights.position.set(2,844,-485);lights.rotation.y=-.122
  block(lights,piano,0,0,.5,51,23,6.5)
  legend(lights,0,0,3.86,18,16,c=>{
    bar(c,[[0,-6],[6.73,5.62],[-6.73,5.62],[0,-6]],'#ff3523',1.4)
    bar(c,[[0,-2],[2.7,3],[-2.7,3]],'#ff3523',0,true)
  },true)
  assemble(lights)
  batch(g);atlas.needsUpdate=true
  return g
}

export function cockpit(car,pieces) {
  const update=instruments(pieces)
  const keys=controls(car)
  return {keys,update}
}
