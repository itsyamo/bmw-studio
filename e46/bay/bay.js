// The fitted view shares the stand's geometry and metre scale. Only the
// enclosing shells are needed from this angle. See build.py for the conversion.
window.E46Bay=(()=>{
  'use strict';
  const base=new URL('.',document.currentScript.src);
  const palette={
    alloy:['66696f',.86,.47],machined:['bcc0c2',.94,.26],steel:['989894',.94,.3],iron:['4e4c4a',.78,.56],
    blackbolt:['2e3032',.63,.31],bronze:['a37941',.82,.32],zinc:['bfbdad',.85,.24],
    cast:['969696',.71,.52],mls:['8b8988',.71,.42],rubber:['262629',.01,.77],
    shield:['a6a49d',.94,.47],journal:['b5b4b4',1,.2],skirt:['909190',.9,.33],
    piston:['babab8',.8,.39],spring:['5b6063',.9,.33],gasket:['2b2c2d',0,.78],
    nylon:['302f2e',0,.36],copper:['bb6b3c',.89,.3],stainless:['cbc7c4',.97,.29],
    plastic:['343437',0,.55],red:['bb2717',0,.36],filter:['b9a177',0,.75],
    head:['bdbcb7',.76,.46],orange:['ee4718',0,.34],hot:['7c6855',.85,.47],
    cover:['323235',0,.52],lightblue:['398cd3',.07,.28],darkblue:['293384',.1,.31],
    enamelred:['d52328',.05,.3],enamelsilver:['e8ebef',.64,.25],
    hose:['27272a',0,.69],trumpet:['2e2e31',0,.43],ceramic:['ecece5',0,.27],
    substrate:['70706b',.1,.7],wire:['252528',0,.42],green:['255348',.2,.44],
    yellow:['ffbe11',0,.37],powder:['29292b',.36,.39],friction:['2e2e2e',0,.8],
    gap:['111113',0,.87],label:['e5e3dc',0,.53],fluid:['dad1af',0,.42],insulation:['3a393a',0,.91]
  };
  const surface=key=>{
    const [h,m,r]=palette[key];
    const c=[0,2,4].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
    const gr=({head:[42,.0002,0],cast:[57,.0003,0],plastic:[54,.00008,0],
      rubber:[46,.00013,0],cover:[60,.00014,0],insulation:[15,.00047,2]})[key];
    return {c,m,r,gr,amb:key==='insulation'?.68:1.05};
  };
  const HINGE=[.845,.879];
  const view=[.081,.822,3.52,[1.34,.754,-.012]];
  function hinge(a,drop){
    const c=Math.cos(a),s=Math.sin(a),[x,y]=HINGE;
    // Bonnet moves slightly forward as its folded hinges extend.
    return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,x-c*x+s*y+.054*s,y-s*x-c*y+.052*s-drop,0,1]);
  }
  function strut(A,B,portion,rod){
    const t=rod?A:B,r=rod?B:A,dx=r[0]-t[0],dy=r[1]-t[1];
    const len=Math.max(.01,Math.hypot(dx,dy)),x=dx/len,y=dy/len;
    return new Float32Array([y,-x,0,0,x*portion,y*portion,0,0,0,0,1,0,...t,1]);
  }
  async function read(url){
    const response=await fetch(new URL(url,base));
    if(!response.ok)throw Error('The installed engine asset is missing.');
    const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const buf=new DataView(raw),decoder=new TextDecoder();
    let off=0;
    function readArray(Type,count){
      const start=off;
      off+=Type.BYTES_PER_ELEMENT*count;
      return new Type(raw.slice(start,off));
    }
    const assets=[];
    while(off<raw.byteLength){
      const size=buf.getUint32(off,true);off+=4;
      const {m,n,i}=JSON.parse(decoder.decode(readArray(Uint8Array,size)));
      const V=readArray(Int16Array,n*3),N=readArray(Int8Array,n*3),O=readArray(Uint8Array,n);
      const p=Float32Array.from(V,k=>k/12000),normal=Float32Array.from(N,k=>k/127);
      const ex=new Float32Array(n*3);
      for(let j=0;j<n;j++)ex[3*j]=O[j]/255*.76;
      const tri=readArray(n>65535?Uint32Array:Uint16Array,i);
      assets.push({m,g:{p,n:normal,i:tri,ex}});
    }
    return assets;
  }
  // Separate the bonnet grille backing and the cowl vent from the undertray
  // and window mouldings. Their original triangles, UVs and normals stay intact.
  function split(list){
    const added=[];
    for(const piece of list){
      const {slot,g}=piece;
      if(slot!=='under'&&slot!=='rubber')continue;
      const fixed=[],lid=[];
      for(let t=0;t<g.i.length;t+=3){
        const a=g.i[t],b=g.i[t+1],c=g.i[t+2],p=g.p;
        const x=(p[3*a]+p[3*b]+p[3*c])/3,y=(p[3*a+1]+p[3*b+1]+p[3*c+1])/3,z=(p[3*a+2]+p[3*b+2]+p[3*c+2])/3;
        ((x>1.023&&y>.86&&Math.abs(z)<.31)||(slot==='under'&&x>1.983&&y>.54&&Math.abs(z)<.26)?lid:fixed).push(a,b,c);
      }
      if(lid.length){
        g.i=new g.i.constructor(fixed);
        added.push({...piece,lid:true,g:{...g,i:new g.i.constructor(lid)}});
      }
    }
    list.push(...added);
  }
  async function setup(E,bodyPaint){
    const data=await Promise.all([read('motor.bin'),read('frame.bin')]);
    const live=[],moving=new Set(['hood','gbars','gframe','roundelF']);
    for(const {m,g} of data.flat()){
      const key=m.replace(/^lid_/,'');
      const mat=key==='shell'?bodyPaint:surface(key==='rod'?'stainless':key==='ram'?'powder':key);
      const item={h:E.geo(g),mat,slot:'bay',hide:true,lid:m.startsWith('lid_'),M:M4.id()};
      if(m==='rod'||m==='ram'){
        for(const side of [-1,1])live.push({...item,rod:m==='rod',side});
      }else live.push(item);
    }
    let open=0,drop=0,parts=[],available=true;
    function place(value,force=false){
      const a=available?Math.max(0,Math.min(1,value)):0;
      if(!force&&open===a)return;
      open=a;
      const A=hinge(a*1.21,drop),B=M4.tr(0,-drop,0);
      for(const it of parts)it.M=A;
      for(const it of live){
        it.hide=a<.001;
        if(it.side){
          const z=it.side*.662;
          const p=[1.396,.757-drop,z],x=1.498,y=.777;
          const q=[A[0]*x+A[4]*y+A[12],A[1]*x+A[5]*y+A[13],z];
          const d=Math.hypot(q[0]-p[0],q[1]-p[1]);
          it.M=strut(p,q,it.rod?d*.56:d*.61,it.rod);
        }else it.M=it.lid?A:B;
      }
      E.dirty=true;
      document.getElementById('stage').classList.toggle('bay-on',a>.82);
    }
    Object.defineProperty(E,'hoodAt',{get:()=>open,set:place,configurable:true});
    return {bind(items,offset,imported){
      drop=offset;available=!imported;
      parts=items.filter(it=>moving.has(it.slot)||it.lid);
      if(available)items.push(...live);
      place(open,true);
    }};
  }
  return {setup,split,view};
})();
