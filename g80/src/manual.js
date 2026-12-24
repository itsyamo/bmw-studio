// G80 six-speed. Dimensions here are local visual estimates in mm.
// +Z is toward the armrest. The stitched boot is one continuous loft from
// its rectangular retaining frame through the slack folds to the bound neck.
import * as T from 'three'
import { add, V, batch, paint, leather, decal, cylinder, ring, carbon } from './studio/finishes'

const TAU=2*Math.PI,up=new V(0,1,0)
const mix=(a,b,t)=>a+(b-a)*t
const sat=x=>Math.max(0,Math.min(1,x))
const step=(l,h,x)=>{const t=sat((x-l)/(h-l));return t*t*(3-2*t)}
const bell=(x,w)=>Math.exp(-Math.pow(x/w,2))
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))

// A C1 profile through measured / art-directed stations. Repeated end
// slopes are clamped at the rim so the retaining lips turn in smoothly.
function profile(rows,t) {
  const p=sat(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(p)),s=p-i
  const A=rows[Math.max(i-1,0)],B=rows[i],C=rows[i+1],D=rows[Math.min(i+2,rows.length-1)]
  return B.map((b,k)=>{
    const c=C[k]
    return b+.5*s*((c-A[k])+s*(2*A[k]-5*b+4*c-D[k]+s*(-A[k]+3*b-3*c+D[k])))
  })
}

