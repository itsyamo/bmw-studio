// Use the fitters' own comparison states. Both captures share the current
// camera, light, cabin/exterior choice, hinge positions and ride setup.
export function comparison(entry,refine){
  const {doc,win,key}=entry;
  const fit=win.fit,E=fit.E,stage=doc.getElementById('stage');
  const stock=doc.getElementById('c0'),build=doc.getElementById('c1');
  const button=doc.createElement('button');
  button.id='splitView';button.type='button';button.hidden=true;
  button.title='Compare side by side';button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML='<svg viewBox="0 0 22 22" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 2v18M8 4H3v14h5M14 4h5v14h-5M7 9l-2 2 2 2m8-4 2 2-2 2"/></svg>';
  build.after(button);
  function sync(){
    const s=fit.S();
    button.hidden=fit.imported||!(Object.keys(s.on).length||s.full||s.hide||s.trim||s.oem||s.paint<0||s.coat!=null);
  }
  const observer=new win.MutationObserver(sync);
  observer.observe(doc.getElementById('build'),{childList:true,subtree:true,attributes:true,characterData:true});
  observer.observe(doc.getElementById('paint'),{childList:true});
  observer.observe(stage,{attributes:true,attributeFilter:['class']});
  sync();
  let modal;
  button.onclick=async()=>{
    if(modal||fit.imported||button.hidden)return;
    const dialog=document.createElement('dialog');
    modal=dialog;dialog.id='comparison';dialog.setAttribute('aria-labelledby','compareTitle');
    dialog.innerHTML=`<header>
      <h2 id="compareTitle">${key.toUpperCase()} M3 <span>Comparison</span></h2>
      <button class="finish">Done</button>
    </header>
    <div class="splitStage">
      <div class="splitFrame" hidden>
        <canvas aria-label="Factory parts"></canvas><canvas aria-label="Your build"></canvas>
        <div class="splitLine" aria-hidden="true"><i>‹ ›</i></div>
        <span class="left">Stock</span><span class="right">Your build</span>
        <input type="range" min="0" max="1000" value="500" aria-label="Split position">
      </div>
      <p role="status">Preparing both views…</p>
    </div>
    <footer><button class="center">Center</button><span>Drag to compare</span><button class="save">Save PNG</button></footer>`;
    document.body.append(dialog);
    const $=s=>dialog.querySelector(s);
    const frame=$('.splitFrame'),status=$('[role=status]'),slider=$('input');
    const [left,right]=dialog.querySelectorAll('canvas');
    const move=()=>{
      const x=+slider.value/10;
      frame.style.setProperty('--split',x+'%');
      slider.setAttribute('aria-valuetext',Math.round(x)+'% stock');
    };
    slider.oninput=move;move();
    $('.center').onclick=()=>{slider.value=500;move();slider.focus()};
    $('.finish').onclick=()=>dialog.close();
    dialog.onclose=()=>{
      left.width=right.width=1;dialog.remove();modal=null;
      if(button.isConnected&&!button.hidden)button.focus({preventScroll:true});
    };
    const save=$('.save');save.disabled=$('.center').disabled=true;
    save.onclick=()=>{
      const image=document.createElement('canvas');
      image.width=left.width;image.height=left.height;
      const c=image.getContext('2d'),x=Math.round(left.width*+slider.value/1000);
      c.drawImage(left,0,0);
      c.save();c.beginPath();c.rect(x,0,left.width-x,left.height);c.clip();c.drawImage(right,0,0);c.restore();
      if(x>0&&x<left.width){c.fillStyle='#f2f4f6';c.fillRect(x,0,Math.max(1,image.width/1080),image.height)}
      image.toBlob(blob=>{
        if(!blob)return;
        const a=document.createElement('a');
        a.download='M3-'+key.toUpperCase()+'-compare.png';a.href=URL.createObjectURL(blob);
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      });
    };
    dialog.showModal();
    // Give the status text a chance to appear before drawing either view.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!dialog.open)return;
    const previous=stock.getAttribute('aria-pressed')==='true'?stock:build;
    const quality=E.q;
    const capture=(control,target)=>{
      if(control.getAttribute('aria-pressed')!=='true')control.click();
      E.q=1;E.draw(0);refine(4);
      target.width=E.cv.width;target.height=E.cv.height;
      const ctx=target.getContext('2d');
      if(!ctx||!target.width||!target.height)throw Error('Missing frame');
      ctx.drawImage(E.cv,0,0);
    };
    try{
      fit.stop();
      // End with the original state, without applying either snapshot as a save.
      if(previous===build){capture(stock,left);capture(build,right)}
      else{capture(build,right);capture(stock,left)}
      frame.style.setProperty('--ratio',left.width/left.height);
      status.hidden=true;
      frame.hidden=false;save.disabled=$('.center').disabled=false;
      slider.focus({preventScroll:true});
    }catch(e){
      console.warn('Comparison failed',e);
      status.textContent='Could not capture both views. Close this comparison and try again.';
    }finally{
      E.q=quality;
      if(previous.getAttribute('aria-pressed')!=='true')previous.click();
    }
  };
  return {close(){modal?.close()},sync};
}
