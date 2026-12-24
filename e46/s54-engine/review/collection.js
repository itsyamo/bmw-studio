// Still images are rendered from the same Blender or glTF files linked below.
const item=(file,title,caption='',params={})=>({file,title,caption,...params});
const still=(id,title,caption,extra={})=>item(id+'.webp',title,caption,extra);
const slides=rows=>rows.map(a=>still(...a));
export const checkpoints=[
  ['Reference geometry',55,'The crank axis meets bore 1 at the origin. The other bores sit at 91 mm intervals.','Confirm the seven main journal stations and the distance between the deck and pan rail.'],
  ['Block and cranktrain',161,'The slider crank uses a 45.5 mm throw and a 139 mm rod. Main 6 has the thrust bearing.','Check pin offset, piston crown and recesses, web thicknesses and actual crank counterweights.'],
  ['Cylinder head',726,'Individual lobes act on finger followers. The two followers at each port share a spring clip.','Measure the cam axes, valve angles and follower shafts. Check the lift curve against the stock cams.'],
  ['Timing and oil systems',1165,'The cam drive uses a duplex chain. A separate chain drives the two-stage oil pump. The VANOS unit sits at the front.','Confirm sprocket tooth counts, center distances, rail paths, pump clearances and adjuster travel.'],
  ['Air, fuel and cooling',1591,'Six throttle housings feed the head. The US headers carry integral catalysts. Three head outlets meet the return pipe.','Check the plastic plenum and runners, primary bends, catalyst bodies, cast passages, hoses and clamps.'],
  ['Dressed engine',1891,'This stage adds the accessory drives, starter, clutch and dual-mass flywheel, mounts, ventilation and wiring.','Verify the brackets and belt paths, sensor locations, rear stack heights and loom against a manual car.'],
  ['Final assembly',1891,'The final files share the same part IDs, transforms and two animated sequences. Each physical part has its own node.','The engine is a reconstruction. The photos, service references and checks cannot establish real-world fit.'],
];
const stageImages=[
  [['','Layout']],
  [['','Short block'],['-section','Through the bores'],['-rot','Rotating assembly']],
  [['','Valvetrain'],['-section','Cross-section']],
  [['','Front drive'],['-timing','Timing mechanism'],['-section','Through the bores']],
  [['','Intake'],['-front','Front'],['-exhaust','Manifolds'],['-rearIso','Three-quarter']],
  [['','Accessories']],
  [['','Final model']],
];
export const groups=[
  ['BLK','Block','Crankcase, main caps, piston oil jets and rear seal.'],
  ['ROT','Rotating assembly','Six pistons, pins, rods, bearings and twelve crank counterweights.'],
  ['HED','Cylinder head','Camshafts, finger followers, springs, valves and head hardware.'],
  ['TIM','Timing drive','Duplex chain, sprockets, guide and tension rails.'],
  ['VAN','Double VANOS','Intake and exhaust adjusters, pump and valve block.'],
  ['OIL','Lubrication','Front scavenge and rear supply circuits, sump, filter and pump.'],
  ['INT','Induction','Air filter, plenum, throttle bodies and idle air assembly.'],
  ['FUE','Fuel injection','Supply rail, six injectors and their seals and clips.'],
  ['IGN','Ignition','Six pencil coils, connectors and dual-electrode plugs.'],
  ['EXH','Exhaust','Two banks of three primaries, catalysts, sensors and secondary air.'],
  ['COL','Cooling','Fan, pump, thermostat and the intake-side coolant return.'],
  ['ACC','Accessories','Damper, four retaining bolts, belts, alternator, pumps and compressor.'],
  ['REA','Rear and mounts','Dual-mass flywheel, clutch and mounting arms.'],
  ['ELE','Electrical','Starter, sensors and removable wiring loom.'],
  ['CCV','Ventilation','Oil separator, lines, drain and check valve.'],
];
export const collection={
  photos:['Studio',[
    item('S54-exhaust.png','Exhaust side','The two stainless headers join each group of three cylinders to a close-coupled catalyst.'),
    item('S54-inlet.png','Intake side','The black plenum sits between the air filter and the six individual throttles.'),
    item('S54-nose.png','Timing end','Cylinder 1 sits behind the fan and front drive. The crank turns clockwise from here.'),
    item('S54-flywheel.png','Flywheel end','The clutch and dual-mass flywheel close the rear of this six-speed engine.'),
    item('S54-top.png','Overhead','The cam cover follows the line of all six cylinders. The bores stand upright on the engine stand.'),
  ]],
  drawings:['Views',slides([
    ['iso','Front three-quarter'],['rearIso','Rear three-quarter'],
    ['front','Front'],['rear','Rear'],['intake','Intake · left'],['exhaust','Exhaust · right'],['top','Top'],['bottom','Underside'],
    ['section-longitudinal','Through all six bores','Longitudinal cut at Y = 0 mm. Cylinder 1 is at the timing end.'],
    ['section-cylinder-1','Across cylinder 1','Transverse cut at X = 0 mm. The crank is at top dead center.'],
    ['passages-cooling','Water jackets','Capped cavities in the block, head and return pipe. Colors distinguish connected regions.'],
    ['passages-intake','Inside the plenum','The capped plenum cavity with the six bellmouths and connecting hardware removed.'],
    ['passages-head','Through the head','Ports inside the one-piece aluminum head, with the valves and seats removed.'],
    ['passages-exhaust','Inside the headers','The exhaust paths from the two cylinder groups pass through separate catalysts.'],
  ])],
  exploded:['Exploded',[
    still('labelled','All systems','The labels point to components in the 3D model. Open Exploded on the stand to select a group.'),
    still('exploded','Whole engine','The exploded layout shows relationships. The teardown animation shows removal order.'),
    ...groups.map(([code,name,text])=>still(code,name,text,{code}))
  ]],
  motion:['Films',[
    item('S54-cycle.mp4','720° cycle','Two crank revolutions, one cam revolution. Firing order 1–5–3–6–2–4.',{video:true}),
    item('S54-teardown.mp4','Disassembly','Follow fourteen chapters from the dressed engine to the bare block. Use the stand to inspect individual steps.',{video:true}),
  ]],
  stages:['Build stages',checkpoints.flatMap(([title,count,description,question],index)=>
    stageImages[index].map(([suffix,label],i)=>still(index===6?'iso':'stage-'+(index+1)+suffix,i?label:title,description,
      {stage:index+1,question,count,code:'0'+(index+1)})))],
  checks:['Checks & files',[]]
};
export const thumbnail=file=>'thumbs/'+file.replace(/\.[^.]+$/,'.webp');
export function stageFile(i,suffix){
  if(i<7)return 'stage-'+i+(suffix?'-'+suffix+'.csv':'.glb');
  return suffix?'../S54_'+suffix+'.csv':'../assets/S54_realtime.glb';
}