// A single indexed surface with a continuous normal across the UV seam.
// Scalar vertex color is ambient occlusion, consumed in real.js.
function surface(group,fn,na,nt,material,uv=(u,v)=>[u,v]){
  const pos=[],coords=[],shade=[],ix=[],stride=na+1
  for(let j=0;j<=nt;j++)for(let i=0;i<=na;i++){
    const u=i/na,v=j/nt,p=fn(TAU*u,v),oc=p.oc??1
    pos.push(p.x,p.y,p.z);coords.push(...uv(u,v,p))
    shade.push(oc,oc,oc)
    if(i<na&&j<nt){
      const k=j*stride+i
      ix.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(ix);g.computeVertexNormals()
  const n=g.attributes.normal
  for(let j=0;j<=nt;j++){
    const k=j*stride
    const v=new V().fromBufferAttribute(n,k).add(new V().fromBufferAttribute(n,k+na)).normalize()
    n.setXYZ(k,v.x,v.y,v.z);n.setXYZ(k+na,v.x,v.y,v.z)
  }
  material.vertexColors=true
  return add(group,g,material)
}
function rectRadius(a,w,h,r) {
  const x=Math.max(.00001,Math.abs(Math.cos(a))),z=Math.max(.00001,Math.abs(Math.sin(a)))
  if(z*w<=(h-r)*x)return w/x
  if(x*h<=(w-r)*z)return h/z
  const proj=(w-r)*x+(h-r)*z,cross=(w-r)*z-(h-r)*x
  return proj+Math.sqrt(Math.max(0,r*r-cross*cross))
}

// Stations: half-width, half-length, corner radius, height, gathering,
// tension, X and Z of this ring. The leather turns over the retaining
// flange, sinks into the opening and comes back out around the lever.
const stations=[
  [56.55,56.9,9,-3,0,0,0,0],
  [56.35,56.8,9,1.2,0,0,0,0],
  [55.36,55.78,9.2,3.21,.04,.025,0,0],
  [53.53,54,9.9,3.82,.10,.045,0,0],
  [51.15,51.6,11,2.94,.25,.13,0,0],
  [47,47.2,13,1.3,.53,.39,.12,-.45],
  [41.3,41.6,15.9,-.23,.83,.74,.57,-.71],
  [36,35.8,17.8,.38,1,1,.87,-.58],
  [31.64,30.1,19.1,3.8,1,.97,.54,.51],
  [28.7,26.7,20.2,9.96,.93,.89,-.51,1.1],
  [25.17,23.66,20.5,17.2,.91,.76,-1.41,1.85],
  [22.22,21.9,19.2,23.25,.78,.61,-1.33,1.21],
  [20.02,19.63,18.1,29.4,.61,.49,.21,-.08],
  [18.46,18.02,17.8,34.3,.42,.34,1.02,-.7],
  [17.7,17.3,17,38.9,.32,.17,1.4,-.41],
  [17.31,16.94,16.8,43.15,.21,.091,1.1,-.15],
  [16.37,16.17,16.1,45.96,.12,.042,.53,.22],
  [16.85,16.75,16.6,47.57,.026,.02,.23,.14],
  [16.42,16.42,16.42,50.3,0,0,.15,0],
  [15.69,15.69,15.69,52.82,0,0,.15,0],
  [14.69,14.69,14.69,53.52,0,0,.15,0],
  [13.33,13.33,13.33,53.28,0,0,.15,0]
]
const hem=(t,s)=>-Math.PI/2+s*(.785+.141*step(.1,.63,t)-.112*step(.48,.9,t)+.018*Math.sin(t*19+s))
function fold(a,t) {
  const [w,h,r,y,loose,tension,x,z]=profile(stations,t)
  const rad=rectRadius(a,w,h,r)
  const foldAt=(angle,width)=>bell(delta(a,angle),width)
  // Each cut edge holds its shape, with different slumps on the two
  // sides. There is a long trailing fold on the passenger side.
  const l=hem(t,-1),q=hem(t,1)
  const corners=12.8*foldAt(l,.37)+11.8*foldAt(q,.4)
    +4.6*foldAt(.77-.36*t,.47)+8.3*foldAt(2.37+.4*t,.58)
  const trough=6.08*foldAt(l+.43,.34)+4.65*foldAt(1.03,.34)
  // The rear panel of leather flares sideways, turns under, then climbs to
  // the binding. Keep the diagonal tucked fold off center in neutral.
  const under=.544-.087*Math.sin(a+.94)-.046*Math.sin(a*2-1.47)
  const tuck=bell(t-under,.082)-.46*bell(t-under+.064,.037)
  const high=.713+.066*Math.sin(a-.88)-.034*Math.cos(2*a)
  const cuff=bell(t-high,.038)-.58*bell(t-high+.033,.026)
  const gather=(2.04+1.58*foldAt(1.67,1.1))*tuck+cuff*1.85*foldAt(1.29,2.2)
  const wrinkle=.16*Math.sin(8*a+t*13+.31)*loose
  const drape=bell(t-.37,.224)
  const ridge=4.29*foldAt(1.78-1.27*(t-.45),.39)-3.8*foldAt(2.19-1.16*(t-.45),.24)
    +4.43*foldAt(-.221-.57*t,.32)-3.17*foldAt(-.79-.54*t,.23)
    +4.14*foldAt(2.68+.27*t,.4)-2.89*foldAt(-2.99+.32*t,.24)
  const crest=2.6*foldAt(1.42+1.1*(t-.49),.35)-3.07*foldAt(1.13+.31*t,.27)
    +2.89*foldAt(-.356-.81*t,.53)-2.43*foldAt(.11-.61*t,.31)
    +4.33*foldAt(2.75+.33*t,.48)-2.6*foldAt(-2.71,.28)
  const seam=Math.min(Math.abs(delta(a,l)),Math.abs(delta(a,q)))*rad
  const binding=.67*bell(seam,2.73)-.61*bell(seam,.41)-.24*bell(seam-1.67,.52)
  const rear=bell(delta(a,1.62)*rad,.44)*step(.45,.76,t)
  const radius=rad+step(.16,.47,t)*(.39*loose*crest+gather+wrinkle+ridge*drape)
    +(binding-.58*rear)*step(.27,.49,t)
  const lift=tension*(corners*1.09-trough+.23*crest+.87)+ridge*drape*.88-1.13*tuck
    +.65*loose*Math.sin(a*3+3.5*t)+binding*(1-step(.29,.54,t))
  const flank=bell(delta(a,1.51),.45)
  const p=new V(x+radius*Math.cos(a)+1.64*flank*bell(t-.64,.14),y+lift,z+radius*Math.sin(a))
  // A low valley sits just above the folded lower hem, inside the frame.
  if(t>.18&&p.y<.38)p.y=.38+.2*(p.y-.38)
  const valley=bell(t-.32,.135)
  p.oc=Math.max(.12,.90-valley*Math.max(.13,.65-corners*.045)
    -.365*bell(seam,.57)-.34*rear-.10*bell(t-.76,.052)-.18*step(.77,.99,t))
  return p
}

function sewnEdges(group) {
  const piping=paint(0x07080b,.59),thread=paint(0x515259,.68)
  for(const s of [-1,1]){
    for(const offset of [-1.65,0,1.65]){
      const points=[]
      for(let k=0;k<=100;k++){
        const t=.099+.686*k/100,a0=hem(t,s)
        const p=fold(a0,t),a=a0+offset/Math.hypot(p.x,p.z)
        const d=fold(a,t+.001).sub(fold(a,t-.001)),u=fold(a+.002,t).sub(fold(a-.002,t))
        points.push(fold(a,t).addScaledVector(d.cross(u).normalize(),.24))
      }
      const curve=new T.CatmullRomCurve3(points)
      if(!offset)add(group,new T.TubeGeometry(curve,86,.451,6,false),piping)
      else{
        const n=Math.round(curve.getLength()/3.68)
        for(let i=0;i<n;i++){
          const a=curve.getPointAt((i+.08)/n),b=curve.getPointAt((i+.86)/n)
          cylinder(group,.261,a.distanceTo(b),thread,a.clone().lerp(b,.5),b.sub(a).normalize(),6)
        }
      }
    }
  }
}

// Reverse is to the left of first. Fine lines and the inlaid M mark are
// printed under a domed clear lens rather than on a flat metal disc.
function shiftDiagram() {
  return decal(1024,1024,c=>{
    c.scale(4,4)
    c.fillStyle='#080a0e';c.fillRect(0,0,256,256)
    c.font='600 29px Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#e7e9e9'
    const xs=[47,101,155,209]
    for(const [j,x] of xs.entries()){
      c.fillText(j===0?'R':String(2*j-1),x,59)
      if(j)c.fillText(String(2*j),x,195)
    }
    c.strokeStyle='#e3e6ea';c.lineWidth=3.5;c.lineJoin='round';c.lineCap='round'
    c.beginPath()
    for(const [j,x] of xs.entries()){
      c.moveTo(x,81);c.lineTo(x,j===0?126:j===3?169:98)
      if(j===1||j===2){c.moveTo(x,155);c.lineTo(x,169)}
    }
    c.moveTo(47,126);c.lineTo(64,126)
    c.moveTo(190,126);c.lineTo(209,126);c.stroke()
    for(const [i,color] of ['#54bdff','#244aa4','#fb2c40'].entries()){
      c.fillStyle=color;c.beginPath();const x=58+i*17.2
      c.moveTo(x,145);c.lineTo(x+25,105);c.lineTo(x+41,105);c.lineTo(x+16,145);c.fill()
    }
    c.fillStyle='#e6e7e9';c.beginPath();c.moveTo(110,145)
    for(const [x,y] of [[135,105],[149,105],[149,127],[163,105],[177,105],[177,145],[163,145],[163,126],[151,145],[136,145],[136,126],[124,145]])c.lineTo(x,y)
    c.closePath();c.fill()
  })
}


// The palm swells just below the lens. The lever is centered horizontally
// in neutral and the insert rolls slightly back towards the driver.
const palm=[
  [13.36,66.72],[14.17,66.89],[14.65,67.41],[14.86,69.61],
  [15.64,75.15],[16.86,82.5],[18.42,89],[20.31,95.3],
  [22.41,101.23],[24.51,106.73],[25.61,111.98],[25.42,117.35],
  [24.18,121.16],[22.5,124.21],[20.33,126.48],[18.21,127.86],
  [17.44,127.76],[17.11,127.43],[16.82,126.8]
]
function top(a,rad,y,blend=1) {
  const z=rad*Math.sin(a)
  const sx=1-.032*blend*Math.sin(a)
  return new V(.15+sx*rad*Math.cos(a),y-.195*blend*z,z*(1+.103*blend)-blend*2.56)
}
function grip(a,t) {
  const [r,y]=profile(palm,t)
  const split=delta(a,-Math.PI/2)
  const edge=(Math.abs(split)-1.04+.21*step(.56,1,t))*r
  const seam=bell(edge,.57)
  const p=top(a,r-seam*.52,y-step(.7,1,t)*seam*.34,step(.045,.85,t))
  p.oc=.89-.48*seam-.30*bell(t,.09)-.22*step(.82,1,t)
  return p
}

function lever(group,x,z){
  const g=new T.Group();g.position.set(x,0,z)
  const skin=leather(0x222328),knob=leather(0x222326)
  Object.assign(skin,{roughness:.462,bumpScale:.000192,sheen:.27,sheenRoughness:.54,sheenColor:new T.Color(0x544f53)})
  Object.assign(knob,{roughness:.405,bumpScale:.000185,sheen:.16,sheenColor:new T.Color(0x77747b)})
  skin.name='Gaiter';knob.name='Manual grip'
  surface(g,fold,212,84,skin,(u,t)=>[u*(3/13),t*.117])
  sewnEdges(g)
  // Rolled stainless trim at the bound neck and a fine rubber lip.
  const metal=paint(0xa9adb5,.31,.72),shadow=paint(0x0b0d11,.64),edge=paint(0xb2b5bb,.174,.92)
  metal.name='Lever collar'
  const neck=new V(.15,60.04,0)
  cylinder(g,13.97,14.3,metal,neck,up,88)
  ring(g,13.81,.281,edge,new V(.15,66.65,0),up,88)
  ring(g,14.09,.32,shadow,new V(.15,53.4,0),up,88)
  ring(g,13.85,.21,edge,new V(.15,53.85,0),up,88)
  surface(g,grip,148,55,knob,(u,t)=>[u*(2/13),t*.077])
  // Hard lacquer bezel, with the legend recessed underneath the clear skin.
  const bezel=paint(0x0b0c0f,.255,.27)
  surface(g,(a,t)=>top(a,17.21-.89*t,126.84+1.05*Math.sin(t*Math.PI)),120,6,bezel)
  const map=shiftDiagram()
  const glass=new T.MeshPhysicalMaterial({color:0xf9f9fb,map,metalness:.29,roughness:.22,
    emissiveMap:map,emissive:0x777777,emissiveIntensity:.47,clearcoat:.93,clearcoatRoughness:.078,
    bumpMap:map,bumpScale:.000036,side:T.DoubleSide})
  glass.name='Six-speed insert'
  surface(g,(a,t)=>{
    const r=16.56*(1-t)
    return top(a,r,127.57+2.42*(1-(1-t)**2))
  },128,22,glass,(u,t)=>[.5+(1-t)*.5*Math.cos(u*TAU),.5-(1-t)*.5*Math.sin(u*TAU)])
  // Bake the local origin before merging fixed controls by material.
  batch(g)
  for(const m of g.children.slice()){
    m.position.add(g.position);group.add(m)
  }
}

function path(points,r=5,hole=false){
  const p=hole?new T.Path():new T.Shape()
  const n=points.length
  const to=(a,b,d)=>{
    const f=Math.min(.497,d/Math.hypot(b[0]-a[0],b[1]-a[1]))
    return [mix(a[0],b[0],f),-mix(a[1],b[1],f)]
  }
  for(let i=0;i<n;i++){
    const v=points[i],d=v[2]??r,A=to(v,points[(i+n-1)%n],d),B=to(v,points[(i+1)%n],d)
    if(i)p.lineTo(...A)
    else p.moveTo(...A)
    p.quadraticCurveTo(v[0],-v[1],...B)
  }
  p.closePath();return p
}
const polyRect=(x,z,w,h)=>[[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]]
function plate(g,outline,mat,y,depth,r=4,bevel=.38,holes=[]){
  const sh=path(outline,r)
  sh.holes=holes.map(([pts,r])=>path(pts,r,true))
  const geo=new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:!!bevel,bevelSegments:3,
    bevelThickness:bevel,bevelSize:bevel,curveSegments:8})
  const m=add(g,geo,mat,0,y-depth-bevel,0)
  m.rotation.x=-Math.PI/2
  return m
}
const rect=(g,mat,x,y,z,w,d,h,r,bevel)=>plate(g,polyRect(x,z,w,d),mat,y,h,r,bevel)


