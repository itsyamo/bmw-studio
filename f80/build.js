// Part shapes. Each builder follows the measured body, using proportions read from the store photos.
const Rs=a=>TOT+a; // distance around the back from the centre line; negative is the car's right
// ---- front lip: sweeps the bottom edge of the bumper from wheel arch to wheel arch
function lip(o){const L=(o.L??.985)*FT.sF,out=o.out??.05,N=140,dy=o.dy||0,H=o.h??.036;
  const prof=s=>{const a=Math.abs(s)/L;return{e:out*(1-(o.taper??.15)*sst(.86,1,a))+(o.mid||0)*sst(.32,.22,a)+(o.corner||0)*sst(.42,.72,a),up:(o.up||0)*sst(o.from??.70,.97,a),a}};
const at=s=>{const[b,y0]=lipBase(s),y=y0+dy+(o.flat?(.172-y0)*o.flat:0);return[b,nout(s),y]};
  let t=tube(N,10,(t,j)=>{const s=-L+2*L*t,[b,n,y]=at(s),{e,up}=prof(s),q=[[-.09,.008],[-.012,.016],[e*.35,.006+up*.35],[e*.78,-.004+up*.86],[e-.003,-.008+up],[e,-.013+up],[e-.003,-.018+up],[e*.7,-H*.80+up*.55],[e*.25,-H],[-.09,-H]][j];return[b[0]+n[0]*q[0],y+q[1],b[2]+n[2]*q[0]]});
  if(o.ends)for(const k of[1,-1]){const s=k*L*.955,[b,n,y]=at(s),{e,up}=prof(s),d=V.mul(V.nrm(V.crs([0,1,0],n)),.007),P=[[-.01,-.02],[e+.004,up-.022],[e+.006,up+o.ends*.55],[e*.45,up+o.ends],[-.01,up+o.ends*.92]].map(([a,c])=>[b[0]+n[0]*a,y+c,b[2]+n[2]*a]);t=t.concat(plate(P,d))}
  if(o.fins)for(const f of o.fins)for(const k of[1,-1]){const s=k*f,[b,n,y]=at(s),{e,up}=prof(s),h=o.fh??.05,d=V.mul(V.nrm(V.crs([0,1,0],n)),.006),P=[[-.01,-.006],[e*.97,up-.012],[e*.93,up+h*.35],[e*.3,h],[-.01,h]].map(([a,c])=>[b[0]+n[0]*a,y+c,b[2]+n[2]*a]);t=t.concat(plate(P,d))}
  return t}
// blade that wraps the bumper corner, rising toward the wheel
function canard(L){let t=[];for(const c of L)t=t.concat(tube(26,8,(u,j)=>{const s=c.s0+(c.s1-c.s0)*u,y=c.y0+(c.y1-c.y0)*Math.pow(u,1.25),w=c.w*Math.pow(Math.sin(Math.PI*clamp(.06+u*.80)),.62),[o,h]=[[-.012,-.003],[w*.6,-.002+w*.05],[w-.002,w*.13-.002],[w,w*.13],[w-.002,w*.13+.002],[w*.6,.0025+w*.05],[-.012,.004],[-.012,0]][j],p=raw(s,y),n=nout(s);return[p[0]+n[0]*o,y+h,p[2]+n[2]*o]}));return both(t)}
function sill(o){return both(tube(90,9,(t,j)=>{const x=1.005-2.045*t,b=side(x,.215)[2],a=o.out*(1-.55*sst(.95,1,1-t)),r=(o.rear||0)*sst(.76,1,t),f=(o.fr||0)*sst(.88,1,1-t),h=o.h??.030,q=[[-.05,.010],[-.002,.012],[a*.45,.002+r*.4],[a-.004,-.012+r+f],[a,-.017+r+f],[a-.004,-.022+r+f],[a*.6,-h*.9+r*.4],[0,-h],[-.05,-h]][j];return[x,.182+q[1]-(o.drop||0),b+q[0]]}))}
function diffuser(o){const top=.346,bt=o.bt??.205,W=y=>.445+(top-y)*(.10/.10)*.95;let t=sheet(60,14,(u,v)=>{const y=top+(bt-top)*v,w=W(y),z=(u*2-1)*w,b=back(z,Math.max(y,.262));return[b[0]-.006-(o.bulge??.03)*Math.pow(v,1.7),y,z]});
  t=t.concat(sheet(60,3,(u,v)=>{const z=(u*2-1)*W(bt),b=back(z,.262);return[b[0]-.006-(o.bulge??.03)+v*.20,bt-.002+v*.004,z]}));
  t=t.concat(band((z,y,h)=>back(z,y,h),[[-.448,.343],[-.40,.350],[.40,.350],[.448,.343]],.014,.012));
  const n=o.fins??4,sp=o.span??.17,fy=o.fy??.170;for(let i=0;i<n;i++){const z=n>1?-sp+2*sp*i/(n-1):0,x0=back(z,.30)[0],d=o.fd??.05,P=[[.335,-.002],[.300,.010+d*.12],[.245,(o.bulge??.03)+d*.55],[fy+.012,(o.bulge??.03)+d],[fy,(o.bulge??.03)+d*.92],[fy,-.10],[.25,-.03]].map(([y,k])=>[x0-.006-k,y,z]);t=t.concat(plate(P,[0,0,o.fw??.007]))}
  // side blades under the bumper corners
  const L=(o.L??.86)*FT.sR,in0=.50;for(const k of[1,-1])t=t.concat(tube(60,9,(u,j)=>{const a=in0+(L-in0)*u,s=TOT-k*a,y=Math.min(botAt(s),.272)-.002,b=raw(s,Math.max(y+.02,.25)),m=nout(s),e=(o.out??.03)*(1-.4*sst(.9,1,u))*sst(-.05,.12,u)+.004,up=(o.up||0)*sst(.55,1,u),q=[[-.06,.006],[0,.010],[e*.5,.003+up*.5],[e-.003,-.006+up],[e,-.011+up],[e-.003,-.016+up],[e*.5,-.022+up*.4],[0,-.026],[-.06,-.026]][j];return[b[0]+m[0]*q[0],y+q[1],b[2]+m[2]*q[0]]}));
  if(o.pod)for(const k of[1,-1]){const S=a=>TOT-k*a,P=round([[S(.775),.452],[S(.80),.250],[S(1.16),.216],[S(1.17),.33],[S(1.04),.43],[S(.90),.462]],.03);t=t.concat(panel(skin,P,.014,.035));for(const a of[.80,1.12]){const b=raw(S(a),.3),m=nout(S(a)),d=V.mul(V.nrm(V.crs([0,1,0],m)),.007),Q=[[-.005,.40],[.022,.385],[.055,.26],[.052,.205],[-.005,.205]].map(([e,y])=>[b[0]+m[0]*e,y,b[2]+m[2]*e]);t=t.concat(plate(Q,d))}}
  return t}
