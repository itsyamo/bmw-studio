// A link is a catalogue recipe. It never carries a private GLB, a file path,
// saved builds, or any executable data. The car validates finishes and sizes.
export function linkFor(base,chassis,build){
  const p=new URLSearchParams();
  p.set('p',build.paint<0?build.hex.slice(1):String(build.paint));
  if(Number.isInteger(build.coat)&&build.coat>=0&&build.coat<=3)p.set('coat',String(build.coat));
  if(build.oem)p.set('w','1');
  if(build.full)p.set('full','1');
  if(chassis==='f80'&&build.hide>0&&build.hide<=3)p.set('hide',build.hide);
  if(build.trim)p.set('trim',build.trim);
  p.set('b',Object.entries(build.on).map(([handle,part])=>
    [handle,part.f,part.z,...(part.mm!=null?[part.mm]:[])].join('.')).join('~'));
  const url=new URL(base);
  url.hash=chassis+'/parts?'+p.toString().replaceAll('%7E','~');
  return url.href;
}

export function readBuild(query,catalog){
  if(!query||query.length>12000)return null;
  const p=new URLSearchParams(query);
  if(!p.has('p')&&!p.has('b'))return null;
  const paint=p.get('p')||'0';
  if(!/^(?:[0-9a-f]{6}|\d{1,3})$/i.test(paint))return null;
  const build={v:2,oem:+(p.get('w')==='1'),full:+(p.get('full')==='1'),
    trim:Number(p.get('trim'))||0,on:{},
    ...(paint.length===6?{paint:-1,hex:'#'+paint}:{paint:+paint})};
  if(/^[0-3]$/.test(p.get('coat')))build.coat=Number(p.get('coat'));
  if(/^[1-3]$/.test(p.get('hide')))build.hide=Number(p.get('hide'));
  const all=(p.get('b')||'').split('~').filter(Boolean);
  if(all.length>64)return null;
  for(const token of all){
    const [h,f,z,mm]=token.split('.');
    if(!Object.hasOwn(catalog,h))continue;
    for(const prev of Object.keys(build.on)){
      if(catalog[prev].s.some(slot=>catalog[h].s.includes(slot)))delete build.on[prev];
    }
    build.on[h]={f:+f||0,z:+z||0,...(mm&&Number.isFinite(+mm)?{mm:+mm}:{})};
  }
  return {build,skipped:all.length-Object.keys(build.on).length};
}
