// Parts from IND Distribution's M3 (G80) collection that change how the car looks from outside.
// Prices, links, finishes, wheel sizes and offsets were read from the store on 23 December 2026.
const PRICED='December 23, 2026',STORE='https://ind-distribution.com/collections/m3-g80',URLP='https://ind-distribution.com/products/';
const MAT={carbon:{c:[.03,.03,.03],r:.36,k:.85,cf:1},matteCarbon:{c:[.03,.03,.03],r:.6,k:.10,cf:1},gloss:{c:[.007,.007,.008],r:.3,k:1},satin:{c:[.015,.015,.016],r:.47,k:.35,kr:.44},hole:{c:[.003,.003,.003],r:.9},rubber:{c:[.012,.012,.012],r:.8},chrome:{c:[.78,.78,.79],m:1,r:.05},steel:{c:[.40,.40,.41],m:1,r:.30},iron:{c:[.20,.20,.21],m:1,r:.42},amber:{c:lin('#c9560a'),r:.22,k:1}};
// paint by kind: 0 solid, 1 metallic, 2 frozen. The solid one is Studio's
// a sprayed solid under clear coat; metal flake under clear coat; and flake under a matte clear coat, which scatters every reflection
const PAINTMIX=[{m:0,r:.46,k:1,kr:.03,pt:0},{m:.62,r:.37,k:1,kr:.026,pt:.20},{m:.60,r:.50,k:.55,kr:.44,pt:.09}];
const C=MAT.carbon,MC=MAT.matteCarbon,GB=MAT.gloss,SB=MAT.satin,PT='paint',ORANGE={c:lin('#ee3f06'),r:.4,k:.5};
const metal=(h,r=.28,k=.5)=>({c:lin(h),m:.8,r,k}),flat=(h,r=.45,k=.6)=>({c:lin(h),r,k});
// How a named finish handles light: matte is bare powder coat, satin has a soft clear layer, brushed and polished are bare metal, gloss is lacquer over metal flake
const COAT={matte:{r:.64,k:0,m:.25,grain:.075},satin:{r:.45,k:.4,kr:.40,m:.72},brushed:{r:.33,k:0,m:1,brush:1},polished:{r:.06,k:0,m:1},bare:{r:.27,k:0,m:1},gloss:{r:.34,k:1,m:.78}};
const coatOf=x=>/matte|flat/.test(x)?'matte':/satin|frozen/.test(x)?'satin':/brushed/.test(x)?'brushed':/chrome|polished|stainless/.test(x)?'polished':/raw|titan/.test(x)?'bare':'gloss';
function tint(n){const x=n.toLowerCase(),h=(a)=>a.some(w=>x.includes(w)),k=coatOf(x);const T=[
  [['white gold'],'#cdbb95'],[['midnight gold'],'#6b5626'],[['gold'],'#a88a52'],[['bronze'],'#6a4a30'],[['platinum'],'#8b8e92'],[['titanium center'],'#6e6f70'],[['titan'],'#a29a90'],[['graphite','gun metal'],'#4b4e52'],
  [['neo chrome'],'#7a66d8'],[['diamond silver','brilliant','silver','polished','stainless','raw'],'#c3c6ca'],[['tri-color'],'#101114'],[['black'],'#0d0e10'],[['indigo'],'#1a2f6e'],[['blue'],'#164a9c'],[['red'],'#b10d14'],[['yellow'],'#efbb00'],[['gray','grey'],'#5f6368'],[['purple'],'#4e2a83'],[['orange'],'#ff4a08'],[['chrome'],'#d9dadd'],[['white'],'#e9e9e7']];
  const m=T.find(t=>h(t[0]))?.[1]||'#777';if(m==='#0d0e10')return k==='matte'?{c:[.017,.017,.018],r:.66,k:0,grain:.075,hex:m}:k==='satin'?{c:[.012,.012,.013],r:.46,k:.4,kr:.40,hex:m}:{c:[.005,.005,.006],r:.3,k:1,hex:m};return{c:lin(m),...COAT[k],hex:m}}
