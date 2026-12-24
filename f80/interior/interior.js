// Add the manual controls, wheel and dashboard to the supplied F80 cabin.
// A failure leaves the original model and all its materials usable.
window.F80Interior=(()=>{
  const base=new URL('.',document.currentScript.src)
  let atlas,roundel,screen
  async function load(E,source){
    const get=async name=>{
      const r=await fetch(new URL(name,base))
      if(!r.ok)throw Error(name+' '+r.status)
      return r
    }
    const [bin,image,badge,display]=await Promise.all([
      get('detail.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
      get('legends.webp').then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})),
      get('../../e46/t_logo.jpg').then(r=>r.blob()).then(b=>createImageBitmap(b)),
      get('idrive.webp').then(r=>r.blob()).then(b=>createImageBitmap(b))
    ])
    const h=new DataView(bin).getUint32(0,true)
    const {mask,meshes,cushions=[]}=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,4,h)))
    let offset=h+4
    const take=(C,n)=>{const a=new C(bin,offset,n);offset+=a.byteLength+3&~3;return a}
    const retained=[]
    for(const part of source){
      const cut=mask[part.m]
      if(!cut){retained.push(part);continue}
      const I=part.g.i
      if(cut.count!==I.length)throw Error('The cabin needs a matching detail set.')
      const clean=new I.constructor(I.length)
      let first=0,next=0
      for(const [a,b] of cut.ranges){
        clean.set(I.subarray(first,a),next)
        next+=a-first;first=b
      }
      clean.set(I.subarray(first),next);next+=I.length-first
      if(next)retained.push({...part,g:{...part.g,i:clean.slice(0,next)}})
    }
    const added=meshes.map(({m,nv,ni,lo,sc,uv,w})=>{
      const q=take(Uint16Array,nv*3),r=take(Int16Array,nv*3),a=take(Uint8Array,nv)
      const p=new Float32Array(q.length),n=new Float32Array(q.length),ex=new Float32Array(q.length)
      for(let i=0;i<q.length;i++){
        const axis=i%3
        p[i]=lo[axis]+q[i]/65535*sc[axis]
        n[i]=r[i]/32767
        if(!axis)ex[i]=a[i/3]/255
      }
      const t=uv?Float32Array.from(take(Uint16Array,nv*2),x=>x/65535):null
      const i=new Uint32Array(take(w?Uint32Array:Uint16Array,ni))
      return {m,g:{p,n,ex,i,uv:t||undefined}}
    })
    if(offset!==bin.byteLength)throw Error('Incomplete cabin detail')
    const pad=retained.find(p=>p.m==='perf')?.g
    if(pad)for(const [i,light] of cushions){
      for(let axis=0;axis<3;axis++)pad.n[i*3+axis]*=-1
      pad.ex[i*3]=light/127
    }
    screen=E.tex(display,1);display.close();atlas=E.tex(image,1);roundel=E.tex(badge,1);image.close();badge.close()
    return retained.concat(added)
  }
  function apply(m){
    if(!atlas)return
    const c=(v,r,extra)=>({cab:2,c:Array.isArray(v)?v:[v,v,v+.001],r,...extra})
    const leather=(v,r,grain)=>c(v,r,{gr:[25,grain,0]})
    const metal=(v,r)=>c(v,r,{m:1})
    Object.assign(m,{
      rim:leather(.0125,.365,.000105),airbag:leather(.0158,.556,.000165),
      roundel:c(.92,.165,{t:roundel,k:.63}),engrave:c(.023,.51),
      column:leather(.014,.49,.00017),crease:c(.0021,.67),control:c(.016,.42,{gr:[28,.000069,0]}),
      key:c(.0079,.44),rubberButton:leather(.0095,.75,.00017),
      aluminium:metal([.63,.642,.658],.30),satinDark:metal([.24,.25,.26],.35),
      piano:c(.0041,.108,{k:.92}),steel:metal(.65,.17),chromeEdge:metal(.74,.09),
      letters:c(1,.44,{t:atlas,print:1,glow:1,e:[.38,.38,.38]}),
      emboss:c(.59,.43,{t:atlas,print:1}),backlight:c(1,.34,{t:atlas,print:1,glow:1,e:[1.03,1.03,1.03]}),
      gaiter:leather(.0138,.495,.000172),knobHide:leather(.0156,.347,.000146),
      seam:leather(.024,.68,.00019),thread:c(.107,.72),threadDark:c(.016,.77),
      rubber:c(.008,.78,{gr:[17,.00018,0]}),bead:c(.024,.34,{k:.12}),
      well:c(.002,.79),thumb:c(.023,.52),
      suture:c([.23,.242,.238],.81),piping:c([.082,.086,.092],.765),
      perforations:c(.012,.72,{gr:[47,.00039,2],grille:true}),beltLatch:c([.46,.019,.008],.54),
      activeGreen:c([.044,.753,.093],.2,{e:[.084,.95,.135]}),
      redLed:c([.58,.023,.016],.32,{e:[1.3,.036,.016]}),
      coolBlue:c([.037,.17,.64],.32,{e:[.045,.182,.87]})
    })
    m.pointer=m.sweepSpeed=m.sweepTach=c([.71,.057,.018],.28,{e:[.84,.047,.013]})
    m.sweepSpeedTail=m.sweepTachTail=m.control
    m.climate=m.piano
    m.screen=c(1,.24,{t:screen,glow:1,e:[1.17,1.17,1.17]})
    for(const v of Object.values(m))if(v.cab)v.cab=2
  }
  return {load,apply,get ready(){return !!atlas}}
})()
