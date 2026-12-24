// Light for both older cars (the F80 and E46 pages load this same file).
// Reads Radiance .hdr panoramas, finds the main light in them, and works out what the renderer needs. Panoramas are stored top row first;
// a direction (x,y,z) sits at u = atan(z,x)/2pi + .5 across and asin(y) from the top down.
const Light={
  // How each place is shown. cyc: studio backdrop instead of the photographed place. rig: adds car-studio light boxes, so the body lines catch long highlights.
  // key: brightness a white card reaches. wb: how far a colour cast is corrected, as a camera would. gain: strength of the main light. turn: degrees, so the car's best side is lit.
  // sat: colour kept in the surroundings. shine: how much the floor mirrors. sky: backdrop brightness. pad: a tarmac apron of this shade in place of the photographed ground
  look:{
    studio:{cyc:1,rig:1,wb:.95,key:1.05,shine:.42,deck:.13},
    garage:{wb:.85,sat:.91,key:1.11,shine:.235,sky:.87,turn:102,dome:14,height:2.08},
    daylight:{wb:1,sat:.95,key:1.22,shine:.04,sky:1.12,turn:-43},
    golden:{wb:.45,sat:1,key:1.15,gain:12,shine:.12,sky:.40,tint:[1.12,1,.80],turn:-160,pad:.10},
    alpine:{wb:.86,sat:1.05,key:1.18,gain:1.23,shine:.035,sky:1.08,turn:78,pad:.087},
    city:{wb:.43,sat:.84,key:.79,gain:1.52,shine:.41,sky:.48,turn:151,tint:[.84,.95,1.06]},
    room:{cyc:1,rig:1,wb:.9,key:1.05,shine:.42,deck:.13}
  },
  // ---- Radiance RGBE file -> linear RGB, averaged down to at most maxW across
  parse(buf,maxW=1024){
    const b=new Uint8Array(buf);let p=0;const line=()=>{let s='';while(p<b.length&&b[p]!==10)s+=String.fromCharCode(b[p++]);p++;return s.trim()};
    if(!/^#\?/.test(line()))throw Error('Not a Radiance .hdr file');
    let l;while((l=line())!=='')if(/^FORMAT=/.test(l)&&!/rgbe/.test(l))throw Error('Unsupported .hdr format');
    const m=/^-Y (\d+) \+X (\d+)$/.exec(line());if(!m)throw Error('Unsupported .hdr orientation');
    const H=+m[1],W=+m[2],f=Math.max(1,Math.ceil(W/maxW)),w=Math.floor(W/f),h=Math.floor(H/f),d=new Float32Array(w*h*3),row=new Uint8Array(W*4),E=new Float32Array(256);
    for(let i=1;i<256;i++)E[i]=2**(i-136)/(f*f);
    for(let y=0;y<H;y++){
      if(p+4>b.length)throw Error('The .hdr file is cut short');
      if(W>7&&W<32768&&b[p]===2&&b[p+1]===2&&(b[p+2]<<8|b[p+3])===W){p+=4;
        for(let c=0;c<4;c++)for(let x=0;x<W;){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)row[x++*4+c]=v}else{if(!n)throw Error('Damaged .hdr file');while(n--)row[x++*4+c]=b[p++]}}
      }else{row.set(b.subarray(p,p+W*4));p+=W*4}
      const Y=(y/f|0)*w;if(y/f>=h)break;
      for(let x=0;x<w*f;x++){const e=E[row[x*4+3]];if(!e)continue;const o=(Y+(x/f|0))*3;d[o]+=row[x*4]*e;d[o+1]+=row[x*4+1]*e;d[o+2]+=row[x*4+2]*e}
    }
    return{w,h,d}},
  // ---- light boxes of a car studio: two long ones overhead, soft walls on both sides that fade toward the floor, and cards at the ends
  boxes(x,y,z){if(y<=0)return 0;const sm=Light.sm,bx=(x,c,r,e)=>sm(r+e,r-e,Math.abs(x-c)),h=Math.hypot(x,z)||1e-6,X=x/(y+1e-4),Z=z/(y+1e-4);
    let k=1.0*bx(X,-.1,2.5,.14)*bx(Z,.92,.34,.06)+.62*bx(X,-.1,2.5,.14)*bx(Z,-1.02,.30,.06)+.10*bx(X,0,3.4,.9)*bx(Z,0,2.6,.9);
    k+=(z>0?.30:.22)*sm(.45,.85,Math.abs(z)/h)*sm(.015,.30,y)*sm(.62,.34,y)+.16*sm(.80,.97,Math.abs(x)/h)*sm(.02,.22,y)*sm(.52,.28,y);return k},
  sm:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},
  // stands in when no .hdr can be had
  room(w=512){const h=w/2,d=new Float32Array(w*h*3);for(let j=0,o=0;j<h;j++){const y=Math.sin((.5-(j+.5)/h)*Math.PI),v=.035+.03*Light.sm(-.1,.5,y);for(let i=0;i<w;i++,o+=3){d[o]=v;d[o+1]=v*1.01;d[o+2]=v*1.05}}return{w,h,d}},
  lum:c=>c[0]*.2126+c[1]*.7152+c[2]*.0722,
  // ---- main light, soft light and exposure
  analyse({w,h,d},look){
    if(look.rig){const e=4.2;for(let i=0;i<w*h*3;i++)d[i]=Math.min(d[i],2.6);for(let j=0,o=0;j<h/2;j++){const t=(.5-(j+.5)/h)*Math.PI,y=Math.sin(t),c=Math.cos(t);for(let i=0;i<w;i++,o+=3){const a=((i+.5)/w-.5)*2*Math.PI,k=e*Light.boxes(Math.cos(a)*c,y,Math.sin(a)*c);d[o]+=k;d[o+1]+=k;d[o+2]+=k}}}
    const N=256,M=128,bx=w/N,by=h/M,g=new Float32Array(N*M*3),L=new Float32Array(N*M),dir=[],om=[];
    for(let y=0;y<h;y++){const J=Math.min(M-1,y/by|0);for(let x=0;x<w;x++){const o=(J*N+Math.min(N-1,x/bx|0))*3,i=(y*w+x)*3;for(let c=0;c<3;c++)g[o+c]+=d[i+c]}}
    // colour cast, judged as a camera would: by the light that falls on the car from above
    const cast=[0,0,0];for(let j=0;j<M;j++){const t=(.5-(j+.5)/M)*Math.PI,c=Math.cos(t)*Math.max(.12,.3+Math.sin(t));for(let i=0;i<N;i++)for(let k=0;k<3;k++)cast[k]+=g[(j*N+i)*3+k]*c}
    const wb=cast.map((v,k)=>(Light.lum(cast)/v)**look.wb*(look.tint?.[k]??1));sat=look.sat??1;for(const a of[d,g])for(let i=0;i<a.length;i+=3){const r=a[i]*wb[0],n=a[i+1]*wb[1],b=a[i+2]*wb[2],l=(r*.2126+n*.7152+b*.0722)*(1-sat);a[i]=r*sat+l;a[i+1]=n*sat+l;a[i+2]=b*sat+l}
    let avg=0,tot=0;const at=new Float32Array(N*M*3);
    for(let j=0;j<M;j++){const t=(.5-(j+.5)/M)*Math.PI,y=Math.sin(t),c=Math.cos(t),W=2*Math.PI/N*Math.PI/M*c;om.push(W);for(let i=0;i<N;i++){const o=j*N+i,a=((i+.5)/N-.5)*2*Math.PI;at.set([Math.cos(a)*c,y,Math.sin(a)*c],o*3);for(let k=0;k<3;k++)g[o*3+k]/=bx*by;L[o]=Light.lum([g[o*3],g[o*3+1],g[o*3+2]]);if(y>0){avg+=L[o]*W;tot+=W}}}
    avg/=tot;let hz=0,hw=0;for(let j=0;j<M/2;j++){const y=at[j*N*3+1];if(y<.5)for(let i=0;i<N;i++){hz+=L[j*N+i]*om[j];hw+=om[j]}}hz/=hw;
    // the main light: the sun if there is one, otherwise the strongest lamp that comes from above the shoulder line
    let peak=0,pi=0;for(let o=0;o<N*M/2;o++)if(L[o]>peak){peak=L[o];pi=o}
    const near=o=>at[o*3]*at[pi*3]+at[o*3+1]*at[pi*3+1]+at[o*3+2]*at[pi*3+2];let pw=0,pa=0;for(let o=0;o<N*M/2;o++)if(L[o]>peak*.25&&near(o)>.9){const e=L[o]*om[o/N|0];pw+=e;pa+=e*Math.acos(Math.min(1,near(o)))**2}
    const sun=peak>avg*90&&!look.rig&&Math.sqrt(pa/pw)<.05,T=avg*(sun?6:2.2),hotT=[];for(let o=0;o<N*M/2;o++)if(L[o]>T&&at[o*3+1]>.04)hotT.push(o);
    const dot=(a,b)=>at[a*3]*b[0]+at[a*3+1]*b[1]+at[a*3+2]*b[2];let ctr=[at[pi*3],at[pi*3+1],at[pi*3+2]];
    if(!sun&&hotT.length){let best=-1;for(let j=8;j<M/2-6;j+=3)for(let i=0;i<N;i+=4){const o=j*N+i,q=[at[o*3],at[o*3+1],at[o*3+2]];let s=0;for(const k of hotT)if(dot(k,q)>.93)s+=(L[k]-T)*om[k/N|0];s*=(1-.45*Math.max(0,q[1]-.8)/.2)*Light.sm(.0,.35,q[1]+(look.gain?1:0));if(s>best){best=s;ctr=q}}}
    const c0=Math.cos(sun?.20:.62),c1=Math.cos(sun?.12:.40),cut=(l,q)=>{if(l<=T)return 0;const k=Math.min(1,Math.max(0,(q-c0)/(c1-c0)));return(l-T)/l*k*k*(3-2*k)};
    const E=[0,0,0],C=[0,0,0];let sw=0;for(const o of hotT){const k=cut(L[o],dot(o,ctr));if(!k)continue;const W=om[o/N|0]*k;for(let c=0;c<3;c++)E[c]+=g[o*3+c]*W*(look.gain||1);const e=L[o]*W;sw+=e;for(let c=0;c<3;c++)C[c]+=at[o*3+c]*e}
    let kd=sw?V.nrm(C):[.35,.85,.4],va=0;if(sw)for(const o of hotT){const k=cut(L[o],dot(o,ctr));if(k)va+=Math.acos(Math.min(1,dot(o,kd)))**2*L[o]*k*om[o/N|0]}
    const rad=sun?.006:Math.min(.30,Math.max(.03,Math.sqrt(va/(sw||1))*.9));
    // panorama for the renderer: colour without the main light, and the main light's own brightness in alpha when it is a lamp big enough to see in a reflection
    const lk=Light.lum(E)||1,tint=E.map(c=>c/lk),px=new Float32Array(w*h*4),fl=look.cyc?1:0,cap=avg*(sun?40:120);
    for(let y=0,i=0;y<h;y++){const t=(.5-(y+.5)/h)*Math.PI,Y=Math.sin(t),c=Math.cos(t);for(let x=0;x<w;x++,i++){const a=((x+.5)/w-.5)*2*Math.PI,q=Math.cos(a)*c*ctr[0]+Y*ctr[1]+Math.sin(a)*c*ctr[2],r=d[i*3],gg=d[i*3+1],b=d[i*3+2],l=r*.2126+gg*.7152+b*.0722;let k=Y>0&&sw?cut(l,q):0,s=1-k;if(l*s>cap)s=cap/l;px[i*4]=r*s;px[i*4+1]=gg*s;px[i*4+2]=b*s;px[i*4+3]=sun?0:Math.min(l*k,cap)}}
    // soft light: nine numbers that say how bright a white card looks from every side (spherical harmonics). Under a studio car lies the stage floor, not the photographed one
    const sh=Array.from({length:9},()=>[0,0,0]),B=(x,y,z)=>[1,y,z,x,x*y,y*z,3*z*z-1,x*z,x*x-y*y],K=[.282095**2,...Array(3).fill(.488603**2*2/3),...[1.092548,1.092548,.315392,1.092548,.546274].map(v=>v*v/4)];
    const add=(f)=>{for(const s of sh)s.fill(0);for(let o=0;o<N*M;o++){const W=om[o/N|0],x=at[o*3],y=at[o*3+1],z=at[o*3+2],c=f(o,y),b=B(x,y,z);for(let k=0;k<9;k++)for(let q=0;q<3;q++)sh[k][q]+=c[q]*b[k]*K[k]*W}};
    const soft=o=>{const l=L[o],y=at[o*3+1],k=y>0&&sw?cut(l,dot(o,ctr)):0,s=(1-k)*Math.min(1,cap/(l*(1-k)+1e-9));return[g[o*3]*s,g[o*3+1]*s,g[o*3+2]*s]};
    const ev=n=>{const b=B(...n),r=[0,0,0];for(let k=0;k<9;k++)for(let q=0;q<3;q++)r[q]+=sh[k][q]*b[k];return r},card=n=>Light.lum(ev(n))+lk/Math.PI*(sw?Math.max(0,V.dot(n,kd)):0);
    add(soft);const side=[[1,.15,0],[-1,.15,0],[0,.15,1],[0,.15,-1]].map(V.nrm),mean=()=>.42*card([0,1,0])+.58*side.reduce((s,n)=>s+card(n),0)/4;
    let exp=look.key/mean();if(fl){const deck=look.deck/exp,dk=y=>deck*(1+1.8*Math.exp(y/.16));add((o,y)=>y>0?soft(o):[dk(y)*.98,dk(y)*.99,dk(y)*1.02]);exp=look.key/mean();
      for(let y=h>>1,i=y*w;y<h;y++)for(let x=0;x<w;x++,i++){const k=Math.min(1,(y-h/2)/(h*.02));for(let c=0;c<3;c++)px[i*4+c]=px[i*4+c]*(1-k)+dk(Math.sin((.5-(y+.5)/h)*Math.PI))*[.98,.99,1.02][c]*k}}
    const up=ev([0,1,0]),env=Light.lum(up),kf=sw?lk/Math.PI*Math.max(0,kd[1]):0;
    return{w,h,px,sh:new Float32Array(sh.flat()),key:kd,E:sw?E:[0,0,0],tint,rad,sun,exp,avg:Light.lum(sh[0]),up,floor:kf/(kf+env+1e-9),hor:hz,look}}
};
