// A sequence is just camera names and user framing offsets. It contains no
// car data, so a saved sequence can never apply parts to a fresh vehicle.
import {stageShots,freshMove,reels,cutAt} from './camera.js';

export const newCut=id=>({id,move:freshMove()});
export function readSequence(serial,choices,initial){
  const fallback=()=>initial.map(newCut);
  if(typeof serial!=='string'||serial.length>5000)return fallback();
  try{
    const rows=JSON.parse(serial);
    if(!Array.isArray(rows)||rows.length<2||rows.length>8)return fallback();
    const ranges={yaw:[-628,628],pitch:[-.65,1.38],dolly:[.25,3.4],right:[-3,3],up:[-3,3]};
    return rows.map((row,index)=>{
      if(!choices.has(row?.id))return newCut(initial[index%initial.length]);
      const cut=newCut(row.id);
      for(const [key,[min,max]] of Object.entries(ranges)){
        const x=row.move?.[key];
        if(Number.isFinite(x)&&x>=min&&x<=max)cut.move[key]=x;
      }
      return cut;
    });
  }catch{return fallback()}
}

export class Reel{
  constructor(room){
    this.room=room;
    const $=room.$;
    this.list=$('#cutList');
    this.panel=$('#cutEditor');
    this.picker=$('#cutCamera');
    this.button=$('#editCuts');
    this.button.onclick=()=>this.edit(this.panel.hidden);
    this.picker.onchange=()=>{
      const index=this.index;
      this.cuts[index]=newCut(this.picker.value);
      this.changed(index);
    };
    this.picker.onpointerdown=()=>room.play(false);
    this.picker.onfocus=()=>room.play(false);
    $('#cutBefore').onclick=()=>this.move(this.index-1);
    $('#cutAfter').onclick=()=>this.move(this.index+1);
    $('#cutAdd').onclick=()=>{
      if(this.cuts.length>=8)return;
      const at=this.index+1;
      const next=[...this.choices.keys()].find(id=>!this.cuts.some(c=>c.id===id))||this.original[0];
      this.cuts.splice(at,0,newCut(next));
      this.changed(at);
      this.picker.focus();
    };
    $('#cutRemove').onclick=()=>{
      if(this.cuts.length<=2)return;
      const at=this.index;
      this.cuts.splice(at,1);
      this.changed(Math.min(at,this.cuts.length-1));
    };
    $('#cutReset').onclick=()=>{
      this.cuts=this.original.map(newCut);
      this.changed(0);
    };
    this.memory=new Map();
  }
  start(name){
    this.flush();
    this.original=this.room.engine?null:reels[name];
    this.button.hidden=!this.original;
    this.edit(false);
    this.cuts=null;
    if(!this.original)return;
    const room=this.room;
    this.key='m3.reel.v1/'+room.take+(room.car.custom?'/local':'');
    this.choices=new Map(stageShots(room.settings.type,room.car).filter(([id])=>!reels[id]&&id!=='path'));
    this.picker.replaceChildren(...Array.from(this.choices,([v,label])=>new Option(label,v)));
    let data=this.memory.get(this.key);
    try{data??=localStorage.getItem(this.key)}catch{}
    this.cuts=readSequence(data,this.choices,this.original);
    this.rebuild();
  }
  get index(){
    return this.cuts?cutAt(this.room.position/this.room.settings.duration,this.cuts.length).index:0;
  }
  get current(){return this.cuts?.[this.index]}
  edit(show){
    const room=this.room;
    if(show){
      room.adjust(false);
      room.play(false);
    }
    this.button.textContent=show?'Done':'Edit cuts';
    this.button.setAttribute('aria-expanded',String(show));
    this.panel.hidden=!show;
    if(show){
      this.update(true);
      room.$('.shot-deck').scrollTop=0;
    }
  }
  save(){
    if(!this.cuts)return;
    this.dirty=true;
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>this.flush(),270);
  }
  flush(){
    clearTimeout(this.timer);
    if(!this.dirty||!this.cuts)return;
    this.dirty=false;
    const serialized=JSON.stringify(this.cuts);
    this.memory.set(this.key,serialized);
    try{localStorage.setItem(this.key,serialized)}catch{}
  }
  move(to,from=this.index){
    if(to<0||to>=this.cuts.length||to===from)return;
    this.cuts.splice(to,0,...this.cuts.splice(from,1));
    this.changed(to);
  }
  changed(index){
    this.save();this.rebuild();this.jump(index);
  }
  jump(index){
    const r=this.room;
    r.position=(index+.35)*r.settings.duration/this.cuts.length;
    r.play(false);this.update(true);
  }
  rebuild(){
    const list=this.list;
    list.replaceChildren(...this.cuts.map(({id},index)=>{
      const label=this.choices.get(id);
      const b=document.createElement('button');
      b.innerHTML=`<span>${index+1}</span><b>${label}</b>`;
      b.title=label;
      b.setAttribute('aria-label','Cut '+(index+1)+' · '+label);
      b.onclick=()=>this.jump(index);
      b.draggable=true;
      b.ondragstart=e=>{
        this.room.play(false);
        this.dragIndex=index;
        e.dataTransfer.effectAllowed='move';
        e.dataTransfer.setData('text/plain',label);
      };
      b.ondragover=e=>{if(this.dragIndex!=null){e.preventDefault();b.classList.add('over')}};
      b.ondragleave=()=>b.classList.remove('over');
      b.ondragend=()=>{this.dragIndex=null;for(const q of list.children)q.classList.remove('over')};
      b.ondrop=e=>{
        e.preventDefault();b.classList.remove('over');
        const from=this.dragIndex;
        this.dragIndex=null;
        if(from!=null)this.move(index,from);
      };
      return b;
    }));
    this.last=-1;
  }
  update(force=false){
    if(!this.cuts)return;
    const index=this.index;
    if(!force&&index===this.last)return;
    this.last=index;
    const $=this.room.$,length=this.cuts.length;
    this.picker.value=this.cuts[index].id;
    Array.from(this.list.children,(b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    $('#cutBefore').disabled=index===0;
    $('#cutAfter').disabled=index===length-1;
    $('#cutAdd').disabled=length>=8;
    $('#cutRemove').disabled=length<=2;
    $('#cutSpan').textContent=(this.room.settings.duration/length).toFixed(2).replace(/\.?0+$/,'')+' s each';
    if(this.room.playing)this.room.sound.sync();
  }
}