// trunk spoiler: rides the trailing edge of the trunk lid
function spoiler(o){const W=o.W??.625;return tube(100,9,(t,j)=>{const z=-W+2*W*t,a=Math.abs(z)/W,[xe,ye,yf]=edge(z),h=o.h*(1-Math.pow(a,o.p??6)*.95)*(o.dip?1-o.dip*sst(.46,.34,a):1)+.002,ov=(o.over??.012)*(1-a*a*.5),ln=(o.len??.085)*(1-Math.pow(a,4)*.5),tw=.18+a*a*.5;
    const q=[[-ln,-.004],[-ln+.002,.0012],[-ln*.45,h*.30],[-ln*.08,h*.78],[ov-.002,h],[ov,h-.003],[ov-.002,h-.007],[.004,h*.35-.008],[-.006,-.02]][j],x=xe-q[0],yd=q[0]<0?ye+(yf-ye)*Math.min(1.1,-q[0]/.12)+.0015:ye;return[x,yd+q[1],z]})}
function wing(o){const hw=o.hw,c=o.c,foil=[];const nf=18;for(let i=0;i<nf;i++){const a=i/nf*2*Math.PI,x=(1-Math.cos(a))/2,th=.6*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x*x*x-.1036*x**4)*(o.th??1),cb=.055*4*x*(1-x);foil.push([x,(a<Math.PI?th:-th)-cb])}
  const at=z=>{const a=Math.abs(z)/hw;return[o.x+(o.sweep||0)*a*a,o.y+(o.curve||0)*a*a-(o.droop||0)*sst(.55,1,a)]},rk=o.rake??.12;
  const w=tube(70,nf,(t,j)=>{const z=-hw+2*hw*t,p=at(z),q=foil[j],X=-q[0]*c,Y=q[1]*c;return[p[0]+X*Math.cos(rk)+Y*Math.sin(rk)*0,p[1]+Y-X*Math.sin(rk),z]});
  const e=at(hw),E=round((o.end||[[.05,.05],[-1.05,.14],[-1.08,-.10],[-.1,-.12]]).map(([a,b])=>[a*c,b*(o.eh??1),.012]),.012,3).map(([a,b])=>[e[0]+a,e[1]+b,hw+.004]),ep=both(plate(E,[0,0,.007]));
  const uz=o.uz??.30,b=at(uz),bx=o.x-c*.30,y0=z=>deckT(clamp(z,-2.33,2),uz)[1]-.006,f0=bx+.075,f1=bx-.085;let U;const yt=b[1]-.028*c/.22+Math.sin(rk)*c*.3;
  if(o.truss)U=[[[f0,y0(f0)],[f0-.022,y0(f0)],[bx-.075,yt],[bx-.045,yt+.004]],[[f1+.02,y0(f1)],[f1,y0(f1)],[bx+.03,yt],[bx+.055,yt]],[[f0+.02,y0(f0)-.001],[f1-.01,y0(f1)-.001],[f1-.01,y0(f1)+.008],[f0+.02,y0(f0)+.008]]];else if(o.swan)U=[[[f0,y0(f0)],[f1,y0(f1)],[bx+.02,b[1]+.02],[bx-c*.10,b[1]+.055],[bx-c*.30,b[1]+.03],[bx-c*.32,b[1]+.045],[bx-c*.08,b[1]+.08],[bx+.05,b[1]+.045]]];else U=[[[f0,y0(f0)],[f1,y0(f1)],[bx-c*.34,yt+.006],[bx+c*.10,yt]]];
  const up=both(U.flatMap(P=>plate(P.map(p=>[p[0],p[1],uz]),[0,0,.010]))).concat(both(plate([[f0+.02,0],[f1-.02,0],[f1-.02,1],[f0+.02,1]].map(([x,k])=>[x,y0(x)+.004,uz+(k-.5)*.06]),[0,.006,0])));return{w,ep,up}}