// Light falls into the gaps between the key caps. The undercut around
// the dial is too small for the car's shadow atlas, so bake it locally.
function panelFinish(){
  const map=decal(768,768,c=>{
    c.fillStyle='#ffffff';c.fillRect(0,0,768,768)
    c.translate(384,384);c.scale(3,3)
    for(const [x,z,w,d,r,f] of [[-14.5,-55,114,115,9,7],[40,57,71,106,8,4],[-85,-20,30,154,8,4],[-68,84,60,66,5,5]]){
      c.save();c.shadowColor='#08090b';c.shadowBlur=f*3.6;c.fillStyle='#060708'
      c.beginPath();c.roundRect(x-w/2,z-d/2,w,d,r);c.fill();c.restore()
    }
  })
  map.offset.set(.5,.5);map.repeat.set(1/256,1/256)
  return new T.MeshStandardMaterial({map,color:0x2c2d30,roughness:.51,metalness:.06})
}

function controller(g,tools){
  const {legend,block,bar,circle}=tools
  const x=40,z=68,base=paint(0x07080a,.66),hard=paint(0x242629,.49,.07),black=paint(0x111214,.32,.19)
  const alloy=paint(0xa6abb1,.315,.87),bright=paint(0xd4d5d8,.204,.90)
  const center=y=>new V(x,y,z)
  rect(g,base,x,.36,57,74.6,106.4,.81,7.5)
  for(let i=0;i<3;i++){
    const at=x+24.4*(i-1)
    const l=i===0?6.4:.65,r=i===2?6.4:.65
    // Rounded on the outside edge, square against the neighboring rocker.
    plate(g,[[at-11.82,4.86,l],[at+11.82,4.86,r],[at+11.82,66,1],[at-11.82,66,1]],hard,.92,.87,1,.22)
    legend(g,at,1.01,14.5,18.3,5.24,['MEDIA','HOME','MAP'][i])
    if(i===1)legend(g,at,1.01,31.2,9,9,c=>{
      circle(c,0,0,3.5,'#f6f8fa',.56)
      for(const k of [-1,1]){
        bar(c,[[k*1.9,0],[k*1.41,2.1],[0,3.36]],'#f6f8fa',.46)
        bar(c,[[k*1.9,0],[k*1.41,-2.1],[0,-3.36]],'#f6f8fa',.46)
      }
      bar(c,[[-3.28,0],[3.28,0]],'#f6f8fa',.54)
    })
    else legend(g,at,1.01,31.2,16.4,5.3,i===0?'COM':'NAV')
    block(g,base,at,1.04,22.8,14,.54,.94,.41)
    block(g,alloy,at,1.24,23,13.6,.38,.41,.15)
  }
  for(const s of [-1,1]){
    const at=x+s*18.3
    plate(g,[[at-17.88,67,1],[at+17.88,67,1],[at+17.88,109.1,s>0?6.4:.8],[at-17.88,109.1,s>0?.8:6.4]],hard,.92,.93,4,.22)
    legend(g,at,1.05,101.4,20.5,5.18,s===1?'OPTION':'BACK')
  }
  // Recess, undercut, double knurl, inset touch surface and etched ring.
  cylinder(g,32.5,1.1,base,center(1.14),up,88)
  cylinder(g,29.1,8,black,center(5.71),up,88)
  cylinder(g,31.32,7.15,alloy,center(12.92),up,104)
  ring(g,31.44,.42,bright,center(9.33),up)
  ring(g,31.44,.42,bright,center(16.24),up)
  for(let j=0;j<96;j++){
    const a=TAU*j/96
    for(const skew of [-.30,.30]){
      const m=block(g,bright,x+31.42*Math.cos(a),12.78,z+31.42*Math.sin(a),.67,6.82,.64,.21)
      m.rotation.order='YXZ';m.rotation.y=-a;m.rotation.x=skew
    }
  }
  cylinder(g,31.7,3.25,black,center(17.92),up,112)
  ring(g,31.28,.86,bright,center(19.47),up,112)
  ring(g,29.28,.34,base,center(19.65),up)
  cylinder(g,28.95,1.17,paint(0x2f3033,.55,.12),center(19.56),up,112)
  legend(g,x,20.21,z,57,57,c=>{
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);bar(c,[[-2.32,-22.25],[0,-24.6],[2.32,-22.25]],'#c1c8d0',.78)
    }
  })
}

