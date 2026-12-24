// Parts from IND Distribution's M3 (F80) collection that change how the car looks from outside.
// Prices, links and finish names were read from the store on 23 December 2026.
const PRICED='23 December 2026',STORE='https://ind-distribution.com/collections/m3-f80',URLP='https://ind-distribution.com/products/';
const MAT={carbon:{c:[.03,.03,.03],r:.36,k:.85,cf:1},matteCarbon:{c:[.03,.03,.03],r:.6,k:.10,cf:1},gloss:{c:[.007,.007,.008],r:.25,k:1},satin:{c:[.014,.014,.015],r:.5,k:.06},hole:{c:[.003,.003,.003],r:.9},rubber:{c:[.012,.012,.012],r:.8},chrome:{c:[.78,.78,.79],m:1,r:.09},steel:{c:[.40,.40,.41],m:1,r:.30},iron:{c:[.20,.20,.21],m:1,r:.42},mirror:{c:[.62,.645,.66],m:1,r:.03},shadow:{c:[.004,.004,.0045],r:.26,k:.55,occ:.42},};
const C=MAT.carbon,MC=MAT.matteCarbon,GB=MAT.gloss,SB=MAT.satin,PT='paint',ORANGE={c:lin('#ee3f06'),r:.4,k:.5};
const metal=(h,r=.28,k=.5)=>({c:lin(h),m:.8,r,k}),flat=(h,r=.45,k=.6)=>({c:lin(h),r,k});
function tint(n){const x=n.toLowerCase(),h=(a)=>a.some(w=>x.includes(w)),sat=h(['satin','matte','frozen','brushed']);const T=[
  [['white gold'],'#cdbb95'],[['midnight gold'],'#6b5626'],[['gold'],'#b98a2c'],[['bronze'],'#6a4a30'],[['platinum'],'#8b8e92'],[['titanium center'],'#6e6f70'],[['titan'],'#a29a90'],[['graphite','gun metal'],'#4b4e52'],
  [['neo chrome'],'#7a66d8'],[['diamond silver','brilliant','silver','polished','stainless','raw'],'#c3c6ca'],[['tri-color'],'#101114'],[['black'],'#0d0e10'],[['indigo'],'#1a2f6e'],[['blue'],'#164a9c'],[['red'],'#b10d14'],[['yellow'],'#efbb00'],[['gray','grey'],'#5f6368'],[['purple'],'#4e2a83'],[['orange'],'#ff4a08'],[['chrome'],'#d9dadd'],[['white'],'#e9e9e7']];
  const m=T.find(t=>h(t[0]))?.[1]||'#777';if(m==='#0d0e10')return sat?{c:lin(m),r:.5,k:.12,hex:m}:{c:lin(m),r:.25,k:1,hex:m};return{...metal(m,sat?.42:.24,sat?.12:.7),hex:m}}