// exhaust tips at the factory outlets
function tips(r,cut=0,off=0,len=.125){let t=[],inn=[];for(const[z,x0]of[[.292,-2.465],[.378,-2.452]]){const pr=[[r-.002,len],[r,.05],[r,.006],[r-.0008,.002],[r-.003,0],[r-.0055,.002],[r-.0065,.008],[r-.0075,.085]];t=t.concat(sheet(44,pr.length-1,(u,v)=>{const a=u*6.283185,[R,X]=pr[Math.round(v*(pr.length-1))];return[x0-off+X-(X<.02?cut*Math.sin(a):X<.06?cut*Math.sin(a)*.4:0),.2995+Math.sin(a)*R,z+Math.cos(a)*R]}));inn=inn.concat(tube(1,28,(u,j)=>[x0-off+.080+u*.012,.2995+Math.sin(j/28*6.2832)*(r-.006),z+Math.cos(j/28*6.2832)*(r-.006)]))}return[both(t),both(inn)]}
// ---- trims in the front bumper
// a skin cut out of the bumper's own surface: want(z,y) is positive inside the part, and the cut gets a real edge
const curve=(P,z)=>{if(z<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(z<=P[i][0])return P[i-1][1]+(P[i][1]-P[i-1][1])*(z-P[i-1][0])/(P[i][0]-P[i-1][0]);return P[P.length-1][1]};
function carve(want,off=.003,skip=()=>false){const o=[],q=PIECES.find(q=>q.slot==='fbump'&&q.mat==='paint'),{p,n,i}=q.g,key=k=>Math.round(p[k*3]*1e4)+'|'+Math.round(p[k*3+1]*1e4)+'|'+Math.round(p[k*3+2]*1e4),av=new Map();
  for(let k=0;k<p.length/3;k++){const e=key(k),a=av.get(e)||[0,0,0];av.set(e,V.add(a,[n[k*3],n[k*3+1],n[k*3+2]]))}
  const mixv=(a,b,t)=>({p:V.mix(a.p,b.p,t),n:V.mix(a.n,b.n,t),o:V.mix(a.o,b.o,t)}),out=(v,h)=>{const r=V.add(v.p,V.mul(V.nrm(v.o),h));r.pn=V.nrm(v.n);return r},f=v=>want(v.p[2],v.p[1]);
  for(let t=0;t<i.length;t+=3){const c=[0,1,2].map(k=>{const j=i[t+k];return{p:[p[j*3],p[j*3+1],p[j*3+2]],n:[n[j*3],n[j*3+1],n[j*3+2]],o:V.nrm(av.get(key(j)))}});if(c.some(v=>v.p[2]<.3||v.p[1]>.47))continue;
    const w=V.nrm(V.crs(V.sub(c[1].p,c[0].p),V.sub(c[2].p,c[0].p))),m=V.mul(V.add(c[0].p,V.add(c[1].p,c[2].p)),1/3);if(skip(V.dot(w,c[0].n)<0?V.mul(w,-1):w,m))continue;
    const st=[c];while(st.length){const T=st.pop(),L=[0,1,2].map(k=>Math.hypot(...V.sub(T[k].p,T[(k+1)%3].p))),k=L.indexOf(Math.max(...L));if(L[k]>.012){const h=mixv(T[k],T[(k+1)%3],.5);st.push([T[k],h,T[(k+2)%3]],[h,T[(k+1)%3],T[(k+2)%3]]);continue}
      const g=T.map(f),K=[],cut=[];for(let a=0;a<3;a++){const b=(a+1)%3;if(g[a]>0)K.push(T[a]);if(g[a]>0!==g[b]>0){const x=mixv(T[a],T[b],g[a]/(g[a]-g[b]));K.push(x);cut.push(x)}}
      for(let a=2;a<K.length;a++)o.push(out(K[0],off),out(K[a-1],off),out(K[a],off));
      if(cut.length===2){const[a,b]=cut,e=[out(a,off),out(b,off),out(b,-.001),out(a,-.001)];for(const r of e)delete r.pn;o.push(e[0],e[1],e[2],e[0],e[2],e[3])}}}
  return both(o)}
// where the straight-on ray at (z,y) meets a piece: x and the surface direction, so patterns can be drawn on it
const onto=(slot,sg)=>{let L=null;return(z,y,h=0)=>{L=L||PIECES.filter(q=>q.slot===slot&&(slot!=='fbump'||q.mat==='paint')).flatMap(q=>{const t=soupOf(q),r=[];for(let i=0;i<t.length;i+=3)if(t[i][2]>.3&&t[i][1]<.5)r.push([t[i],t[i+1],t[i+2]]);return r});
  const Z=Math.abs(z);let best=null,near=9,nb=null;for(const[a,b,c]of L){const d=(b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]);if(Math.abs(d)<1e-10)continue;const u=((Z-a[2])*(c[1]-a[1])-(c[2]-a[2])*(y-a[1]))/d,v=((b[2]-a[2])*(y-a[1])-(Z-a[2])*(b[1]-a[1]))/d,x=a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v;if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){if(!best||x*sg>best[0]*sg)best=[x,a,b,c]}else{const e=Math.hypot(a[2]-Z,a[1]-y);if(e<near){near=e;nb=[a[0],a,b,c]}}}
  const[x,a,b,c]=best||nb;let n=V.nrm(V.crs(V.sub(b,a),V.sub(c,a)));if(n[0]*sg<0)n=V.mul(n,-1);n=[n[0],n[1],n[2]*(z<0?-1:1)];const r=V.add([x,y,z],V.mul(n,h));r.n=n;return r}};
