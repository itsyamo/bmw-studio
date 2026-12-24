// The source for each car is a pre-mixed Sound effect. Use the same filter,
// speed and tunnel reflections when monitoring a take and printing its audio.
const rate=48000;
function mix(ctx,buffer,settings,inside,offset=0,duration,sequence){
  const source=ctx.createBufferSource();
  source.buffer=buffer;source.loop=true;
  const tone=ctx.createBiquadFilter(),level=ctx.createGain();
  const gain=inside?.37:.65;
  tone.type='lowpass';tone.frequency.value=inside?1750:14500;tone.Q.value=.5;
  source.connect(tone).connect(level);
  if(settings.track==='tunnel'){
    for(const [time,decay] of [[.042,.24],[.086,.12],[.146,.08]]){
      const tap=ctx.createDelay(.2),reflection=ctx.createGain();
      tap.delayTime.value=time;reflection.gain.value=decay;
      tone.connect(tap).connect(reflection).connect(level);
    }
  }
  level.connect(ctx.destination);
  const now=ctx.currentTime;
  level.gain.setValueAtTime(0,now);level.gain.linearRampToValueAtTime(gain,now+.04);
  const speed=.78+Math.min(120,settings.speed)*.004;
  source.playbackRate.value=speed;
  source.start(now,(offset*speed)%buffer.duration);
  if(duration){
    // Ease across each cut in the exported soundtrack. A single source
    // plays continuously while the cabin attenuates the high frequencies.
    let last=inside;
    for(let i=1;i<(sequence?.length||0);i++){
      const next=sequence[i];
      if(next===last)continue;
      const time=i*duration/sequence.length;
      for(const [param,outdoor,indoor] of [[tone.frequency,14500,1750],[level.gain,.65,.37]]){
        param.setValueAtTime(last?indoor:outdoor,time-.017);
        param.linearRampToValueAtTime(next?indoor:outdoor,time+.017);
      }
      last=next;
    }
    level.gain.setValueAtTime(last?.37:.65,duration-.08);
    level.gain.linearRampToValueAtTime(0,duration);
  }
  return ()=>{
    level.gain.cancelScheduledValues(ctx.currentTime);
    level.gain.setTargetAtTime(0,ctx.currentTime,.013);
    source.stop(ctx.currentTime+.08);
    source.onended=()=>level.disconnect();
  };
}
export class RollingSound{
  constructor(room){
    this.room=room;this.buffers=new Map();this.turn=0;this.enabled=false;
    this.button=room.$('#sound');
    this.button.hidden=!window.AudioContext||!window.OfflineAudioContext;
    this.button.onclick=async()=>{
      this.enabled=!this.enabled;
      try{
        if(this.enabled){
          this.ctx??=new AudioContext({sampleRate:rate});
          if(this.ctx.state==='suspended')await this.ctx.resume();
        }
        this.sync();
      }catch{this.fail()}
    };
  }
  get allowed(){
    const s=this.room;
    return this.enabled&&s.car&&!s.engine&&s.settings.type==='roller'&&s.settings.speed>0;
  }
  load(key){
    if(!this.buffers.has(key)){
      const job=fetch(new URL('audio/'+key+'.mp3',import.meta.url)).then(r=>{
        if(!r.ok)throw Error('Rolling audio could not load.');
        return r.arrayBuffer();
      }).then(data=>this.ctx.decodeAudioData(data));
      this.buffers.set(key,job);
      job.catch(()=>this.buffers.delete(key));
    }
    return this.buffers.get(key);
  }
  fail(){
    this.enabled=false;this.stop();this.status();
    this.room.report('Engine sound is unavailable. You can still film silently.');
  }
  stop(){this.turn++;this.hush?.();this.hush=null;this.key=''}
  status(){
    const title=this.enabled?'Mute engine effects':'Enable engine effects for playback and export';
    this.button.title=title;this.button.setAttribute('aria-label',title);
    this.button.setAttribute('aria-pressed',String(this.enabled));
    this.button.querySelector('use').setAttribute('href',this.enabled?'#ic-audio':'#ic-muted');
    this.room.$('#film').title=this.allowed?'Export with generated engine and road effects':'Export a silent clip';
  }
  async sync(){
    this.status();
    const s=this.room;
    if(!this.allowed||!s.playing||s.busy||document.hidden){this.stop();return}
    const inside=!!s.car.views[s.reel.current?.id||s.selected.roller]?.[4];
    const key=[s.chassis,s.settings.speed,s.settings.track,inside].join('/');
    if(this.key===key)return;
    this.stop();this.key=key;const id=this.turn;
    try{
      const buffer=await this.load(s.chassis);
      if(id===this.turn)this.hush=mix(this.ctx,buffer,s.settings,inside,s.position);
    }catch{if(id===this.turn)this.fail()}
  }
  async render(){
    if(!this.allowed)return null;
    const s=this.room,config={...s.settings};
    const sequence=s.reel.cuts?.map(c=>!!s.car.views[c.id]?.[4]);
    const inside=sequence?.[0]??!!s.car.views[s.selected.roller]?.[4];
    const buffer=await this.load(s.chassis);
    const ctx=new OfflineAudioContext(2,config.duration*rate,rate);
    mix(ctx,buffer,config,inside,0,config.duration,sequence);
    return ctx.startRendering();
  }
}
