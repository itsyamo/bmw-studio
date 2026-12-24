// The small and wide layouts operate on the same fitter state. The quick
// swatches still belong to the car. This panel adds finish and hex editing.
const labels=['Gloss','Metallic','Satin','Matte'];
const icon=path=>`<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="${path}"/></svg>`;
export function finishPalette({doc,win}){
  const fit=win.fit,paints=fit.PAINTS,$=id=>doc.getElementById(id);
  const stage=$('stage'),foot=$('foot'),paint=$('paint');
  // Preserve accessible names and fit all of the exterior camera positions
  // on a small screen, even when the extra G80 doors control is showing.
  const narrow={front34:'Front ¾',rear34:'Rear ¾',bay:'Bay'};
  for(const b of $('views').querySelectorAll('.o [data-v]')){
    const alt=narrow[b.dataset.v];
    if(!alt)continue;
    b.setAttribute('aria-label',b.textContent);b.title=b.textContent;
    b.dataset.brief=alt;
  }
  // In a split phone layout, twelve camera buttons can cover the shifter.
  // Keep the four shortcuts and drive the rest through their existing buttons.
  const inside=$('views').querySelector('.i');
  if(inside){
    const extra=doc.createElement('select');
    extra.id='moreViews';
    extra.setAttribute('aria-label','More interior views');
    const placeholder=new win.Option('More','');
    placeholder.disabled=true;
    extra.add(placeholder);
    const options=new Map();
    for(const button of inside.querySelectorAll('[data-v]')){
      const id=button.dataset.v;
      if(['front34','driver','gauges','shifter'].includes(id))continue;
      button.classList.add('extra-view');
      options.set(id,button);
      extra.add(new win.Option(button.textContent,id));
    }
    if(options.size){
      extra.onchange=()=>options.get(extra.value)?.click();
      inside.append(extra);
      const syncView=()=>{
        const active=inside.querySelector('.extra-view[aria-pressed=true]');
        extra.value=active?.dataset.v||'';
        extra.classList.toggle('active',!!active);
      };
      new win.MutationObserver(syncView).observe(inside,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
      syncView();
    }
  }
  const bar=doc.createElement('div');
  bar.id='finishBar';
  paint.replaceWith(bar);
  bar.innerHTML=`<button id="colorPrev" aria-label="Previous factory color">${icon('M12 4l-6 6 6 6')}</button>
    <button id="paintEdit" aria-controls="finishSheet" aria-expanded="false" aria-haspopup="dialog">
      <i class="paintSample"></i><span class="paintInfo"><b></b><small></small></span>
      ${icon('M5 12l5-5 5 5')}</button>
    <button id="colorNext" aria-label="Next factory color">${icon('M8 4l6 6-6 6')}</button>`;
  bar.prepend(paint);
  const sheet=doc.createElement('section');
  sheet.id='finishSheet';sheet.hidden=true;sheet.setAttribute('role','dialog');
  sheet.setAttribute('aria-label','Paint and finish');
  sheet.innerHTML=`<header><i class="paintSample"></i><div><b id="finishName"></b><small id="finishLabel"></small></div>
      <button id="closeSheet" aria-label="Close paint panel">${icon('M5 5l10 10m0-10L5 15')}</button></header>
    <div id="factoryChips" role="group" aria-label="BMW colors"></div>
    <div id="customPaint">
      <label aria-label="Pick a color"><i></i>Custom<input type="color" aria-label="Custom color"></label>
      <input id="colorHex" type="text" inputmode="text" maxlength="7" aria-label="Hex color" autocapitalize="characters" autocorrect="off" spellcheck="false">
      <button id="factoryPaint">Reset paint</button>
    </div>
    <div id="coats" role="group" aria-label="Surface finish">
      ${labels.map((name,i)=>`<button data-coat="${i}">${name}</button>`).join('')}
    </div>`;
  doc.body.append(sheet);
  const chips=$('factoryChips'),edit=$('paintEdit'),name=$('finishName'),caption=$('finishLabel'),
    code=$('colorHex'),picker=sheet.querySelector('input[type=color]');
  const native=i=>paints[i]?.[2]??1;
  const title=i=>paints[i]?.[0]||'Custom color';
  for(const [i,p] of paints.entries()){
    const b=doc.createElement('button');b.type='button';b.dataset.swatch=i;
    b.title=p[0];b.setAttribute('aria-label',p[0]);
    b.innerHTML='<i class="paintSample"></i>';
    b.firstChild.style.backgroundColor=p[1];b.firstChild.dataset.finish=native(i);
    b.onclick=()=>fit.setPaint(i);
    b.onpointerenter=e=>{if(e.pointerType==='mouse')describe(i,native(i))};
    b.onpointerleave=describeCurrent;
    b.onfocus=()=>describe(i,i===fit.S().paint?fit.S().coat??native(i):native(i));
    b.onblur=describeCurrent;
    chips.append(b);
  }
  function describe(i,t){
    name.textContent=title(i);
    caption.textContent=labels[t]+(i<0?'':t===native(i)?' · Factory finish':' · Custom finish');
    const sample=sheet.querySelector('header i');
    sample.style.backgroundColor=paints[i]?.[1]||fit.S().hex;
    sample.dataset.finish=t;
  }
  function describeCurrent(){
    const {paint,coat}=fit.S();
    describe(paint,coat??native(paint));
  }
  function sync(){
    const {paint:i,coat,hex}=fit.S(),t=coat??native(i);
    const stock=$('c0').getAttribute('aria-pressed')==='true';
    const shown=stock&&i<0?0:i,f=stock?native(shown):t;
    const text=title(shown);
    edit.querySelector('b').textContent=text;
    edit.querySelector('small').textContent=labels[f]+(stock?' · Stock':'');
    edit.setAttribute('aria-label','Paint and finish, '+text+', '+labels[f]);
    edit.querySelector('i').style.backgroundColor=paints[shown]?.[1]||hex;
    edit.querySelector('i').dataset.finish=f;
    code.value=hex.toUpperCase();code.setAttribute('aria-invalid','false');
    picker.value=hex;picker.previousElementSibling.style.backgroundColor=hex;
    for(const b of chips.children)b.setAttribute('aria-pressed',String(+b.dataset.swatch===i));
    for(const b of $('coats').children)b.setAttribute('aria-pressed',String(+b.dataset.coat===t));
    for(const b of paint.querySelectorAll('[data-p]')){
      b.querySelector('i').dataset.finish=native(+b.dataset.p);
    }
    describeCurrent();
  }
  const updates=new win.MutationObserver(sync);
  updates.observe(paint,{childList:true});updates.observe($('c0'),{attributes:true,attributeFilter:['aria-pressed']});
  function close(focus=false){
    if(sheet.hidden)return;
    sheet.hidden=true;edit.setAttribute('aria-expanded','false');
    if(focus)edit.focus({preventScroll:true});
  }
  function size(){
    const w=stage.clientWidth;
    if(!w)return;
    stage.classList.toggle('compact-colors',w<1250);
    stage.classList.toggle('stack-controls',w<870);
    stage.classList.toggle('two-view-rows',w<1070);
    stage.classList.toggle('brief-controls',w<510);
    stage.classList.toggle('brief-cabin',w<530||stage.clientHeight<440);
    if(sheet.hidden)return;
    const r=stage.getBoundingClientRect(),f=foot.getBoundingClientRect();
    const below=win.innerHeight-r.bottom>265;
    sheet.style.maxHeight=Math.max(130,below?win.innerHeight-r.bottom-12:f.top>268?f.top-12:win.innerHeight-16)+'px';
    sheet.style.left=Math.max(7,r.right-sheet.offsetWidth-(r.width<510?(r.width-sheet.offsetWidth)/2:20))+'px';
    sheet.style.top=(below?r.bottom+6:Math.max(8,f.top-sheet.offsetHeight-7))+'px';
  }
  const ro=new win.ResizeObserver(size);
  ro.observe(stage);ro.observe(foot);
  win.addEventListener('resize',size);
  edit.onclick=e=>{
    if(!sheet.hidden)return close(true);
    fit.hideAccess?.();sync();sheet.hidden=false;edit.setAttribute('aria-expanded','true');size();
    if(!e.detail)(chips.querySelector('[aria-pressed=true]')||code).focus({preventScroll:true});
  };
  $('closeSheet').onclick=()=>close(true);
  function step(d){
    const i=fit.S().paint;
    fit.setPaint(((i<0&&d<0?0:i)+paints.length+d)%paints.length);
  }
  $('colorPrev').onclick=()=>step(-1);$('colorNext').onclick=()=>step(1);
  $('factoryPaint').onclick=()=>fit.setPaint(0);
  $('coats').onclick=e=>{
    const b=e.target.closest('[data-coat]');if(!b)return;
    const {paint,hex}=fit.S();fit.setPaint(paint,hex,+b.dataset.coat);
  };
  function custom(hex){fit.setPaint(-1,hex,fit.S().coat??native(fit.S().paint))}
  picker.oninput=()=>custom(picker.value);
  function applyCode(){
    const value=code.value.trim().replace(/^#/,'');
    if(!/^[0-9a-f]{6}$/i.test(value)){code.setAttribute('aria-invalid','true');return}
    custom('#'+value.toLowerCase());
  }
  code.onchange=applyCode;
  code.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applyCode();code.select()}};
  code.oninput=()=>code.setAttribute('aria-invalid','false');
  code.onfocus=()=>code.select();
  doc.addEventListener('pointerdown',e=>{if(!sheet.contains(e.target)&&!edit.contains(e.target))close()},{capture:true});
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden){e.preventDefault();close(true)}});
  doc.addEventListener('focusin',e=>{if(!sheet.contains(e.target)&&!edit.contains(e.target))close()});
  win.addEventListener('blur',()=>{if(!picker.matches(':focus'))close()});
  size();sync();
  return {close};
}