const onBump=onto('fbump',1),onRefl=onto('rrefl',-1);
// the recessed panel above each intake, between its crease and the edge of the opening
const CREASE=[[.405,.347],[.45,.372],[.50,.382],[.58,.394],[.65,.402],[.72,.409],[.75,.410]],BROW=[[.405,.309],[.50,.3275],[.60,.344],[.64,.350],[.68,.365],[.70,.383],[.725,.408]];
const slit=(z,y)=>Math.min(curve(CREASE,z)-.0025-y,y-curve(BROW,z)+.0045,z-.404,.735-z),shelfPanel=(off=.003)=>carve(slit,off);
// the blade that runs under each intake and up its outer side. The channel behind it stays body color
const blade=(from,top,cheek)=>carve((z,y)=>Math.min(z-from,.7585+(y-.22)*.05-z,top(z)-y,Math.max(z<.72&&cheek?curve(BROW,z)-.007-y:.236-y,z-.722)),.0032);
const ductRing=()=>blade(.428,()=>.396,true);
const cornerSplit=v=>v==='spike'?blade(.535,z=>.396-Math.max(0,.75-z)*.4,false):blade(.465,z=>.300+(z-.722)*.75,false);
const ventBlades=()=>{const fin=(a,b)=>{const t=onBump(a,curve(BROW,a)+.004),l=onBump(b,.188),z=(a+b)/2,P=[[t[0]-.004,t[1]],[l[0]-.004,.196],[l[0]-.060,.200],[t[0]-.050,t[1]]].map(([x,y])=>[x,y,z]);return both(plate(P,[0,0,.008]))};return shelfPanel().concat(blade(.465,()=>.240,false),fin(.575,.588),fin(.672,.684))};
const vblade=()=>both((()=>{const s=y=>FT.sF*(.985-.03*sst(.55,.20,y)),P=[[.560,.002],[.540,.014],[.40,.020],[.30,.032],[.20,.050],[.165,.052],[.160,-.004],[.560,-.006]].map(([y,o])=>{const b=raw(s(y),y),n=nout(s(y));return[b[0]+n[0]*o,y,b[2]+n[2]*o]}),n=nout(s(.35));return plate(P,V.mul(V.nrm(V.crs([0,1,0],n)),.012))})());
const guard=()=>{const c=[WB,.350],P=[];for(let i=0;i<=16;i++){const a=Math.PI+.44-.98*i/16;P.push([c[0]+Math.cos(a)*.392,c[1]+Math.sin(a)*.392])}for(let i=0;i<=16;i++){const a=Math.PI-.54+.98*i/16,w=.010+.052*Math.pow(i/16,1.4);P.push([c[0]+Math.cos(a)*(.392+w),c[1]+Math.sin(a)*(.392+w)])}return both(panel(side,P.filter(p=>p[1]>.172),.007,.03,.002))};
const strap=()=>{const b=front(.44,.425),n=front(.44,.425).n;return tube(22,8,(t,j)=>{const o=t<.22?t/.22*.030:.030+.007*Math.sin(t*3.1),y=.425-(t<.22?0:(t-.22)*.205),[w,k]=[[-1,0],[-1,1],[-.8,1.6],[.8,1.6],[1,1],[1,0],[.8,-.6],[-.8,-.6]][j];return[b[0]+n[0]*o+k*.0022,y+(t<.22?k*.0022:0),b[2]+w*.0165]}).concat(tube(26,8,(t,j)=>{const a=t*6.2832,c=j/8*6.2832,R=.0215+Math.sin(c)*.0045;return[b[0]+n[0]*.037+Math.cos(c)*.0045,.255+Math.sin(a)*R,b[2]+Math.cos(a)*R]},false))};
// license plate sits flat, just clear of the trunk panel
let _pm;const pmap=(z,y,o=0)=>{if(!_pm){const a=back(0,.845)[0],c=back(0,.705)[0],k=(a-c)/.14;let m=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const Y=.695+j*.0165,Z=i*.0157;m=Math.min(m,back(Z,Y)[0]-(c+k*(Y-.705)))}_pm=[c+m-.004,k]}const r=[_pm[0]+_pm[1]*(y-.705)-o,y,z];r.n=V.nrm([-1,_pm[1],0]);return r};
const plateGeo=()=>panel(pmap,SH.plate,.004,.08,.002),plateFrame=(w=.012)=>{const g=(w-.012)/2,P=round([[-.1525-g,.852+g],[-.1525-g,.700-g],[.1525+g,.700-g],[.1525+g,.852+g]],.011);return band(pmap,P,w,.009,true,-.004)};
const reflF=()=>both(panel(side,round([[1.955,.493,.007],[1.955,.464,.007],[1.838,.452,.007],[1.838,.480,.007]],.007),.005,.02,.003));
const comb0=.4478;
const comb=()=>{let t=[];for(let r=0;r<3;r++)for(let i=0;i<20;i++){const z=.507+i*.0115+(r%2)*.00575,y=comb0+.0015+r*.0072;if(z>.716)continue;t=t.concat(duo(P=>band(onRefl,P,.0018,.004,false,-.002),[[z-.0042,y-.0030],[z,y+.0022],[z+.0042,y-.0030]]))}return t};
const slats=()=>{let t=[];for(let r=0;r<4;r++)t=t.concat(duo(P=>band(onRefl,P,.0030,.0045,false,-.002),[[.508-r*.0035,comb0+r*.0062],[.716,comb0+r*.0062]]));return t};
// ---- piece helpers
const piece=s=>PIECES.filter(q=>q.slot===s);
const soupOf=(q,f=p=>p)=>{const t=[],g=q.g;for(const i of g.i)t.push(f([g.p[i*3],g.p[i*3+1],g.p[i*3+2]]));return t};
const hoodY=(x,z)=>.020*sst(1.05,1.25,x)*sst(1.86,1.60,x)*sst(.33,.24,Math.abs(z));
const gtsHood=()=>piece('hood').filter(q=>q.mat==='paint').flatMap(q=>soupOf(q,p=>[p[0],p[1]+hoodY(p[0],p[2])+.0015,p[2]]));
const hoodMap=mk((x,z)=>{const p=deckT(x,z);return[x,p[1]+hoodY(x,z),z]},.012,()=>[0,1,0]);
const HS=round([[1.64,-.215,.02],[1.555,-.245,.025],[1.525,0,.1],[1.555,.245,.025],[1.64,.215,.02],[1.625,0,.1]],.03);
const hoodSlot=()=>patch(hoodMap,HS,.004,.025),hoodLip=()=>band(hoodMap,[[1.560,-.250],[1.522,-.12],[1.516,0],[1.522,.12],[1.560,.250]],.020,.016);
// open edges of a piece, for accent lines
function rim(slot,w,sel=()=>true){const E=new Map(),K=p=>p.map(v=>Math.round(v*2e3)).join();const o=[];for(const q of piece(slot)){const t=soupOf(q);for(let i=0;i<t.length;i+=3)for(let j=0;j<3;j++){const a=t[i+j],b=t[i+(j+1)%3],k=[K(a),K(b)].sort().join('|');E.set(k,E.has(k)?null:[a,b])}}for(const e of E.values())if(e&&sel(V.mix(e[0],e[1],.5)))o.push(...rod(e[0],e[1],w,6));return o}
// ---- wheels, axis z, outside face +z
const SPK={ // repeats; r0,a0,r1,a1,w0,w1 (r fraction of rim, a fraction of repeat); mirrored; 1 = thin
  star:[10,[[.285,.86,.955,.045,.0165,.0125]],1],cir:[5,[[.20,.055,.965,.255,.034,.0215]],1],fir:[5,[[.20,.060,.965,.262,.029,.0175],[.80,.222,.965,.155,.010,.010]],1],ria:[5,[[.20,.065,.965,.250,.032,.0205]],1],rid:[5,[[.20,.055,.965,.258,.028,.0165]],1],r101:[5,[[.20,.095,.965,.175,.030,.0185]],1],
  rev7:[7,[[.20,0,.52,0,.032,.026],[.50,.0,.965,.262,.019,.0145]],1],chr:[10,[[.20,0,.50,0,.024,.021],[.48,0,.965,.262,.0155,.0125]],1],ccr:[5,[[.20,.035,.965,.095,.025,.0165],[.34,.10,.965,.335,.022,.0155]],1],
  lm:[10,[[.235,-.34,.95,.175,.0175,.0130]],1],rt:[10,[[.235,-.42,.95,.215,.0185,.0140]],1],lmr:[10,[[.20,0,.46,0,.023,.020],[.44,0,.95,.262,.0150,.0120]],1]};
