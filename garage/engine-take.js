// An orthographic camera for the exact S54 state on the stand. Angles use
// the same convention as vehicle.js. Positions are in the stand's world axes.
const TAU=2*Math.PI;
const ease=t=>t*t*(3-2*t);
const palettes={
  ink:['#474f59','#21262c','#0b0e12'],
  paper:['#ffffff','#e6ebef','#bfc6d0'],
  midnight:['#263e57','#121e2c','#070c15'],
};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function engineCamera(entry){
  const stand=entry.win.stand,w=stand.workshop,c=w.camera;
  const {orbit,renderer,canvas}=w;
  let film,origin,size,target,panorama,angle,section,zoom=1;
  const p=c.position.clone();
  let background;
  const motion=[['sweep','Workshop arc'],['engineOrbit','Full orbit'],['still','Lock camera'],['push','Push in'],['lift','Overhead reveal']];
  const stills=[['still','Current view'],['front','Timing end'],['exhaust','Exhaust'],['intake','Intake'],['top','From above']];
  const scans=[['cutRun','Six cylinders'],['boreScan','Bore scan'],['deckScan','Deck scan']];
  const shots=type=>type==='photo'?stills:film.canScan?[...motion,...scans]:motion;
  function paint(ctx,colors,width,height){
    if(!colors){ctx.clearRect(0,0,width,height);return}
    ctx.save();ctx.scale(width,height);
    const g=ctx.createRadialGradient(.49,.33,0,.49,.33,.802);
    g.addColorStop(0,colors[0]);g.addColorStop(.64,colors[1]);g.addColorStop(1,colors[2]);
    ctx.fillStyle=g;ctx.fillRect(0,0,1,1);ctx.restore();
  }
  function backdrop(s){
    const colors=palettes[s.paper];
    if(background!==s.paper){
      const host=canvas.parentElement;
      host.style.background=colors
        ?'radial-gradient(ellipse 80.2% 80.2% at 49% 33%,'+colors[0]+','+colors[1]+' 64%,'+colors[2]+')'
        :'repeating-conic-gradient(#d3d6da 0 25%,#eff1f3 25% 50%) 0 0 / 20px 20px';
      background=s.paper;
    }
    return colors;
  }
  return {
    shots,
    get initial(){return {in:false}},
    get current(){return {dist:1,fov:2*Math.atan(zoom*.5),in:false}},
    get views(){return {}},
    get choices(){return film.choices},
    get defaultMotion(){return film.defaultMotion},
    get canvas(){return canvas},
    start(){
      film=stand.filmSession();
      const v=film.saved.position.clone().sub(film.saved.target).normalize();
      angle={yaw:Math.atan2(v.z,v.x),pitch:Math.asin(clamp(v.y,-1,1))};
      const b=w.bounds(w.passages?.parts??w.order);
      section=w.section?w.sectionPlane.normal.clone().negate():null;
      if(section){
        // Only the half that survives the clipping plane belongs in frame.
        for(const axis of ['x','y','z'])if(Math.abs(section[axis])>.999){
          const k=section[axis]>0?'max':'min';
          b[k][axis]=clamp(w.sectionPlane.constant/section[axis],b.min[axis],b.max[axis]);
        }
      }
      target=b.getCenter(p.clone());
      size=b.getSize(p.clone());
      if(size.length()<.001){size.set(1,1,1);target.set(0,0,0)}
      origin=film.saved.target.clone();
      panorama=Math.hypot(size.x,size.z);
    },
    end(){
      canvas.parentElement.style.removeProperty('background');
      w.cutout=false;film?.finish();film=null;
    },
    draw(id,t,s,m,detail){
      const {clientWidth:width,clientHeight:height}=canvas;
      if(width<2||height<2)return canvas;
      const aspect=width/height;
      const pixel=detail?Math.min(1.4,Math.sqrt(4100000/(width*height))):Math.min(1,Math.sqrt(980000/(width*height)));
      if(Math.abs(renderer.getPixelRatio()-pixel)>.001)renderer.setPixelRatio(pixel);
      if(width!==w.width||height!==w.height)w.resize();
      const u=ease(t);
      const colors=backdrop(s);w.cutout=!colors;
      const locked=id==='still'||id==='push';
      film.move(s.type==='photo'?'hold':s.action,t);
      let yaw=angle.yaw,pitch=angle.pitch;
      const held=film.saved.orthoH/film.saved.zoom;
      let span=held*Math.max(1,Math.min(1.46,film.saved.width/film.saved.height)/aspect);
      let centre=locked?origin:target;
      const scan=film.canScan&&scans.some(([key])=>key===id);
      if(!scan)film.expose(null);
      if(scan){
        centre=target.clone();
        if(id==='cutRun'){
          film.expose('y',0);
          // Track the six nominal bore axes. The focus travels from the
          // timing end through the connecting rods to the flywheel end.
          const reach=clamp((aspect-.66)*.106,0,.19);
          centre.set(reach+(.455-2*reach)*u,.139+.012*Math.cos(t*TAU),0);
          yaw=Math.PI/2+.36*(.5-u);
          pitch=.036+.042*Math.sin(TAU*t);
          span=Math.max(.526,.309/aspect);
        }else if(id==='boreScan'){
          const mm=-18+491*u;
          film.expose('x',mm);
          centre.set(mm*.001,.132,0);
          yaw=Math.PI-.104+.204*u;pitch=.036;
          span=Math.max(.603,.458/aspect);
        }else{
          const mm=417-458*u;
          film.expose('z',mm,-1);
          centre.set(.2275,mm*.001,0);
          yaw=Math.PI/2;pitch=1.372+.134*Math.sin(t*Math.PI);
          span=Math.max(.456,.78/aspect);
        }
      }else if(!locked){
        if(id==='engineOrbit'){yaw=2.23+TAU*t;pitch=.33+.12*Math.sin(TAU*t)}
        if(id==='sweep'){yaw=2.98-u*1.54;pitch=.16+.38*u}
        if(id==='lift'){yaw=2.58-.6*u;pitch=.11+1.4*u}
        if(id==='front'){yaw=Math.PI;pitch=0}
        if(id==='intake'){yaw=Math.PI/2;pitch=0}
        if(id==='exhaust'){yaw=-Math.PI/2;pitch=0}
        if(id==='top'){yaw=Math.PI/2;pitch=Math.PI/2}
        // A constant envelope through the orbit avoids a breathing lens.
        if(id==='engineOrbit')span=Math.max(panorama/aspect,size.y+.25*panorama)*1.04;
        else if(id==='sweep'&&section){
          const overhead=Math.abs(section.y)>.999;
          yaw=overhead?Math.PI/2:Math.atan2(section.z,section.x);
          yaw+=.76*(.5-u);
          pitch=overhead?section.y*(1.31+.18*Math.sin(t*Math.PI)):.045+.108*u;
          span=overhead?Math.max(size.z+.32*size.x,panorama/aspect)*1.07:
            Math.max(panorama/aspect,size.y+.083*panorama)*1.07;
        }
        else if(id==='sweep')span=Math.max(panorama/aspect,size.y+.28*panorama)*.99;
        else if(id==='lift')span=Math.max(panorama/aspect,Math.max(size.x,size.z)*.95,size.y+.25*panorama)*1.05;
        else if(id==='top')span=Math.max(size.z,size.x/aspect)*1.14;
        else span=Math.max(size.y,(id==='front'?size.z:size.x)/aspect)*1.14;
      }else if(id==='push')span*=1.08-.38*u;
      yaw+=m.yaw;
      pitch=clamp(pitch+m.pitch,-1.57079,1.57079);
      const home=centre.clone();
      home.x+=Math.sin(yaw)*m.right;
      home.y+=m.up;
      home.z-=Math.cos(yaw)*m.right;
      p.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch));
      c.up.set(0,1,0);
      if(Math.abs(pitch)>1.5707)c.up.set(0,0,-Math.sign(pitch));
      c.position.copy(home).addScaledVector(p,6);
      c.lookAt(home);orbit.target.copy(home);c.updateMatrixWorld(true);
      w.orthoH=zoom=span*m.dolly*100/s.enlarge;
      c.zoom=1;w.projection();w.draw();
      this.colors=colors;
      return canvas;
    },
    background({ctx,width,height}){paint(ctx,this.colors,width,height)}
  };
}
