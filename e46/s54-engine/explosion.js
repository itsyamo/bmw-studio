// Illustrated separation in native millimetres. These are display offsets,
// never a service path. The teardown clip has its own constrained motions.
// The centreline stays aligned through the block, rods, head and coils.
const positions={
  BLK:[0,0,0], HED:[0,0,970], IGN:[0,0,1644],
  EXH:[0,1280,515], FUE:[50,-880,1090], INT:[285,-1410,-66],
  TIM:[-560,100,348], VAN:[-1100,308,706],
  OIL:[0,0,-860], ACC:[-905,-230,-290], COL:[-1440,330,84],
  REA:[1030,40,90], ELE:[1580,-445,866], CCV:[970,-920,235],
};
const offset=(x=0,y=0,z=0)=>[x,y,z];
const along=(dir,m)=>dir.map(t=>t*m);
const plus=(a,b,f=1)=>a.map((x,i)=>x+b[i]*f);
const distance=(name,table,defaultD=0)=>{
  for(const [prefix,value] of Object.entries(table))if(name.startsWith(prefix))return value;
  return defaultD;
};
function local(p){
  const d=p.data,group=d.group,sub=d.subassembly;
  const id=d.part_id.slice(4),base=d.master.slice(4);
  const [x,y,z]=d.pivot_mm,dir=d.removal_direction;
  const sign=Math.sign(y)||1;
  const line=n=>along(dir,n);
  const lift=z=>offset(0,0,z);
  const lateral=y=>offset(0,y,0);
  const axial=x=>offset(x);
  const fan=(u,v,w)=>offset((x-220)*u,y*v,(z-160)*w);
  const bolt=/(bolt|screw|stud|nut|dowel|clip|washer|rivet)/.test(id)||/^(socket_M|hex_M|torx_M)/.test(base);
  const pull=(range=88)=>line(Math.min(range,d.removal_distance_mm*(bolt?1:.48)));
  if(group==='BLK'){
    if(id==='block')return offset();
    if(sub==='Main caps')return lift(bolt?-256:-114);
    if(sub==='Oil jets')return plus(offset(0,126,-140),bolt?line(68):offset());
    if(sub==='Rear closure')return axial(distance(id,{rearplate:246,rearcarrier:126,reargasket:67,rearseal:207},305));
    return line(sub==='Alignment sleeves'?74:115);
  }
  if(group==='ROT'){
    if(sub==='Crankshaft')return axial(distance(id,{crankshaft:0,impulsewheel:156},244));
    if(sub==='Main bearings')return lift(id.includes('upper')?104:-104);
    // Give each cylinder its own vertical column. The two big-end shells
    // follow their corresponding halves, separate from the main shells.
    const centre=91*(Number(sub.slice(9))-1);
    const spread=offset((centre-227.5)*.47,0,0);
    const h=distance(id,{rodcap:-183,rodbolt:-249,rodshell_upper:182,rodshell_lower:-138,
      rod:228,ring_top:452,ring_second:424,ring_oil:396,ring_expander:370},326);
    if(id.startsWith('pin')||id.startsWith('circlip'))
      return plus(spread,offset((id.startsWith('pin')?0:16)*dir[0],-75,279));
    return plus(spread,lift(h));
  }
  if(group==='HED'){
    if(id==='head')return offset();
    if(id==='gasket')return lift(-245);
    if(sub==='Head galleries'||sub==='Cam sensors')return pull(85);
    if(sub==='Lambda junctions')return offset(3,285,63+(bolt?61:id.includes('seat')?28:0));
    if(sub.startsWith('Cylinder ')){
      const stack=distance(id,{valve:-199,seat:-38,guide:112,seal:131,lowerseat:147,outer:167,inner:170,
        retainer:202,keeper:221,shim:239,finger:265,clip:304});
      const rail=.78*y+sign*45;
      return offset((x-227.5)*.32,rail,stack);
    }
    if(sub.includes('followers'))return offset(-45+(bolt?72:0),.7*y+sign*109,261);
    if(sub.endsWith(' cam'))return offset(distance(id,{camwheelbolt:120,camwheel:69}),sign*121,348);
    if(sub==='Cam bearings')return offset(0,sign*121,distance(id,{camcap:407,camnut:500,
      camstud:367,camloc:392,bridgebolt:495,flange_upper:422,flange_lower:323,thrustsleeve:366},448));
    if(sub==='Head fasteners')return offset(0,sign*283,bolt?310:269);
    if(sub==='Head cover')return lift(distance(id,{coverseal:512,plugseal:526,headstud:490,
      coverbolt:690,covercap:655,washer:629,grommet:613,corner:595},559));
    if(sub==='Coil cover')return lift(distance(id,{trimnut:818,trimspacer:700,trimstud:696,
      oilcap:823,fillers:790,trimseal:697},751));
  }
  if(group==='TIM'){
    if(sub==='Duplex chain')return offset();
    if(sub==='Timing case'){
      if(id.startsWith('casegasket'))return axial(-164);
      return axial(distance(id,{casebolt:-411,case:-284,frontseal:-366,dowel:-200},-397));
    }
    if(sub.endsWith(' drive'))return axial(distance(id,{cranksprocket:121,sprocket:52,hub:-55,diaphragm:93,backplate:126},-133));
    if(sub==='TDC register')return plus(axial(-231),line(56));
    if(sub==='Upper chain guide')return lift(bolt?162:97);
    if(id.startsWith('pinoilring'))return offset(-116,sign*87,0);
    return plus(lateral(sign*87),pull(bolt?113:49));
  }
  if(group==='VAN'){
    if(id==='housing')return offset();
    if(sub==='Adjustment unit')return id==='gasket'?axial(66):line(bolt?231:86);
    if(sub.endsWith(' servo'))return axial(distance(id,{coverbolt:-254,cover:-185,pistonseal:-135,piston:-92},-245));
    if(sub.endsWith(' drive'))return axial(distance(id,{shaft:200,sleevebolt:267,sleeve:322},280));
    if(sub==='High-pressure pump')return plus(axial(125),id.includes('radialpiston')?line(38):offset());
    if(sub==='Pressure accumulator')return plus(lateral(245),line(distance(id,{
      bracketbolt:239,linebolt:105,bracket:0,hollowbolt_2:247,hollowbolt:106,banjowasher:58,pressureline:0,accumulator:138},75)));
    if(sub==='Solenoid pack')return plus(lift(-266),line(bolt?122:distance(id,{coilcover:82,plate:50,solenoidpack:0},38)));
    return lift(bolt?206:124);
  }
  if(group==='FUE'){
    if(id.startsWith('injectionrail'))return offset();
    if(id.startsWith('feed'))return plus(offset(105,0,14),line(distance(id,{feedline:0,feedseal:50},104)));
    if(bolt&&!id.startsWith('clip'))return line(109);
    const amount=distance(id,{injector:133,upperseal:76,lowerseal:182,clip:52});
    return offset(0,id.startsWith('clip')?-46:0,-amount);
  }
  if(group==='IGN')return lift(distance(id,{latch:186,coil:87,plug:-58}));
  if(group==='REA'){
    if(sub==='Dual-mass flywheel')return axial(distance(id,{flywheelbolt:205,flywheelpin:-110,flywheeldowel:-53,
      ringgear:-179,pilot:-251,flywheelbearing:44,arcspring:78,flywheelrivet:221,secondary:133,coverpin:181}));
    if(sub==='Driven disc')return axial(distance(id,{clutchhub:285,facing_flywheel:333,facing_plate:432,
      facingrivet:464},383));
    if(sub==='Self-adjusting pressure plate')return axial(distance(id,{pressureplate:554,returnstrap:604,
      adjust:655,diaphragm:703,pressurecover:767},876));
    return plus(lateral(sign*180),line(distance(id,{mountnut:164,mount:70,armshield:170,bracket:0},74)));
  }
  if(group==='COL'){
    // Draw the vent screw vertically above its socket. The first
    // waypoint of the service path slides the whole coupling forward.
    if(id==='bleeder')return offset(0,128,136);
    if(sub==='Viscous fan')return axial(distance(id,{coupling:-364,fan:-483},-556));
    if(sub==='Coolant pump')return axial(distance(id,{pumpseal:66,pumpdowel:96,pump:0,
      pumpshaft:-106,impeller:184,pulley:-190},-263));
    if(sub==='Crossflow return pipe')return plus(lateral(-153),line(distance(id,{sender:111,socket:179,return:0},74)));
    if(sub==='Thermostat'){
      if(id==='statpipe'||id.startsWith('pipeoring'))return offset(distance(id,{pipeoring_1:41,pipeoring_2:148},95),0,238);
      return lift(distance(id,{statstay:397,stathousing:238,statbolt:534,statseal:208,
        thermostat:169,statspring:143,statbridge:122,statfoot:107,wax:158}));
    }
    if(sub==='Heater and reservoir')return plus(lift(-267),pull(71));
    return plus(offset(0,128,84),pull(75));
  }
  if(group==='OIL'){
    if(sub==='Oil sump')return lift(distance(id,{pangasket:-156,panbolt:-391,pan:-265,levelseal:-338,
      levelsensor:-447,drain:-428},-406));
    if(sub==='Pump chain')return axial(-229);
    if(sub==='Pump drive')return axial(distance(id,{spindle:-52,nut:-291},-162));
    if(sub==='Oil pickups')return plus(offset(288,0,32),bolt?pull(86):offset());
    if(sub==='Oil pump')return axial(distance(id,{pumpcover:-86,pumpbolt:-142,pump:0,
      scavenge:137,supply:248,divider:189,regulator:292},-116));
    if(sub==='Oil filter')return plus(lateral(-218),line(distance(id,{filtercap:251,filterelement:126,
      filterhousing:0,filtergasket:-81},65)));
    return plus(offset(20,-138,7),pull());
  }
  if(group==='ACC'){
    if(sub==='Accessory belts')return axial(id==='belt'?-499:-594);
    if(sub==='Crankshaft pulley and damper')return axial(distance(id,{damperdowel:112,damper:69,
      inertiaring:-45,isolator:-99,boltplate:-143,crankpulley:-228,cap:-347},-305));
    if(sub.includes('alternator'))return plus(offset(11,-236,159),axial(distance(id,{altrear:229,
      altrotor:80,stator:154,altpulley:-107,altnut:-177,altcover:304,alternator:0,altcap:-213},-242)));
    if(sub==='Hydraulic steering pump')return plus(offset(8,-247,-107),axial(distance(id,{steeringpump:94,steerpulley:-82,steermount:-245},-163)));
    if(sub==='Air conditioning')return plus(offset(0,230,-76),axial(distance(id,{magnet:-70,
      acpulley:-149,clutchface:-204,accase:-419,compressor:0,acbracket:184},bolt?-265:93)));
    const roller=distance(id,{idlerwheel:-137,tensionwheel:-137,acwheel:-137,
      idlerbush:-186,tensionbush:-186,acbush:-186,idlercap:-240,idlerbolt:-425,tensioncap:-240,accap:-240,
      mudguard:-98,lever:-41,armbush:14,sleeve:48,mainbolt:-281,mainwasher:-91,
      baseplate:124,hydraulic:61,rod:61},-341);
    return offset(roller,sign*70,288);
  }
  if(group==='INT'){
    if(sub==='Air collector')return lateral(distance(id,{collector:-247,sleeve:-120,plenumband:-162,throttleband:-79,stickpost:-405,support:-54},-225));
    if(sub==='Air filter housing')return plus(offset(-247,-30,0),lift(distance(id,{filterlid:286,filterelement:155,
      silencer:-78,lidclip:83,maf:396},219)));
    if(sub==='Cold air inlet')return plus(offset(-482,113,36),line(id.includes('pushriv')?113:51));
    if(sub==='Intake bellows')return offset(-226,-323,8);
    if(sub==='Throttle linkage')return plus(lift(169),pull(34));
    if(sub.startsWith('Throttle '))return plus(offset((x-227)*.45,0,0),
      lateral(distance(id,{seal:88,spindle:-63,butterfly:-116,platescrew:-171},bolt?87:0)));
    if(sub==='Linkage guard')return lift(distance(id,{guardnut:394,guardbase:265},315));
    if(sub==='Idle speed control')return offset(40,-8,-182);
    if(sub==='Tank ventilation')return offset(102,288,-163);
    if(sub==='Idle air rail')return plus(offset(0,130,318),pull(57));
    if(sub==='Brake vacuum supply')return plus(lift(-247),pull(53));
    return plus(offset(82,129,-97),pull(60));
  }
  if(group==='EXH'){
    if(sub.startsWith('Bank ')){
      const delta=offset(sub.includes('1 ·')?-117:117,0,0);
      return plus(delta,lateral(distance(id,{header:0,gasket:-96,stud:-173,nut:-48,monolith:221,mat:221})));
    }
    if(sub==='Manifold heat protection')return plus(lift(219),pull(65));
    if(sub==='Secondary air injection')return plus(offset(-249,149,214),pull(125));
    return plus(offset(0,355,168),pull(106));
  }
  if(group==='ELE'){
    if(sub==='Starter motor')return offset(307,-74,-142);
    if(sub==='Engine speed')return offset(101,165,-98);
    if(sub==='Injector loom')return offset(47,-70,94);
    // A consistent terminal gap keeps short unplug motions legible.
    if((d.service_unit==='ELE_harness'&&id!=='harness')||id.startsWith('coilplug_'))
      return plus(fan(.32,.44,.45),line(30));
    return plus(fan(.32,.44,.45),pull(91));
  }
  if(group==='CCV')return plus(fan(.32,.44,.45),pull(91));
  return pull();
}

// Cache only unit-length vectors. The slider never mutates the original
// pose, and duplicating an animation frame cannot accumulate drift.
export function deploy(w,progress,group){
  w.explode=progress;
  w.focusGroup=group||'';
  const global=(2-progress)*progress*1.58;
  for(const p of w.order){
    if(!p.shift)p.shift=p.start.clone();
    if(!progress){p.shift.set(0,0,0);continue;}
    if(!p.offset){
      const {group:k,part_id:id}=p.data;
      p.offset=local(p);
      p.move=positions[k]||offset();
      if(k==='ROT')p.move=/^ROT_(piston|rod(?!cap|bolt|shell_lower)|ring|pin|circlip)/.test(id)
        ?offset(0,0,365):offset(0,0,-341);
    }
    p.shift.set(...p.offset).multiplyScalar(progress*.001);
    if(!group){
      const [x,y,z]=p.move;
      p.shift.x+=x*.001*global;p.shift.y+=y*.001*global;p.shift.z+=z*.001*global;
    }
  }
}