function wheel(o,fr,wd){const R=o.d*.0254/2+.014,W=wd*.0254+.023,z1=W/2,ld=o.lip??.010,face=z1-ld-.004,out={};
  out.rim=revolve([[R+.0035,z1-.006],[R+.003,z1-.001],[R+.0005,z1],[R-.006,z1-.001],[R-.0105,z1-.005],[R-.0135,z1-.012],[R-.0165,face-.008],[R-.021,face-.022],[R-.030,face-.050],[R-.038,-.01],[R-.036,-z1+.05],[R-.022,-z1+.02],[R+.003,-z1]],96);
  const hz=face-(o.cave??.035),[n,L]=SPK[o.k],U=6.283185/n,S=[],RR=R-.014,dz=r=>hz+(face-hz)*Math.pow(clamp((r-.26)/.70),1.5);
  const one=(q,k,m)=>{const[r0,a0,r1,a1,w0,w1]=q,P=(r,a)=>[Math.cos(a)*r*RR,Math.sin(a)*r*RR,0],p0=P(r0,k*U+m*a0*U),p1=P(r1+.022,k*U+m*a1*U),d=V.nrm(V.sub(p1,p0)),s=[-d[1],d[0],0],end=r1>.9;
    return tube(14,8,(t,j)=>{const c=V.mix(p0,p1,t),r=Math.hypot(c[0],c[1])/RR,w=(w0+(w1-w0)*t)*.5*(o.sw??1)*(1+(end?.75*sst(.86,1,t):0)+(r0<.3?.55*sst(.20,0,t):0)),dp=(.040-.012*t)*(1-.35*(end?sst(.8,1,t):0));const[h,z]=[[-.62,0],[.62,0],[.90,-.0022],[1,-.0062],[.82,-dp],[-.82,-dp],[-1,-.0062],[-.90,-.0022]][j];return[c[0]+s[0]*w*h,c[1]+s[1]*w*h,dz(r)+z]})};
  for(let k=0;k<n;k++)for(const q of L){S.push(...one(q,k,1));if(q[1]||q[3])S.push(...one(q,k,-1))}
  const hr=o.k==='star'?.088:.080;out.face=S.concat(revolve([[.0365,hz-.012],[.0365,hz-.001],[.0385,hz+.001],[hr-.016,hz+.001],[hr-.004,hz-.003],[hr,hz-.010],[hr+.002,hz-.050]],60));out.hole=revolve([[0,hz-.011],[.0365,hz-.011]],24).concat(revolve([[.03,-.03],[.10,-.03]],24));
  out.cap=revolve([[0,hz+.0065],[.026,hz+.0062],[.0325,hz+.0045],[.0350,hz+.001],[.0350,hz-.01]],40);out.capr=revolve([[.0322,hz+.0052],[.0345,hz+.0040],[.0360,hz+.0008]],40);
  let bl=[],ho=[];for(let i=0;i<5;i++){const a=(i+(['cir','fir','ria','rid'].includes(o.k)?.5:0))/5*6.2832,x=Math.cos(a)*.060,y=Math.sin(a)*.060,M=M4.tr(x,y,0),st=o.studs;ho=ho.concat(xf(revolve([[0,hz+.0014],[.0150,hz+.0014]],20),M));bl=bl.concat(xf(tube(1,6,(t,j)=>[Math.cos(j*1.0472)*.0090,Math.sin(j*1.0472)*.0090,hz-.002+t*(st?.030:.009)]),M),xf(revolve([[0,hz+(st?.034:.0095)],[st?.0065:.0062,hz+(st?.0335:.009)],[.0082,hz+(st?.028:.0070)]],18),M))}out.bolts=bl;out.pock=ho;
  if(o.riv){let rv=[];for(let i=0;i<(o.rn??30);i++){const a=(i+.5)/(o.rn??30)*6.2832,r=R-.0265;rv=rv.concat(xf(tube(1,8,(t,j)=>[Math.cos(j*.7854)*.0034,Math.sin(j*.7854)*.0034,face-.002+t*.0065]),M4.tr(Math.cos(a)*r,Math.sin(a)*r,0)))}out.riv=rv;out.ring=revolve([[R-.0385,face-.010],[R-.0370,face-.0008],[R-.0355,face+.0004],[R-.0185,face+.0004],[R-.0160,face-.001]],96)}
  if(o.edge)out.edge=revolve([[R-.012,z1-.0045],[R-.0085,z1+.0012],[R-.002,z1+.0022],[R+.0034,z1+.0006],[R+.0038,z1-.006]],96);
  {const a=.33+U/2,r=R-.022;out.valve=rod([Math.cos(a)*r,Math.sin(a)*r,face-.016],[Math.cos(a)*(r-.016),Math.sin(a)*(r-.016),face+.012],.0042)}
  return out}