const tintFlat=n=>{const t=tint(n);return{...flat(t.hex),hex:t.hex}};
// ---- builders: (options, chosen finish) -> new geometry {t,m}, or a new finish for one of the car's own pieces {piece,m}
const fin=(f,d=C)=>/paint|prim/i.test(f||'')?PT:f?C:d;
const vents=k=>k==='am'?[{obj:STUDIO.ducts()}]:[...(k==='co'?[{piece:'hex',m:'keep'}]:[]),{obj:STUDIO.vents(k)}];
const DTRIM=o=>[...(o.z?[{t:dfins(o),m:C}]:[]),...(o.keel?[{t:dkeel(o.keel),m:C}]:[]),...(o.led?[{t:dlight(),m:{c:lin('#c4101a'),r:.2,k:1,e:[.55,.02,.02]}}]:[]),...(o.rc?[{piece:'rblade',m:C},{t:rcorner(o.rc),m:C}]:[])];
const BLD={
  lip:o=>[...(o.keep?[]:[{piece:'fblade',m:o.m||C}]),{t:lip(o),m:o.m||C},...(o.two?[{t:lip(o.two),m:o.m||C}]:[]),...(o.flap?[{t:flap(o.flap),m:o.m||C}]:[])],
  slip:o=>[{obj:STUDIO.splitter(o.m)}],
  corner:o=>[{piece:'fblade',m:C},{t:flap(o),m:C}],
  bumper:o=>[...vents(o.k),{t:curtain({w:.050,y0:.225,y1:.520}),m:C},{piece:'fblade',m:C},{t:lip(o.l),m:C}],
  duct:o=>vents(o.k),
  canard:o=>[{t:canard(o.l),m:C}],vblade:()=>[{t:vblade(),m:C}],
  // the carbon version is G80 Studio's grille as it stands there; the others are the same shape in another finish, or drawn on the same frame
  grille:o=>[{obj:o.k==='studio'?STUDIO.grille(o.m,o.red&&{c:lin(o.red),r:.35,k:.8}):STUDIO.styled(o.k,o.m)}],
  intake:(o,f,i)=>[{obj:STUDIO.intake(o.tube[i])}],
  gemb:()=>[{piece:'gemb',m:GB}],
  drl:()=>[{piece:'drl',m:'drlY'}],frefl:()=>[{piece:'frefl',m:PT}],
  hood:(o,f)=>{const m=fin(f),v=o.v?HOOD[o.v]():null;return[{piece:'hood',m},...(v?[{t:v.hole,m:MAT.hole,on:'hood'},{t:v.lip,m:o.v==='ad'?C:m,on:'hood'}]:[])]},
  fender:(o,f)=>{const m=fin(f),v=fendVents(o.v);return[{piece:'fender',m},{t:v.hole,m:MAT.hole},{t:v.lip,m:C}]},
  vent:o=>[{piece:'vent',m:o.m},...(o.slat?[{t:ventSlats(),m:o.slat}]:[]),...(o.em?[{piece:'ventem',m:o.em}]:[])],
  mirror:(o,f)=>[{piece:'mirror',m:C}],fin:()=>[{piece:'fin',m:C}],arch:()=>[{t:archTrim(),m:C}],
  sill:o=>[...(o.own?[{piece:'skirt',m:C}]:[]),...(o.out?[{t:sill(o),m:C}]:[])],
  spoiler:o=>[{t:spoiler(o),m:o.m||C,deg:60}],oemsp:()=>[{piece:'spoiler',m:C}],
  lid:o=>[{piece:'trunk',m:C},{t:spoiler(o),m:C,deg:60}],
  diff:o=>[...(o.trim?[{t:dtrim(),m:C}]:[{piece:'diff',m:C}]),...DTRIM(o)],
  rcor:o=>[{piece:'rblade',m:C},...(o.rc?[{t:rcorner(o.rc),m:C}]:[]),...(o.win?[{t:winglet(o.win),m:C}]:[])],
  rrefl:(o,f)=>o.pat?[...(o.front?[{piece:'frefl',m:PT}]:[]),{piece:'rrefl',m:MAT.hole},{t:/slat/i.test(f||o.pat)?slats():comb(),m:GB},{t:redge(),m:GB}]:[{piece:'rrefl',m:PT}],
  wing:o=>{const w=wing(o);return[{t:w.w,m:C,deg:50},{t:w.ep,m:C},{t:w.up,m:o.um||GB}]},
  tips:(o,f)=>{const m=o.m||(/carbon/i.test(f||'')?C:/black/i.test(f||'')?{c:[.045,.045,.048],m:1,r:.16,k:.6}:{c:lin('#c9ccd0'),m:1,r:.09});const[a,b]=tips(o.r,/LeMans/i.test(f||'')?.012:o.cut||0,o.off||.004,.20);return[{t:a,m,deg:50},{t:b,m:MAT.hole}]},
  roundel:o=>[{piece:'roundelF',m:o.m},{piece:'roundelR',m:o.m},...(o.arc?o.arc.flatMap((c,i)=>[0,1].map(rear=>({t:arcOn(i,rear),m:flat(c),on:rear?'trunk':'body'}))):[])],
  // the factory M3 emblem stays; Competition and CS add to it, the others sit on the left
  tbadge:(o,f)=>{const ln=(P,w,m)=>({t:P.flatMap(q=>band((z,y,h)=>back(z,y,h),q,w,.0042)),m});
    if(o.tile)return[{t:panel(back,round([[-.436,.946],[-.436,.971],[-.366,.971],[-.366,.946]],.006),.005,.03,.002),m:/chrome/i.test(f)?MAT.chrome:GB}];
    if(o.x)return[ln([[[-.438,.947],[-.417,.970]],[[-.438,.970],[-.417,.947]]],.0062,/matte/i.test(f)?SB:GB),{t:panel(back,round([[-.409,.949],[-.405,.965],[-.350,.965],[-.354,.949]],.003),.004,.02,.001),m:/matte/i.test(f)?SB:GB}];
    return[{piece:'tbadge',m:'keep'},...(o.comp?[{t:panel(back,round([[.344,.931],[.344,.9415],[.436,.9415],[.436,.931]],.002),.0035,.02,.001),m:GB},ln([[[.350,.9362],[.430,.9362]]],.0032,flat('#d9dadb'))]:[]),...(o.cs?[ln([[[.462,.9665],[.449,.9665],[.449,.9505],[.462,.9505]],[[.482,.9665],[.469,.9665],[.469,.9588],[.482,.9588],[.482,.9505],[.469,.9505]]],.0048,flat('#b0131c'))]:[])]},
  plate:o=>[{t:plateFrame(o.w),m:o.m}],strap:(o,f)=>[{t:strap(),m:{...tintFlat(f),k:0,r:.8}}]
};
// three color segments around the hood and trunk roundels
const arcOn=(i,rear)=>{const seg=(c,u,v,r)=>tube(18,6,(t,j)=>{const q=(i+t*.94)/3*6.2832,k=j/6*6.2832,R=r+Math.cos(k)*.0016,h=Math.sin(k)*.0016,n=V.crs(u,v);return V.add(c,V.add(V.mul(u,Math.cos(q)*R),V.add(V.mul(v,Math.sin(q)*R),V.mul(n,h))))});return rear?seg([-2.4078,.9643,0],[0,0,1],V.nrm([-.158,.987,0]),.0400):seg([2.2121,.6882,0],V.nrm([-.829,.559,0]),[0,0,1],.0394)};
// name, swatch, 0 solid / 1 metallic / 2 frozen, [color in shade, color toward the light]. Names are the factory colors IND paints reflectors in
const PAINTS=[['Isle of Man Green Metallic','#0f5a4a',1,['#0a433e','#18725a']],['Sao Paulo Yellow','#d3d512',0],['Portimao Blue Metallic','#1c4f9e',1,['#1c3f8c','#2d6fc0']],['Toronto Red Metallic','#9d1016',1],['Brooklyn Grey Metallic','#a3abb1',1],['Skyscraper Grey Metallic','#6b6d6e',1],['Dravit Grey Metallic','#4c4843',1],['Alpine White','#e9ebec',0],['Black Sapphire Metallic','#0a0c11',1],['Tanzanite Blue Metallic','#101d52',1],['Aventurin Red Metallic','#4f0d14',1],['Riviera Blue','#1f8ec4',0],['Frozen Portimao Blue Metallic','#2a5796',2],['Frozen Pure Grey Metallic','#7f8386',2],['Frozen Brilliant White Metallic','#dcdee0',2]];
// ---- sections, in the order they are shown. Weights are per wheel
const YOURS={fit:[[9.5,20,23.8],[10.5,20,25.4]],tire:['275/35R19','285/30R20']};
const TABS=[['Front',['lip','corner','bumper','duct','canard','grille','gemb','light','hood']],['Engine',['intake']],['Sides',['fender','vent','mirror','skirt','arch','fin']],['Rear',['spoiler','wing','lid','diff','rcor','tips','rrefl']],['Wheels',['wheels','spacer','caps','lugs','valve']],['Brakes',['rotor']],['Stance',['susp']],['Trim',['roundel','tbadge','plate','tow']]];
const SEC={lip:'Front lips and splitters',corner:'Front corner splitters',bumper:'Front bumper kits',duct:'Lower intake vents',canard:'Canards',grille:'Kidney grilles',gemb:'Grille emblems',intake:'Intakes',light:'Headlights and front reflectors',hood:'Hoods',fender:'Fenders',vent:'Side markers',mirror:'Mirror caps',skirt:'Side skirts',arch:'Rear arch trim',fin:'Antenna covers',spoiler:'Trunk spoilers',wing:'Rear wings',lid:'Trunk lids',diff:'Rear diffusers',rcor:'Rear corner splitters',tips:'Exhausts and tips',rrefl:'Rear reflectors',wheels:'Wheels',spacer:'Wheel spacers',caps:'Center caps',lugs:'Lug nuts, bolts and studs',valve:'Valve stem caps',rotor:'Brake rotors',susp:'Springs and coilovers',roundel:'Roundels',tbadge:'Trunk emblems',plate:'License plate frames',tow:'Tow straps'};
const PARTS=[];const A=(sec,h,b,n,p,hi,v,o={},x={})=>PARTS.push({...x,sec,h,b,n,p,hi:hi||0,v,o,s:x.s||[sec]});
const CP=['Gloss Carbon','Primed, painted to match'];
// Front
const L=(h,b,n,p,o,note)=>A('lip',h,b,n,p,0,'lip',o,{s:['lip','fblade'],note});
L('bmw-g8x-m2-m3-m4-european-front-lip-spoiler','BMW','European Front Lip Spoiler',219.95,{out:.012,h:.030,up:.004,m:SB,keep:1});
L('macht-schnell-g8x-m3-m4-lightweight-abs-front-lip-splitter','Macht Schnell','Lightweight ABS Front Lip Splitter',795,{out:.070,h:.010,dy:-.010,flat:1,taper:.35,m:SB},'A flat plate that sits under the bumper.');
L('autotecknic-g8x-m3-m4-dry-carbon-corsa-front-lip','AutoTecknic','Dry Carbon Corsa Front Lip',1050,{out:.040,up:.030,corner:.012,h:.034});
L('autotecknic-g8x-m3-m4-dry-carbon-performante-front-lip','AutoTecknic','Dry Carbon Performante Front Lip',1200,{out:.046,up:.016,corner:.014,h:.038,fins:[.50],fh:.040});
L('autotecknic-g8x-m3-m4-dry-carbon-versus-aero-front-lip','AutoTecknic','Dry Carbon Versus Aero Front Lip',1200,{out:.056,up:.024,corner:.016,ends:.055,h:.038,from:.60});
L('tre-g8x-m3-m4-pre-preg-carbon-fiber-id-01-front-splitter','TREVORA','Pre-Preg Carbon ID-01 Front Splitter',1236,{out:.044,up:.026,corner:.008,h:.032});
L('autotecknic-g8x-m3-m4-dry-carbon-competition-sport-front-aero-lip','AutoTecknic','Dry Carbon Competition Sport Front Aero Lip',1250,{out:.038,up:.034,corner:.010,h:.030,from:.62});
L('tre-g8x-m3-m4-carbon-fiber-pr-1-front-splitter','TREVORA','Carbon PR-1 Front Splitter',1349,{out:.062,up:.020,corner:.012,h:.030,taper:.25});
L('sterckenn-g8x-m3-m4-carbon-front-splitter','Sterckenn','Carbon Front Splitter',1595,{out:.046,up:.030,h:.030,corner:.010});
L('alpha-n-g8x-m3-m4-carbon-front-spoiler','Alpha-N','Carbon Front Spoiler',1795,{out:.034,up:.040,h:.028,from:.60,corner:.016});
L('adro-g8x-m3-m4-carbon-front-lip-oe-bumper','ADRO','Carbon Front Lip, OE Bumper',1890,{out:.054,up:.030,corner:.016,ends:.045,h:.036},'This version fits the factory bumper.');
L('mhc-g8x-m3-m4-carbon-front-splitter','MHC','Carbon Front Splitter',1990,{out:.060,up:.028,corner:.014,h:.034});
L('3d-design-g8x-m3-m4-gloss-black-front-lip','3D Design','Gloss Black Front Lip',1995,{out:.036,up:.022,corner:.010,h:.034,m:GB});
L('3d-design-g8x-m3-m4-carbon-front-lip','3D Design','Carbon Front Lip',2595,{out:.036,up:.022,corner:.010,h:.034});
L('vorsteiner-g8x-m3-m4-dry-carbon-aero-front-lip-2x2-gloss-finish','Vorsteiner','Dry Carbon Aero Front Lip',2795,{out:.052,up:.036,corner:.014,h:.040,ends:.040});
A('lip','bmw-g8x-m3-m4-m-performance-carbon-front-lip','BMW','M Performance Carbon Front Lip',2949.95,0,'slip',{},{s:['lip','fblade','corner'],note:'Shown with the three-piece carbon lip from G80 Studio, which matches the store photos.'});
L('bmw-g82-m4-csl-carbon-front-lip','BMW','M4 CSL Carbon Front Lip Kit',7099.95,{out:.066,up:.024,corner:.010,h:.034,taper:.25},'Made for the M4 CSL. Ask IND what else the M3 needs.');
A('corner','autotecknic-g8x-m3-m4-dry-carbon-front-aero-splitter-set','AutoTecknic','Dry Carbon Front Aero Splitter Set',550,0,'corner',{s0:.48,out:.026,h:.018,up:.020},{s:['corner','fblade']});
A('corner','alpha-n-g8x-m3-m4-carbon-front-corner-splitter-set','Alpha-N','Carbon Front Corner Splitter Set',1095,0,'corner',{s0:.44,out:.040,h:.024,up:.034},{s:['corner','fblade']});
A('corner','3d-design-g8x-m3-m4-carbon-front-under-splitter-set','3D Design','Carbon Front Under Splitter Set',1095,0,'corner',{s0:.12,out:.052,h:.012,up:.004,dy:-.014},{s:['corner'],note:'Shown on its own. In the store photos it sits under the 3D Design front lip.'});
const VK={s:['bumper','duct','lip','fblade','corner']};
A('bumper','adro-g8x-m3-m4-front-bumper','ADRO','Front Bumper Kit',3100,3610,'bumper',{k:'ad',l:{out:.050,up:.030,corner:.018,ends:.050,h:.034}},{...VK,note:'Shown as carbon pieces over the factory bumper shape. The carbon lip is an extra. The real kit replaces the whole bumper.'});
A('bumper','adro-g8x-m3-m4-front-bumper-kit-v2','ADRO','Front Bumper Kit V2',3100,3610,'bumper',{k:'co',l:{out:.056,up:.038,corner:.016,ends:.040,h:.036}},{...VK,note:'Shown as carbon pieces over the factory bumper shape. The carbon lip is an extra. The real kit replaces the whole bumper.'});
A('bumper','vorsteiner-g8x-m3-m4-gts-v-carbon-aero-front-bumper','Vorsteiner','GTS-V Carbon Aero Front Bumper',5595,0,'bumper',{k:'am',l:{out:.052,up:.034,corner:.014,h:.038}},{...VK,note:'Shown as carbon pieces over the factory bumper shape. The real part replaces the whole bumper.'});
A('duct','zunsport-g8x-m3-m4-front-lower-grille-set-outer','Zunsport','Front Lower Grille Set, Outer',254.95,0,'duct',{k:'wire'});
A('duct','autotecknic-g8x-m3-m4-dry-carbon-bumper-vent-set','AutoTecknic','Dry Carbon Front Bumper Vent Set',695,0,'duct',{k:'am'},{note:'The corner vents from G80 Studio.'});
A('duct','autotecknic-g8x-m3-m4-dry-carbon-corsa-front-bumper-lower-vent-set','AutoTecknic','Dry Carbon Corsa Front Bumper Lower Vent Set',695,0,'duct',{k:'co'});
A('duct','adro-g8x-m3-m4-carbon-front-bumper-duct-set','ADRO','Carbon Front Bumper Duct Set',1110,0,'duct',{k:'ad'});
A('duct','bmw-g8x-m3-m4-m-performance-carbon-air-inlet-set','BMW','M Performance Carbon Air Inlet Set',4158.66,0,'duct',{k:'mp'});
const cn=k=>FT.sF*k;
const CA=(h,b,n,p,l,note)=>A('canard',h,b,n,p,0,'canard',{get l(){return l.map(([a,c,y0,y1,w])=>({s0:cn(a),s1:cn(c),y0,y1,w}))}},{note});
CA('autotecknic-g8x-m3-m4-dry-carbon-canard-set','AutoTecknic','Dry Carbon Canard Set',270,[[0.850,.985,.300,.390,0.041],[0.895,.985,.400,.465,0.030]]);
CA('autotecknic-g8x-m3-m4-dry-carbon-corsa-canard-set','AutoTecknic','Dry Carbon Corsa Canard Set',445,[[0.790,.985,.285,.385,0.060],[0.910,.985,.420,.470,0.028]]);
CA('autotecknic-g8x-m3-m4-dry-carbon-gt4-bumper-canard-set','AutoTecknic','Dry Carbon GT4 Bumper Canard Set',595,[[0.790,.985,.285,.375,0.067],[0.820,.985,.390,.480,0.057]]);
CA('bmw-motorsport-g82-m4-gt4-bumper-canard-set','BMW Motorsport','M4 GT4 Bumper Canard Set',643.95,[[0.790,.985,.280,.350,0.069],[0.800,.985,.385,.460,0.064]],'Made for the M4 GT4 race car. Ask IND about fitting it to a road car.');
CA('bmw-g8x-m3-m4-m-performance-carbon-aero-flicks-set','BMW','M Performance Carbon Aero Flicks Set',734,[[0.850,.985,.310,.400,0.039],[0.880,.985,.415,.485,0.034]]);
CA('alpha-n-g8x-m3-m4-carbon-canard-set','Alpha-N','Carbon Canard Set',895,[[0.790,.985,.280,.400,0.057],[0.840,.985,.425,.510,0.041]]);
A('canard','3d-design-g8x-m3-m4-carbon-bumper-canard-set','3D Design','Carbon Bumper Canard Set',995,0,'vblade');
const G=(h,b,n,p,o,note)=>A('grille',h,b,n,p,0,'grille',o,{note,...(h.includes('dry-carbon-competition-sport')?{also:'autotecknic-g8x-m3-m4-dry-carbon-bumper-vent-set',alsoNote:'G80 Studio pairs it with carbon corner vents, which are sold on their own.'}:{})});
G('autotecknic-g8x-m3-m4-gloss-black-competition-sport-front-grille','AutoTecknic','Gloss Black Competizione Sport Grille',550,{k:'studio',m:GB});
G('autotecknic-g8x-m3-m4-redline-competition-sport-front-grille','AutoTecknic','Redline Competition Sport Grille',550,{k:'studio',m:GB,red:'#c3121c'});
G('autotecknic-g8x-m3-m4-dry-carbon-motorsport-v1-front-grille','AutoTecknic','Dry Carbon Motorsport V1 Grille',650,{k:'ms'});
G('autotecknic-g8x-m3-m4-dry-carbon-podium-v1-front-grille','AutoTecknic','Dry Carbon Podium V1 Grille',650,{k:'pod'});
G('vorsteiner-g8x-m3-m4-abs-aero-front-grille-gloss-black','Vorsteiner','ABS Aero Front Grille, Gloss Black',799,{k:'vors',m:GB});
G('autotecknic-g8x-m3-m4-dry-carbon-competition-sport-front-grille','AutoTecknic','Dry Carbon Competizione Sport Grille',895,{k:'studio'},'The grille from G80 Studio. In the store photos the honeycomb corners below the headlights stay factory.');
G('autotecknic-g8x-m3-m4-dry-carbon-competizione-gt4-front-grille','AutoTecknic','Dry Carbon Competizione GT4 Grille',895,{k:'gt4'});
G('autotecknic-g8x-m3-m4-dry-carbon-motorsport-v2-front-grille','AutoTecknic','Dry Carbon Motorsport V2 Grille',945,{k:'ms'});
G('bmw-g80-m3-cs-front-grille','BMW','M3 CS Front Grille',1123.59,{k:'studio',m:GB,red:'#c3121c'});
G('adro-g8x-m3-m4-carbon-front-grille','ADRO','Carbon Front Grille',1210,{k:'ad'},'Check with IND that it suits a factory bumper before you order.');
G('vorsteiner-g8x-m3-m4-dry-carbon-aero-front-grille-2x2-gloss-finish','Vorsteiner','Dry Carbon Aero Front Grille',1495,{k:'vors'});
G('alpha-n-g8x-m3-m4-carbon-front-grille','Alpha-N','Carbon Front Grille',1595,{k:'an'});
A('gemb','ind-g8x-m3-m4-gloss-black-front-grille-emblem','IND','Gloss Black Front Grille Emblem',139.95,0,'gemb');
A('light','motorsport-g8x-m3-m4-csl-yellow-daytime-running-light-led-module-set','Motorsport+','CSL Style Yellow DRL Module Set',300,0,'drl',{},{s:['drl'],note:'For cars built before the headlight update.'});
A('light','bmw-m-performance-g8x-m3-m4-cs-lci-headlight-set','BMW','M3 CS / M4 CS LCI Headlight Set',5691.48,0,'drl',{},{s:['drl'],note:'Shown as yellow running lights in the original headlight shape. The updated headlights look different inside.'});
A('light','ind-g8x-m3-m4-painted-front-reflector-set','IND','Painted Front Reflector Set',149.95,169.95,'frefl',{},{s:['frefl'],note:'Shown painted to match the car.'});
A('hood','alpha-n-g8x-m3-m4-carbon-vented-hood','Alpha-N','Carbon Vented Hood',4995,5595,'hood',{v:'an'},{f:CP});
A('hood','adro-g8x-m3-m4-carbon-vented-hood-v2','ADRO','Carbon Vented Hood V2',5750,0,'hood',{v:'ad'},{f:CP});
A('hood','vorsteiner-g8x-m3-m4-gts-v-carbon-aero-hood','Vorsteiner','GTS-V Carbon Aero Hood',6295,0,'hood',{v:'vo'},{f:CP});
A('hood','bmw-motorsport-g82-m4-gt4-natural-fiber-vented-hood','BMW Motorsport','M4 GT4 Natural Fiber Vented Hood',9021.87,0,'hood',{v:'gt'},{f:['Raw fiber, shown as carbon','Painted to match'],note:'Made for the M4 GT4 race car. Ask IND about fitting it to a road car.'});
// Engine. Sold by RK Tunes, not IND. Prices are per finish and were read from its store on 24 December 2026
const TUBES=[['White tubes, red filters',1100,0xe0ded3],['Black tubes, red filters',1000,0x111214],['Grey tubes, red filters',1100,0x6d7074],['Red tubes, red filters',1100,0x9e1219],['Blue tubes, red filters',1100,0x1a4aa0],['Yellow tubes, red filters',1100,0xe0b400],['Orange tubes, red filters',1100,0xd9560f],['Dark green tubes, red filters',1100,0x143a26]];
A('intake','rk-tunes-s58-front-mount-intake','RK Tunes','S58 Front Mount Intake',1100,0,'intake',{tube:TUBES.map(t=>t[2])},{f:TUBES.map(t=>t[0]),fp:TUBES.map(t=>t[1]),dot:TUBES.map(t=>t[2]),shop:'RK Tunes',url:'https://www.rktunes.com/products/front-mount-intakes-for-2020-g80-g82-m3-m4',looks:[['bay','See it under the hood'],['grille','See it through the grille']],note:'Two cone filters behind the kidneys with tubes to each turbo, placed as in G80 Studio. It works with any grille here, and an open one shows more of it. Filters are also sold in blue, black, orange and white.'});
// Sides
A('fender','alpha-n-g82-m4-carbon-vented-front-fender-set','Alpha-N','Carbon Vented Front Fender Set',3995,0,'fender',{v:'top'},{f:CP});
A('fender','karbonius-g80-m3-carbon-vented-front-fender-set','Karbonius','Carbon Vented Front Fender Set',3995,5395,'fender',{v:'rear'},{f:['Primed, painted to match','Gloss Carbon'],note:'Shown without the extra louvers, which cost more.'});
A('vent','bmw-g8x-m3-m4-competition-side-grille-set','BMW','Competition Side Marker Set',170.66,0,'vent',{m:GB,slat:MAT.chrome},{note:'This is the M3 version.'});
A('vent','autotecknic-g8x-m3-m4-dry-carbon-fiber-fender-trim-set','AutoTecknic','Dry Carbon Fender Trim Set',250,0,'vent',{m:GB,slat:C});
A('vent','bmw-g80-m3-cs-side-marker-set','BMW','M3 CS Side Marker Set',336,0,'vent',{m:GB,em:{c:lin('#b0131c'),r:.35,k:.8}},{s:['vent','ventem']});
A('vent','bmw-m-performance-g80-m3-carbon-side-marker-set','BMW','M Performance Carbon Side Marker Set',1416,0,'vent',{m:C,em:MAT.chrome},{s:['vent','ventem']});
const M=(h,b,p,hi,note)=>A('mirror',h,b,'Carbon Mirror Cap Set',p,hi,'mirror',{},{note});
M('autotecknic-g8x-m2-m3-m4-dry-carbon-mirror-cap-set','AutoTecknic',495,0);M('tre-g8x-g42-g2x-m-sport-pre-preg-carbon-fiber-wing-mirror-covers','TREVORA',674,0);M('alpha-n-g8x-m2-m3-m4-carbon-mirror-cap-set','Alpha-N',1095,1540,'Also sold with paint accents in factory colors.');M('akrapovic-g8x-m2-m3-m4-carbon-mirror-cap-set','Akrapovic',1678.96,0);M('bmw-m-performance-g8x-m3-m4-carbon-mirror-cap-set','BMW M Performance',2716.84,0);
const K_=(h,b,n,p,o,note)=>A('skirt',h,b,n,p,0,'sill',o,{s:o.own?['skirt']:['sill'],note});
K_('tre-g80-m3-pre-preg-carbon-fiber-pr-1-side-skirts','TREVORA','Pre-Preg Carbon PR-1 Side Skirts',899,{own:1,out:.026,h:.026,rear:.010});
K_('autotecknic-g80-m3-dry-carbon-oem-spec-side-skirt-set','AutoTecknic','Dry Carbon OEM Spec Side Skirt Set',1300,{own:1},'The factory shape in carbon.');
K_('autotecknic-g8x-m3-m4-dry-carbon-performante-side-skirt-set','AutoTecknic','Dry Carbon Performante Side Skirt Set',1395,{own:1,out:.030,h:.030,fr:.020,rear:.030});
K_('sterckenn-g80-g81-m3-carbon-side-skirt-set','Sterckenn','Carbon Side Skirt Set',1495,{own:1,out:.034,h:.022});
K_('mhc-g8x-m3-m4-carbon-side-skirt-set','MHC','Carbon Side Skirt Set',1990,{own:1,out:.040,h:.024,rear:.008});
K_('adro-g8x-m3-m4-side-skirt-set','ADRO','Side Skirt Set',2490,{own:1,out:.042,h:.032,rear:.040});
K_('adro-g8x-m3-m4-side-skirt-set-v2','ADRO','Side Skirt Set V2',2650,{own:1,out:.050,h:.028,rear:.024,fr:.016});
K_('3d-design-g80-m3-carbon-side-skirt-set','3D Design','Carbon Side Skirt Set',2695,{own:1,out:.032,h:.034,rear:.016});
A('arch','autotecknic-g80-m3-carbon-rear-wheel-arch-extension-set','AutoTecknic','Carbon Rear Wheel Arch Extension Set',295,0,'arch');
A('fin','autotecknic-g80-m3-dry-carbon-roof-antenna-cover','AutoTecknic','Dry Carbon Roof Antenna Cover, Up to 2022',70,80,'fin');
A('fin','autotecknic-g-chassis-dry-carbon-roof-antenna-2023','AutoTecknic','Dry Carbon Roof Antenna Cover, 2023 and Up',100,0,'fin');
A('fin','bmw-m-performance-carbon-roof-antenna','BMW','M Performance Carbon Roof Antenna',293,0,'fin');
A('fin','bmw-m-performance-carbon-roof-antenna-2023','BMW','M Performance Carbon Roof Antenna, 2023 and Up',308,0,'fin');
// Rear
const Z=(h,b,n,p,o,note)=>A('spoiler',h,b,n,p,0,'spoiler',o,{note});
Z('autotecknic-g80-m3-g20-3-series-dry-carbon-v1-elevated-trunk-spoiler','AutoTecknic','Dry Carbon V1 Elevated Trunk Spoiler',289.95,{h:.026,len:.060,over:.010});
Z('autotecknic-g80-m3-g20-3-series-dry-carbon-performance-sport-trunk-spoiler','AutoTecknic','Dry Carbon Performance Sport Trunk Spoiler',310,{h:.032,len:.090,over:.014});
Z('mhc-g80-m3-carbon-rear-ducktail-spoiler','MHC','Carbon Rear Ducktail Spoiler',360,{h:.046,len:.130,over:.020,dip:.10});
Z('tre-g80-m3-carbon-fiber-pr-1-rear-trunk-spoiler','TREVORA','Carbon PR-1 Rear Trunk Spoiler',495,{h:.040,len:.110,over:.018,dip:.25});
Z('bmw-m-performance-g20-3-series-carbon-trunk-spoiler','BMW','M Performance G20 Carbon Trunk Spoiler',747,{h:.024,len:.070,over:.012});
Z('adro-g80-m3-trunk-spoiler','ADRO','Carbon Trunk Spoiler',995,{h:.040,len:.120,over:.024});
A('spoiler','bmw-g80-m3-oem-carbon-trunk-spoiler','BMW','OEM Carbon Trunk Spoiler',1205.99,0,'oemsp',{},{note:'The factory shape in carbon.'});
Z('3d-design-g8x-m3-m4-gloss-black-rear-trunk-spoiler','3D Design','Gloss Black Rear Trunk Spoiler',1295,{h:.034,len:.110,over:.014,m:GB});
A('spoiler','adro-g80-m3-carbon-trunk-spoiler-v2','ADRO','Carbon Trunk Spoiler V2',1390,0,'wing',{x:-2.30,y:1.165,hw:.535,c:.135,rake:.10,uz:.46,droop:.055,th:.9,um:C,end:[[.05,.012],[-1.05,.012],[-1.05,-.060],[0,-.060]]},{note:'A raised blade that stands clear of the trunk.'});
Z('vorsteiner-g80-m3-dry-carbon-aero-trunk-spoiler-2x2-gloss-finish','Vorsteiner','Dry Carbon Aero Trunk Spoiler',1395,{h:.066,len:.150,over:.026,dip:.45,p:8});
Z('3d-design-g8x-m3-m4-carbon-rear-trunk-spoiler','3D Design','Carbon Rear Trunk Spoiler',1695,{h:.034,len:.110,over:.014});
A('lid','alpha-n-g80-m3-carbon-csl-trunk-lid','Alpha-N','Carbon CSL Trunk Lid',3995,0,'lid',{h:.056,len:.200,over:.026,p:7},{s:['trunk','spoiler']});
A('wing','adro-g80-m3-at-r3-swan-neck-wing','ADRO','AT-R3 Carbon Swan Neck Wing',3990,0,'wing',{x:-2.20,y:1.345,hw:.80,c:.255,rake:.10,uz:.30,swan:1,droop:.030,end:[[.05,.06],[-1.08,.12],[-1.10,-.11],[-.10,-.12]]});
A('wing','alpha-n-carbon-sn-rear-wing','Alpha-N','Carbon SN Rear Wing',4175,0,'wing',{x:-2.17,y:1.275,hw:.74,c:.245,rake:.10,uz:.44,droop:.050,um:C,end:[[.05,.05],[-1.10,.09],[-1.16,-.20],[-.30,-.23]]},{note:'Listed for several BMW M models.'});
A('wing','akrapovic-g8x-m3-m4-carbon-adjustable-rear-swan-neck-wing','Akrapovic','Carbon Adjustable Rear Swan Neck Wing',5028.54,0,'wing',{x:-2.18,y:1.330,hw:.77,c:.24,rake:.12,uz:.34,swan:1,curve:-.015,end:[[.05,.05],[-1.08,.11],[-1.08,-.10],[-.08,-.11]]},{note:'The G80 needs the wing mounting bracket set, which IND lists at $543.44.'});
const D=(h,b,n,p,o,note)=>A('diff',h,b,n,p,0,'diff',o,{note,s:o.trim?['dtrim']:o.rc?['diff','rblade']:['diff']});
const F4=[.183,.565];
D('autotecknic-g8x-m3-m4-carbon-rear-diffuser-trim-set','AutoTecknic','Dry Carbon Rear Diffuser Trim Set',600,{trim:1},'A trim that clips over the factory diffuser.');
D('autotecknic-g8x-m3-m4-dry-carbon-performante-rear-diffuser','AutoTecknic','Dry Carbon Performante Rear Diffuser',850,{z:[.065,...F4],d:.030});
D('mhc-g8x-m3-m4-carbon-rear-diffuser','MHC','Carbon Rear Diffuser',980,{z:[.065,...F4],d:.024});
D('mhc-g8x-m3-m4-df1-led-carbon-rear-diffuser','MHC','DF1 LED Carbon Rear Diffuser',1000,{z:[.065,...F4],d:.026,led:1});
D('adro-g8x-m3-m4-rear-diffuser-v2','ADRO','Rear Diffuser V2',1850,{z:[0,.110,...F4],d:.034,keel:{w:.185,d:.034}});
D('akrapovic-g8x-m3-m4-carbon-rear-diffuser-gloss','Akrapovic','Carbon Rear Diffuser, Gloss',2328.03,{z:[.183],d:.030,b:.270});
D('adro-g8x-m3-m4-rear-diffuser','ADRO','Rear Diffuser',2950,{z:[.065,...F4],d:.040,keel:{w:.185,d:.030},rc:{out:.045,up:.030}});
D('3d-design-g8x-m3-m4-carbon-rear-diffuser','3D Design','Carbon Rear Diffuser',2995,{z:[.183,.300,.565],d:.046,b:.265});
D('vorsteiner-g82-m4-dry-carbon-rear-diffuser-2x2-gloss-finish','Vorsteiner','Dry Carbon Rear Diffuser',3495,{z:[.090,...F4],d:.042,b:.270},'This is the M3 version.');
D('bmw-m-performance-g8x-m3-m4-carbon-rear-diffuser','BMW','M Performance Carbon Rear Diffuser',5574.59,{z:[.065,...F4],d:.018});
const RC=(h,b,n,p,o,note)=>A('rcor',h,b,n,p,0,'rcor',o,{s:['rcor','rblade'],note});
RC('autotecknic-g8x-m3-m4-dry-carbon-oem-spec-rear-splitter-set','AutoTecknic','Dry Carbon OEM-Spec Rear Splitter Set',595,{},'The factory shape in carbon.');
RC('autotecknic-g8x-m3-m4-dry-carbon-performance-rear-splitter-set','AutoTecknic','Dry Carbon Performance Rear Splitter Set',650,{rc:{out:.030,up:.045}});
RC('sterckenn-g80-g81-m3-carbon-rear-bumper-extension-set','Sterckenn','Carbon Rear Bumper Extension Set',895,{rc:{out:.036,up:.014}});
RC('3d-design-g8x-m3-m4-carbon-rear-side-extension-set','3D Design','Carbon Rear Side Extension Set',1995,{rc:{out:.026,up:.030}});
RC('bmw-m-performance-g80-m3-carbon-rear-winglet-set','BMW','M Performance Carbon Rear Winglet Set',2740,{rc:{out:.024,up:.012},win:{H:.19}});
const T_=(h,b,n,p,hi,o,x)=>A('tips',h,b,n,p,hi,'tips',o,x),LMF={f:['Silver LeMans','Black LeMans','Carbon LeMans']},SIL=metal('#c3c6ca',.14,1);
T_('bmw-g8x-m3-m4-exhaust-tip-set-black-chrome','BMW','Exhaust Tip Set, Black Chrome',340,0,{r:.050,m:{c:[.05,.05,.052],m:.9,r:.12,k:1}});
T_('3d-design-g8x-m2-m3-m4-stainless-exhaust-tip-set','3D Design','Stainless Exhaust Tip Set',1345,0,{r:.050,m:SIL,off:.012});
T_('3d-design-g8x-m3-m4-carbon-exhaust-tip-set','3D Design','Carbon Exhaust Tip Set',1495,0,{r:.050,m:C,off:.012});
T_('bmw-m-performance-g8x-m3-m4-carbon-tip-set','BMW','M Performance Carbon Tip Set',2576.36,0,{r:.050,m:C,cut:.006});
T_('supersprint-bmw-g8x-m3-m4-race-rear-exhaust-4x100mm-tips-745846','Supersprint','Race Rear Exhaust, 4x100 mm Tips',3796.2,0,{r:.050,m:SIL});
T_('eisenmann-g8x-m3-m4-black-series-performance-exhaust-system-race','Eisenmann','Performance Exhaust, Race',4375,5045,{r:.055},LMF);
T_('eisenmann-g8x-m3-m4-valved','Eisenmann','Performance Exhaust, Valved',4595,5265,{r:.055},LMF);
T_('hkstudie-g8x-m3-m4-performance-exhaust','HKSTUDIE','Performance Exhaust System',5000,0,{r:.050,m:SIL});
T_('3d-design-g8x-m2-m3-m4-valved-rear-exhaust','3D Design','Valved Rear Exhaust',5350,0,{r:.050,m:SIL,off:.012});
T_('supersprint-bmw-g8x-m3-m4-valved-rear-exhaust-4x100mm-tips-527646','Supersprint','Valved Rear Exhaust, 4x100 mm Tips',5942.7,0,{r:.050,m:SIL});
T_('bmw-m-performance-g8x-m3-m4-titanium-exhaust-system-kit','BMW','M Performance Titanium Exhaust System Kit',10488,0,{r:.049,m:C,cut:.008},{note:'The real kit stacks its tips, with the inner pair higher. Here they sit at the factory outlets.'});
A('rrefl','acexxon-g8x-m3-m4-rear-reflector-insert-set','Acexxon','Rear Reflector Insert Set, Honeycomb',159.95,0,'rrefl',{pat:'comb'});
A('rrefl','acexxon-g8x-m3-m4-rear-reflector-insert-set-horizontal-slat','Acexxon','Rear Reflector Insert Set, Horizontal Slat',159.95,0,'rrefl',{pat:'slat'});
A('rrefl','ind-g8x-m3-m4-painted-rear-reflector-set','IND','Painted Rear Reflector Set',169.95,189.95,'rrefl',{},{note:'Shown painted to match the car.'});
A('rrefl','ind-x-acexxon-g8x-m3-m4-reflector-cosmetic-package','IND x Acexxon','Reflector Cosmetic Package',309.9,329.9,'rrefl',{pat:'both',front:1},{s:['rrefl','frefl'],f:['Horizontal Slat','Honeycomb'],note:'Painted front reflectors plus gloss black rear inserts.'});
// Wheels
const W=(h,b,n,p,o,f,x={})=>A('wheels',h,b,n,p,x.hi||0,'wheel',o,{f,note:x.note,z:x.z});
const ST=[19,20],DC=' Center, Diamond-Cut Rim';
W('bbs-ci-r-unlimited-g8x-m2-m3-m4-wheel-set','BBS','CI-R Unlimited',3280,{k:'cir',d:ST,cave:.040},['Satin Platinum','Satin Black','Diamond Black','Satin Gold','White Gold','Indigo Blue','Satin Bronze'],{hi:4020,z:[['19/20" Street',{d:ST}],['19/20" Tuner',{d:ST}],['20" Street',{d:[20,20]}],['20" Tuner',{d:[20,20]}]]});
W('bmw-cs-csl-style-827m-black-19-20-staggered-wheel-set','BMW','Style 827M Black, 19/20" Staggered',4404,{k:'m827',d:ST,fit:[[9.5,20,23.8],[10.5,20,24.2]],cave:.034,fn:'Satin Black'});
W('bmw-cs-csl-style-827m-black-20x10-5-square-wheel-set','BMW','Style 827M Black, 20x10.5" Square',5120,{k:'m827',d:20,fit:[[10.5,20,24.2],[10.5,20,24.2]],cave:.034,fn:'Satin Black'});
W('bmw-m-performance-g8x-style-963m-frozen-gunmetal-19-20-staggered-wheel-set','BMW','M Performance Style 963M Frozen Gunmetal, 19/20"',5180,{k:'m963',d:ST,fit:[[9.5,20,21.8],[10.5,20,24.0]],cave:.036,fn:'Frozen Gun Metal'});
W('bmw-cs-csl-style-827m-gold-wheel-set','BMW','Style 827M Gold, 19/20" Staggered',5640,{k:'m827',d:ST,fit:[[9.5,20,23.8],[10.5,20,24.2]],cave:.034,fn:'Satin Gold'});
W('bmw-cs-csl-style-827m-gold-20x10-5-square-wheel-set','BMW','Style 827M Gold, 20x10.5" Square',5640,{k:'m827',d:20,fit:[[10.5,20,24.2],[10.5,20,24.2]],cave:.034,fn:'Satin Gold'});
W('bmw-motorsport-g87-m2-racing-black-18x10-wheel-set','BMW Motorsport','M2 Racing 18x10", Satin Black',5789.68,{k:'cup',d:18,cave:.030,fn:'Satin Black'},null,{note:'Made for the M2 Racing.'});
W('bmw-m-performance-g8x-style-1000m-gold-20-21-staggered-wheel-set','BMW','M Performance Style 1000M Gold, 20/21"',6060,{k:'m1000',d:[20,21],fit:[[9.5,20,25.74],[10.5,20,26.98]],cave:.032,fn:'Satin Gold'});
W('bbs-g8x-m2-m3-m4-lm-20-wheel-set','BBS','LM 20"',8190,{k:'lm',d:20,lip:.046,riv:1,rn:40,two:1,cave:.012,fit:[[9.5,8,27.9],[10.5,15,28.8]]},['Diamond Silver'+DC,'Diamond Black'+DC,'Gold'+DC,'Satin Bronze'+DC,'Navy Blue'+DC,'Selenite Bronze'+DC,'Matte Gold, Black Bright Rim'],{hi:8290,z:[['20x9.5 and 20x10.5',{fit:[[9.5,8,27.9],[10.5,15,28.8]]}],['20x10 and 20x11',{fit:[[10,22,28.1],[11,24,28.6]]}]],note:'IND says the 20x10 and 20x11 set needs 12 mm spacers all around. They are not included in the picture unless you add them.'});
W('bbs-g8x-m2-m3-m4-rev7-20-wheel-set','BBS','RE-V7 20/21"',8590,{k:'rev7',d:[20,21],fit:[[9.5,15,24.2],[10.5,15,26.4]],cave:.036},['Diamond Silver','Diamond Black','Gloss Black','Gold']);
W('bbs-g8x-m2-m3-m4-lm-r-20-wheel-set','BBS','LM-R 20"',9030,{k:'lmr',d:20,lip:.040,riv:1,rn:40,two:1,cave:.018,fit:[[10,12,26.1],[11,14,26.4]]},['Diamond Silver'+DC,'Diamond Black'+DC]);
W('bbs-g8x-m2-m3-m4-fi-r-evo-19-20-staggered-wheel-set','BBS','FI-R Evo 19/20" Staggered',9860,{k:'fir',d:ST,fit:[[9.5,15,17.9],[10.5,15,19.5]],cave:.044},['Diamond Silver','Diamond Black','Matte Black','Citrine Gold']);
W('bbs-g8x-m2-m3-m4-rt-88-20-wheel-set','BBS','RT-88 20"',10165,{k:'rt',d:20,lip:.058,riv:1,rn:40,two:1,cave:.006,fit:[[10,7.2,0],[11,14.75,0]]},['Gold','Midnight Gold','White Gold','Silver','Satin Black','Gloss Black'].map(x=>x+' Center'));
W('bbs-g8x-m2-m3-m4-fi-r-evo-20-wheel-set','BBS','FI-R Evo 20"',10320,{k:'fir',d:20,fit:[[9.5,10,18.1],[10.5,15,19.5]],cave:.044},['Diamond Black','Matte Black','Diamond Silver','Citrine Gold']);
W('bbs-g8x-m2-m3-m4-ri-d-20-wheel-set','BBS','RI-D 20"',11670,{k:'rid',d:20,fit:[[9.5,10,19.1],[10.5,15,20.2]],cave:.040},['Diamond Silver','Diamond Black','Diamond Gold']);
W('bbs-g8x-m2-m3-m4-mag-r-20-wheel-set','BBS','MAG-R 20"',19995,{k:'magr',d:20,fit:[[10,6.5,0],[11,14,0]],cave:.044},['Gold','Midnight Gold','White Gold','Silver','Satin Black','Gloss Black']);
const mm=l=>l.map(n=>[n+' mm',{sp:[n,n]}]);
A('spacer','macht-schnell-competition-wheel-spacer-kit-5x112','Macht Schnell','Competition 5x112 Wheel Spacer Kit',79,139,'spacer',{},{z:mm([3,5,10,12,15,18])});
A('spacer','mmx-performance-bmw-supra-5x112-wheel-spacer-kit','MMX Performance','5x112 Wheel Spacer Kit',122.78,130.96,'spacer',{},{z:mm([12,15,18])});
A('spacer','future-classic-bmw-supra-5x112-wheel-spacer-kit-no-lug-bolts','FC','5x112 Wheel Spacer Kit, No Lug Bolts',169,189,'spacer',{},{z:mm([5,12,15,18])});
A('spacer','future-classic-bmw-5x112-wheel-spacer-kit','FC','5x112 Wheel Spacer Kit',189,209,'spacer',{},{z:mm([5,12,15,18])});
const K=(h,b,n,p,m,x={})=>A('caps',h,b,n,p,0,'caps',{m},x);
K('bmw-wheel-center-cap-set-56mm','BMW','Wheel Center Cap Set, 56 mm',88,'round',{note:'The factory look, for wheels sold without caps.'});
K('bbs-colored-wheel-center-cap-set-fixed','BBS','Colored Wheel Center Cap Set, Fixed',200,null,{f:['Red','White','Blue','Black'],note:'Sold in 56 and 70 mm for BBS wheels. IND also lists several logo colors.'});
K('bbs-colored-floating-wheel-center-cap-set','BBS','Colored Wheel Center Cap Set, Floating',220,null,{f:['Blue','Red'],note:'Sold in 56 and 70 mm for BBS wheels.'});
K('ind-painted-center-caps-56mm','IND','Gloss Black Wheel Center Cap Set, 56 mm',259.95,GB);
K('ind-painted-floating-wheel-center-cap-set-56mm','IND','Gloss Black Floating Center Cap Set, 56 mm',299.95,GB);
K('ind-carbon-wheel-center-cap-set-56mm','IND','Carbon Wheel Center Cap Set, 56 mm',309.95,C);
K('ind-carbon-floating-wheel-center-cap-set-56mm','IND','Carbon Floating Center Cap Set, 56 mm',349.95,C);
K('ind-black-series-wheel-center-cap-set-56mm','IND','Black Series Wheel Center Cap Set, 56 mm',359.95,SB);
A('lugs','macht-schnell-competition-stud-conversion-kit','Macht Schnell','Competition Stud Conversion Kit',175,0,'lugs',{},{f:['Black'],note:'The G80 takes the 14x1.25 version. Sold in 45, 75 and 90 mm lengths.'});
A('lugs','future-classic-m14-steel-stud-conversion-80mm','FC','M14 Steel Stud Conversion, 80 mm',289,0,'lugs',{},{f:['Black']});
A('lugs','project-kics-iconix-r40-capped-racing-lug-nut-set','Project Kics','Iconix R40 Lug Nut Set, Closed End',412.95,455.95,'lugs',{},{f:['Black','Neo Chrome'],note:'Lug nuts need a stud conversion. Cap colors are sold in gold, red, black and blue.'});
A('lugs','project-kics-iconix-r40-open-end-racing-lug-nut-set','Project Kics','Iconix R40 Lug Nut Set, Open End',481,552,'lugs',{},{f:['Black','Neo Chrome'],note:'Lug nuts need a stud conversion.'});
A('lugs','rogue-engineering-titanium-allen-head-lug-bolt-set-m14x1-25','Rogue Engineering','Titanium Allen Head Lug Bolt Set',510,0,'lugs',{bolt:1},{f:['Titanium']});
A('lugs','future-classic-bmw-m14-titanium-stud-conversion-kit','FC','M14 Titanium Stud Conversion, 80 mm',595,0,'lugs',{},{f:['Titanium']});
const Y=(h,b,n,p,f)=>A('valve',h,b,n,p,0,'valve',{},{f});
Y('ind-logo-black-valve-stem-cap-set','IND','Logo Black Valve Stem Cap Set',16.95,['Black']);Y('bmw-oem-m-logo-black-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Black',23,['Black']);Y('bmw-oem-m-logo-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Silver',23,['Silver']);Y('bbs-valve-stem-cap-set','BBS','Metal Wheel Valve Stem Cap Set',30,['Black','Red','Blue','Silver','Gold','Bronze']);
// Brakes
const R_=(h,b,n,p,ax,d,cer,note)=>A('rotor',h,b,n,p,0,'brake',{ax,d,cer},{s:[ax?'brR':'brF'],note:note||(!cer&&d===(ax?370:380)?'The same size as the factory rotor, so it looks close to stock.':undefined)});
R_('girodisc-g8x-m2-m3-m4-front-rotor-set-380mm','GiroDisc','Front Rotor Set, 380 mm',1400,0,380);
R_('girodisc-g8x-m2-m3-m4-front-rotor-set-400mm','GiroDisc','Front Rotor Set, 400 mm',1500,0,400);
R_('mmr-performance-g8x-m2-m3-m4-2-piece-front-rotors','MMX Performance','2-Piece Front Rotor Set, 380x36 mm',1791.59,0,380);
R_('mmx-performance-g8x-m2-m3-m4-2-piece-floating-carbon-ceramic-rotor-conversion-front-380x36mm','MMX Performance','Carbon Ceramic Front Rotor, 380x36 mm',7482.85,0,380,1);
R_('girodisc-g8x-m2-m3-m4-rear-rotor-set-370mm','GiroDisc','Rear Rotor Set, 370 mm',1400,1,370);
R_('girodisc-g8x-m3-m4-rear-rotor-set-380mm','GiroDisc','Rear Rotor Set, 380 mm',1400,1,380);
R_('mmr-performance-g8x-m2-m3-m4-2-piece-370mm-rear-rotors','MMX Performance','2-Piece Rear Rotor Set, 370x24 mm',1557.7,1,370);
R_('mmx-performance-g8x-m2-m3-m4-2-piece-floating-carbon-ceramic-rotor-conversion-rear-370x24mm','MMX Performance','Carbon Ceramic Rear Rotor, 370x24 mm',7326.93,1,370,1);
// Stance. One slider moves the whole car; ranges are the front figures where IND lists them
const S=(h,b,n,p,note,r,hi)=>A('susp',h,b,n,p,hi||0,'susp',{r:r||[0,40]},{note});
const V3='IND lists 0.8 to 1.4 inches lower in front and 0.6 to 1.2 inches in the rear.',V4='IND lists 20 to 35 mm of lowering front and rear.';
S('mmr-performance-g8x-m3-m4-lowering-spring-set','MMX Performance','Lowering Spring Set',423.97,'IND lists about 35 mm lower in front and 15 mm in the rear.',[15,35]);
S('ast-g8x-m2-m3-m4-lowering-spring-set','AST','Lowering Spring Set',480.4,'IND lists 30 mm lower in front and 35 mm in the rear.',[30,35]);
S('mmr-performance-g8x-m2-m3-m4-height-adjustable-sport-spring-kit','MMX Performance','Height Adjustable Spring Kit',1152.59,'IND lists 20 to 45 mm lower in front and 10 to 35 mm in the rear.',[10,45]);
S('ast-g8x-m2-m3-m4-adjustable-lowering-spring-kit','AST','Adjustable Lowering Spring Kit',1235);
S('kw-suspensions-g8x-m3-m4-height-adjustable-spring-kit','KW','Height Adjustable Spring Kit',1294,'IND lists 0.4 to 1.0 inch lower in front and 0.2 to 0.8 inch in the rear.',[5,25]);
S('bmw-m-performance-g8x-m3-m4-suspension-kit','BMW','M Performance Suspension Kit',2030,'IND lists 5 to 20 mm of lowering.',[5,20]);
S('ohlins-g8x-m2-m3-m4-coilover-suspension-road-track','Ohlins','Road & Track Coilovers',3600,'IND lists 25 mm lower in front and 20 mm in the rear with the recommended setup.',[10,35]);
S('hkstudie-g8x-m3-m4-high-performance-coilover-kit','HKSTUDIE','High Performance Coilover Kit',3850);
S('ast-g8x-m2-m3-m4-5100-street-series-coilover-kit','AST','5100 Street Coilovers, Rear-Wheel Drive',4060);
S('ast-g8x-m3-m4-xdrive-5100-street-series-coilover-kit','AST','5100 Street Coilovers, xDrive',4060);
S('kw-coilover-g8x-m3-m4-rwd-with-edc-cancellation-kit-variant-3','KW','Variant 3 Coilovers, Rear-Wheel Drive',4094,V3,[15,35]);
S('kw-coilover-g8x-m3-m4-awd-with-edc-cancellation-kit-variant-3','KW','Variant 3 Coilovers, xDrive',4094,V3,[15,35]);
S('kw-coilover-g8x-m3-m4-rwd-with-edc-cancellation-kit-variant-4','KW','Variant 4 Coilovers, Rear-Wheel Drive',7894,V4,[20,35]);
S('kw-coilover-g8x-m3-m4-awd-with-edc-cancellation-kit-variant-4','KW','Variant 4 Coilovers, xDrive',7894,V4,[20,35]);
S('ohlins-g8x-m2-m3-m4-ttx-pro-coilover-system','Ohlins','TTX Pro Coilover System',10500,null,null,10868);
// Trim
const RO=(h,b,n,p,o)=>A('roundel',h,b,n,p,0,'roundel',o);
RO('bmw-m-50-year-anniversary-heritage-roundel-set-g80-m3','BMW','M 50 Year Anniversary Heritage Roundel Set',177.34,{m:'round',arc:['#4aa3df','#2b2a7c','#d3212d']});
RO('ind-painted-bmw-roundel','IND','Painted BMW Roundel Set',280,{m:'roundD'});RO('ind-carbon-bmw-roundel','IND','Carbon BMW Roundel Set',399.95,{m:C});RO('ind-black-series-bmw-roundel-set','IND','Black Series BMW Roundel Set',449.95,{m:'roundB'});
A('tbadge','3d-design-trunk-emblem','3D Design','Logo Trunk Emblem',55,0,'tbadge',{tile:1},{s:['tbadge2'],f:['Gloss Black','Chrome'],note:'Shown as a plain tile on the left side.'});
A('tbadge','bmw-g80-m3-competition-trunk-emblem-gloss-black','BMW','M3 Competition Trunk Emblem',72.85,0,'tbadge',{comp:1});
A('tbadge','bmw-g80-m3-cs-trunk-emblem','BMW','M3 CS Trunk Emblem',72.85,0,'tbadge',{cs:1});
A('tbadge','ind-g8x-m3-m4-xdrive-painted-trunk-emblem','IND','xDrive Painted Trunk Emblem',139.95,0,'tbadge',{x:1},{s:['tbadge2'],f:['Gloss Black','Matte Black'],note:'Simplified lettering.'});
const PF=(h,b,n,p,m,w)=>A('plate',h,b,n,p,0,'plate',{m,w});
PF('ind-logo-license-plate-frame','IND','Logo License Plate Frame',27.95,SB);PF('autotecknic-carbon-license-plate-frame','AutoTecknic','Carbon License Plate Frame',49.95,C);PF('bmw-m-performance-black-stainless-steel-plate-frame','BMW','M Performance Black Stainless Plate Frame',52,GB);PF('bmw-laser-slimline-kit-with-bmw-roundel-valve-stem-caps-polished-silver','BMW','Laser Slimline Plate Frame, Polished Silver',53,MAT.chrome,.007);PF('bmw-black-slimline-license-plate-frame-and-black-m-logo-valve-stem-caps','BMW','Laser Slimline Plate Frame, Satin Black',54,SB,.007);PF('ind-billet-aluminum-slimline-license-plate-frame','Rogue Engineering x IND','Billet Aluminum Slimline Plate Frame',89,MAT.steel,.007);PF('bmw-slimline-carbon-license-plate-frame','BMW','Slimline Carbon License Plate Frame',106,C,.007);PF('bmw-m-carbon-fiber-license-plate-frame','BMW','M Carbon License Plate Frame',117,C);PF('ind-painted-license-plate-frame','IND','Painted License Plate Frame',149.95,GB);
A('tow','fall-line-motorsports-g8x-m3-m4-tow-strap','Fall-Line','Tow Strap, Front',139.95,159.95,'strap',{},{f:['Black','Red','Tri-Color']});
const BY=Object.fromEntries(PARTS.map(p=>[p.h,p]));