function drivingKeys(g,tools){
  const {block,legend,bar,circle,label}=tools,x=-86.5
  const metal=paint(0xa8adb2,.326,.83),cap=paint(0x242529,.48,.07),dark=paint(0x08090c,.55)
  const red=paint(0xe02025,.268,.18),signal=new T.MeshStandardMaterial({color:0xc80f03,emissive:0xed2008,emissiveIntensity:.72})
  const text=(z,value,w=21.5,h=5.4)=>legend(g,x,1.34,z,w,h,value)
  const line=z=>block(g,dark,x,1.34,z,20,.45,.84,.25)
  // Bright starter surround runs in a diagonal across the bank of switches.
  plate(g,[[-100.9,-61],[-72.65,-61],[-72.65,26],[-100.9,26]],metal,.96,1.2,1.6,.27)
  plate(g,[[-101,-75,8],[-73,-106,4],[-73,-39,5],[-101,-15,3]],dark,1.04,1.2,4,.25)
  plate(g,[[-100,-74.5,8],[-74,-104,4],[-74,-39.4,5],[-100,-16.5,3]],cap,1.26,1.12,4,.21)
  for(const z of [-69,-50.8])line(z)
  text(-79.7,c=>{
    bar(c,[[-5,-1.3],[-2.5,-3.4],[2,-3.4],[4.6,-1.3],[-5,-1.3],[-5,1.5],[4.6,1.5],[4.6,-1.3]],'#f1f3f6',.52)
    circle(c,-3.05,1.94,.97,'#f1f3f6',.47);circle(c,2.76,1.94,.97,'#f1f3f6',.47)
  },15.5,9)
  text(-59.5,c=>{
    label(c,'P',-3.7,0,5.43)
    for(const q of [2,3.7,5.4])circle(c,-1.9,.08,q,'#f1f3f6',.56,-.73,.73)
  },14,9)
  text(-41.74,c=>{
    circle(c,-4.66,0,3.13,'#eef1f3',.47,.41,5.46)
    label(c,'A',-4.66,.2,3.92);label(c,'OFF',2.85,.2,3.68)
  },19,8.6)
  block(g,signal,-100.34,1.46,-39,1.28,.69,6.02,.28)
  const center=y=>new V(x,y,-7)
  cylinder(g,12.62,1.1,dark,center(1.17),up,64)
  cylinder(g,11.72,2.24,red,center(2.2),up,64)
  ring(g,11.88,.37,metal,center(2.92),up)
  legend(g,x,3.36,-7,20,17,c=>{
    for(const [j,k] of ['START','ENGINE','STOP'].entries())label(c,k,0,4.04*(j-1),3.55,'#fff3f1',560)
  })
  plate(g,[[-101,17.1],[-72.78,-5.78],[-72.78,55],[-101,55]],dark,1.04,1.2,4.7,.24)
  plate(g,[[-100,17.66],[-73.7,-4.03],[-73.7,54.1],[-100,54.1]],cap,1.26,1.27,4.1,.24)
  text(16,'SETUP');line(24.4);text(32,'M MODE');line(40)
  text(47,c=>{
    bar(c,[[-5.2,1.68],[-4.5,-.64],[-2.82,-.84],[-1.7,-2.36],[2.5,-2.36],[4,-.77],[4.7,-.77],[4.8,1.4],[-5.2,1.68]],'#f1f3f6',.54)
    for(const r of [2.6,4.04])circle(c,.06,.17,r,'#f1f3f6',.46,-1.02,1.02)
  },16.1,8)
  // Electric parking brake, beveled finger recess and start-stop key
  plate(g,[[-98,58],[-39,37],[-39,109],[-73,109,16],[-98,90,17]],dark,-1.69,2.14,3,.2)
  plate(g,[[-100,75],[-39,75],[-39,109],[-72,109,15],[-100,90,14]],cap,1.29,2.68,2.5,.3)
  rect(g,cap,-69,3.74,83,57,17,5.43,2.6,.47)
  block(g,metal,-69,3.5,74.78,51.8,.97,1.32,.42)
  legend(g,-68,3.85,83,16,11,c=>{
    circle(c,0,0,3.58,'#ecf1f7',.51)
    for(const a of [0,Math.PI])circle(c,0,0,5.2,'#ecf1f7',.55,a-.75,a+.75)
    label(c,'P',0,0,4.3)
  })
  block(g,signal,-68,1.62,93.52,9.8,.53,1.19,.3)
  legend(g,-64,1.36,101,18,7,c=>{
    circle(c,-4.4,0,2.86,'#f5f7f9',.49,.4,5.4)
    label(c,'A',-4.4,0,3.83);label(c,'OFF',3.22,.08,3.7)
  })
}