// what goes round the real 666M model: barrel to the true width, hub, bolt seats, bolts, cap ring and valve. z = 0 is the lip face
function oemKit(wd,studs){const[rl,zi]=OEM.join,b=-(wd*.0254+.023),out={};
  out.barrel=revolve([[rl+.0012,zi+.016],[rl+.0010,zi-.003],[.2365,zi-.014],[.2335,zi-.028],[.2335,zi-.045],[.2372,b*.60],[.2425,b+.034],[.2465,b+.027],[.2455,b+.020],[.2540,b+.011],[.2680,b+.004],[.2715,b],[.2716,b+.004]],120).concat(revolve([[.2620,-.013],[.2700,-.0075],[.2716,-.0035],[.2715,-.0002]],120));
  out.hub=revolve([[.0345,OEM.hub-.001],[.0345,-.0980],[.0785,-.0980],[.0800,-.0700],[.0810,-.0330]],60);let w=[],bl=[],wa=[];
  for(let i=0;i<5;i++){const a=i/5*6.2832,M=M4.tr(Math.cos(a)*.060,Math.sin(a)*.060,0);w=w.concat(xf(revolve([[.0157,-.0410],[.0150,-.0700],[.0120,-.0780],[0,-.0790]],22),M));
    const h=studs?-.030:-.0520;bl=bl.concat(xf(tube(1,6,(t,j)=>[Math.cos(j*1.0472+i)*.0098,Math.sin(j*1.0472+i)*.0098,-.0760+t*(h-.0015+.0760)]),M),xf(revolve([[0,h],[.0070,h],[.0092,h-.0014]],24),M),xf(revolve([[.0098,-.0690],[.0128,-.0700],[.0132,-.0745]],24),M));if(!studs)wa=wa.concat(xf(revolve([[0,h+.0002],[.0042,h+.0002]],12),M))}
  out.well=w;out.bolts=bl;out.dimple=wa;const c=OEM.hub+.0034;out.capr=revolve([[.0314,c-.0004],[.0330,c+.0006],[.0350,c-.0004],[.0357,c-.0024],[.0357,c-.009]],72);out.capd=revolve([[0,c+.0008],[.020,c+.0006],[.0318,c-.0006]],48);out.capz=c;
  {const a=.94,r=.2465;out.valve=rod([Math.cos(a)*r,Math.sin(a)*r,-.030],[Math.cos(a)*(r-.022),Math.sin(a)*(r-.022),-.004],.0042)}return out}
