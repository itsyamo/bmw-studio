// Sample the camera in simulation time. A slow GPU takes longer to finish,
// but doesn't change the duration or drop rendered frames from the file.
function cancelled(signal){
  if(signal.aborted)throw new DOMException('Cancelled','AbortError');
}
export function dimensions(aspect,longSide){
  const even=n=>Math.max(2,Math.round(n/2)*2);
  return aspect>=1?[longSide,even(longSide/aspect)]:[even(longSide*aspect),longSide];
}
export function surface(width,height,alpha=false){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  const ctx=c.getContext('2d',{alpha});
  ctx.imageSmoothingQuality='high';
  return {canvas:c,ctx,width,height};
}
export async function makeClip(dest,{duration,fps=24,signal,render,progress,effects=null}){
  const {Output,BufferTarget,CanvasSource,WebMOutputFormat,Mp4OutputFormat,canEncodeVideo,AudioBufferSource,canEncodeAudio}=await import('./vendor/codec.js');
  const {canvas,width,height}=dest,bitrate=Math.round(Math.max(4800000,width*height*6.8));
  const params={width,height,bitrate};
  const sound=effects&&{bitrate:160000,numberOfChannels:effects.numberOfChannels,sampleRate:effects.sampleRate};
  let codec;
  for(const name of ['avc','vp9','vp8']){
    cancelled(signal);
    if(sound&&!await canEncodeAudio(name==='avc'?'aac':'opus',sound))continue;
    if(await canEncodeVideo(name,params)){codec=name;break}
  }
  if(!codec&&sound)throw Error('This browser cannot encode the clip with sound. Mute the speaker and try again.');
  if(!codec)throw Error('Video encoding is unavailable at this size. Try HD or save a still.');
  const mp4=codec==='avc';
  const output=new Output({format:mp4?new Mp4OutputFormat():new WebMOutputFormat(),target:new BufferTarget()});
  const track=new CanvasSource(canvas,{codec,bitrate,keyFrameInterval:1});
  output.addVideoTrack(track,{frameRate:fps});
  const audio=sound&&new AudioBufferSource({codec:mp4?'aac':'opus',bitrate:sound.bitrate});
  if(audio)output.addAudioTrack(audio);
  const length=Math.round(duration*fps);
  await output.start();
  try{
    for(let i=0;i<length;i++){
      cancelled(signal);
      const time=i/fps;
      await render(time,dest);
      await track.add(time,1/fps);
      // Keep timestamp order close across tracks, even on a slow GPU.
      if(audio&&i%12===0){
        const start=Math.round(time*sound.sampleRate);
        const end=Math.min(effects.length,Math.round((i+12)*sound.sampleRate/fps));
        if(end>start){
          const chunk=new AudioBuffer({length:end-start,numberOfChannels:sound.numberOfChannels,sampleRate:sound.sampleRate});
          for(let ch=0;ch<sound.numberOfChannels;ch++){
            chunk.copyToChannel(effects.getChannelData(ch).subarray(start,end),ch);
          }
          await audio.add(chunk);
        }
      }
      progress((i+1)/length);
      if(i%3===0)await new Promise(done=>setTimeout(done,1));
    }
    cancelled(signal);
    track.close();audio?.close();
    await output.finalize();
    return {blob:new Blob([output.target.buffer],{type:mp4?'video/mp4':'video/webm'}),extension:mp4?'mp4':'webm'};
  }catch(e){
    await output.cancel().catch(()=>{});
    throw e;
  }
}
export function download(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
