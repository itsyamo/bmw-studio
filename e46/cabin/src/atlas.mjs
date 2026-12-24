// Every printed key, badge and small screen, on one sheet. Sizes in millimetres, 12 dots to the millimetre.
// Each entry: name:[width, height, drawing]. A drawing is a string, run in the page with helpers from art.mjs
export const PX=12,WIDE=2048,GAP=6;
const t=(s,h=3.1,o='')=>`T(${JSON.stringify(s)},W/2,H/2,${h}${o?','+o:''})`,two=(a,b,h=3.2)=>`T('${a}',W*.17,H/2,${h});T('${b}',W*.83,H/2,${h})`;
const win=`P([[-3.1,-1.7],[-3.1,.2],[-1.2,1.9],[3.1,1.9],[3.1,-1.7]],1,.45);L([[-3.1,-.1],[3.1,-.1]],.45)`;
const man=(a)=>`A(${a});C.beginPath();C.arc(W/2+2.0,H/2-2.0,.75,0,7);C.fill();P([[1.0,1.2],[2.0,1.4],[2.5,-1.1],[4.4,-1.3],[4.6,-2.6],[1.6,-2.4]],0)`;
const heat=`P([[-2.8,-2.2],[.9,-2.2],[1.7,-1.4],[2.5,2.6],[1.7,2.6],[.8,-1.1],[-2.8,-1.1]],0);for(const x of[-2,-.7])L([[x,-.4],[x+.4,.4],[x-.1,1.1],[x+.3,1.9]],.4)`;
const fan=k=>`for(let i=0;i<4;i++){C.save();C.translate(CX,H/2);C.rotate(i*Math.PI/2+.4);C.beginPath();C.ellipse(${k}*1.15,-${k}*.45,${k}*1.05,${k}*.58,-.5,0,7);C.fill();C.restore()}`;
export const CELLS={
  blank:[8,8,''],
  // radio
  r1:[31,9,two(1,2)],r3:[31,9,two(3,4)],r5:[31,9,two(5,6)],rm:[12.4,9,t('–',4.2)],rn:[12.4,9,`C.beginPath();C.ellipse(W/2-1.0,H/2+1.6,1.05,.8,-.3,0,7);C.fill();L([[-.05,-1.4],[-.05,2.4],[1.7,1.3]],.55)`],rp:[12.4,9,t('+',4.2)],
  rej:[18,8.6,`P([[-1.9,-.3],[1.9,-.3],[0,1.8]],0);P([[-1.9,-1.6],[1.9,-1.6],[1.9,-.9],[-1.9,-.9]],0)`],rcd:[18,8.6,`P([[-1.6,0],[-4.2,1.5],[-4.2,-1.5]].map(p=>[-p[0]-5.8,p[1]]),1,.42);P([[1.6,0],[4.2,1.5],[4.2,-1.5]].map(p=>[-p[0]+5.8,p[1]]),1,.42)`],
  rfm:[18,8.6,t('FM',3)],ram:[18,8.6,t('AM',3)],rse:[41,9.4,`P([[-13.4,0],[-10.2,1.7],[-10.2,-1.7]],0);P([[13.4,0],[10.2,1.7],[10.2,-1.7]],0)`],rmo:[18,9,t('MODE',2.8)],rin:[18,9,t('SCAN',2.8)],rlab:[24,4,`C.fillStyle='#9a9a98';T('BUSINESS CD',W/2,H/2,2.0)`],
  rlcd:[107,14.5,`G('#0d0808');C.fillStyle='#ff5a26';C.shadowColor='#ff3a10';C.shadowBlur=1.2*S;D('FM1',15,7.2,6.4);D('98.5',47,7.2,8.2);D('ST',76,7.2,5.2);D('MHz',92,7.2,5.2)`],
  // climate
  cu:[26,9.2,man('-2.6,-.1,Math.PI/2')],cm:[26,9.2,man('-2.9,.2,0')],cd:[26,9.2,man('-2.6,.4,-Math.PI/2')],
  cdf:[26,9.2,`P([[-3.0,1.9],[3.0,1.9],[2.2,-1.0],[-2.2,-1.0]],1,.45);for(const x of[-1.3,0,1.3])L([[x,-2.4],[x+.3,-1.6],[x-.2,-.7],[x+.2,.5]],.4)`],cac:[26,9.2,`for(let i=0;i<3;i++){C.save();C.translate(W/2,H/2);C.rotate(i*Math.PI/3);C.lineWidth=.42;C.beginPath();C.moveTo(-2.7,0);C.lineTo(2.7,0);for(const s of[-1,1]){C.moveTo(s*1.4,0);C.lineTo(s*2.3,.9);C.moveTo(s*1.4,0);C.lineTo(s*2.3,-.9)}C.stroke();C.restore()}`],crd:[26,9.2,`P([[-3.1,2.0],[3.1,2.0],[3.1,-1.0],[-3.1,-1.0]],1,.45);for(const x of[-1.5,0,1.5])L([[x,-2.4],[x+.3,-1.6],[x-.2,-.7],[x+.2,.8]],.4)`],
  cau:[20,9.4,t('AUTO',3)],cte:[29,9.4,`C.fillStyle='#2f6fd6';P([[-9.2,1.1],[-6.6,1.1],[-7.9,-1.2]],0);C.fillStyle='#d8261c';P([[9.2,-1.2],[6.6,-1.2],[7.9,1.1]],0)`],cfa:[31,9.4,`{const CX=W*.24;${fan(1.05)}}{const CX=W*.74;${fan(1.65)}}`],cre:[24,9.4,`for(const s of[0,1]){C.lineWidth=.45;C.beginPath();C.arc(W/2+(s?2.4:-2.4),H/2,1.9,.6,5.6);C.stroke()}T('A',W/2-2.4,H/2,2.1)`],
  clcd:[52,14,`G('#120404');C.fillStyle='#ff2a18';C.shadowColor='#ff1408';C.shadowBlur=1.2*S;D('72',9.5,7,8);C.lineWidth=.55;C.strokeStyle='#ff2a18';C.beginPath();C.arc(17.4,4.7,.95,0,7);C.stroke();D('F',21.2,7,8);for(let i=0;i<14;i++){if(i>7)C.globalAlpha=.13;C.fillRect(27.5+i*1.55,10-1.2-i*.38,1.0,1.2+i*.38)}C.globalAlpha=1`],
  // switch row
  sh:[22,11,heat],sd:[22,11,t('DSC',3.3)],ss:[22,11,t('SPORT',3.1)],st:[22,11,`C.lineWidth=.45;C.beginPath();C.arc(W/2,H/2+.2,2.7,-.95,4.09);C.stroke();T('!',W/2,H/2+.1,3.2);L([[-2.4,-2.8],[2.4,-2.8]],.45)`],
  // windows, hazard, locks, lights
  win:[16,12,`C.translate(0,1.2);${win}`],wir:[16,12,`C.translate(0,1.2);C.translate(W,0);C.scale(-1,1);${win}`],haz:[33,12.5,`C.strokeStyle='#ff2417';C.lineJoin='round';C.lineWidth=.8;for(const k of[4.3,2.0]){C.beginPath();for(let i=0;i<3;i++){const a=-Math.PI/2+i*2.0944;C.lineTo(W/2+Math.cos(a)*k,H/2+.9+Math.sin(a)*k)}C.closePath();C.stroke()}`],
  loc:[16,12.5,`P([[-1.9,-2.2],[1.9,-2.2],[1.9,.4],[-1.9,.4]],0);C.lineWidth=.55;C.beginPath();C.arc(W/2,H/2-.5,1.25,Math.PI,0);C.stroke()`],
  lkn:[31,31,`C.translate(W/2,H/2);for(const[a,s]of[[-.95,'0'],[-.30,'p'],[.42,'h']]){C.save();C.rotate(a);C.translate(0,-13.2);if(s==='0'){C.lineWidth=.45;C.beginPath();C.arc(0,0,.95,0,7);C.stroke()}else{C.lineWidth=.4;C.beginPath();C.arc(-.3,0,1.3,-1.57,1.57,s==='h');C.closePath();C.stroke();for(const y of[-.9,0,.9]){C.beginPath();C.moveTo(s==='h'?.5:.4,y);C.lineTo(s==='h'?2.3:2.2,y+(s==='h'?0:.5));C.stroke()}}C.restore()}`],
  lfo:[19,11,`C.lineWidth=.42;C.beginPath();C.arc(W/2+.9,H/2,1.7,1.57,-1.57);C.closePath();C.stroke();for(const y of[-1.1,0,1.1])L([[-3.4,y],[-1.4,y+.5]],.42);L([[-2.4,1.9],[-2.0,.6],[-2.7,-.6],[-2.3,-1.9]],.42)`],lfr:[19,11,`C.translate(W,0);C.scale(-1,1);C.lineWidth=.42;C.beginPath();C.arc(W/2+.9,H/2,1.7,1.57,-1.57);C.closePath();C.stroke();for(const y of[-1.1,0,1.1])L([[-3.4,y],[-1.4,y]],.42)`],
  // steering wheel keys
  w1:[13.5,11.5,t('+',5)],w2:[13.5,11.5,`P([[-1.7,-.8],[-.5,-.8],[1.3,-2],[1.3,2],[-.5,.8],[-1.7,.8]],1,.45)`],w3:[13.5,11.5,t('–',5)],w4:[13.5,9.5,`P([[-1.7,-.2],[-.8,-.2],[-.8,-1.4],[.8,-1.4],[.8,-.2],[1.7,-.2],[0,1.6]],1,.4)`],w5:[13.5,9.5,`P([[-1.7,.2],[-.8,.2],[-.8,1.4],[.8,1.4],[.8,.2],[1.7,.2],[0,-1.6]],1,.4)`],w6:[13.5,9.5,t('R/T',3.1)],w7:[13.5,9.5,`C.beginPath();C.arc(W/2+1.2,H/2-.8,1.1,0,7);C.fill();P([[.4,-.2],[2.0,-.2],[2.0,-1.9],[.6,-1.9]],0);C.lineWidth=.4;for(const r of[1.5,2.4,3.3]){C.beginPath();C.arc(W/2+.6,H/2-.2,r,2.5,3.78);C.stroke()}`],
  w8:[14.5,16.5,`C.lineWidth=.5;C.beginPath();C.arc(W/2,H/2,2.6,2.6,6.8);C.stroke();L([[0,0],[1.5,1.4]],.5);P([[-3.6,.9],[-1.9,.5],[-2.9,-.6]],0)`],w9:[14.5,20,`T('I',W/2-2.6,H/2,3.3);T('/',W/2,H/2,3.3);T('O',W/2+2.4,H/2,3.3)`],wa:[13.5,10.5,t('+',5)],wb:[13.5,10.5,`C.lineWidth=.45;C.beginPath();C.arc(W/2,H/2,2.1,2.6,6.8);C.stroke();L([[0,0],[1.2,1.1]],.45)`],wc:[13.5,10.5,t('–',5)],
  wm:[21,9.5,`G('#0b0b0c');MB(3.1,7.35,5.2,0)`],m3:[62,17,`G('#1e1e1f');MB(8.5,13.4,10.2,1)`],
  // shift pattern
  kn:[31,31,`G('#070708');C.lineWidth=.62;C.strokeStyle='#dcdcda';const x=[7.4,12.8,18.2,23.6];C.beginPath();C.moveTo(x[0],11.2);C.lineTo(x[0],15.4);C.lineTo(x[3],15.4);for(const q of[1,2,3]){C.moveTo(x[q],11.2);C.lineTo(x[q],19.6)}C.stroke();['R','1','3','5'].forEach((s,i)=>T(s,x[i],8.6,4.0));['2','4','6'].forEach((s,i)=>T(s,x[i+1],22.2,4.0));MB(11.2,28.6,2.9,0)`],
  vi:[5,5,t('I',3.4)],vo:[5,5,t('0',3.4)],hbk:[8,8,''],
  wip:[30,8,`C.lineWidth=.4;for(const x of[-9,0,9]){P([[x-2.4,-1.4],[x-3,1.5],[x+3,1.5],[x+2.4,-1.4]],1,.42);L([[x-1.6,.9],[x+1.2,-1]],.42)}`],hib:[30,8,`C.lineWidth=.42;C.beginPath();C.arc(W/2+.3,H/2,1.9,-1.57,1.57);C.closePath();C.stroke();for(const y of[-1.4,-.5,.5,1.4])L([[-3.6,y],[-.7,y]],.42);P([[-11.2,0],[-8.6,1.6],[-8.6,-1.6]],0);P([[11.2,0],[8.6,1.6],[8.6,-1.6]],0)`],
  bel:[17,11,`G('#8e0f0b');C.fillStyle='#f4e9e6';T('PRESS',W/2,H/2,3.4)`],air:[26,6,`C.fillStyle='#55555a';T('AIRBAG',W/2,H/2,3.2)`],
  mir:[12,9,`C.lineWidth=.42;C.beginPath();C.ellipse(W/2,H/2,3,1.8,0,0,7);C.stroke()`],sos:[14,8,t('SOS',3)],
};
// rows of cells, tallest first
export const AT={};let x=GAP,y=GAP,row=0;for(const[k,[w,h]]of Object.entries(CELLS).sort((a,b)=>b[1][1]-a[1][1])){const W=Math.ceil(w*PX),H=Math.ceil(h*PX);if(x+W+GAP>WIDE){x=GAP;y+=row+GAP;row=0}AT[k]={x,y,W,H,w:w/1000,h:h/1000};x+=W+GAP;row=Math.max(row,H)}
export const HIGH=Math.ceil((y+row+GAP)/256)*256;
// texture position for a point (u right, v up, metres) on a key centred at (cx,cy)
export const cell=(name,cx=0,cy=0)=>{const a=AT[name];if(!a)throw Error('no cell '+name);return(u,v)=>[(a.x+Math.min(a.W-1.5,Math.max(1.5,(a.w/2+u-cx)*1000*PX)))/WIDE,(a.y+Math.min(a.H-1.5,Math.max(1.5,(a.h/2-v+cy)*1000*PX)))/HIGH]};
// gauge face drawing area, metres on the cluster face
export const FACE=[-.1740,-.0720,.348,.130],FW=2048,FH=Math.round(2048*.130/.348);
