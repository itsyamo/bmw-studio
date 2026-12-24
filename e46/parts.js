// Parts from IND Distribution's M3 (E46) collection that change how the car looks from outside.
// Prices, links, finishes, wheel sizes and offsets were read from the store on 23 December 2026.
const PRICED='December 23, 2026',STORE='https://ind-distribution.com/collections/m3-e46',URLP='https://ind-distribution.com/products/';
const MAT={carbon:{c:[.03,.03,.03],r:.36,k:.85,cf:1},matteCarbon:{c:[.03,.03,.03],r:.6,k:.10,cf:1},gloss:{c:[.007,.007,.008],r:.25,k:1},satin:{c:[.014,.014,.015],r:.5,k:.06},hole:{c:[.003,.003,.003],r:.9},rubber:{c:[.012,.012,.012],r:.8},chrome:{c:[.78,.78,.79],m:1,r:.09},steel:{c:[.40,.40,.41],m:1,r:.30},iron:{c:[.20,.20,.21],m:1,r:.42},amber:{c:lin('#c9560a'),r:.22,k:1}};
const C=MAT.carbon,MC=MAT.matteCarbon,GB=MAT.gloss,SB=MAT.satin,PT='paint',ORANGE={c:lin('#ee3f06'),r:.4,k:.5};
const metal=(h,r=.28,k=.5)=>({c:lin(h),m:.8,r,k}),flat=(h,r=.45,k=.6)=>({c:lin(h),r,k});
function tint(n){const x=n.toLowerCase(),h=(a)=>a.some(w=>x.includes(w)),sat=h(['satin','matte','frozen','brushed']);const T=[
  [['white gold'],'#cdbb95'],[['midnight gold'],'#6b5626'],[['gold'],'#b98a2c'],[['bronze'],'#6a4a30'],[['platinum'],'#8b8e92'],[['titanium center'],'#6e6f70'],[['titan'],'#a29a90'],[['graphite','gun metal'],'#4b4e52'],
  [['neo chrome'],'#7a66d8'],[['diamond silver','brilliant','silver','polished','stainless','raw'],'#c3c6ca'],[['tri-color'],'#101114'],[['black'],'#0d0e10'],[['indigo'],'#1a2f6e'],[['blue'],'#164a9c'],[['red'],'#b10d14'],[['yellow'],'#efbb00'],[['gray','grey'],'#5f6368'],[['purple'],'#4e2a83'],[['orange'],'#ff4a08'],[['chrome'],'#d9dadd'],[['white'],'#e9e9e7']];
  const m=T.find(t=>h(t[0]))?.[1]||'#777';if(m==='#0d0e10')return sat?{c:lin(m),r:.5,k:.12,hex:m}:{c:lin(m),r:.25,k:1,hex:m};return{...metal(m,sat?.42:.24,sat?.12:.7),hex:m}}
