// E46 M3 cabin: US left-hand drive, six-speed manual. window.E46Cabin.setup(engine, stockItems) once at start-up.
window.E46Cabin=(()=>{
  const base=document.currentScript.src.replace(/[^/]*$/,''),lin=h=>[1,3,5].map(k=>(parseInt(h.slice(k,k+2),16)/255)**2.2),SLOT='cabinN';
  const PI=Math.PI;
  // yaw, pitch, distance, where the eye sits, field of view. The fifth number marks a view from inside the car
  const views={driver:[PI-.10,.20,.01,[-.36,1.105,-.355],1.12],gauges:[PI,.26,.01,[.10,1.03,-.355],.62],stack:[PI,.30,.01,[.02,.93,-.012],.75],shifter:[PI+.2485,1.028,.01,[-.12231023,.94825371,-.04872959],.66],copilot:[PI+.12,.20,.01,[-.36,1.105,.355],1.12],door:[PI/2+.25,.25,.01,[-.25,1.02,.30],1.05],seats:[.02,.27,.01,[.47,1.09,0],1.12],back:[PI,.24,.01,[-1.06,1.10,0],1.18],rearseat:[.02,.36,.01,[-.30,1.10,0],1.15]};
  const labels=[["driver","Driver"],["gauges","Gauges"],["stack","Center stack"],["shifter","Shifter"],["copilot","Passenger"],["door","Door"],["seats","Front seats"],["back","From the back"],["rearseat","Rear seats"]];
  const M={};
  async function data(){const r=await fetch(base+'cabin.bin');if(!r.ok)throw Error('cabin.bin '+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(b,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;const cut=(C,l)=>{const a=new C(b,o,l);o+=a.byteLength+3&~3;return a};
    return H.flatMap(h=>{const{nv,ni,lo,sc}=h,q=cut(Uint16Array,nv*3),r=cut(Int16Array,nv*2),uv=h.uv?cut(Float32Array,nv*2):null,li=(h.mir?[0,1]:[0]).map(()=>cut(Uint8Array,nv)),d=cut(h.w?Uint32Array:Uint16Array,ni),p=new Float32Array(nv*3),m=new Float32Array(nv*3),i=new Uint32Array(ni);
      for(let c=0;c<3;c++)for(let v=0,s=0;v<nv;v++){s=s+q[c*nv+v]&65535;p[v*3+c]=lo[c]+s/65535*sc[c]}
      for(let v=0,a=0,e=0;v<nv;v++){a+=r[v];e+=r[nv+v];let x=a/2047,y=e/2047,z=1-Math.abs(x)-Math.abs(y);if(z<0){const t=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(t))*(y<0?-1:1)}const l=Math.hypot(x,y,z);m[v*3]=x/l;m[v*3+1]=y/l;m[v*3+2]=z/l}
      for(let k=0,t=0;k<ni;k++){i[k]=t-d[k];if(!d[k])t++}
      return li.map((l,s)=>{const ex=new Float32Array(nv*3);for(let v=0;v<nv;v++)ex[v*3]=h.m==='mir'?.95:l[v]/255;let P=p,N=m,I=i;if(s){P=p.slice();N=m.slice();I=i.slice();for(let k=2;k<P.length;k+=3){P[k]*=-1;N[k]*=-1}for(let k=0;k<ni;k+=3){I[k+1]=i[k+2];I[k+2]=i[k+1]}}return{m:h.m,g:{p:P,n:N,ex,i:I,...(uv?{uv}:{})}}})})}
  function materials(E,T){const k=o=>({...o,cab:1}),blk=[.0220,.0220,.0225];
    Object.assign(M,{pad:k({c:[.0205,.0205,.0210],r:.60,gr:[17,.00026,0]}),hard:k({c:blk,r:.50,gr:[44,.00005,0]}),blk:k({c:[.0110,.0110,.0113],r:.42}),gap:k({c:[.0015,.0015,.0015],r:.9}),lid:k({c:[.036,.036,.037],r:.52,gr:[44,.00005,0]}),rub:k({c:[.0155,.0155,.0158],r:.70}),
      titan:k({c:[.258,.262,.27],m:.78,r:.315,k:.23,kr:.175}),chr:k({c:[.60,.605,.61],m:1,r:.16}),sat:k({c:[.50,.50,.51],m:1,r:.34}),
      leg:k({c:[1,1,1],r:.46,t:T.keys,e:[.10,.10,.10],glow:1}),scr:k({c:[1,1,1],r:.10,k:.6,t:T.keys,e:[.55,.55,.55],glow:1}),gau:k({dial:1,c:[1,1,1],r:.55,t:T.face,e:[.10,.10,.10],glow:1}),
      rim:k({c:[.0150,.0150,.0153],r:.46,gr:[20,.00016,0]}),thB:k({c:lin('#5fa6b8'),r:.75}),thR:k({c:lin('#a8342c'),r:.75}),bmw:k({c:[1,1,1],r:.20,k:.7,t:T.logo}),
      lea:k({c:[.0168,.0168,.0172],r:.48,gr:[13,.00030,0]}),thK:k({c:[.020,.020,.021],r:.8}),gls:k({c:[.004,.004,.0045],r:.12,k:1}),cap:k({c:[1,1,1],r:.14,k:1,t:T.keys}),
      seat:k({c:[.0172,.0172,.0176],r:.46,gr:[13,.00028,0]}),thS:k({c:[.022,.022,.023],r:.8}),
      door:k({c:[.0172,.0172,.0176],r:.48,gr:[13,.00028,0]}),cloth:k({c:[.043,.043,.0455],r:.98,gr:[14,.00045,1]}),mesh:k({c:[.0100,.0100,.0102],r:.75,gr:[34,.0016,3]}),rug:k({c:[.0180,.0180,.0184],r:1,gr:[9,.0026,2]}),mat:k({c:[.0150,.0150,.0153],r:1,gr:[8,.0030,2]}),web:k({c:[.0140,.0140,.0143],r:.72}),mlog:k({c:[1,1,1],r:.95,t:T.keys}),mir:k({rearView:46,c:[.80,.81,.82],m:1,r:.02}),dome:k({c:[.42,.42,.40],r:.22}),
      ndl:k({c:lin('#ff3a1c'),r:.45,e:[.10,.012,.004]}),wht:k({c:[.62,.62,.60],r:.5}),red:k({c:lin('#c8201a'),r:.4}),blu:k({c:lin('#2a6fd0'),r:.4}),led:k({c:[.05,.05,.045],r:.35}),lit:k({c:[.10,.35,.05],r:.35,e:[.20,.75,.06]})})}
  // Local axes and bearings follow the gauge artwork and cluster.mjs.
  // Each needle and its counterweight rotate on the same physical spindle.
  function movingDials(E,needles){
    const s=Math.sin(.24),c=Math.cos(.24),pi=Math.PI/180;
    let speed=-1;
    E.dials=({running,mph,rpm})=>{
      const key=running?mph:-1;
      if(key===speed)return;
      speed=key;
      for(const {name,item} of needles){
        if(!running){
          if(item.rest){item.M=item.rest;delete item.rest}
          continue;
        }
        item.rest??=item.M;
        const oil=name==='Oil',z=name==='Speed'?-.0507:.0507,y=oil?-.0311:.002;
        const sweep=name==='Speed'?mph*1.4833:oil?70:rpm*.02692;
        const a=-sweep*pi/2;
        const r=M4.quat([-c*Math.sin(a),s*Math.sin(a),0,Math.cos(a)]);
        const p=[.520+y*s,.927+y*c,-.355+z];
        const pivot=M4.mul(M4.tr(...p),M4.mul(r,M4.tr(...p.map(k=>-k))));
        item.M=M4.mul(item.rest,pivot);
      }
    };
  }
  const pic=async f=>createImageBitmap(await(await fetch(base+f)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  async function setup(E,items){const[D,keys,face,logo]=await Promise.all([data(),pic('keys.webp'),pic('face.webp'),pic('../t_logo.jpg')]);materials(E,{keys:E.tex(keys,1),face:E.tex(face,1),logo:E.tex(logo,1)});
    const needles=[];
    for(const q of D){
      const pointer=/^sweep(Speed|Rpm|Oil)(Tail)?$/.exec(q.m);
      const mat=pointer?(pointer[2]?M.hard:M.ndl):M[q.m]||(console.warn('cabin: no material '+q.m),M.hard);
      const item={h:E.geo(q.g),mat,M:M4.id(),slot:SLOT,ctr:[0,0,0]};
      items.push(item);
      if(pointer)needles.push({item,name:pointer[1]});
    }
    movingDials(E,needles);
  }
  return{setup,views,labels,materials:M,slot:SLOT}})();