const tintFlat=n=>{const t=tint(n);return{...flat(t.hex),hex:t.hex}};
// ---- builders: (options, chosen finish) -> new geometry {t,m}, or a new finish for one of the car's own pieces {piece,m}
const BLD={
  lip:(o,f)=>{const m=f?(/carbon/i.test(f)?C:tint(f)):o.m||C,r=[{t:lip(o),m}];if(o.two)r.push({t:lip(o.two),m:o.two.m||m});return r},
  gts:(o,f)=>[{t:lip({out:.040,up:.020,h:.030}),m:C},{t:lip({out:.092,h:.010,dy:-.030,flat:1,taper:.4}),m:/raw|primer/i.test(f)?(/primer/i.test(f)?flat('#5b5e61',.7,0):metal('#8c8f93',.4,0)):C},...(/orange/i.test(f)?[{t:lip({out:.096,h:.006,dy:-.032,flat:1,taper:.4}),m:ORANGE}]:[])],
  lip2:()=>[{t:lip({dy:.012,out:.026,up:.050,h:.018,from:.62}),m:C}],
  corner:o=>[{t:cornerSplit(o.v),m:C}],canard:o=>[{t:canard(o.l),m:C}],blades:()=>[{t:vblade(),m:C}],trim:()=>[{t:shelfPanel(),m:C}],
  gt4duct:()=>{const H=round([[.505,.343,.006],[.640,.3655,.02],[.690,.394,.008],[.620,.391,.03],[.520,.375,.01]],.01),A=(z,y)=>{let d=9;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];d=Math.min(d,((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(z-a[0]))/(Math.hypot(b[0]-a[0],b[1]-a[1])||1))}return d};return[{t:shelfPanel(),m:C},{t:carve(A,.0042),m:MAT.hole},{t:duo(P=>band(onBump,P,.0055,.0095,true,0),H),m:C}]},
  vents:()=>[{t:ventBlades(),m:C}],ductcover:()=>[{t:ductRing(),m:C}],
  bumper:()=>[{piece:'fbump',m:C},{t:lip({out:.040,up:.035}),m:C}],euro:()=>[],
  grille:o=>[{piece:'gframe',m:o.m||GB},{piece:'slats',m:o.slat||GB}],dtm:(o,f)=>[{piece:'gframe',m:tintP(f)},{piece:'slats',m:GB}],
  drl:()=>[{piece:'drl',m:'drlY'}],
  hood:o=>[{t:gtsHood(),m:o.m||C,deg:75},{t:hoodSlot(),m:MAT.hole},{t:hoodLip(),m:o.m||C}],
  frefl:()=>[{t:reflF(),m:PT}],rrefl:()=>[{piece:'rrefl',m:PT}],
  insert:(o,f)=>{const m=/matte/i.test(f)?SB:GB;return[...(o.front?[{t:reflF(),m:PT}]:[]),{piece:'rrefl',m:MAT.hole},{t:/slat/i.test(f+(o.pat||''))?slats():comb(),m},{t:duo(P=>band(onRefl,P,.0032,.005,true,-.002),SH.refl),m}]},
  sill:o=>[{t:sill(o),m:o.m||C}],
  mirror:(o,f)=>[{piece:'mirror',m:/matte/i.test(f||'')?MC:C},...(o.line?[{t:rim('mirror',.0022,p=>p[1]<1.035),m:ORANGE}]:[])],
  vent:()=>[{piece:'vent',m:PT}],marker:(o,f)=>[{piece:'marker',m:o.m||(/gloss/i.test(f)?GB:/matte/i.test(f)?SB:PT)}],
  fbadge:o=>[{piece:'fbadge',m:GB},...(o.ring?[{t:rim('fbadge',.0011),m:MAT.chrome}]:[])],
  guard:()=>[{t:guard(),m:C}],fin:()=>[{piece:'fin',m:C}],
  diff:o=>[{t:diffuser(o),m:o.m||C},...(o.line?[{t:band((z,y,h)=>{const p=back(z,Math.max(y,.262));return[p[0]-.006-(o.bulge??.03)-h,y,z]},[[-.565,(o.bt??.205)+.004],[.565,(o.bt??.205)+.004]],.007,.004),m:ORANGE}]:[])],
  spoiler:o=>[{t:spoiler(o),m:o.m||C}],
  wing:o=>{const w=wing(o);return[{t:w.w,m:C,deg:50},{t:w.ep,m:C},{t:w.up,m:o.um||GB},...(o.base?[{t:spoiler({h:.02,len:.06}),m:C}]:[])]},
  tips:(o,f)=>{const r=f?.045:o.r,cut=f?(/slant/i.test(f)?.014:0):o.cut||0,m=f?(/carbon/i.test(f)?C:tint(f)):o.m;const[a,b]=tips(r,cut,o.off||0);return[{t:a,m,deg:50},{t:b,m:MAT.hole}]},
  tail:o=>[{piece:'tailf',m:o.v},{piece:'tail',m:GB}],
  roundel:o=>[{piece:'roundelF',m:o.m},{piece:'roundelR',m:o.m},...(o.arc?o.arc.map((c,i)=>({t:arcOn(i),m:flat(c)})):[])],
  tbadge:(o,f)=>o.tile?[{t:panel(back,round([[.385,.917],[.385,.942],[.455,.942],[.455,.917]],.006),.006,.03,.002),m:/chrome/i.test(f)?MAT.chrome:GB}]:[{piece:'tbadge',m:o.chrome?MAT.chrome:/matte/i.test(f||'')?SB:GB}],
  plate:o=>[{t:plateFrame(o.w),m:o.m}],strap:(o,f)=>[{t:strap(),m:{...tintFlat(f),k:0,r:.8}}]
};
// three color segments around the hood and trunk roundels
const arcOn=i=>{const seg=(c,u,v,r)=>tube(18,6,(t,j)=>{const q=(i+t*.94)/3*6.2832,k=j/6*6.2832,R=r+Math.cos(k)*.0016,h=Math.sin(k)*.0016,n=V.crs(u,v);return V.add(c,V.add(V.mul(u,Math.cos(q)*R),V.add(V.mul(v,Math.sin(q)*R),V.mul(n,h))))});const A=piece('roundelF')[0].ctr,B=piece('roundelR')[0].ctr;return seg([A[0]+.004,A[1]+.007,0],V.nrm([-.86,.42,0]),[0,0,1],.0345).concat(seg([B[0]-.007,B[1],0],[0,0,1],[0,1,0],.0375))};
// name, swatch, 0 solid / 1 metallic / 2 frozen, [color in shade, color toward the light] for paints that shift
const PAINTS=[['Atlantis Blue Metallic','#467aae',1,['#5572a6','#5ca5c4']],['Alpine White','#e9ebec',0],['Mineral White','#d3d3cd',1],['Silverstone II','#9ca1a8',1],['Mineral Grey','#50555b',1],['Black Sapphire','#0a0c11',1],['Yas Marina Blue','#1f74c4',1],['Tanzanite Blue','#101d52',1],['Austin Yellow','#b39c06',1],['Sakhir Orange','#c23c06',1],['Frozen Dark Grey','#3c3f43',2,['#5a5c5e','#6c6e70']]];
const tintP=f=>{const p=PAINTS.find(p=>f.startsWith(p[0])||p[0].startsWith(f));return p?{...metal(p[1],.35,1),hex:p[1]}:tintFlat(f)};
// ---- sections, in the order they are shown
// the 666M in its two factory finishes: [painted parts, machined face]
const OEMF=[['Ferric Grey, bright face',{...metal('#6d7074',.34,.7)},[.80,.81,.825,.20]],['Black, dark face',{c:lin('#0c0d0f'),m:.1,r:.3,k:1},[.215,.218,.228,.22]]];
const YOURS={fit:[[9,29,25.0],[10,40,26.5]],tire:['265/30R20','285/30R20'],pn:[['36 11 2 287 500','36 11 2 287 501'],['36 10 8 090 192','36 10 8 090 193']]};
const TABS=[['Front',['kit','lip','lip2','corner','canard','duct','grille','light','hood','bumper']],['Sides',['skirt','mirror','vent','guard','fin']],['Rear',['diff','spoiler','wing','tips','tail','rrefl']],['Wheels',['wheels','spacer','caps','lugs','valve']],['Brakes',['bbkF','bbkR','rotor']],['Stance',['susp']],['Trim',['roundel','tbadge','fbadge','plate','tow']],['Interior',[]]];
const SEC={kit:'Full aero kit',lip:'Front lips and splitters',lip2:'Upper lip',corner:'Upper splitters',canard:'Canards and blades',duct:'Intake trims and ducts',grille:'Kidney grilles',light:'Lights and front reflectors',hood:'Hoods',bumper:'Front bumpers',skirt:'Side skirts',mirror:'Mirror caps',vent:'Fender vents and markers',guard:'Splash guards',fin:'Antenna cover',diff:'Diffusers',spoiler:'Trunk spoilers',wing:'Wings',tips:'Exhausts and tips',tail:'Tail lights',rrefl:'Rear reflectors',wheels:'Wheel sets',spacer:'Wheel spacers',caps:'Center caps',lugs:'Lug nuts',valve:'Valve stem caps',bbkF:'Front big brake kits',bbkR:'Rear big brake kits',rotor:'Rotors and ceramics',susp:'Springs and coilovers',roundel:'Roundels',tbadge:'Trunk emblems',fbadge:'Fender emblems',plate:'Plate frames',tow:'Tow straps'};
const PARTS=[];const A=(sec,h,b,n,p,hi,v,o={},x={})=>PARTS.push({sec,h,b,n,p,hi:hi||0,v,o,s:x.s||[sec],f:x.f,z:x.z,note:x.note});
// Front
const EVL={out:.068,h:.016,taper:.3,fins:[.42,.72],fh:.045},EVD={fins:3,span:.15,fd:.050,out:.034,pod:1},EVS={h:.040,len:.11,over:.018};
A('kit','evaero-f8x-m3-m4-full-carbon-aero-kit','Evaero','Full Carbon Aero Kit',5895,0,'multi',{l:[['lip',EVL],['vents',{}],['diff',EVD],['spoiler',EVS]]},{s:['lip','slit','duct','corner','diff','spoiler']});
A('lip','rkp-f8x-m3-m4-carbon-fiber-front-lip','RKP','Carbon Front Lip',995,0,'lip',{out:.040,up:.034,corner:.008,h:.034});
A('lip','autotecknic-f8x-m3-m4-carbon-competition-front-aero-lip','AutoTecknic','Carbon Competition Front Aero Lip',800,0,'lip',{out:.045,up:.030,corner:.014,ends:.050,from:.60,h:.036});
A('lip','bmw-m-performance-lower-splitter-replacement','BMW','M Performance ABS Lower Splitter Replacement',720,0,'lip',{out:.042,up:.010,h:.026,m:SB});
A('lip','bmw-m-performance-f8x-m3-m4-carbon-fiber-lower-lip','BMW','M Performance Carbon Lower Lip Splitter Kit',1730,0,'lip',{out:.052,up:.018,corner:.006,h:.040});
A('lip','adro-f8x-m3-m4-front-lip','ADRO','Carbon Front Lip',1090,0,'lip',{out:.050,up:.044,corner:.016,ends:.058,h:.036});
A('lip','adro-f8x-m3-m4-carbon-front-lip-final-edition','ADRO','Carbon Front Lip, Final Edition',1290,0,'lip',{out:.064,up:.050,corner:.018,ends:.080,fins:[.66],fh:.070,h:.038});
A('lip','evaero-f8x-m3-m4-front-carbon-splitter','Evaero','Front Carbon Splitter',1545,0,'lip',EVL);
A('lip','vorsteiner-f8x-m3-m4-gts-carbon-front-lip-spoiler','Vorsteiner','Carbon Front Lip Spoiler',1795,0,'lip',{out:.050,up:.042,mid:.012,from:.52,h:.044});
A('lip','vorsteiner-gts-v-f8x-m3-m4-carbon-front-lip','Vorsteiner','GTS-V Carbon Front Lip',1795,0,'lip',{out:.042,up:.030,h:.028,two:{out:.078,h:.010,dy:-.028,flat:1}});
A('lip','3d-design-f8x-m3-m4-carbon-fiber-front-lip-spoiler','3D Design','Carbon Front Lip',2195,0,'lip',{out:.038,up:.048,from:.62,h:.040});
A('lip','bmw-oem-f82-m4-cs-carbon-fiber-front-splitter','BMW','M3 CS / M4 CS Carbon Front Splitter',6765,0,'lip',{out:.052,up:.054,corner:.014,from:.60,h:.034});
A('lip','bmw-f82-m4-gts-front-lip-and-splitter-set','BMW','M4 GTS OEM Front Lip and Splitter Set',6363.82,9440.18,'gts',{},{f:['Carbon, Acid Orange','Carbon, Primered','Fall-Line, Raw Finish','Fall-Line, Acid Orange']});
A('lip','fall-line-motorsports-f82-m4-gts-replacement-lower-splitter','Fall-Line','M4 GTS Replacement Lower Splitter',525,870,'lip',{out:.092,h:.010,dy:-.020,flat:1,taper:.4},{f:['Raw Finish','Acid Orange'],note:'Listed as a replacement for the M4 GTS lower splitter, so it needs that lip. Also sold painted in BMW colors.'});
A('lip2','rkp-f8x-m3-m4-gts-upper-front-lip','RKP','GTS+ Upper Front Lip',1395,0,'lip2');
A('corner','bmw-m-performance-f8x-m3-m4-carbon-front-splitters','BMW','M Performance Carbon Front Upper Splitter Set',1130,0,'corner');
A('corner','autotecknic-f8x-m3-m4-carbon-performante-upper-splitter-set','AutoTecknic','Carbon Performante Upper Splitter Set',360,0,'corner',{v:'spike'});
A('canard','rkp-f8x-m3-m4-gt4-carbon-canards','RKP','GT4 Carbon Bumper Canard Set',795,0,'canard',{l:[{s0:.70,s1:1.0,y0:.418,y1:.462,w:.060},{s0:.80,s1:1.0,y0:.215,y1:.268,w:.080}]});
A('canard','adro-f8x-m3-m4-front-bumper-canard-set','ADRO','Carbon Front Bumper Canard Set',215,0,'canard',{l:[{s0:.865,s1:1.0,y0:.350,y1:.405,w:.044},{s0:.865,s1:1.0,y0:.250,y1:.300,w:.048}]});
A('canard','autotecknic-f8x-m3-m4-carbon-fiber-front-bumper-canards','AutoTecknic','Carbon Fiber Front Bumper Canards',160,0,'canard',{l:[{s0:.80,s1:1.0,y0:.408,y1:.448,w:.050}]});
A('canard','alpha-n-f8x-m3-m4-carbon-aeroblades','Alpha-N','Carbon Corse Aeroblades',595,0,'blades');
A('duct','autotecknic-f8x-m3-m4-carbon-fiber-competition-bumper-trim','AutoTecknic','Carbon Fiber Competition Bumper Trim',285,0,'trim',{},{s:['slit']});
A('duct','rkp-f8x-m3-m4-gt4-carbon-brake-cooling-ducts','RKP','GT4 Carbon Brake Cooling Duct Set',569.95,0,'gt4duct',{},{s:['slit']});
A('duct','adro-f8x-m3-m4-front-bumper-air-duct-cover-set','ADRO','Carbon Front Bumper Air Duct Cover Set',710,0,'ductcover',{},{s:['duct','corner']});
A('duct','evaero-f8x-m3-m4-carbon-front-vents','Evaero','Carbon Front Vents',1095,0,'vents',{},{s:['slit','duct','corner']});
A('grille','ind-f8x-m3-m4-front-grille-set','BMW','Competition Front Grille Set',392,0,'grille',{},{note:'Same gloss black look your Competition left the factory with.'});
A('grille','ind-f8x-m3-m4-carbon-fiber-front-grille-set','IND','Carbon Grille Set',749.95,0,'grille',{m:C});
A('grille','karbonius-f8x-m3-m4-carbon-fiber-front-grille-set','Karbonius','Carbon Fiber Front Grille Set',849,0,'grille',{m:C,slat:C});
A('grille','ind-f8x-m3-m4-dtm-full-grille-set','IND','DTM Full Grille Set',595,0,'dtm',{},{f:['Acid Orange','Alpine White','Austin Yellow','Black Sapphire','Mineral Grey','Mineral White','Sakhir Orange','Silverstone II','Yas Marina Blue']});
A('light','motorsport-f8x-m3-m4-csl-yellow-daytime-running-light-led-module-set','Motorsport+','CSL Style Yellow DRL LED Module Set',300,0,'drl',{},{s:['drl']});
A('light','ind-f8x-m3-m4-painted-front-reflector-set','IND','Painted Front Reflector Set',129.95,149.95,'frefl',{},{s:['frefl'],note:'Shown painted to match your car.'});
A('light','ind-x-acexxon-f8x-m3-m4-reflector-cosmetic-package-honeycomb','IND x Acexxon','Reflector Cosmetic Package, front and rear',248.95,298.95,'insert',{front:1},{s:['frefl','rrefl'],f:['Matte Honeycomb','Gloss Honeycomb','Matte Horizontal Slat','Gloss Horizontal Slat']});
A('light','ind-f8x-m3-m4-essential-kit','IND','Essential Kit: reflectors and spacers',588,667.8,'insert',{front:1},{s:['frefl','rrefl','spacer'],f:['Honeycomb, Matte Black','Honeycomb, Gloss Black','Horizontal Slat, Matte Black','Horizontal Slat, Gloss Black'],z:[['12 mm front, 10 mm rear',{sp:[12,10]}],['15 mm front, 12 mm rear',{sp:[15,12]}]]});
A('hood','alpha-n-f82-m4-carbon-gts-hood','Alpha-N','Carbon GTS Hood',3895,0,'hood');
A('hood','bmw-oem-f82-m4-gts-carbon-hood-retrofit-kit','BMW','M4 GTS Carbon Hood Retrofit Kit',10999.95,0,'hood',{m:PT},{note:'Arrives primed. Shown painted to match your car.'});
A('bumper','oem-bmw-f80-f82-f83-m3-m4-euro-front-bumper','BMW','European Front Bumper',1799,0,'euro',{},{s:['bumper','frefl'],note:'Shown without the amber side reflectors.'});
A('bumper','3d-design-f8x-m3-m4-carbon-fiber-front-bumper','3D Design','Carbon Front Bumper',7796.12,0,'bumper',{},{s:['bumper','frefl','lip']});
// Sides
A('skirt','rkp-f80-m3-carbon-side-skirt-set','RKP','Carbon Side Skirt Set',1195,0,'sill',{out:.040,rear:.012});
A('skirt','bmw-m-performance-f80-m3-side-sill-set','BMW','M Performance Side Skirt Set',795,0,'sill',{out:.028,rear:.018,m:SB});
A('skirt','3d-design-f80-m3-carbon-fiber-side-skirt-set','3D Design','Carbon Side Skirt Set',2310,0,'sill',{out:.050,rear:.055,drop:.006,h:.036});
A('mirror','autotecknic-f8x-m3-m4-m2-competition-dry-carbon-mirror-covers','AutoTecknic','Dry Carbon Mirror Cover Set',395,0,'mirror');
A('mirror','bmw-m-performance-f8x-m3-m4-carbon-fiber-mirror-cap-set','BMW','M Performance Carbon Mirror Cap Set',1230,0,'mirror');
A('mirror','bmw-m-performance-carbon-fiber-mirror-caps-with-acid-orange','BMW','M Performance Carbon Mirror Caps, Acid Orange Accent',1495,0,'mirror',{line:1});
A('mirror','akrapovic-f8x-m3-m4-carbon-fiber-mirror-cap-set','Akrapovic','Carbon Fiber Mirror Cap Set',990.97,1142.47,'mirror',{},{f:['Matte','High Gloss']});
A('vent','ind-f80-m3-painted-side-vent-set','IND','Painted Side Vent Set',199.95,219.95,'vent',{},{note:'Shown painted to match your car.'});
A('vent','ind-f8x-m3-m4-painted-side-marker-set','IND','Painted Side Marker Set',249.95,374.95,'marker',{},{s:['marker'],f:['Gloss Black','Matte Black','Painted to match']});
A('vent','ind-f8x-m3-m4-carbon-fiber-side-marker-set','IND','Carbon Side Marker Set',449.95,0,'marker',{m:C},{s:['marker']});
A('vent','bmw-f80-m3-30-jahre-edition-side-grille-set','BMW','30 Jahre Edition Side Grille Set',125,0,'marker',{m:GB},{s:['marker']});
A('guard','autotecknic-f8x-m3-m4-carbon-fiber-front-splash-guards','AutoTecknic','Carbon Fiber Front Splash Guard Set',109.95,0,'guard');
A('fin','autotecknic-g80-m3-dry-carbon-roof-antenna-cover','AutoTecknic','Dry Carbon Roof Antenna Cover',70,80,'fin');
// Rear
A('diff','autotecknic-f8x-m3-m4-dry-carbon-competition-rear-diffuser','AutoTecknic','Dry Carbon Competition Rear Diffuser',650,0,'diff',{fins:4,span:.17,fd:.070,bulge:.020,out:.018,L:.62});
A('diff','adro-f8x-m3-m4-rear-diffuser','ADRO','Carbon Rear Diffuser',1290,0,'diff',{fins:6,span:.20,fd:.050,bulge:.036,out:.044,up:.045,L:.96});
A('diff','adro-f8x-m3-m4-carbon-rear-diffuser-final-edition','ADRO','Carbon Rear Diffuser, Final Edition',1490,0,'diff',{fins:4,span:.19,fd:.085,bulge:.044,out:.052,up:.030,L:.94,pod:1});
A('diff','akrapovic-f82-f83-m4-rear-carbon-fiber-diffuser-matte','Akrapovic','Rear Carbon Fiber Diffuser, Matte',1435.73,0,'diff',{fins:4,span:.17,fd:.045,out:.026,L:.84,m:MC});
A('diff','akrapovic-f8x-m3-m4-rear-gloss-carbon-fiber-diffuser','Akrapovic','Carbon Rear Diffuser, Gloss',1931.91,0,'diff',{fins:4,span:.17,fd:.045,out:.026,L:.84});
A('diff','bmw-m-performance-f8x-m3-m4-carbon-fiber-diffuser','BMW','M Performance Carbon Diffuser',1850,0,'diff',{fins:4,span:.13,fd:.036,bulge:.022,out:.014,L:.58});
A('diff','bmw-m-performance-diffuser-with-custom-acid-orange-paint','BMW','M Performance Carbon Diffuser, Acid Orange Accents',2149.95,0,'diff',{fins:4,span:.13,fd:.036,bulge:.022,out:.014,L:.58,line:1});
A('diff','3d-design-f8x-m3-m4-carbon-fiber-rear-diffuser-type-2','3D Design','Carbon Rear Diffuser, Type 2',1895,0,'diff',{fins:4,span:.19,fd:.060,bulge:.046,out:.052,L:.98});
A('diff','3d-design-f8x-m3-m4-dry-carbon-fiber-rear-diffuser','3D Design','Dry Carbon Rear Diffuser, Type 1',2195,0,'diff',{fins:2,span:.05,fd:.046,out:.034,up:.045,L:.94});
A('diff','vorsteiner-f8x-m3-m4-carbon-fiber-rear-diffuser','Vorsteiner','Carbon Fiber Rear Diffuser',2095,0,'diff',{fins:4,span:.15,fd:.042,out:.036,up:.028,L:.92});
A('diff','vorsteiner-gts-v-f8x-m3-m4-carbon-rear-diffuser','Vorsteiner','GTS-V Carbon Rear Diffuser',2095,0,'diff',{fins:4,span:.18,fd:.078,bulge:.040,out:.046,up:.034,L:.95});
A('diff','evaero-f8x-m3-m4-rear-carbon-diffuser-with-winglets','Evaero','Rear Carbon Diffuser with Winglets',2505,0,'diff',EVD);
A('spoiler','bmw-m-performance-painted-trunk-spoiler','BMW','M Performance Painted Trunk Spoiler',270,0,'spoiler',{h:.024,len:.07,over:.010,m:PT},{note:'Shown painted to match your car.'});
A('spoiler','autotecknic-f80-m3-3-series-dry-carbon-competition-trunk-spoiler','AutoTecknic','Dry Carbon Competition Trunk Spoiler',358,0,'spoiler',{h:.040,dip:.36,len:.10,over:.018});
A('spoiler','bmw-m-performance-f80-m3-carbon-fiber-trunk-spoiler','BMW','M Performance Carbon Trunk Spoiler',747,0,'spoiler',{h:.024,len:.07,over:.010});
A('spoiler','evaero-bmw-f80-m3-rear-carbon-spoiler','Evaero','Rear Carbon Spoiler',1160,0,'spoiler',EVS);
A('spoiler','3d-design-f80-m3-dry-carbon-fiber-trunk-spoiler','3D Design','Dry Carbon Trunk Spoiler',1195,0,'spoiler',{h:.032,len:.085,over:.020,p:3.5});
A('spoiler','vorsteiner-bmw-f80-m3-evo-carbon-deck-lid-spoiler','Vorsteiner','Evo Carbon Deck Lid Spoiler',1195,0,'spoiler',{h:.046,len:.115,over:.022,p:4});
A('spoiler','bmw-f80-m3-cs-carbon-trunk-spoiler','BMW','M3 CS Carbon Trunk Spoiler',2334.21,0,'spoiler',{h:.044,dip:.48,len:.12,over:.020});
A('wing','trevora-tr87-v2-carbon-rear-wing-flat-trunk-mount','TREVORA','TR87 V2 Carbon Rear Wing, Flat Trunk Mount',1799,0,'wing',{x:-2.12,y:1.245,hw:.72,c:.25,rake:.14,uz:.30,curve:-.02,end:[[.06,.06],[-1.08,.13],[-1.08,-.10],[-.08,-.11]]},{s:['spoiler']});
A('wing','karbonius-f8x-m3-m4-carbon-rear-wing-stage-1','Karbonius','Carbon Rear Wing, Stage 1',2050,0,'wing',{x:-2.10,y:1.285,hw:.78,c:.205,rake:.10,uz:.30,um:metal('#b9bcc0',.35,0),truss:1,end:[[.12,.03],[-1.15,.10],[-1.15,-.085],[0,-.07]]},{s:['spoiler']});
A('wing','alpha-n-carbon-sn-rear-wing','Alpha-N','Carbon SN Rear Wing',4175,0,'wing',{x:-2.12,y:1.225,hw:.76,c:.245,rake:.10,uz:.42,droop:.045,um:C,end:[[.05,.05],[-1.10,.09],[-1.16,-.20],[-.30,-.23]]},{s:['spoiler']});
A('wing','3d-design-f80-m3-dry-carbon-fiber-racing-wing','3D Design','Dry Carbon Racing Wing',4359,0,'wing',{x:-2.09,y:1.275,hw:.76,c:.215,rake:.12,uz:.32,base:1,truss:1,end:[[.08,.05],[-1.12,.12],[-1.06,-.11],[-.08,-.09]]},{s:['spoiler']});
A('tips','bmw-f87-m2-black-chrome-exhaust-tips','BMW','M Performance Black Chrome Tips, Slant Cut',504,0,'tips',{r:.042,cut:.014,m:metal('#2a2b2e',.10,1)});
A('tips','ind-f8x-m2c-m3-m4-coated-exhaust-tips','IND','Matte Black Coated Exhaust Tip Set',720,0,'tips',{r:.041,m:SB});
A('tips','supersprint-bmw-f8x-m2c-m3-m4-endpipe-kit-4x90mm-carbon-tips-989696','Supersprint','Endpipe Kit, 4x90 mm Carbon',931.5,0,'tips',{r:.045,m:C});
A('tips','supersprint-bmw-f8x-m2c-m3-m4-endpipe-kit-4x90mm-satin-silver-tips-989656','Supersprint','Endpipe Kit, 4x90 mm Satin Silver',1062.45,0,'tips',{r:.045,m:metal('#c3c6ca',.42,0)});
A('tips','supersprint-bmw-f8x-m2c-m3-m4-endpipe-kit-4x80mm-gun-metal-grey-tips-989646','Supersprint','Endpipe Kit, 4x80 mm Gun Metal',1080,0,'tips',{r:.040,m:metal('#4b4e52',.3,0)});
A('tips','supersprint-bmw-f8x-m2c-m3-m4-endpipe-kit-4x90mm-gun-metal-grey-tips-989676','Supersprint','Endpipe Kit, 4x90 mm Gun Metal',1108.35,0,'tips',{r:.045,m:metal('#4b4e52',.3,0)});
A('tips','3d-design-f8x-m2-m3-m4-carbon-exhaust-tip-set','3D Design','Carbon Exhaust Tip Set',1395,0,'tips',{r:.046,m:C});
A('tips','bmw-m-performance-f8x-m2-m3-m4-carbon-tip-set','BMW','M Performance Carbon Tip Set',2338.12,0,'tips',{r:.047,cut:.010,m:C});
A('tips','akrapovic-f8x-m3-m4-carbon-tip-set','Akrapovic','Carbon Tip Set',2702.29,0,'tips',{r:.047,cut:.012,off:.01,m:C});
A('tips','eisenmann-f8x-m3-m4-performance-exhaust-system','Eisenmann','Performance Exhaust System, Valved',3395,0,'tips',{},{f:['Straight-Cut Brushed Black','Slant-Cut Brushed Black','Slant-Cut Brushed Silver','Straight-Cut Carbon','Slant-Cut Carbon']});
A('tips','akrapovic-f8x-m3-m4-slip-on-exhaust-system','Akrapovic','Titanium Slip-On Performance Exhaust',6358.04,0,'tips',{off:.01},{f:['Slant Titanium Tips','Slant Carbon Tips']});
A('tips','bmw-m-performance-f8x-m3-m4-titanium-exhaust-system','BMW','M Performance Titanium Exhaust',7314,7574,'tips',{},{f:['Carbon Fiber Tips','Titanium Tips']});
A('tail','bmw-f80-m3-m-performance-blackline-euro-tail-light-set','BMW','M Performance Blackline Euro Tail Light Set',995,1395,'tail',{v:'tailB'});
A('tail','bmw-oem-f80-m3-lci-led-tail-lamp-upgrade','BMW','LCI LED Tail Light Set',1195,1445,'tail',{v:'tailR'},{note:'Your 2018 car left the factory with LCI lights, so this matches stock.'});
A('tail','bmw-f80-m3-f30-lci-led-shadowline-tail-light-set','BMW','LCI LED Shadowline Tail Light Set',1590,1990,'tail',{v:'tailS'});
A('tail','bmw-f80-m3-shadowline-euro-tail-light-set','BMW','LCI LED Shadowline Euro Tail Light Set',1995,2395,'tail',{v:'tailS'});
A('rrefl','ind-f8x-m3-m4-painted-rear-reflector-set','IND','Painted Rear Reflector Set',159.95,179.95,'rrefl',{},{note:'Shown painted to match your car.'});
A('rrefl','acexxon-f8x-m3-m4-rear-reflector-insert-set-honeycomb','Acexxon','Rear Reflector Insert Set, Honeycomb',119,149,'insert',{},{f:['Matte Black','Gloss Black']});
A('rrefl','acexxon-f8x-m3-m4-horizontal-slat-rear-reflector-insert-set','Acexxon','Rear Reflector Insert Set, Horizontal Slat',119,149,'insert',{pat:'slat'},{f:['Matte Black','Gloss Black']});
// Wheels
const W=(h,b,n,p,hi,o,f,z,note)=>A('wheels',h,b,n,p,hi,'wheel',o,{f,z,note});
const DC=['Diamond Silver Center, Diamond-Cut Rim','Diamond Black Center, Diamond-Cut Rim'];
W('bbs-ci-r-unlimited-f8x-m2-m3-m4-wheel-set','BBS','CI-R Unlimited',2980,3990,{k:'cir',d:19,cave:.045},['Satin Platinum','Satin Black','Diamond Black','Satin Gold','White Gold','Indigo Blue','Satin Bronze'],[['19 inch',{d:19}],['20 inch',{d:20}]]);
W('bbs-f8x-m3-m4-cc-r-20-wheel-set','BBS','CC-R 20"',2660,2840,{fit:[[9,25,28.6],[10.5,35,28.4]],k:'ccr',d:20,edge:1,cave:.035},['Platinum','Black','Graphite']);
W('bbs-f8x-m3-m4-ch-r-20-wheel-set','BBS','CH-R 20"',2900,0,{fit:[[9,29,27.6],[10.5,35,28.3]],k:'chr',d:20,edge:1,cave:.035},['Brilliant Silver','Titanium Center','Black']);
W('bbs-f8x-m3-m4-ri-a-18-wheel-set','BBS','RI-A 18"',4620,0,{fit:[[9.5,23,18.9],[10.5,37,20.2]],k:'ria',d:18,cave:.030},['Diamond Silver','Diamond Black','Matte Graphite','Gold','Satin Bronze']);
W('bbs-f8x-m3-m4-ri-a-18-wheel-set-tuner-fitment','BBS','RI-A 18", Tuner Fitment',4700,0,{fit:[[10,25,19.4],[11,37,21.0]],k:'ria',d:18,cave:.030},['Diamond Silver','Diamond Black','Matte Graphite','Gold','Satin Bronze']);
W('bbs-f8x-m3-m4-re-v7-19-wheel-set','BBS','RE-V7 19"',5650,0,{fit:[[9.5,25,22.2],[10.5,35,22.6]],k:'rev7',d:19,cave:.030},['Diamond Silver','Diamond Black','Gold']);
W('bmw-oem-f8x-m3-m4-style-666m-competition-package-wheel-set','BMW','Style 666M Competition Package',6560,0,{fit:[[9,29,25.0],[10,40,26.5]],k:'star',d:20,cave:.026},['Ferric Grey, bright face'],null,'A second set of the wheels already on your car.');
W('bbs-f8x-m3-m4-lm-19-wheel-set','BBS','LM 19"',7100,0,{fit:[[9.5,22,25.5],[11,37,26.4]],k:'lm',d:19,lip:.045,riv:1,two:1,cave:.012},[...DC,'Matte Bronze Center, Diamond-Cut Rim','Gold Center, Diamond-Cut Rim','Selenite Bronze, Diamond-Cut Rim','Matte Gold, Black Rim']);
W('bbs-f8x-m3-m4-lm-20-wheel-set','BBS','LM 20"',7120,0,{fit:[[9,20,26.4],[10,33,26.8]],k:'lm',d:20,lip:.045,riv:1,two:1,cave:.012},[...DC,'Matte Gold, Black Rim']);
W('bbs-f8x-m3-m4-ri-s-20-wheel-set','BBS','RI-S 20"',8290,0,{fit:[[9,25,26],[10,34,26.8]],k:'ria',d:20,lip:.022,riv:1,two:1,cave:.030},DC);
W('bbs-f8x-m3-m4-fi-r-19-wheel-set','BBS','FI-R 19"',8890,0,{fit:[[9.5,22,16.5],[10.5,35,17.5]],k:'fir',d:19,cave:.040},['Diamond Black','Black Satin','Gold','Satin Bronze','Diamond Silver']);
W('bbs-f8x-m3-m4-lm-r-20-wheel-set','BBS','LM-R 20"',8970,0,{fit:[[9.5,23,26.2],[11,40,27.0]],k:'lmr',d:20,lip:.030,riv:1,two:1,cave:.018},[...DC,'Satin Bronze, Diamond-Cut Rim']);
W('bbs-f8x-m3-m4-fi-r-20-wheel-set','BBS','FI-R 20"',9800,0,{fit:[[9.5,22,17.5],[10.5,35,18.5]],k:'fir',d:20,cave:.040},['Diamond Silver','Diamond Black','Black Satin']);
W('hre-f8x-m3-m4-r101lw-forged-monoblok-19-wheel-set-high-polished-clear','HRE','R101LW Forged Monoblok 19"',9999.95,0,{fit:[[9.5,22,16.7],[11,38,17.6]],k:'r101',d:19,cave:.045},['High Polished Clear']);
const RT=['Gold','Midnight Gold','White Gold','Silver','Satin Black','Gloss Black'].map(x=>x+' Center, Polished Rim');
W('bbs-f8x-m3-m4-rt-88-20-wheel-set','BBS','RT-88 20", Standard Fitment',10165,0,{fit:[[9,23,0],[10.5,35,0]],k:'rt',d:20,lip:.062,riv:1,two:1,cave:.006},RT);
W('bbs-f8x-m3-m4-rt-88-20-wheel-set-aggressive-fitment','BBS','RT-88 20", Tuner Fitment',10165,0,{fit:[[9.5,18,0],[11,36,0]],k:'rt',d:20,lip:.062,riv:1,two:1,cave:.006},RT);
W('bbs-f8x-m3-m4-ri-d-20-wheel-set','BBS','RI-D 20"',11560,0,{fit:[[9,27,18.35],[10,34,18.65]],k:'rid',d:20,cave:.040},['Diamond Black']);
const mm=l=>l.map(n=>[n+' mm',{sp:[n,n]}]);
A('spacer','macht-schnell-competition-wheel-spacer-kit-14mm-lug','Macht Schnell','Competition Wheel Spacer Kit',79,139,'spacer',{},{z:mm([3,5,10,12,15,18,20])});
A('spacer','mmr-performance-bmw-5x120-wheel-spacer-kit','MMX Performance','5x120 Wheel Spacer Kit',122.78,130.97,'spacer',{},{z:mm([12,15,18])});
A('spacer','future-classic-bmw-5x120-wheel-spacer-kit-no-lug-bolts','FC','5x120 Wheel Spacer Kit, No Lug Bolts',169,189,'spacer',{},{z:mm([5,10,12,15,18])});
A('spacer','future-classic-wheel-spacer-kit-14mm-lug','FC','5x120 Wheel Spacer Kit, 14 mm Lug',189,209,'spacer',{},{z:mm([5,10,12,15,18])});
const K=(h,b,n,p,m,x={})=>A('caps',h,b,n,p,0,'caps',{m},x);
K('bmw-wheel-center-cap-set-68mm','BMW','Wheel Center Cap Set, 68 mm',78,flat('#16181b'));
K('bmw-floating-wheel-center-cap-set-72-6mm','BMW','Floating Wheel Center Cap Set, 68 mm',135,flat('#16181b'));
K('bbs-colored-wheel-center-cap-set-fixed','BBS','Colored Wheel Center Cap Set, Fixed',200,null,{f:['Red','White','Blue','Black'],note:'Sold in 56 and 70 mm for BBS wheels. IND also lists several logo colors.'});
K('bbs-colored-floating-wheel-center-cap-set','BBS','Colored Wheel Center Cap Set, Floating',220,null,{f:['Blue','Red'],note:'Sold in 56 and 70 mm for BBS wheels.'});
K('ind-painted-center-caps','IND','Gloss Black Wheel Center Cap Set',259.95,GB);
K('ind-painted-floating-wheel-center-cap-set-68mm','IND','Gloss Black Floating Wheel Center Cap Set',299.95,GB);
K('ind-carbon-wheel-center-cap-set-68mm','IND','Carbon Wheel Center Cap Set',309.95,C);
K('ind-carbon-floating-wheel-center-cap-set-72-6mm','IND','Carbon Floating Wheel Center Cap Set',349.95,C);
K('ind-black-series-wheel-center-cap-set-68mm','IND','Black Series Wheel Center Cap Set',359.95,SB);
K('ind-black-series-floating-wheel-center-cap-set-68mm','IND','Black Series Floating Wheel Center Cap Set',399.95,SB);
A('lugs','project-kics-iconix-r40-capped-racing-lug-nut-set','Project Kics','Iconix R40 Racing Lug Nuts, Closed End',412.95,455.95,'lugs',{},{f:['Black','Neo Chrome'],note:'Needs a stud conversion. Sold with gold, red, black or blue caps.'});
A('lugs','project-kics-iconix-r40-open-end-racing-lug-nut-set','Project Kics','Iconix R40 Racing Lug Nuts, Open End',481,552,'lugs',{},{f:['Black','Neo Chrome'],note:'Needs a stud conversion.'});
const Y=(h,b,n,p,f)=>A('valve',h,b,n,p,0,'valve',{},{f});
Y('ind-logo-black-valve-stem-cap-set','IND','Logo Black Valve Stem Cap Set',16.95,['Black']);Y('bmw-oem-m-logo-black-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Black',23,['Black']);Y('bmw-oem-m-logo-valve-stem-cap-set','BMW','M Logo Valve Stem Cap Set, Silver',23,['Silver']);Y('bbs-valve-stem-cap-set','BBS','Metal Wheel Valve Stem Cap Set',30,['Black','Red','Blue','Silver','Gold','Bronze']);
// Brakes
const CAL=['Red','Black','Silver','Yellow'],BK=(sec,h,n,p,hi,d,f,note)=>A(sec,h,'Brembo',n,p,hi,'brake',{ax:sec==='bbkF'?0:1,d,cal:1},{s:[sec==='bbkF'?'brF':'brR'],f,note});
BK('bbkF','brembo-f8x-m3-m4-gt-big-brake-kit-365x34mm-2-piece-front','GT Kit, 365x34 mm 2-Piece',4795,5045,365,CAL);
BK('bbkF','brembo-f8x-m3-m4-gt-big-brake-kit-380x34mm-2-piece-front','GT Kit, 380x34 mm 2-Piece',4895,5145,380,CAL);
BK('bbkF','brembo-f8x-m2-m3-m4-pista-big-brake-kit-380x35mm-2-piece-front','Pista Kit, 380x35 mm 2-Piece',4895,0,380);
BK('bbkF','brembo-f8x-m3-m4-gt-s-big-brake-kit-365x34mm-2-piece-front','GT-S Kit, 365x34 mm 2-Piece',4995,5245,365);
BK('bbkF','brembo-f8x-m3-m4-gt-s-big-brake-kit-380x32mm-2-piece-front','GT-S Kit, 380x32 mm 2-Piece',5095,5345,380);
BK('bbkF','brembo-f8x-m2-m3-m4-gt-r-big-brake-kit-365x34mm-2-piece-front','GT-R Kit, 365x34 mm 2-Piece',9495,9745,365);
BK('bbkF','brembo-f8x-m2-m3-m4-gt-r-big-brake-kit-380x34mm-2-piece-front','GT-R Kit, 380x34 mm 2-Piece',9595,9845,380);
BK('bbkF','brembo-f8x-m2-m3-m4-gt-r-big-brake-kit-405x34mm-2-piece-front','GT-R Kit, 405x34 mm 2-Piece',9995,10245,405);
BK('bbkR','brembo-f8x-m3-m4-gt-big-brake-kit-345x28mm-2-piece-rear','GT Kit, 345x28 mm 2-Piece',4095,4345,345,CAL);
BK('bbkR','brembo-f8x-m3-m4-gt-big-brake-kit-380x28mm-2-piece-rear','GT Kit, 380x28 mm 2-Piece',4195,4445,380,CAL);
BK('bbkR','brembo-f8x-m3-m4-gt-s-big-brake-kit-345x28mm-2-piece-rear','GT-S Kit, 345x28 mm 2-Piece',4295,4545,345);
BK('bbkR','brembo-f8x-m3-m4-gt-s-big-brake-kit-380x28mm-2-piece-rear','GT-S Kit, 380x28 mm 2-Piece',4395,4645,380);
BK('bbkR','brembo-f8x-m2-m3-m4-gt-r-big-brake-kit-345x28mm-2-piece-rear','GT-R Kit, 345x28 mm 2-Piece',8395,8645,345);
BK('bbkR','brembo-f8x-m2-m3-m4-gt-r-big-brake-kit-380x28mm-2-piece-rear','GT-R Kit, 380x28 mm 2-Piece',8495,8745,380);
A('rotor','girodisc-f8x-m2-m3-m4-front-rotor-set','GiroDisc','Front Rotor Set, 380 mm',1400,0,'brake',{ax:0,d:380},{s:['brF']});
A('rotor','girodisc-f8x-m2-m3-m4-rear-rotor-set-copy','GiroDisc','Rear Rotor Set, 368 mm',1400,0,'brake',{ax:1,d:368},{s:['brR']});
A('rotor','girodisc-f8x-m2-m3-m4-ccb-front-rotor-set','GiroDisc','Front Rotor Set, 400 mm',1500,0,'brake',{ax:0,d:400},{s:['brF'],note:'The link names this one for carbon ceramic (CCB) cars. Check which brakes you have first.'});
A('rotor','girodisc-f8x-m2-m3-m4-ccb-rear-rotor-set','GiroDisc','Rear Rotor Set, 380 mm',1400,0,'brake',{ax:1,d:380},{s:['brR'],note:'The link names this one for carbon ceramic (CCB) cars. Check which brakes you have first.'});
A('rotor','mmx-performance-f8x-m2-m3-m4-2-piece-floating-rotor-set-rear-370x24mm','MMX Performance','2-Piece 370 mm Floating Rear Rotors',1479.74,0,'brake',{ax:1,d:370},{s:['brR']});
A('rotor','mmx-performance-f8x-m2-m3-m4-2-piece-floating-rotor-set-front-380x30mm','MMX Performance','2-Piece 380 mm Floating Front Rotors',1713.63,0,'brake',{ax:0,d:380},{s:['brF']});
A('rotor','bmw-f8x-m3-m4-carbon-ceramic-brake-retrofit-kit','BMW','Carbon Ceramic Brake Retrofit Kit',20150,0,'brake',{ax:2,d:400,ccb:1},{s:['brF','brR']});
// Stance
const S=(h,b,n,p,hi,note,r)=>A('susp',h,b,n,p,hi,'susp',{r:r||[0,40]},{note});
S('mmr-lowering-springs-for-bmw-f8x','MMX Performance','Lowering Spring Set',332.01);
S('mmr-performance-f8x-m2-m3-m4-height-adjustable-sport-spring-kit','MMX Performance','Height Adjustable Sport Springs',1152.59);
S('kw-f8x-m2-m3-m4-height-adjustable-spring-kit','KW','Height Adjustable Spring Kit',1184,1294);
S('bmw-m-performance-f80-m3-f82-m4-suspension','BMW','M Performance Suspension Kit',1800,0,'IND lists 5 to 20 mm of lowering, and it keeps the electronic dampers working.',[5,20]);
S('ohlins-f8x-m2-m3-m4-coilover-suspension-road-track','Ohlins','Road & Track Coilovers',3500);
S('kw-coilover-bmw-m3-f80-m4-f82-without-adaptive-m-suspension-variant-3','KW','Variant 3 Coilovers, without Adaptive M',3594,0,'Listed for cars without Adaptive M Suspension.');
S('kw-coilover-bmw-m4-f82-coupe-with-adaptive-m-suspension-includes-edc-cancellation-variant-3','KW','Variant 3 Coilovers, with Adaptive M',3894,0,'Listed for cars with Adaptive M Suspension. Includes EDC cancellation.');
S('kw-f8x-m3-m4-2-way-clubsport-kit','KW','Variant 3 Clubsport Coilover Kit',5294,5877.95);
S('kw-f8x-m3-m4-ddc-plug-play-coilover-kit','KW','DDC Plug & Play Coilover Kit',5594);
S('kw-coilover-bmw-m3-f80-sedan-without-electronic-dampersafter-jan-2015-variant-4','KW','Variant 4 Coilovers, without Electronic Dampers',7194,0,'Listed for cars without electronic dampers.');
S('kw-suspension-clubsport-3-way-bmw-m3-f80-m4-f82-does-not-include-edc-cancellation','KW','Clubsport 3-Way Coilovers',7394,0,'EDC cancellation is not included.');
S('kw-coilover-bmw-m4-f82-coupe-with-electronic-dampers-variant-4','KW','Variant 4 Coilovers, with Electronic Dampers',7594,0,'Listed for cars with electronic dampers.');
// Trim
A('roundel','bmw-m-50-year-anniversary-heritage-roundel-set-f80-m3','BMW','M 50 Year Anniversary Heritage Roundel Set',177.34,0,'roundel',{m:'round',arc:['#6fb1e6','#1b2f7c','#c4161c']},{note:'Shown with the heritage color ring around the standard roundel.'});
A('roundel','ind-painted-bmw-roundel','IND','Painted Roundel Set',280,0,'roundel',{m:'roundD'});
A('roundel','ind-carbon-bmw-roundel','IND','Carbon Roundel Set',399.95,0,'roundel',{m:C});
A('roundel','ind-black-series-bmw-roundel-set','IND','Black Series Roundel Set',449.95,0,'roundel',{m:'roundB'});
A('tbadge','3d-design-trunk-emblem','3D Design','Logo Trunk Emblem',55,0,'tbadge',{tile:1},{f:['Gloss Black Painted','Chrome Plated'],note:'Emblem artwork is simplified here.'});
A('tbadge','bmw-oem-f80-m3-gloss-black-competition-package-trunk-emblem','BMW','Trunk Emblem, Gloss Black',72.85,0,'tbadge');
A('tbadge','bmw-f80-m3-oe-chrome-trunk-emblem','BMW','OE Chrome Trunk Emblem',72.85,0,'tbadge',{chrome:1});
A('tbadge','ind-f80-m3-competition-gloss-black-trunk-emblem','IND','Competition Gloss Black Trunk Emblem',149.95,0,'tbadge');
A('tbadge','ind-f80-m3-cs-painted-trunk-emblem','IND','M3 CS Painted Trunk Emblem',149.95,0,'tbadge',{},{f:['Gloss Black','Matte Black']});
A('fbadge','bmw-m-fender-emblem-gloss-black-with-chrome-surround','BMW','M Fender Emblem, Black with Chrome Surround',72.85,145.7,'fbadge',{ring:1});
A('fbadge','bmw-m-fender-emblem-set-gloss-black','BMW','M Fender Emblem Set, Gloss Black',75,0,'fbadge');
const N=(h,b,n,p,m,w)=>A('plate',h,b,n,p,0,'plate',{m,w});
N('ind-logo-license-plate-frame','IND','Logo License Plate Frame',27.95,GB);N('bmw-nameplate-black-stainless-steel-license-plate-frame','BMW','Nameplate Black Stainless Frame',37,SB,.014);N('bmw-m-logo-black-stainless-license-plate-frame','BMW','M Logo Black Stainless Frame',42,SB,.014);N('autotecknic-carbon-license-plate-frame','AutoTecknic','Carbon License Plate Frame',49.95,C,.014);N('bmw-m-performance-black-stainless-steel-plate-frame','BMW','M Performance Black Stainless Frame',52,SB,.014);
N('bmw-laser-slimline-kit-with-bmw-m-logo-valve-stem-caps-polished-stainless','BMW','Laser Slimline Frame, Polished Silver',53,MAT.chrome,.007);N('bmw-black-slimline-license-plate-frame-and-black-m-logo-valve-stem-caps','BMW','Laser Slimline Frame, Satin Black',54,SB,.007);N('ind-billet-aluminum-slimline-license-plate-frame','Rogue x IND','Billet Aluminum Slimline Frame',89,GB,.007);N('bmw-m-performance-carbon-plate-frame','BMW','M Performance Carbon Plate Frame',120,C,.014);N('ind-painted-license-plate-frame','IND','Painted License Plate Frame',149.95,PT,.012);
A('tow','macht-schnell-f8x-m2-m3-m4-a90-supra-tow-strap','Macht Schnell','Tow Strap',109,0,'strap',{},{f:['Red','Black','Gray','Blue','Purple']});
A('tow','fall-line-motorsports-f8x-m3-m4-tow-strap','Fall-Line','Tow Strap',139.95,159.95,'strap',{},{f:['Red','Black','Black with Tri-Color']});
BLD.multi=o=>o.l.flatMap(([v,a])=>BLD[v](a));
const BY=Object.fromEntries(PARTS.map(p=>[p.h,p]));