const tintFlat=n=>{const t=tint(n);return{...flat(t.hex),hex:t.hex}};
// ---- builders: (options, chosen finish) -> new geometry {t,m}, or a new finish for one of the car's own pieces {piece,m}
const fin=(f,d=C)=>/paint|prim/i.test(f||'')?PT:f?C:d;
const BLD={
  lip:o=>[{t:lip(o),m:o.m||C},...(o.flap?[{t:flap(o.flap),m:C}]:[])],flap:o=>[{t:flap(o),m:C}],
  csl:(o,f)=>{const m=fin(f),h=snorkel(o.k),g=o.k;return[{piece:'fbump',m},{t:covers(),m},{t:h.dark,m:MAT.hole},{t:h.ring,m},{t:flap(o.fl),m:C}]},
  bumper:(o,f)=>[{piece:'fbump',m:fin(f)}],
  canard:()=>[{t:cslCanard(),m:C}],refl:()=>[{piece:'smark',m:PT},{piece:'smarkb',m:PT}],
  grille:(o,f)=>{const m=/matte/i.test(f)?SB:GB;return[{piece:'gframe',m},{piece:'gbars',m}]},
  gill:(o,f)=>[{piece:'gills',m:o.m||(/matte/i.test(f)?SB:GB)}],
  hood:(o,f)=>{const m=fin(f),v=o.v==='louver'?louvers():o.v==='twin'?twinVents():null;return[{piece:'hood',m},...(v?[{t:v.hole,m:MAT.hole},{t:v.lip,m:o.v==='twin'&&m===PT?PT:m}]:[])]},
  fender:(o,f)=>{const m=fin(f),v=fendVents();return[{piece:'fender',m},{t:v.hole,m:MAT.hole},{t:v.lip,m:C}]},
  roof:()=>[{piece:'roof',m:C}],
  lid:(o,f)=>{const m=fin(f);return[{piece:'trunk',m},{t:spoiler(o),m,deg:60}]},
  diff:o=>[{t:diffuser(o),m:C},...(o.gap?[{t:diffGap(),m:MAT.hole}]:[])],
  wing:o=>{const w=wing(o);return[{t:w.w,m:C,deg:50},{t:w.ep,m:C},{t:w.up,m:o.um||GB}]},
  tips:(o,f)=>{const r=/83/.test(f||'')?.0415:/76/.test(f||'')?.038:o.r;const[a,b]=tips(r,/LeMans/i.test(f||'')?-.010:0,o.off||.004,.144);return[{t:a,m:o.m||metal('#c3c6ca',.14,1),deg:50},{t:b,m:MAT.hole}]},
  roundel:o=>[{piece:'roundelF',m:o.m},{piece:'roundelR',m:o.m},...(o.arc?o.arc.flatMap((c,i)=>arcOn(i).map((t,j)=>({t,m:flat(c),lid:j===0}))):[])],
  tbadge:(o,f)=>[{piece:'tbadge',m:o.chrome?MAT.chrome:/matte/i.test(f||'')?SB:GB}],
  plate:o=>[{t:plateFrame(o.w),m:o.m}],strap:(o,f)=>[{t:strap(),m:{...tintFlat(f),k:0,r:.8}}]
};
const arcOn=i=>{const seg=(c,u,v,r)=>tube(18,6,(t,j)=>{const q=(i+t*.94)/3*6.2832,k=j/6*6.2832,R=r+Math.cos(k)*.0016,h=Math.sin(k)*.0016,n=V.crs(u,v);return V.add(c,V.add(V.mul(u,Math.cos(q)*R),V.add(V.mul(v,Math.sin(q)*R),V.mul(n,h))))});const A=piece('roundelF')[0].ctr,B=piece('roundelR')[0].ctr;return [seg([A[0]+.004,A[1]+.007,0],V.nrm([-.86,.42,0]),[0,0,1],.0345),seg([B[0]-.007,B[1],0],[0,0,1],[0,1,0],.0375)]};
// name, swatch, 0 solid / 1 metallic, [color in shade, color toward the light] for paints that shift. BMW codes: 354 A08 300 668 416 400 448 A30 445 405 A07 364 430 475
const PAINTS=[['Titanium Silver Metallic','#b2b5b7',1],['Silver Grey Metallic','#787e85',1],['Alpine White III','#e9ebec',0],['Jet Black','#08090a',0],['Carbon Black Metallic','#0b1026',1],['Steel Grey Metallic','#565a5f',1],['Laguna Seca Blue','#1b589c',0],['Interlagos Blue Metallic','#1b2a72',1,['#1f1f60','#21409a']],['Phoenix Yellow Metallic','#a8932c',1,['#8f7f22','#c3a63c']],['Imola Red II','#99101a',0],['Mystic Blue Metallic','#2d4c66',1],['Topaz Blue Metallic','#1b3566',1],['Oxford Green II Metallic','#1b3a2f',1],['Black Sapphire Metallic','#0a0c11',1]];
const tintP=f=>{const p=PAINTS.find(p=>f.startsWith(p[0])||p[0].startsWith(f));return p?{...metal(p[1],.35,1),hex:p[1]}:tintFlat(f)};
// the two factory 19-inch wheels share these sizes; weights are the forged Style 67's
const YOURS={fit:[[8,47,26.1],[9.5,27,27.3]],tire:['225/40R19','255/35R19']};
const TABS=[['Front',['lip','bumper','canard','grille','light','hood']],['Sides',['fender','gill','roof']],['Rear',['lid','diff','wing','tips']],['Wheels',['wheels','spacer','caps','lugs','valve']],['Brakes',['bbkF','bbkR','rotor']],['Stance',['susp']],['Trim',['roundel','tbadge','plate','tow']]];
const SEC={lip:'Front splitters and lips',bumper:'Front bumpers',canard:'Canards',grille:'Kidney grilles',light:'Front markers',hood:'Hoods',fender:'Fenders',gill:'Side grilles',roof:'Roofs',lid:'Trunk lids',diff:'Rear diffusers',wing:'Rear wings',tips:'Exhausts and tips',wheels:'Wheels',spacer:'Wheel spacers',caps:'Center caps',lugs:'Lug nuts and studs',valve:'Valve stem caps',bbkF:'Front big brake kits',bbkR:'Rear big brake kits',rotor:'Rotors',susp:'Suspension',roundel:'Roundels',tbadge:'Trunk emblems',plate:'License plate frames',tow:'Tow straps'};
const PARTS=[];const A=(sec,h,b,n,p,hi,v,o={},x={})=>PARTS.push({sec,h,b,n,p,hi:hi||0,v,o,s:x.s||[sec],f:x.f,z:x.z,note:x.note});
const PC=['Painted to match','Gloss Carbon'],CP=['Gloss Carbon','Primed, painted to match'];
// Front
const FLAP={s0:.40,out:.050,h:.030,up:.026};
A('lip','karbonius-e46-m3-csl-carbon-front-splitter-set','Karbonius','CSL Carbon Front Splitter Set',799,0,'flap',{s0:.44,out:.045,h:.026,up:.022},{note:'Sold in versions for the CSL bumper and for the standard M3 bumper.'});
A('lip','vorsteiner-e46-m3-v-csl-carbon-front-splitter-set','Vorsteiner','V-CSL Carbon Replacement Front Splitter Set',895,0,'flap',FLAP,{note:'Listed as a replacement for the V-CSL bumper splitters, so it needs that bumper.',s:['lip2']});
A('lip','vorsteiner-e46-m3-v20-carbon-replacement-front-splitter-1-piece','Vorsteiner','V20 Carbon Replacement Front Splitter, 1-Piece',1195,0,'lip',{out:.042,up:.016,corner:.012,h:.028},{note:'Listed as a replacement for the V20 bumper splitter, so it needs that bumper.',s:['lip2']});
A('lip','slon-workshop-e46-m3-carbon-gt4-front-lip','Slon Workshop','Carbon GT4 Front Lip',1690,0,'lip',{out:.060,up:.026,corner:.010,h:.042,taper:.25});
A('bumper','vorsteiner-e46-m3-v-csl-carbon-aero-front-bumper','Vorsteiner','V-CSL Carbon Aero Front Bumper',3095,0,'csl',{k:[-1],fl:FLAP},{f:PC,s:['bumper','fogs','lip'],note:'One round intake on the driver side and two corner splitters.'});
A('bumper','vorsteiner-e46-m3-v20-carbon-aero-front-bumper','Vorsteiner','V20 Carbon Aero Front Bumper',3295,0,'csl',{k:[-1,1],fl:FLAP},{f:PC,s:['bumper','fogs','lip'],note:'Two round intakes and two corner splitters.'});
A('bumper','karbonius-e46-m3-carbon-front-bumper-cover','Karbonius','Carbon Front Bumper Cover',3395,3895,'bumper',{},{f:CP,note:'Also sold with a raw autoclave finish.'});
A('canard','karbonius-e46-m3-carbon-front-bumper-canard-set','Karbonius','Carbon Front Bumper Canard Set',299,0,'canard');
A('grille','ind-e46-m3-painted-front-grille-set','IND','Painted Front Grille Set',374.95,0,'grille',{},{f:['Gloss Black','Matte Black']});
A('light','ind-e46-m3-painted-front-reflector-set','IND','Painted Front Reflector Set',139.95,159.95,'refl',{},{s:['smark','smarkb'],note:'Shown painted to match the car.'});
A('hood','vorsteiner-e46-m3-v20-carbon-aero-hood','Vorsteiner','V20 Carbon Aero Hood',3595,0,'hood',{v:'twin'},{f:PC});
A('hood','karbonius-e46-m3-carbon-oem-style-hood','Karbonius','Carbon OEM Style Hood',3599,3865,'hood',{},{f:CP});
A('hood','karbonius-e46-m3-carbon-vented-hood','Karbonius','Carbon Vented Hood',3799,4049,'hood',{v:'louver'},{f:CP});
// Sides
A('fender','karbonius-e46-m3-carbon-vented-fender-set','Karbonius','Carbon Vented Fender Set',2749,2869,'fender',{},{f:['Primed, painted to match','Gloss Carbon']});
A('gill','ind-e46-m3-painted-side-grille-set','IND','Painted Side Grille Set',499.95,519.95,'gill',{},{s:['side'],f:['Gloss Black','Matte Black']});
A('gill','vorsteiner-e46-m3-v20-limited-edition-side-grille-set-nickel-plated','Vorsteiner','V20 Limited Edition Side Grille Set, Nickel Plated',1695,0,'gill',{m:{c:[.72,.67,.58],m:1,r:.12}},{s:['side']});
A('roof','karbonius-e46-m3-carbon-roof-panel','Karbonius','CSL Carbon Roof Panel',2479,0,'roof',{},{note:'Sold in plain or twill weave. The seam shown is this car\'s sunroof, which a carbon roof removes.'});
A('roof','rkp-e46-m3-carbon-roof-panel','RKP','Carbon Roof',2889,0,'roof',{},{note:'Sold in plain or twill weave. The seam shown is this car\'s sunroof, which a carbon roof removes.'});
// Rear
A('lid','karbonius-e46-m3-csl-carbon-trunk-lid','Karbonius','CSL Carbon Trunk Lid',2629,3419,'lid',{h:.046,len:.15,over:.020,p:5},{f:CP,s:['trunk']});
A('lid','vorsteiner-e46-m3-v-csl-carbon-aero-bootlid','Vorsteiner','V-CSL Carbon Aero Bootlid',2895,0,'lid',{h:.050,len:.16,over:.022,p:5},{f:CP,s:['trunk']});
A('diff','vorsteiner-e46-m3-v-csl-carbon-aero-rear-diffuser','Vorsteiner','V-CSL Carbon Aero Rear Diffuser',1695,0,'diff',{fins:0,bulge:.016,cb:.186});
A('diff','vorsteiner-e46-m3-v20-carbon-aero-diffuser','Vorsteiner','V20 Carbon Aero Diffuser',1995,0,'diff',{fins:2,span:.075,fd:.022,bulge:.026,cb:.178,top:.400,gap:0});
A('wing','trevora-tr87-v2-carbon-rear-wing-flat-trunk-mount','TREVORA','TR87 V2 Carbon Rear Wing, Flat Trunk Mount',1799,0,'wing',{x:-2.05,y:1.215,hw:.70,c:.25,rake:.14,uz:.30,curve:-.02,um:metal('#b9bcc0',.35,0),end:[[.06,.06],[-1.08,.13],[-1.08,-.10],[-.08,-.11]]});
A('wing','karbonius-e9x-m3-carbon-rear-wing-stage-1','Karbonius','E9X M3 Carbon Rear Wing, Stage 1',2089,2350,'wing',{x:-2.03,y:1.255,hw:.72,c:.205,rake:.10,uz:.30,um:metal('#b9bcc0',.35,0),truss:1,end:[[.12,.03],[-1.15,.10],[-1.15,-.085],[0,-.07]]},{note:'Made for the E9X M3 but listed in the E46 collection. Ask IND how it mounts.'});
A('wing','karbonius-e9x-m3-carbon-rear-wing-stage-2','Karbonius','E9X M3 Carbon Rear Wing, Stage 2',3209,3600,'wing',{x:-2.03,y:1.270,hw:.72,c:.28,rake:.14,uz:.30,um:metal('#b9bcc0',.35,0),truss:1,end:[[.08,.05],[-1.10,.15],[-1.10,-.12],[0,-.10]]},{note:'Made for the E9X M3 but listed in the E46 collection. Ask IND how it mounts.'});
A('wing','alpha-n-carbon-sn-rear-wing','Alpha-N','Carbon SN Rear Wing',4175,0,'wing',{x:-2.05,y:1.195,hw:.72,c:.245,rake:.10,uz:.42,droop:.045,um:C,end:[[.05,.05],[-1.10,.09],[-1.16,-.20],[-.30,-.23]]},{note:'Listed for several BMW M models. Ask IND how it mounts on the E46.'});
A('tips','supersprint-bmw-e46-m3-stainless-quad-sonic-rear-exhaust-4x65mm-tips-046886','Supersprint','Quad Sonic Rear Exhaust, 4x65 mm Tips',2241,0,'tips',{r:.0325});
A('tips','supersprint-bmw-e46-m3-stainless-quad-sonic-rear-exhaust-4x80mm-tips-046846','Supersprint','Quad Sonic Rear Exhaust, 4x80 mm Tips',2376,0,'tips',{r:.040});
A('tips','eisenmann-e46-m3-performance-exhaust','Eisenmann','Performance Exhaust',2670,3140,'tips',{r:.038},{f:['4x76 mm Straight-Cut','4x83 mm Straight-Cut','4x83 mm LeMans'],note:'Sold in Sport and Race sound levels.'});
A('tips','supersprint-bmw-e46-m3-stainless-quad-sonic-sound-package-4x65mm','Supersprint','Quad Sonic Sound Package, 4x65 mm',3226.5,0,'tips',{r:.0325});
A('tips','supersprint-bmw-e46-m3-stainless-quad-sonic-sound-package-4x80mm','Supersprint','Quad Sonic Sound Package, 4x80 mm',3361.5,0,'tips',{r:.040});
// Wheels
const W=(h,b,n,p,o,f)=>A('wheels',h,b,n,p,0,'wheel',o,{f});
const DC=['Diamond Silver Center, Diamond-Cut Rim','Diamond Black Center, Diamond-Cut Rim'],LM=[...DC,'Gold Center, Diamond-Cut Rim','Matte Gold, Black Rim'];
W('bbs-e46-m3-ch-r-19-wheel-set','BBS','CH-R 19"',2520,{fit:[[8.5,32,25.0],[9.5,35,25.4]],k:'chr',d:19,edge:1,cave:.030},['Brilliant Silver','Titanium Center','Black','Satin Black, Red Rim']);
W('bbs-e46-m3-ri-a-18-wheel-set','BBS','RI-A 18"',4460,{fit:[[8.5,34,18.2],[9.5,23,18.9]],k:'ria',d:18,cave:.030},['Diamond Silver','Matte Graphite']);
W('bbs-e46-m3-ri-a-18-wheel-set-tuner-fitment','BBS','RI-A 18", Tuner Fitment',4620,{fit:[[9.5,23,18.9],[10.5,25,19.6]],k:'ria',d:18,cave:.030},['Diamond Silver','Diamond Black','Matte Graphite','Gold','Satin Bronze']);
W('bbs-e46-m3-re-v7-19-wheel-set','BBS','RE-V7 19"',5470,{fit:[[8.5,35,21.1],[10,22,22.9]],k:'rev7',d:19,cave:.030},['Diamond Silver','Diamond Black','Gold']);
W('bbs-e46-m3-rg-r-19-wheel-set','BBS','RG-R 19"',5480,{fit:[[8.5,30,21.7],[10,20,22.1]],k:'chr',d:19,cave:.028},['Diamond Silver','Diamond Black']);
W('bbs-e46-m3-lm-18-wheel-set','BBS','LM 18"',5690,{fit:[[9,30,24.2],[10,25,25.9]],k:'lm',d:18,lip:.040,riv:1,two:1,cave:.012},LM);
W('bbs-e46-m3-rs-gt-19-wheel-set-square-fitment','BBS','RS-GT 19", Square Fitment',6500,{fit:[[10,25,23.9],[10,25,23.9]],k:'rt',d:19,lip:.030,riv:1,two:1,cave:.012},['Diamond Silver Center, Diamond-Cut Rim']);
W('bbs-e46-m3-lm-19-wheel-set-tuner-fitment','BBS','LM 19", Tuner Fitment',7150,{fit:[[10,25,25.9],[11,25,26.8]],k:'lm',d:19,lip:.045,riv:1,two:1,cave:.012},LM);
W('bbs-e46-m3-lm-r-19-wheel-set','BBS','LM-R 19"',7580,{fit:[[8.5,28,23.4],[10,20,24.5]],k:'lmr',d:19,lip:.030,riv:1,two:1,cave:.018},DC);
W('bbs-e46-m3-lm-19-wheel-set','BBS','LM 19"',7610,{fit:[[8.5,32,24.2],[10,25,25.9]],k:'lm',d:19,lip:.045,riv:1,two:1,cave:.012},LM);
W('bbs-e46-m3-lm-r-19-wheel-set-square-fitment','BBS','LM-R 19", Square Fitment',7640,{fit:[[9.5,35,23.6],[9.5,35,23.6]],k:'lmr',d:19,lip:.030,riv:1,two:1,cave:.018},DC);
W('bbs-e46-m3-rt-88-19-wheel-set','BBS','RT-88 19"',9600,{fit:[[9.5,32.2,0],[10,26.5,0]],k:'rt',d:19,lip:.058,riv:1,two:1,cave:.006},['Gold','Midnight Gold','White Gold','Silver','Satin Black','Gloss Black'].map(x=>x+' Center, Polished Rim'));
for(const h of['bbs-e46-m3-ch-r-19-wheel-set','bbs-e46-m3-lm-r-19-wheel-set-square-fitment'])PARTS.find(p=>p.h===h).note='IND says this fitment needs a 10 mm spacer.';
const mm=l=>l.map(n=>[n+' mm',{sp:[n,n]}]);
A('spacer','macht-schnell-competition-wheel-spacer-kit-12mm-lug','Macht Schnell','Competition Wheel Spacer Kit, 12 mm Lug',79,139,'spacer',{},{z:mm([3,5,10,12,15,18,20])});
A('spacer','mmx-performance-wheel-spacers-bmw-e-series-hubcentric-spacer-kit','MMX Performance','5x120 Wheel Spacer Kit, 12 mm Lug',122.78,130.97,'spacer',{},{z:mm([12,15,18])});
A('spacer','future-classic-bmw-5x120-wheel-spacer-kit-no-lug-bolts','FC','5x120 Wheel Spacer Kit, No Lug Bolts',169,189,'spacer',{},{z:mm([5,10,12,15,18])});
A('spacer','future-classic-wheel-spacer-kit-12mm-lug','FC','5x120 Wheel Spacer Kit, 12 mm Lug',189,209,'spacer',{},{z:mm([5,10,12,15,18])});
const K=(h,b,n,p,m,x={})=>A('caps',h,b,n,p,0,'caps',{m},x);
K('bbs-colored-wheel-center-cap-set-fixed','BBS','Colored Wheel Center Cap Set, Fixed',200,null,{f:['Red','White','Blue','Black'],note:'Sold in 56 and 70 mm for BBS wheels. IND also lists several logo colors.'});
K('bbs-colored-floating-wheel-center-cap-set','BBS','Colored Wheel Center Cap Set, Floating',220,null,{f:['Blue','Red'],note:'Sold in 56 and 70 mm for BBS wheels.'});
K('ind-painted-center-caps','IND','Gloss Black Wheel Center Cap Set, 68 mm',259.95,GB);
K('ind-carbon-wheel-center-cap-set-68mm','IND','Carbon Wheel Center Cap Set, 68 mm',309.95,C);
K('ind-black-series-wheel-center-cap-set-68mm','IND','Black Series Wheel Center Cap Set, 68 mm',359.95,SB);
A('lugs','macht-schnell-competition-stud-conversion-kit','Macht Schnell','Competition Stud Conversion Kit',175,0,'lugs',{},{f:['Black'],note:'The E46 takes the 12x1.5 version. Sold in 45, 75 and 90 mm lengths.'});
A('lugs','bbs-mcgard-lug-nut-set-red','BBS','McGard Lug Nut Set, Red',250,0,'lugs',{},{f:['Red'],note:'Lug nuts need a stud conversion.'});
A('lugs','project-kics-racing-lugnuts-set','Project Kics','R40 Racing Lug Nut Set',260,302.95,'lugs',{},{f:['Black','Neo Chrome'],note:'Lug nuts need a stud conversion.'});
const Y=(h,b,n,p,f)=>A('valve',h,b,n,p,0,'valve',{},{f});
Y('ind-logo-black-valve-stem-cap-set','IND','Logo Black Valve Stem Cap Set',16.95,['Black']);Y('bmw-oem-m-logo-black-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Black',23,['Black']);Y('bmw-oem-m-logo-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Silver',23,['Silver']);Y('bbs-valve-stem-cap-set','BBS','Metal Wheel Valve Stem Cap Set',30,['Black','Red','Blue','Silver','Gold','Bronze']);
// Brakes
const CAL=['Red','Black','Silver','Yellow'],C3=['Red','Black','Silver'],BK=(sec,h,n,p,hi,d,f)=>A(sec,h,'Brembo',n,p,hi,'brake',{ax:sec==='bbkF'?0:1,d,cal:1},{s:[sec==='bbkF'?'brF':'brR'],f});
BK('bbkF','brembo-e46-m3-gt-big-brake-kit-355x32mm-2-piece-front','GT Kit, 355x32 mm 2-Piece',3995,4245,355,C3);
BK('bbkF','brembo-e46-m3-gt-big-brake-kit-355x32mm-2-piece-front-monobloc','GT Monobloc Kit, 355x32 mm 2-Piece',4395,4645,355,CAL);
BK('bbkF','brembo-e46-m3-pista-big-brake-kit-355x32mm-2-piece-front','Pista Kit, 355x32 mm 2-Piece',4395,0,355);
BK('bbkF','brembo-e46-m3-gt-s-big-brake-kit-355x32mm-2-piece-front','GT-S Kit, 355x32 mm 2-Piece',4595,4845,355);
BK('bbkF','brembo-e46-m3-gt-big-brake-kit-380x34mm-2-piece-front','GT Kit, 380x34 mm 2-Piece',4895,5145,380,CAL);
BK('bbkF','brembo-e46-m3-gt-s-big-brake-kit-380x32mm-2-piece-front','GT-S Kit, 380x32 mm 2-Piece',5095,5345,380);
BK('bbkF','brembo-e46-m3-gt-r-big-brake-kit-355x32mm-2-piece-front','GT-R Kit, 355x32 mm 2-Piece',9095,9345,355);
BK('bbkF','brembo-e46-m3-gt-r-big-brake-kit-380x34mm-2-piece-front','GT-R Kit, 380x34 mm 2-Piece',9595,9845,380);
BK('bbkR','brembo-e46-m3-gt-big-brake-kit-345x28mm-2-piece-rear','GT Kit, 345x28 mm 2-Piece',3995,0,345,C3);
BK('bbkR','brembo-e46-m3-gt-big-brake-kit-345x28mm-2-piece-rear-monobloc','GT Monobloc Kit, 345x28 mm 2-Piece',4095,4345,345,CAL);
BK('bbkR','brembo-e46-m3-gt-s-big-brake-kit-345x28mm-2-piece-rear','GT-S Kit, 345x28 mm 2-Piece',4295,4545,345);
BK('bbkR','brembo-e46-m3-gt-r-big-brake-kit-345x28mm-2-piece-rear','GT-R Kit, 345x28 mm 2-Piece',8395,8645,345);
A('rotor','girodisc-e46-m3-e8x-z4m-front-rotor-set-345mm','GiroDisc','Front Rotor Set, 345 mm',1200,0,'brake',{ax:0,d:345},{s:['brF']});
// Stance
const S=(h,b,n,p,note,r)=>A('susp',h,b,n,p,0,'susp',{r:r||[0,40]},{note});
const KWR='IND lists 0.8 to 1.5 inches of lowering front and rear, which is 20 to 38 mm.';
S('kw-coilover-bmw-m3-e46-m346-coupe-convertible-variant-1','KW','Variant 1 Coilovers',1934,'IND lists 0.8 to 1.5 inches lower in front and 0.4 to 1.2 inches in the rear.',[10,38]);
S('kw-coilover-bmw-m3-e46-m346-coupe-convertible-variant-2','KW','Variant 2 Coilovers',2284);
S('ohlins-e46-m3-coilover-suspension','Ohlins','Road & Track Coilovers',3000,'IND lists about 15 to 35 mm lower in front with the recommended setup.',[15,35]);
S('kw-coilover-bmw-m3-e46-m346-coupe-convertible-variant-3','KW','Variant 3 Coilovers',3094,KWR,[20,38]);
S('ohlins-e46-m3-dedicated-track-ready-pre-tuned-mono-tube-packages','Ohlins','Dedicated Track Monotube Package',4300);
S('kw-suspension-clubsport-2-way-bmw-m3-e46-m346-coupe-convertible','KW','Clubsport 2-Way Coilovers',4694,KWR,[20,38]);
S('kw-suspension-clubsport-3-way-bmw-m3-e46-m346-coupe-convertible','KW','Clubsport 3-Way Coilovers',7594);
// Trim
const RO=(h,b,n,p,o)=>A('roundel',h,b,n,p,0,'roundel',o);
RO('bmw-m-50-year-anniversary-heritage-roundel-set-e46-m3','BMW','M 50 Year Anniversary Heritage Roundel Set',177.34,{m:'round',arc:['#4aa3df','#2b2a7c','#d3212d']});
RO('ind-painted-bmw-roundel','IND','Painted BMW Roundel Set',280,{m:'roundD'});RO('ind-carbon-bmw-roundel','IND','Carbon BMW Roundel Set',399.95,{m:C});RO('ind-black-series-bmw-roundel-set','IND','Black Series BMW Roundel Set',449.95,{m:'roundB'});
A('tbadge','bmw-e46-m3-oe-chrome-trunk-emblem','BMW','OE Chrome Trunk Emblem',62.27,0,'tbadge',{chrome:1});
A('tbadge','ind-e46-m3-painted-trunk-emblem','IND','Painted Trunk Emblem',169.95,0,'tbadge',{},{f:['Gloss Black','Matte Black']});
const PF=(h,b,n,p,m,w)=>A('plate',h,b,n,p,0,'plate',{m,w});
PF('ind-logo-license-plate-frame','IND','Logo License Plate Frame',27.95,SB);PF('autotecknic-carbon-license-plate-frame','AutoTecknic','Carbon License Plate Frame',49.95,C);PF('bmw-m-performance-black-stainless-steel-plate-frame','BMW','M Performance Black Stainless Plate Frame',52,GB);PF('bmw-laser-slimline-kit-with-bmw-roundel-valve-stem-caps-polished-silver','BMW','Laser Slimline Plate Frame, Polished Silver',53,MAT.chrome,.007);PF('bmw-black-slimline-license-plate-frame-and-black-m-logo-valve-stem-caps','BMW','Laser Slimline Plate Frame, Satin Black',54,SB,.007);PF('ind-billet-aluminum-slimline-license-plate-frame','Rogue Engineering x IND','Billet Aluminum Slimline Plate Frame',89,MAT.steel,.007);PF('bmw-slimline-carbon-license-plate-frame','BMW','Slimline Carbon License Plate Frame',106,C,.007);PF('bmw-m-carbon-fiber-license-plate-frame','BMW','M Carbon License Plate Frame',117,C);PF('ind-painted-license-plate-frame','IND','Painted License Plate Frame',149.95,GB);
A('tow','macht-schnell-e9x-m3-motorsport-tow-strap','Macht Schnell','Motorsport Tow Strap',109,0,'strap',{},{f:['Black','Red','Gray','Blue','Purple']});
A('tow','fall-line-motorsports-e9x-e46-e36-m3-tow-strap','Fall-Line','M3 Tow Strap',139.95,159.95,'strap',{},{f:['Black','Red','Tri-Color']});
const BY=Object.fromEntries(PARTS.map(p=>[p.h,p]));