// Bend one lid and two armrest rails along the incline into the dashboard.
// A shared section keeps the brushed trim tangent through the change in grade.
function sliderTrim(g,carbonMat,metal,tools){
  const bolster=leather(0x1a1b1e),gap=paint(0x06070a,.69)
  const slider=new T.MeshPhysicalMaterial().copy(carbonMat)
  slider.color.set(0x505054);slider.clearcoatRoughness=.216
  function at(z){
    const depth=Math.max(0,-136-z),up=step(0,38,depth)
    const w=116.73-.016*z+7.5*up
    const h=-3.48+.471*depth+3.6*step(0,25,depth)
    return (s,q=0,y=0)=>{
      const x=s*w+q
      return new V(x,h+.051*up*x+y,z)
    }
  }
  // Tessellate along the bends. Map the weave directly in mm, so the
  // spacing on the sliding cover agrees with that on the fixed panel.
  function ribbon(mat,z0,z1,cols,fn,tile=true){
    const geo=new T.PlaneGeometry(1,1,cols,78),a=geo.attributes.position,uv=geo.attributes.uv
    for(let i=0;i<a.count;i++){
      const u=uv.getX(i),v=uv.getY(i),p=fn(at(mix(z0,z1,v)),u)
      a.setXYZ(i,p.x,p.y,p.z)
      if(tile)uv.setXY(i,p.x,-p.z)
      else uv.setXY(i,u*.093,p.z*.001)
    }
    geo.computeVertexNormals()
    return add(g,geo,mat)
  }
  ribbon(gap,-132,-285,12,(xy,u)=>xy(2*u-1,0,-2.4))
  ribbon(slider,-137.61,-285,32,(xy,u)=>xy((2*u-1)*.989,0,.09-.54*(2*u-1)**6))
  const line=[[-3.4,-2.62],[-3.27,1.19],[-2.77,1.77],[-1.48,1.96],[2.03,1.49],[3.29,.48],[3.63,-.56],[3.63,-2.24]]
  const side=[[-4,-7.7],[1.6,-.8],[5.4,-.52],[8.64,-2],[12.6,-7.57],[15.26,-18.6],[16.6,-44.7],[14.6,-67.5]]
  for(const s of [-1,1]){
    for(const [m,curve] of [[metal,line],[bolster,side]]){
      ribbon(m,123,-285,16,(xy,u)=>{
        const [x,y]=profile(curve,s<0?1-u:u)
        return xy(s,s*x,y)
      },false)
    }
  }
}

