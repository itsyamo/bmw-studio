// Read the same glTF translation interpolants as the stand. Valve lift is
// the distance of the animated stem pivot from its own seated location.
const x=t=>22+t*273/720;
const y=mm=>124-mm*8.6;
const strokeNames=['Power','Exhaust','Intake','Compression'];
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));
const mm=d=>d.toFixed(2)+' mm';
const clamp=t=>Math.min(720,Math.max(0,t));

function displacement(v,s){
  return Math.hypot(v[0]*1000-s[0],v[1]*1000-s[1],v[2]*1000-s[2]);
}

export class Timing {
  constructor(w,ui,fire,{seek,view,update}){
    this.w=w;
    this.ui=ui;
    this.fire=fire;
    this.view=view;
    this.update=update;
    this.cylinder=1;
    this.plan='train';
    this.samples=new Map();
    for(const track of w.tracks[0]){
      if(track.prop==='position'&&track.part.data.part_id.startsWith('HED_valve_')){
        this.samples.set(track.part.data.part_id,track);
      }
    }
    for(let i=1;i<=6;i++)ui.cylNumber.add(new Option(String(i),i));
    ui.cylNumber.onchange=()=>{
      this.cylinder=Number(ui.cylNumber.value);
      this.stage(this.plan==='one');
    };
    ui.fireAt.onclick=()=>seek(this.fire.indexOf(this.cylinder)/6);
    ui.studyViews.onclick=e=>{
      const which=e.target.dataset.study;
      if(!which)return;
      this.plan=which;
      this.stage(true);
    };
    ui.plotGrid.innerHTML=[0,3,6,9,12].map(d=>`<path d="M22 ${y(d)}h273"/><text x="15" y="${y(d)+3}" text-anchor="end">${d}</text>`).join('')+
      [0,180,360,540,720].map(d=>`<path d="M${x(d)} 21v103"/><text x="${x(d)}" y="142" text-anchor="middle">${d}°</text>`).join('')+
      '<text x="22" y="10">mm</text><text x="295" y="10" text-anchor="end">Crank angle</text>';
    const scrub=e=>{
      // The chart can be letterboxed on shorter phones.
      const matrix=ui.liftGraph.querySelector('svg').getScreenCTM();
      if(!matrix)return;
      const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
      seek(clamp(Math.round((point.x-22)*720/273))/720);
    };
    ui.liftGraph.onpointerdown=e=>{
      if(e.button!==0)return;
      ui.liftGraph.setPointerCapture(e.pointerId);
      scrub(e);
    };
    ui.liftGraph.onpointermove=e=>{if(ui.liftGraph.hasPointerCapture(e.pointerId))scrub(e);};
    ui.liftGraph.onkeydown=e=>{
      const d=e.shiftKey?15:1;
      const a={ArrowRight:this.t+d,ArrowLeft:this.t-d,ArrowUp:this.t+d,ArrowDown:this.t-d,Home:0,End:720}[e.key];
      if(a!=null){e.preventDefault();seek(clamp(a)/720);}
    };
    ui.timingTab.hidden=false;
  }
  mount(saved){
    this.saved=saved;
    const {ui,w}=this;
    document.body.classList.add('studying');
    ui.timingPanel.hidden=ui.studyViews.hidden=false;
    ui.mode.hidden=ui.extra.hidden=true;
    pressed(ui.timingTab,true);
    pressed(ui.assemblies,false);
    ui.studyControls.append(ui.vanos);
    ui.vanos.hidden=false;
    ui.settings.setAttribute('aria-expanded','true');
    ui.settings.lastElementChild.textContent='−';
    w.highlight(null);w.setExploded(0);
    for(const p of w.order){p.hidden=false;p.removed=false;}
    ui.timingPanel.scrollTop=0;
    this.stage(true);
  }
  unmount(){
    const {ui,w,saved}=this;
    this.saved=null;
    document.body.classList.remove('studying');
    ui.timingPanel.hidden=ui.studyViews.hidden=true;
    ui.mode.hidden=false;
    pressed(ui.timingTab,false);
    pressed(ui.assemblies,true);
    ui.transport.append(ui.vanos);
    ui.vanos.hidden=!saved.sliders;
    ui.settings.setAttribute('aria-expanded',String(saved.sliders));
    ui.settings.lastElementChild.textContent=saved.sliders?'−':'+';
    w.order.forEach((p,i)=>{[p.hidden,p.removed]=saved.flags[i];});
    w.only=saved.only;
    w.highlight(saved.selected);
    return saved;
  }
  stage(reframe){
    const {plan,cylinder:c,w,ui}=this;
    const one=plan==='one',head=plan==='head';
    ui.studyViews.querySelector('[data-study=one]').textContent='Cylinder '+c;
    for(const b of ui.studyViews.children)pressed(b,b.dataset.study===plan);
    const id='_c'+c;
    w.only=({data:d})=>{
      if(d.group==='HED'){
        if(d.subassembly.startsWith('Cylinder '))return !one||d.part_id.includes(id);
        return / followers| cam$/.test(d.subassembly);
      }
      if(head)return false;
      if(d.group==='IGN')return d.part_id.startsWith('IGN_plug_')&&(!one||d.part_id.includes(id));
      if(d.group!=='ROT')return false;
      if(!one)return true;
      return d.part_id.includes(id)||d.part_id==='ROT_crankshaft';
    };
    w.cut(one?'x':null,91*(c-1)-37,1);
    this.update();
    if(reframe)this.view(one?'front':head?'deckIso':'iso',undefined,one?1.11:1.05);
  }
  draw(t,vanos){
    if(!this.saved)return;
    this.t=t;
    const {ui,w,cylinder:c}=this;
    const start=120*this.fire.indexOf(c);
    const phase=(t+720-start)%720;
    const current=strokeNames[Math.floor(phase/180)];
    const key=[c,vanos.intake,vanos.exhaust].join('/');
    const pos=x(t).toFixed(2);
    for(const [side,prefix,offset] of [['intake','in',130-vanos.intake],['exhaust','out',vanos.exhaust-83]]){
      const {sample,part}=this.samples.get(`HED_valve_${side}_c${c}_front`);
      const seated=part.data.seated_pivot_mm;
      if(this.lastKey!==key){
        let path='';
        for(let d=0;d<=720;d+=2){
          const angle=(d+offset)%720;
          const v=sample.evaluate(w.clips[0].duration*angle/720);
          path+=(d?'L':'M')+x(d).toFixed(2)+' '+y(displacement(v,seated)).toFixed(2);
        }
        ui[prefix+'Trace'].setAttribute('d',path);
      }
      const lift=displacement(part.node.position.toArray(),seated);
      ui[prefix+'Lift'].textContent=mm(lift);
      ui[prefix+'Point'].setAttribute('cx',pos);
      ui[prefix+'Point'].setAttribute('cy',y(lift).toFixed(2));
    }
    this.lastKey=key;
    ui.pinHeight.textContent=mm(w.parts.get('ROT_piston_c'+c).node.position.z*1000);
    ui.needle.setAttribute('d',`M${pos} 17V127`);
    ui.liftGraph.setAttribute('aria-valuenow',Math.round(t));
    ui.liftGraph.setAttribute('aria-valuetext',Math.round(t)+' degrees, '+current);
    ui.studyStroke.textContent=current;
    ui.fireAt.textContent='Fire at '+start+'°';
    ui.motionText.textContent='Cyl. '+c+' · '+current;
  }
}
