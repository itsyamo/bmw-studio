// Draws the printed sheets in a browser canvas: keys.webp (all legends and small screens) and face.webp (instruments).   node art.mjs
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
import {CELLS,AT,PX,WIDE,HIGH,FACE,FW,FH} from './atlas.mjs';import {site} from './kit.mjs';
const {chromium}=await import(pathToFileURL(path.join(site,'e46/s54-engine/node_modules/playwright-core/index.mjs')).href),sharp=createRequire(import.meta.url)(path.join(site,'e46/s54-engine/node_modules/sharp')),out=path.join(site,'e46/cabin');
const b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));
const r=await p.evaluate(({CELLS,AT,PX,WIDE,HIGH,FACE,FW,FH})=>{
  const F='"Arial Narrow"',cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  // the stripes and letters traced from the badge in the car model's own texture: units of letter height
  const mark=(C,x,y,h,three)=>{C.save();C.translate(x,y);C.scale(h,-h);const q=(c,P)=>{C.fillStyle=c;C.beginPath();P.forEach(a=>C.lineTo(...a));C.fill()};q('#1c78ba',[[0,0],[.62,1],[.96,1],[.35,0]]);q('#2a2c6e',[[.385,0],[1.0,1],[1.33,1],[.72,0]]);q('#c8201a',[[.755,0],[1.37,1],[1.72,1],[1.08,0]]);const s='#d4d4d2';q(s,[[1.12,0],[1.75,1],[2.05,1],[2.02,.55],[2.26,1],[2.52,1],[2.52,0],[2.20,0],[2.22,.52],[1.96,0],[1.78,0],[1.80,.52],[1.48,0]]);if(three)q(s,[[2.76,1],[3.92,1],[3.92,.62],[3.84,.52],[3.92,.42],[3.92,0],[2.76,0],[2.76,.30],[3.50,.30],[3.50,.42],[3.10,.42],[3.10,.62],[3.50,.62],[3.50,.72],[2.76,.72]]);C.restore()};
  const c=cv(WIDE,HIGH),C=c.getContext('2d'),S=PX;C.fillStyle='#2b2b2c';C.fillRect(0,0,WIDE,HIGH);
  // seven-by-five dot digits for the screens
  const DOT={'0':'69996','1':'26227','2':'e1687','3':'e161e','4':'99f11','5':'f8e1e','6':'68e96','7':'f1244','8':'69696','9':'69716'};
  for(const[k,[W,H,d]]of Object.entries(CELLS)){const a=AT[k];C.save();C.beginPath();C.rect(a.x,a.y,a.W,a.H);C.clip();C.translate(a.x,a.y);C.scale(PX,PX);C.fillStyle=C.strokeStyle='#e9e9e6';C.lineCap='round';C.lineJoin='round';
    const T=(s,x,y,h,al='center')=>{C.font=`700 ${h*1.40}px ${F}`;C.textAlign=al;C.textBaseline='alphabetic';C.fillText(s,x,y+h*.5)},P=(q,line,w)=>{C.beginPath();q.forEach(([x,y])=>C.lineTo(W/2+x,H/2-y));C.closePath();if(line){C.lineWidth=w;C.stroke()}else C.fill()},L=(q,w)=>{C.lineWidth=w;C.beginPath();q.forEach(([x,y])=>C.lineTo(W/2+x,H/2-y));C.stroke()},G=f=>{const o=C.fillStyle;C.fillStyle=f;C.fillRect(-1,-1,W+2,H+2);C.fillStyle=o},A=(x,y,t)=>{C.save();C.translate(W/2+x-1.2,H/2-y);C.rotate(-t);C.lineWidth=.42;C.beginPath();[[-1.7,-.7],[.1,-.7],[.1,-1.6],[1.9,0],[.1,1.6],[.1,.7],[-1.7,.7]].forEach(q=>C.lineTo(...q));C.closePath();C.stroke();C.restore()},D=(s,x,y,h)=>{C.font=`700 ${h*1.36}px Consolas,monospace`;C.textAlign='center';C.textBaseline='alphabetic';C.fillText(s,x,y+h*.47)},MB=(x,y,h,t)=>mark(C,x,y,h,t);
    new Function('C','W','H','S','T','P','L','G','A','D','MB',d)(C,W,H,S,T,P,L,G,A,D,MB);C.restore()}
  // ---- instruments, drawn in metres with v up
  const f=cv(FW,FH),X=f.getContext('2d'),k=FW/FACE[2];X.fillStyle='#454544';X.fillRect(0,0,FW,FH);
  {const im=X.getImageData(0,0,FW,FH);let s=9;for(let i=0;i<im.data.length;i+=4){s=(s*1103515245+12345)&0x7fffffff;const n=((s>>16)%15-7)*.8;for(let q=0;q<3;q++)im.data[i+q]+=n}X.putImageData(im,0,0)}
  X.setTransform(k,0,0,-k,-FACE[0]*k,(FACE[1]+FACE[3])*k);const mm=.001,INK='#f3f3ef';
  const txt=(s,x,y,h,c=INK,al='center',w=700)=>{X.save();X.translate(x,y);X.scale(1,-1);X.fillStyle=c;X.font=`${w} ${h*1.40*1000}px ${F}`;X.scale(.001,.001);X.textAlign=al;X.textBaseline='alphabetic';X.fillText(s,0,h*500);X.restore()};
  const pol=(cx,cy,r,a)=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)],tick=(cx,cy,a,r0,r1,w,c=INK)=>{X.strokeStyle=c;X.lineWidth=w;X.lineCap='butt';X.beginPath();X.moveTo(...pol(cx,cy,r0,a));X.lineTo(...pol(cx,cy,r1,a));X.stroke()},dot=(cx,cy,a,r,s,c=INK)=>{X.fillStyle=c;X.beginPath();X.arc(...pol(cx,cy,r,a),s,0,7);X.fill()};
  const dial=(cx,cy,r,cut)=>{X.save();X.beginPath();X.rect(cx-r*1.2,cut,r*2.4,r*3);X.clip();X.beginPath();X.arc(cx,cy,r,0,7);X.closePath();const g=X.createLinearGradient(0,cy+r,0,cy-r);g.addColorStop(0,'#7e8385');g.addColorStop(1,'#8b9092');X.fillStyle=g;X.fill();X.restore()};
  const V=.002,R=.0477,U=-.0507,Q=.0507;dial(U,V,R,-.0402);dial(Q,V,R,-.0402);dial(-.129,-.0153,.0268,-.0402);dial(.129,-.0153,.0268,-.0402);
  // speed: outer miles, inner kilometres
  const A=m=>230-m*1.4833;for(let m=0;m<=180;m+=10){tick(U,V,A(m),.0392,.0455,.00115)}for(let m=5;m<180;m+=10)dot(U,V,A(m),.0412,.00058);
  for(let m=20;m<=180;m+=20){const[x,y]=pol(U,V,.0338,A(m));txt(m,x+(m===20?.0006:0),y,.0052)}
  for(let q=20;q<=300;q+=20){const a=A(q*.62137);tick(U,V,a,.0245,.0272,.0005);const[x,y]=pol(U,V,.0211,a);txt(q,x,y,.0027)}for(let q=10;q<300;q+=20)dot(U,V,A(q*.62137),.0262,.00036);
  txt('km/h',U+.0010,-.0125,.0019);X.save();X.translate(U-.0070,-.0262);X.scale(1,-1);mark(X,0,0,.0054,0);X.restore();txt('MPH',U+.0010,-.0316,.0036);
  // engine speed
  const B=n=>210.7-n*26.92;for(let n=0;n<=9;n++){tick(Q,V,B(n),.0392,.0455,.00115);const[x,y]=pol(Q,V,.0342,B(n));if(n)txt(n,x,y,.0054);else txt(n,x+.001,y+.0008,.0054)}for(let n=.5;n<9;n++)dot(Q,V,B(n),.0418,.00058);
  txt('1/min',Q,.0236,.0024);txt('x1000',Q,.0192,.0024);
  // oil temperature inside it
  const O=[Q,-.0311];for(const a of[160,90,20])tick(...O,a,.0165,.0205,.0005);for(const a of[137,113,67,43])dot(...O,a,.0188,.00036);txt('120',Q-.0128,-.0262,.0026);txt('210',Q,-.0183,.0026);txt('300',Q+.0142,-.0262,.0026);txt('°F',Q+.0198,-.0342,.0028);
  const oil=(x,y,s,c=INK)=>{X.save();X.translate(x,y);X.scale(s,s);X.strokeStyle=X.fillStyle=c;X.lineWidth=.16;X.lineJoin='round';X.beginPath();[[-1.1,.45],[.5,.45],[1.7,1.0],[.6,-.5],[-1.0,-.5]].forEach(p=>X.lineTo(...p));X.closePath();X.stroke();X.beginPath();X.moveTo(-1.1,.3);X.lineTo(-1.7,.7);X.moveTo(-.3,.45);X.lineTo(-.3,.85);X.moveTo(-.75,.9);X.lineTo(.15,.9);X.stroke();X.beginPath();X.arc(2.0,.1,.16,0,7);X.fill();X.restore()};
  const therm=(x,y,s,waves,c=INK)=>{X.save();X.translate(x,y);X.scale(s,s);X.strokeStyle=c;X.lineWidth=.2;X.beginPath();X.moveTo(0,-.6);X.lineTo(0,1.6);for(const q of[1.5,.95,.4]){X.moveTo(0,q);X.lineTo(.75,q)}X.stroke();X.fillStyle=c;X.beginPath();X.arc(0,-.7,.3,0,7);X.fill();if(waves)for(const q of[-.7,-1.25]){X.beginPath();for(let i=0;i<=24;i++)X.lineTo(-1.6+i/24*3.2,q+.13*Math.sin(i/24*18.85));X.stroke()}X.restore()};
  oil(Q-.0208,-.0342,.0018);therm(Q-.0132,-.0345,.0020,0);
  // fuel and coolant
  const G=[-.129,-.0311],H=[.129,-.0311];for(const a of[133,88,44])tick(...G,a,.0222,.0262,.0006);for(const a of[111,66])dot(...G,a,.0242,.0004);txt('0',G[0]-.0181,G[1]+.0215,.0029);txt('½',G[0]+.0008,G[1]+.0302,.0032);txt('¹⁄₁',G[0]+.0170,G[1]+.0222,.0034);
  X.save();X.translate(G[0]+.0004,G[1]+.0162);X.scale(.0026,.0026);X.strokeStyle=INK;X.lineWidth=.2;X.strokeRect(-.85,-1,1.2,2);X.strokeRect(-.6,.15,.7,.55);X.beginPath();X.moveTo(.35,-.3);X.lineTo(.7,-.3);X.lineTo(.75,-.8);X.lineTo(1.05,-.8);X.lineTo(1.05,.3);X.lineTo(.7,.8);X.moveTo(-1.1,-1);X.lineTo(.6,-1);X.stroke();X.restore();
  {const s='UNLEADED GASOLINE ONLY';txt(s,G[0]+.0012,G[1]+.0093,.00165)}
  const blk=(a,c)=>{X.save();X.translate(...pol(...H,.0226,a));X.rotate((a-90)*Math.PI/180);X.fillStyle=c;X.fillRect(-.0021,-.0021,.0042,.0042);X.restore()};blk(126,'#2f8fd8');blk(54,'#dd2219');tick(...H,133,.0222,.0262,.0005);tick(...H,47,.0222,.0262,.0005);for(const a of[104,76])dot(...H,a,.0250,.0004);therm(H[0]-.0004,H[1]+.0180,.0020,1);
  // windows for the warning lamps, with the symbols barely showing through
  const wnd=(x0,y0,x1,y1,r=.0016,c='#1b1c1d')=>{X.fillStyle=c;X.beginPath();X.roundRect(x0,y0,x1-x0,y1-y0,r);X.fill();X.strokeStyle='#0c0c0c';X.lineWidth=.0005;X.stroke()},dim='#2d2e2f';
  X.fillStyle='#1b1c1d';for(const s of[-1,1]){X.beginPath();X.moveTo(s*.1605,-.0445);X.lineTo(s*.0885,-.0445);X.lineTo(s*.0885,-.0676);X.lineTo(s*.124,-.0676);X.quadraticCurveTo(s*.150,-.0650,s*.1605,-.0475);X.closePath();X.fill();X.strokeStyle='#0c0c0c';X.lineWidth=.0005;X.stroke()}
  wnd(-.0840,-.0676,-.0365,-.0445);wnd(.0365,-.0676,.0840,-.0445);wnd(-.0322,-.0655,.0322,-.0465,.0014,'#150606');wnd(-.0205,.0405,.0205,.0522,.0012);wnd(-.0092,-.0398,.0092,-.0275,.0012);
  X.fillStyle='#ff3a22';X.shadowColor='#ff2a12';X.shadowBlur=9;const seg=(s,x,y,h,al='center')=>{X.save();X.translate(x,y);X.scale(.001,-.001);X.font=`700 ${h*1360}px Consolas`;X.textAlign=al;X.textBaseline='alphabetic';X.fillText(s,0,h*480);X.restore()};seg('048217',-.0190,-.0513,.0054);seg('miles',-.0010,-.0504,.0026);seg('126.4',.0210,-.0513,.0054);seg('10:24',0,-.0606,.0058);seg('64°F',.0225,-.0606,.0040);X.shadowBlur=0;
  for(const[x,y]of[[-.150,-.0515],[-.137,-.0515],[-.124,-.0515],[-.111,-.0515],[-.098,-.0515],[-.130,-.0610],[-.114,-.0610],[-.098,-.0610]]){X.strokeStyle=dim;X.lineWidth=.0005;for(const s of[1,-1]){X.beginPath();X.arc(s*-x,y,.0032,0,7);X.stroke();X.beginPath();X.moveTo(s*-x,y-.0018);X.lineTo(s*-x,y+.0018);X.stroke()}}
  X.strokeStyle='#34353a';X.lineWidth=.0006;X.beginPath();X.roundRect(-.0765,-.0612,.0330,.0110,.0045);X.stroke();X.beginPath();X.roundRect(-.0670,-.0602,.0140,.0090,.003);X.stroke();
  oil(.0128,.0462,.0017,dim);X.strokeStyle=dim;X.lineWidth=.0005;X.strokeRect(-.0158,.0432,.0066,.0048);X.beginPath();X.arc(.0008,.0462,.0024,-1.57,1.57);X.closePath();X.stroke();X.beginPath();X.moveTo(0,-.0302);X.lineTo(.0036,-.0365);X.lineTo(-.0036,-.0365);X.closePath();X.stroke();
  for(const s of[-1,1]){X.save();X.translate(s*.1113,.0188);X.scale(s*.0055,.0055);X.fillStyle='#2f3130';X.strokeStyle='#141414';X.lineWidth=.1;X.beginPath();[[-.95,-.45],[.05,-.45],[.05,-1],[1.05,0],[.05,1],[.05,.45],[-.95,.45]].forEach(q=>X.lineTo(...q));X.closePath();X.fill();X.stroke();X.restore()}
  return[c,f].map(q=>q.toDataURL('image/png'))},{CELLS,AT,PX,WIDE,HIGH,FACE,FW,FH});
await b.close();const put=async(d,f)=>{const s=sharp(Buffer.from(d.split(',')[1],'base64'));await s.webp({quality:90,smartSubsample:true}).toFile(path.join(out,f));console.log(f,(fs.statSync(path.join(out,f)).size/1e3|0)+' kB')};await put(r[0],'keys.webp');await put(r[1],'face.webp');console.log('sheet',WIDE,HIGH);