// tyre with the model's own sidewall and tread texture, at the right size for each wheel
function tyre(d,fr,wd,sw){const R=d*.0254/2+.014,TR=fr?TRF:TRR,tw=sw/2000,z1=(wd*.0254+.023)/2,sh=TR-R,N=96,P=[];const C=[[R-.004,z1-.014],[R+.0044,z1-.0046],[R+.0088,z1+.0036],[R+sh*.32,Math.max(tw+.0012,z1+.0062)],[R+sh*.55,tw+.0045],[R+sh*.78,tw+.0005],[TR-.0085,tw-.008],[TR-.0025,tw-.019],[TR-.0004,tw-.034],[TR,tw-.06],[TR,0],[TR,-tw+.06],[TR-.0025,-tw+.019],[TR-.0085,-tw+.008],[R+sh*.55,-tw-.0045],[R+.004,-z1]];
  const p=[],n=[],uv=[],ix=[],M=C.length,nr=C.map((c,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(M-1,i+1)],dr=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dr,dz);return[-dz/l,dr/l]});const add=(j,a,u,v)=>{const s=Math.sin(a),c=Math.cos(a),e=nr[j];p.push(c*C[j][0],s*C[j][0],C[j][1]);n.push(c*e[0],s*e[0],e[1]);uv.push(u,v);return p.length/3-1};
  const st=(j0,j1,f)=>{const g=[];for(let i=0;i<=N;i++){const a=i/N*6.283185;g.push([]);for(let j=j0;j<=j1;j++)g[i].push(add(j,a,...f(j,a,i)))}for(let i=0;i<N;i++)for(let j=0;j<j1-j0;j++)ix.push(g[i][j],g[i+1][j],g[i+1][j+1],g[i][j],g[i+1][j+1],g[i][j+1])};
  const wall=(j,a)=>[.5+Math.cos(a)*C[j][0]/(2*SWR),.5-Math.sin(a)*C[j][0]/(2*SWR)];st(0,6,wall);const cut=ix.length;st(13,15,(j,a)=>[.70,.60]);
  st(6,13,(j,a,i)=>{const k=i%8,t=(k<4?k:8-k)/4;return[.696+t*.112,.634+clamp((tw-C[j][1])/(2*tw))*.208]});const G=i=>({p:new Float32Array(p),n:new Float32Array(n),uv:new Float32Array(uv),i:new Uint32Array(i)});return{t:G(ix.slice(cut)),w:G(ix.slice(0,cut))}}