// A compact metal frame sits in the larger twill panel. All local heights
// refer to the top of the polymer insert. The dial sits aft of the lever.
export function manualConsole(tools) {
  const b=new T.Group()
  b.position.set(-.41,632.64,-189);b.rotation.x=-.022;b.rotation.z=-.003
  const carbonBase=carbon(.015)
  carbonBase.color.set(0x59595d);carbonBase.clearcoat=.84;carbonBase.clearcoatRoughness=.165
  const black=paint(0x0c0d10,.56,.04),steel=paint(0xb7babe,.286,.886)
  const foot=[[-117,-127,8],[-113,-136,5],[113,-136,5],[118,-126,8],[113,127,12],
    [92,138,12],[-91,138,12],[-113,125,12]]
  plate(b,foot,carbonBase,-3.48,8.84,9,1.14)
  sliderTrim(b,carbonBase,steel,tools)
  const border=[[-71,-114,5],[45,-114,12],[90,-88,20],[102.6,-75,16],
    [102.6,93,22],[80,117,20],[-76,117,23],[-103,94,22],[-103,-78,13]]
  const scale=(x,z)=>border.map(([a,b,c])=>[a*x,b*z,c])
  plate(b,scale(1.017,1.015),black,-2.5,2.77,7,.54)
  plate(b,border,steel,-.21,2.95,7,.63,[[scale(.956,.964),6]])
  const x=-14.5,z=-55
  const flange=polyRect(x,z,114.82,115.55)
  plate(b,scale(.977,.98),panelFinish(),0,2.15,7,.44,[
    [flange,10.1],[polyRect(40,57,73.24,104.9),8.1],
    [[[-97,59],[-40,38],[-40,84],[-97,84]],5]
  ])
  plate(b,flange,black,.57,2.37,10.1,.35,[[polyRect(x,z,112.04,112.9),9.25]])
  lever(b,x,z);controller(b,tools);drivingKeys(b,tools)
  // Pull for the sliding cover, folded down into a central finger recess
  plate(b,[[-97,-137.8],[97,-137.8],[90,-135.4],[21,-133.4],[14,-125],
    [-14,-125],[-21,-133.4],[-90,-135.4]],steel,1.52,5.35,2.2,.6)
  plate(b,[[-19,-137.4],[19,-137.4],[12.4,-127.3],[-12.4,-127.3]],black,1.66,1.24,2.1,.43)
  return b
}