// sidewall lettering and ribs, drawn to scale: size mark, load rating, rim guard, shoulder ribs
const SWR=.345;
function sideArt(sw,ar,d,li){const S=2048,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),k=S/(2*SWR),R=d*.0127+.014,TR=sw>=280?TRR:TRF,sh=TR-R;g.fillStyle='#4a4a4c';g.fillRect(0,0,S,S);g.translate(S/2,S/2);
  const ring=(r,w,col)=>{g.beginPath();g.arc(0,0,r*k,0,7);g.lineWidth=w*k;g.strokeStyle=col;g.stroke()};
  ring(R+.0075,.0035,'#3a3a3c');ring(R+.0098,.0012,'#66666a');ring(R+.0118,.0008,'#38383a');for(let i=0;i<4;i++)ring(R+sh*.80+i*.0021,.0008,i%2?'#3a3a3c':'#58585b');ring(R+sh*.26,.0007,'#5a5a5d');
  g.strokeStyle='#424244';g.lineWidth=.0011*k;for(let i=0;i<360;i++){const a=i/360*6.28319,r0=R+sh*.70,r1=R+sh*.765;g.beginPath();g.moveTo(Math.cos(a)*r0*k,Math.sin(a)*r0*k);g.lineTo(Math.cos(a)*r1*k,Math.sin(a)*r1*k);g.stroke()}
  const text=(t,a0,r,h,gap,wt)=>{g.font=`${wt||700} ${h*k*1.38}px Barlow,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';const W=[...t].map(q=>g.measureText(q).width+gap*k),T=W.reduce((x,y)=>x+y,0);let a=a0-T/2/(r*k);[...t].forEach((q,i)=>{a+=W[i]/2/(r*k);g.save();g.rotate(a+Math.PI/2);g.translate(0,-r*k);g.fillStyle='#2f2f31';g.fillText(q,1.6,2);g.fillStyle='#737377';g.fillText(q,0,0);g.restore();a+=W[i]/2/(r*k)})};
  const m=R+sh*.49;for(const a of[-Math.PI/2,Math.PI/2])text(`${sw}/${ar} ZR${d}`,a,m,.0125,.0016);for(const a of[-.35,Math.PI-.35])text('TUBELESS  RADIAL',a,m+.004,.0042,.0009,600);for(const a of[.05,Math.PI+.05])text(li+'  EXTRA LOAD',a,m-.004,.0050,.0009,600);for(const a of[.42,Math.PI+.42])text('OUTSIDE',a,m+.003,.0042,.0014,600);
  return c}
function brake(rad,big,fr){const disc=revolve([[.084,.012],[.088,.0135],[rad-.004,.0135],[rad,.011],[rad,-.013],[.084,-.013]],96),hat=revolve([[0,.050],[.066,.050],[.074,.047],[.079,.040],[.081,.012]],48),a0=fr?2.76:.40,aw=big?.46:fr?.41:.33;
  // fixed caliper: rounded body over the disc, two piston bosses, a bridge groove between them
  const ri=rad-(fr?.066:.058),ro=rad+.021,h=ro-ri,m0=(ri+ro)/2,Q=[[ri+.004,-.034],[ri,-.020],[ri,.026],[ri+.003,.040],[ri+.011,.0485],[ri+h*.30,.0520],[ri+h*.50,.0530],[ri+h*.70,.0520],[ro-.013,.0480],[ro-.004,.0390],[ro,.0260],[ro+.001,0],[ro,-.026],[ro-.006,-.038],[ri+h*.55,-.043],[ri+.014,-.041]];
  const cal=tube(56,16,(t,j)=>{const x=2*t-1,a=a0+aw*x,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(x),7)),.40),[r,q]=Q[j],R=m0+(r-m0)*(.34+.66*e),up=j>3&&j<9,s=(Math.abs(x)-(big?.52:.47))*aw*m0,rr=(R-(ri+h*.46)),bo=up?sst(.0275,.0205,Math.hypot(s,rr)):0,gv=up&&big?sst(.016,.010,Math.abs(x)*aw*m0):0;return[Math.cos(a)*R,Math.sin(a)*R,q*(.55+.45*e)+bo*.0060-gv*.0055]});
  const rib=[-1,1].flatMap(k=>{const a=a0+aw*k*(big?.52:.47),r=ri+h*.46;return xf(revolve([[0,.0592],[.0112,.0592],[.0126,.0583]],28),M4.tr(Math.cos(a)*r,Math.sin(a)*r,0))});
  let dr=[];for(let i=0;i<(big?48:36);i++){const q=i/(big?48:36)*6.2832,r=.102+(i%4)*(rad-.118)/3.4;dr=dr.concat(xf(revolve([[0,.01365],[.0032,.01365]],8),M4.tr(Math.cos(q)*r,Math.sin(q)*r,0)))}const face=finish(disc,32),n=face.p.length/3;face.uv=new Float32Array(n*2);for(let i=0;i<n;i++){face.uv[i*2]=.5+face.p[i*3]/.42;face.uv[i*2+1]=.5-face.p[i*3+1]/.42}
  const top=(a,R)=>{const x=(a-a0)/aw,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(x),7)),.40),r=m0+(R-m0)/(.34+.66*e);let j=5;while(j<8&&Q[j+1][0]<r)j++;const z=Q[j][1]+(Q[j+1][1]-Q[j][1])*(r-Q[j][0])/(Q[j+1][0]-Q[j][0]);return z*(.55+.45*e)+sst(.0275,.0205,Math.hypot((Math.abs(x)-.47)*aw*m0,R-(ri+h*.46)))*.0060},ac=a0+(fr?-.17:.145);
  // the M on BMW's own calipers, one for each side of the car so it never reads backwards
  const mark=k=>{const p=[],m=[],uv=[],ix=[];for(let i=0;i<=10;i++)for(let j=0;j<=4;j++){const u=i/10,v=j/4,a=ac-(u-.5)*.042/m0,R=ri+h*(.27+.38*v),q=top(a,R)+.0011;p.push(Math.cos(a)*R,Math.sin(a)*R,q);m.push(0,0,1);uv.push(k>0?u:1-u,1-v);if(i<10&&j<4){const s=i*5+j;ix.push(s,s+1,s+6,s,s+6,s+5)}}return{p:new Float32Array(p),n:new Float32Array(m),uv:new Float32Array(uv),i:new Uint32Array(ix)}};
  return{disc:face,hat,cal,dr,...(big?{rib}:{mR:mark(1),mL:mark(-1)})}}
// rotor face: turning marks, the swept band, and a chamfer round every drilled hole
function discArt(rad,big){const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),k=S/.42;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle='#d6d6d6';g.fillRect(0,0,S,S);g.translate(S/2,S/2);
  for(let r=.080*k;r<(rad+.004)*k;r+=1){const v=Math.round(196+rnd()*46-(r<.089*k||r>(rad-.0055)*k?70:0));g.beginPath();g.arc(0,0,r,0,7);g.lineWidth=1.4;g.strokeStyle=`rgb(${v},${v},${v+1})`;g.stroke()}
  const N=big?48:36;for(let i=0;i<N;i++){const q=i/N*6.2832,r=.102+(i%4)*(rad-.118)/3.4,x=Math.cos(q)*r*k,y=-Math.sin(q)*r*k;g.beginPath();g.arc(x,y,.0046*k,0,7);g.fillStyle='#8a8a8c';g.fill();g.beginPath();g.arc(x,y,.0042*k,.5,2.6);g.lineWidth=.0009*k;g.strokeStyle='#ffffff';g.stroke()}return c}
// three stripes and an M, drawn flat
function markArt(){const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d'),sl=(x,w,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x,168);g.lineTo(x+w,168);g.lineTo(x+w+52,24);g.lineTo(x+52,24);g.fill()};sl(18,40,'#6db7ea');sl(66,40,'#1d3f94');sl(114,40,'#e0202c');
  g.fillStyle='#f2f3f4';const X=(x,y)=>x+(168-y)*.361;g.beginPath();[[168,168],[168,24],[232,24],[272,104],[330,24],[398,24],[398,168],[342,168],[342,84],[282,160],[254,160],[220,88],[220,168]].forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](X(x,y),y));g.fill();return c}
// amber lens: small pyramids that catch the light on one flank each
function lensArt(){const S=64,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');for(const[p,col]of[[[0,0,S,0],'#ff9a3c'],[[S,0,S,S],'#d9560c'],[[S,S,0,S],'#9c3204'],[[0,S,0,0],'#ec7016']]){g.fillStyle=col;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(S/2,S/2);g.fill()}return c}
