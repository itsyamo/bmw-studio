// Vehicle coordinates in metres, X forward, Y up. Both renderers use the same
// road, luminaire spacing, shutter exposure and time. No animated backdrop.
(() => {
  'use strict';
  const base=new URL('.',document.currentScript.src);
  const textures=new Map();
  // 1 on the viaduct, 2 in the tunnel, 3 on the mountain pass.
  // 4 and 5 are the static Alpine and City foregrounds.
  const stage=(set,road)=>road?(road.style==='tunnel'?2:road.style==='alpine'?3:1):({alpine:4,city:5}[set?.id]||0);
  const city=(set,road)=>[3,4].includes(stage(set,road))?'alps.webp':
    ({golden:'evening',garage:'bund',city:'bund'}[set?.id]||'river')+'.webp';
  const place=id=>({daylight:1,alpine:1,golden:2,garage:3,city:3}[id]||0);
  function read(name){
    if(!textures.has(name)){
      const image=new Image();
      image.src=new URL(name,base);
      textures.set(name,image.decode().then(()=>image).catch(()=>null));
    }
    return textures.get(name);
  }
  function prepare(set,road){
    return Promise.all([read('asphalt.jpg'),read(city(set,road))]);
  }
  function lamps(road,set){
    const auto=road?.style==='tunnel'||set?.id==='city'||(road&&set?.id==='garage');
    return (road?.lights==='on'||(road?.lights!=='off'&&auto))?1:0;
  }
  function values(road,set,ready=true,direction=1){
    const s=set||{},v=place(s.id),id=stage(set,road);
    return [
      [id,road?.distance||0,road?road.speed*road.shutter/8640:0,2**(s.exposure||0)],
      [(s.rotation||0)*Math.PI/180,v,s.intensity??1,ready?1:0],
      [road?(road.wet||0)*.01:id===5?.56:0,lamps(road,set),direction,road?.speed||0]
    ];
  }
  // Lazily create GPU resources only when roller is used. A missing panorama
  // leaves a procedural sky and a complete road, including markings.
  function resources(make,release){
    let data={},name='',request=0;
    return {
      get:(set,road)=>{
        if(name!==city(set,road)){
          name=city(set,road);
          const n=++request;
          prepare(set,road).then(([tar,sky])=>{
            if(request!==n)return;
            if(!data.tar&&tar)data.tar=make(tar,true);
            if(data.sky)release(data.sky);
            data.sky=sky?make(sky,false):null;
            data.id=name;
            window.dispatchEvent(new Event('m3-road-ready'));
          });
        }
        return data.id===name?data:{};
      },
      dispose:()=>{request++;name='';for(const obj of Object.values(data))if(obj)release(obj);data={}}
    };
  }

  const common=`
uniform vec4 uRoad,uDrive,uWeather;
uniform sampler2D uVista;
// Integrated rectangular pulse, covering a finite travel distance in one frame.
float rdStrip(float x,float halfWidth,float feather){
  float b=max(.0001,feather);
  return clamp((halfWidth+b-abs(x))/(2.*b),0.,min(1.,halfWidth/b));
}
float rdRepeat(float x,float period){return mod(x+.5*period,period)-.5*period;}
float rdSq(float a){return a*a;}
float rdPool(float x){return .5+.5*cos(x*.523598776);}
float rdFall(float u){return 1./(1.+u*u);}
vec3 rdKey(){
  if(uDrive.y>2.5)return vec3(.38,.51,.76);
  if(uDrive.y>1.5)return vec3(1.12,.74,.52);
  if(uDrive.y>.5)return vec3(1.,1.01,1.05);
  return vec3(.83,.91,1.);
}
vec3 rdLamp(){
  if(uDrive.y>2.5)return vec3(.53,.85,1.);
  if(uDrive.y>1.5)return vec3(1.,.62,.32);
  if(uDrive.y>.5)return vec3(.96,1.,1.);
  return vec3(1.,.83,.63);
}
vec3 rdSky(vec3 r,float lod){
  if(uDrive.w<.5)return mix(vec3(.75,.82,.89),vec3(.1,.21,.45),clamp(1.9*r.y,0.,1.));
  vec2 uv=vec2(atan(r.z,r.x)*.159154943+.5+uDrive.x*.159154943,
               clamp(.75-.63661977*asin(clamp(r.y,-1.,1.)),.005,.986));
  bool mountain=uRoad.x>2.5&&uRoad.x<4.5;
  if(mountain||uRoad.x>4.5){
    // Align the distant horizon with the glancing angle at the edge of
    // the turnout. The opposite front camera in the G80 looks east.
    uv.x+=uWeather.z>0.?.464:-.321;
    float vertical=asin(clamp(r.y,-1.,1.));
    float elev=mountain?(vertical+(uRoad.x>3.5?.157:.113))*2.24:(vertical+.042)*1.22;
    uv.y=clamp(.75-.63661977*elev,.007,mountain?.804:.749);
  }else if(uDrive.y>2.5){
    // Point the long side of the viaduct across the river. The two vehicle
    // renderers use opposite sides for their default chase camera.
    uv.x+=uWeather.z>0.?.322:-.181;
    uv.y=min(uv.y,.746);
  }else uv.x+=uDrive.y>1.5?-.28:.065;
  vec3 e=textureLod(uVista,uv,lod).rgb;
  vec3 c=(exp(e*4.17438727)-1.)*.125;
  if(mountain){
    if(uDrive.y>2.5)return c*vec3(.040,.055,.104);
    if(uDrive.y>1.5)return c*vec3(1.22,.64,.36)+vec3(.26,.078,.02)*exp(-max(0.,r.y)*9.);
    return c*vec3(1.18,1.22,1.24);
  }
  if(uRoad.x>4.5)return min(c*vec3(.365,.453,.61),vec3(3.8));
  if(uDrive.y>2.5)return c*.31;
  if(uDrive.y>1.5)return c*.34;
  if(uDrive.y>.5)return c*vec3(.8,.95,1.08);
  return mix(c,vec3(dot(c,vec3(.24,.68,.08))),.32)*vec3(.56,.68,.83);
}
`;

  const surface=common+`
// Approximate the incident radiance of the nearby long strips at the actual
// reflection point. A wider lobe sees a broader, less intense source.
vec3 rdReflection(vec3 base,vec3 p,vec3 ray,float rough){
  if(uRoad.x<.5)return base;
  float zt=(7.2-p.z*sign(ray.z))/max(abs(ray.z),.0001);
  float yt=(5.38-p.y)/max(ray.y,.0001);
  float gt=p.y/max(-ray.y,.0001);
  float travel=min(min(zt,yt),gt);
  vec3 hit=p+ray*travel;
  float x=hit.x+uRoad.y,b=.036+min(9.,travel)*rough*rough*.59;
  vec3 lit=rdKey();
  if(uRoad.x<1.5||uRoad.x>2.5){
    float level=smoothstep(.75-b,1.12+b,hit.y);
    vec3 sky=rdSky(ray,clamp(1.5+rough*6.,1.,8.));
    float rail=rdStrip(hit.y-.82,.09,b);
    vec3 deck=lit*(.047+.08*smoothstep(.08,.56,hit.y)+rail*.39);
    float night=step(2.5,uDrive.y);
    vec3 image=mix(deck,sky,level)*uRoad.w;
    float blend=uRoad.x>3.5?.27:mix(.45,.61,night);
    return mix(base,image,blend*(1.-.72*rough));
  }
  float band=max(0.,rdPool(x));
  vec3 lamp=rdLamp(),rad;
  if(gt<=min(zt,yt))rad=vec3(.024,.030,.043);
  else if(yt<zt){
    float lateral=abs(abs(hit.z)-3.75);
    float strip=rdStrip(lateral,.135,b)*rdStrip(rdRepeat(x,12.),1.8,b+uRoad.z*.5);
    rad=vec3(.025,.037,.052)+lamp*(14.*strip+1.5*rdFall(3.2*lateral)*band)*uDrive.z;
  }else{
    float bar=rdStrip(hit.y-3.65,.074,b);
    float marks=rdStrip(rdRepeat(x+2.,6.),.095,b+uRoad.z*.5)*rdStrip(hit.y-.62,.055,b);
    rad=vec3(.070,.088,.12)*(.65+band*.60)+vec3(.46,.83,1.)*(bar*3.2)+vec3(7.,1.1,.13)*marks;
  }
  return base*.36+uRoad.w*rad*(1.-.28*rough);
}
// For diffuse surfaces and the opaque coat, occlusion from the roof and
// periodic pools of light remain tied to the same fixtures as the mirrors.
vec3 rdShade(vec3 c,vec3 p,vec3 n){
  if(uRoad.x<.5||uRoad.x>3.5)return c;
  float x=p.x+uRoad.y;
  if(uRoad.x<1.5||uRoad.x>2.5){
    float f=uDrive.y>2.5?1.:0.;
    float a=rdSq(rdPool(x*.5));
    return c*mix(vec3(.99),vec3(.66,.78,.97)+vec3(.52,.47,.44)*a*uDrive.z,f);
  }
  float k=.33+.67*rdSq(rdPool(x));
  float side=abs(n.z),top=max(n.y,0.);
  vec3 base=vec3(.51,.61,.76)+rdLamp()*k*(.44+.45*top+.25*side)*uDrive.z;
  return c*base*mix(1.,1.32,step(2.5,uDrive.y));
}
`;

  const ground=common+`
uniform sampler2D uTar;
float rdHash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));h+=dot(h,h.yzx+31.13);return fract((h.x+h.y)*h.z);}
float rdNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rdHash(i),rdHash(i+vec2(1.,0.)),f.x),mix(rdHash(i+vec2(0.,1.)),rdHash(i+1.),f.x),f.y);}

// Base colour stays under the water. Microtexture breaks up the Fresnel
// reflection and coarse depressions catch longer streaks of light.
float rdWater(vec3 p){
  float wet=uWeather.x;
  if(wet<.001)return 0.;
  vec2 q=p.xz+vec2(uRoad.y,0.);
  float pocket=rdNoise(q*vec2(.42,1.35))*.70+rdNoise(q*vec2(1.6,4.6))*.30;
  return wet*(.29+.71*smoothstep(.65-wet*.43,.89-wet*.39,pocket));
}
vec3 rdCoat(vec3 base,vec3 p,vec3 d,float foot){
  float wet=rdWater(p);
  float x=p.x+uRoad.y;
  vec3 col=base;
  bool tunnel=abs(uRoad.x-2.)<.1;
  float night=max(step(2.5,uDrive.y),tunnel?.78:.0);
  if(wet>.0){
    float grit=textureLod(uTar,vec2(x*.42,p.z*.23),clamp(log2(1.+foot*150.+uRoad.z*8.),0.,7.)).r-.43;
    float grain=rdNoise(vec2(x*.62,p.z*9.))-.5;
    float lift=max(.015,-d.y);
    vec3 r=normalize(vec3(d.x+grain*.035,lift+grit*.115,d.z+grit*.056));
    float edge=.025+.84*pow(1.-clamp(lift,.0,1.),5.);
    float spread=2.1+2.4*(1.-wet)+grit;
    vec3 reflection=vec3(.055,.071,.1);
    if(tunnel){
      float top=5.38/max(.04,r.y),wall=(7.2-sign(r.z)*p.z)/max(.02,abs(r.z));
      vec3 m=p+r*min(top,wall);
      float sx=m.x+uRoad.y;
      if(top<wall){
        float light=rdFall((abs(m.z)-3.75)*1.2)*(.25+.75*rdSq(rdPool(sx)));
        reflection+=rdLamp()*light*(2.65+4.*wet)*uDrive.z;
      }else{
        float stripe=rdFall((m.y-3.64)*2.2);
        float markers=rdFall(rdRepeat(sx+2.,6.)*2.)*rdFall((m.y-.62)*4.);
        reflection+=vec3(.39,.76,1.12)*stripe+vec3(1.4,.21,.03)*markers;
      }
    }else{
      reflection=rdSky(r,spread);
      // Long blue and amber streaks from the far bank at grazing angles.
      if(night>.1){
        vec3 b=normalize(vec3(r.x,.012+grit*.067,r.z));
        vec3 farLights=rdSky(b,1.8+abs(1.2*grain));
        reflection+=farLights*exp(-lift*3.)*.87;
      }
    }
    col=mix(base*(1.-.45*wet),min(reflection,vec3(3.)),clamp(wet*edge*(.86+grain*.33),0.,.69));
  }
  if(uWeather.y>.5){
    // Beam footprints in the moving car frame. Red tail light spill is
    // weaker than the forward pair, especially on a dry surface.
    float z=abs(p.z),xFront=p.x-2.17;
    float h=smoothstep(.05,1.6,xFront)*(1.-smoothstep(10.,33.,xFront));
    float fan=.48+.18*max(.0,xFront);
    float beam=rdFall((z-.71)/fan)*rdFall((xFront-4.2)*.13);
    float s=rdFall((z-.71)*4.8)*rdFall((p.x-2.88)*.91);
    float red=rdFall((z-.67)*3.2)*rdFall((p.x+3.12)*1.17);
    col+=mix(.20,1.,night)*(vec3(.15,.19,.245)*h*beam*(1.+wet*.55)+
        vec3(.65,.76,.94)*s*wet+vec3(.48,.016,.004)*red*(.15+wet));
  }
  return col;
}

vec3 rdFloor(vec3 hit,vec3 d,float foot){
  float x=hit.x+uRoad.y,z=hit.z,k=abs(z),e=foot/max(.07,-d.y);
  float blur=uRoad.z*.5,fx=blur+.005+abs(d.x)*e+foot*.47,fz=.002+foot*.52+abs(d.z)*e*.55;
  vec2 uv=vec2(x,z)*.33333333;
  float lod=clamp(log2(1.+(foot+.17*e)*250.+blur*10.),0.,8.);
  float t=textureLod(uTar,uv,lod).g;
  if(blur>.001){
    vec2 b=vec2(blur*.235,0.);
    t=(t*2.+textureLod(uTar,uv-b,lod).g+textureLod(uTar,uv+b,lod).g)*.25;
  }
  float macro=textureLod(uTar,vec2(x*.054,z*.125)+.37,lod*.69).r;
  float v=rdNoise(vec2(x*.083,z*11.)),grain=(t-.43)*1.52;
  float wheel=abs(abs(rdRepeat(z,3.62))-.79),wear=rdFall(wheel*3.8);
  float mottling=clamp(.99+grain+(macro-.43)*.79+v*.09-.16*wear,.34,1.69);
  float gap=rdRepeat(x+.04*rdNoise(vec2(z*.8,4.)),31.5);
  float seam=rdStrip(gap,.029,fx);
  vec3 tar=vec3(.060,.065,.076)*mottling*(1.-.67*seam);
  tar*=1.-.16*rdStrip(rdRepeat(z+1.53,3.62),.01,fz);
  // Traffic paint is slightly chipped and reflects more at grazing angles.
  float dash=rdStrip(rdRepeat(x+1.5,12.),1.55,fx);
  float side=rdStrip(k-5.45,.075,fz);
  float inner=rdStrip(k-1.81,.063,fz)*dash;
  float doubleLine=rdStrip(z+5.69,.058,fz);
  vec3 paint=mix(vec3(.65,.65,.62),vec3(.82,.53,.112),step(z,-5.15));
  tar=mix(tar,paint,clamp((side+doubleLine+inner)*(.80+.52*grain),0.,1.));
  float button=rdStrip(rdRepeat(x+3.36,12.),.061,fx)*rdStrip(k-1.81,.055,fz);
  tar+=button*vec3(1.6,1.31,.75);
  tar*=1.-.49*smoothstep(5.72,7.1,k);
  float grazing=pow(clamp(1.+d.y,0.,1.),4.);
  if(uRoad.x>2.5){
    float verge=smoothstep(3.44,4.63,k+grain*.19);
    tar=mix(tar,vec3(.138,.112,.071)*mottling,verge);
    float line=rdStrip(k-3.19,.061,fz);
    tar=mix(tar,vec3(.62,.59,.48),line*clamp(.81+grain,0.,1.));
    tar*=1.-.4*smoothstep(4.1,5.04,k);
  }
  vec3 surface=tar;
  if(uRoad.x>1.5&&uRoad.x<2.5){
    float a=rdSq(rdPool(x)),b=rdFall((k-3.78)*.72);
    vec3 lamp=rdLamp()*uDrive.z;
    vec3 c=tar*(vec3(.32,.41,.50)+lamp*(.32+.77*b)*(.33+.71*a));
    float xMirror=x+d.x*5.38/max(.08,-d.y),zMirror=abs(z+d.z*5.38/max(.08,-d.y));
    c+=lamp*grazing*rdFall((zMirror-3.75)*.59)*(.04+.11*rdSq(rdPool(xMirror)))*mottling;
    surface=c;
  }else{
    float night=step(2.5,uDrive.y),pool=rdSq(rdPool(x*.5));
    vec3 light=rdKey()*mix(.90+.10*uDrive.z,.43+.86*pool*uDrive.z,night);
    surface=tar*light+grazing*vec3(.057,.061,.072)*mix(1.,.35,night)*mottling;
  }
  return surface;
}
`;

  const walls=`
vec3 rdTunnel(vec3 p,bool roof,bool corner,float footprint,vec3 d){
  float x=p.x+uRoad.y,y=p.y,z=abs(p.z),fx=footprint+.5*uRoad.z,fy=.003+footprint;
  float pool=rdPool(x),l=abs(z-3.75),seam=rdRepeat(x,3.);
  vec3 lamp=rdLamp()*uDrive.z,c=vec3(0.);
  float dust=textureLod(uTar,vec2(x,roof?z:y)*vec2(.085,.13),clamp(log2(1.+footprint*55.+uRoad.z*7.),0.,8.)).r;
  if(roof){
    float rib=rdStrip(seam,.030,fx);
    float tray=rdStrip(l,.33,fy);
    float lum=rdStrip(rdRepeat(x,12.),1.8,.028+fx);
    float strip=rdStrip(l,.125,fy)*lum;
    c=vec3(.037,.048,.064)*(.76+dust*.60)*(1.-rib*.68);
    c*=1.-.66*tray;
    c+=vec3(.048,.06,.069)*rdStrip(rdRepeat(z,.39),.018,fy);
    c+=lamp*(.13*rdFall(l*1.15)*pool+strip*6.+rdFall(l*7.)*.8*lum);
    c*=1.-.53*rdStrip(z,.095,fy);
  }else if(corner){
    float cable=rdStrip(rdRepeat(z,.31),.071,fy),band=rdStrip(seam,.064,fx);
    c=vec3(.048,.057,.065)*(1.-.55*cable)*(.85+.44*pool);
    c+=band*vec3(.037,.053,.068);
    c+=lamp*rdFall((y-4.2)*2.8)*.06;
  }else{
    float tiles=rdStrip(rdRepeat(y,.281),.007,fy)+rdStrip(rdRepeat(x,.557),.006,fx);
    float change=rdHash(floor(vec2(x/.557,y/.281)+.5));
    c=vec3(.145,.18,.22)*(1.-min(.57,tiles*.51))*(.81+change*.17+dust*.18);
    c*=1.-rdStrip(seam,.018,fx)*.66;
    float lintel=rdStrip(y-3.65,.15,fy),stripe=rdStrip(y-1.22,.12,fy);
    c=mix(c,vec3(.052,.136,.253),stripe);
    c=mix(c,vec3(.036,.046,.053),lintel);
    c*=vec3(.50,.57,.66)+lamp*(.23+.62*pool);
    c*=1.-.49*rdStrip(y-1.42,.016,fy);
    c+=vec3(.56,.84,1.)*(rdStrip(y-3.64,.056,fy)*2.2+.31*rdFall((y-3.64)*5.));
    // Escape doors at a lower frequency than the wall modules.
    float door=rdRepeat(x+3.,72.);
    float frame=rdStrip(door,.83,fx)*rdStrip(y-1.31,1.1,fy);
    c=mix(c,vec3(.057,.076,.081),frame);
    c+=vec3(.045,.29,.16)*rdStrip(door,.72,fx)*rdStrip(y-1.31,1.01,fy);
    c+=vec3(.31,2.,.86)*rdStrip(door,.31,fx)*rdStrip(y-2.79,.117,fy);
    if(y<.88){
      c=vec3(.093,.102,.112)*(.61+dust*.92)*(.59+.49*pool);
      c*=.35+smoothstep(.0,.16,y)*.65;
      c*=1.-.52*rdStrip(y-.69,.013,fy);
      float stud=rdStrip(rdRepeat(x+2.,6.),.095,fx)*rdStrip(y-.62,.064,fy);
      c+=vec3(5.,.54,.069)*stud;
    }
  }
  return c;
}
vec3 rdViaduct(vec3 p,vec3 d,float footprint,vec3 bg){
  float x=p.x+uRoad.y,y=p.y,fx=footprint/max(.055,abs(d.z))+uRoad.z*.5,fy=.002+footprint;
  float night=step(2.5,uDrive.y);
  vec3 key=rdKey()*mix(.91+.09*uDrive.z,.56+.75*rdPool(x*.5),night);
  float rough=textureLod(uTar,vec2(x*.163,y*.43),clamp(log2(1.+footprint*270.+uRoad.z*4.),0.,8.)).r;
  float joint=rdStrip(rdRepeat(x,4.),.016,fx);
  float stain=rdNoise(vec2(x*2.7,y*.36));
  // Concrete plinth and expansion joint, profiled steel crash rail, handrail.
  vec3 plinth=key*(.154+.17*rough+.035*stain)*(1.-.6*joint);
  plinth*=.42+.58*smoothstep(0.,.31,y);
  plinth*=1.-.29*rdStrip(y-.34,.042,fy);
  plinth+=.056*key*rdStrip(y-.443,.015,fy);
  vec3 c=mix(bg,plinth,1.-smoothstep(.46-fy,.46+fy,y));
  float post=rdStrip(rdRepeat(x,2.),.095,fx);
  c=mix(c,vec3(.073,.082,.089)*key,post*rdStrip(y-.76,.35,fy));
  float band=rdStrip(y-.769,.166,fy);
  float corr=cos(37.*(y-.73));
  vec3 rail=key*(.24+.14*corr+.027*rough);
  rail+=key*(rdStrip(y-.897,.010,fy)+rdStrip(y-.738,.009,fy))*.36;
  rail*=1.-.52*rdStrip(y-.615,.031,fy);
  rail*=1.-.28*rdStrip(rdRepeat(x,4.),.035,fx);
  c=mix(c,rail,band);
  float top=rdStrip(y-1.095,.033,fy);
  c=mix(c,key*(.11+.49*smoothstep(1.068,1.13,y)),top);
  float marker=rdStrip(rdRepeat(x-2.,8.),.071,fx)*rdStrip(y-.825,.074,fy);
  c+=marker*(1.+night*3.)*(p.z>0.?vec3(1.6,.78,.18):vec3(2.1,.26,.045));
  float pole=rdStrip(rdRepeat(x,24.),.089,fx);
  c=mix(c,key*(.091+.10*rough),pole*rdStrip(y-4.17,3.06,fy));
  float fixture=rdStrip(rdRepeat(x,24.),.47,fx);
  c=mix(c,key*.11,fixture*rdStrip(y-7.21,.105,fy));
  c+=vec3(1.,.79,.57)*night*fixture*rdStrip(y-7.124,.048,fy)*4.;
  return c;
}

// A finite parking apron gives the tyres a ground plane without stretching
// pedestrians or distant mountains under the camera. Its edge is cylindrical
// so orbiting the car never reveals the join in the equirectangular plate.
vec3 rdTurnout(vec3 eye,vec3 d,float pixel){
  bool city=uRoad.x>4.5;
  float radius=city?14.8:15.5;
  float h=max(.00001,dot(d.xz,d.xz)),b=dot(eye.xz,d.xz);
  float wall=(-b+sqrt(max(0.,b*b+h*(radius*radius-dot(eye.xz,eye.xz)))))/h;
  float floorD=d.y<-.0001?eye.y/-d.y:1e5;
  if(wall<=.0)wall=1e5;
  vec3 p=eye+d*min(floorD,wall);
  float foot=max(.0005,min(1.,min(wall,floorD)*pixel));
  vec3 key=city?vec3(.56,.65,.92):vec3(.99,1.,1.025);
  vec3 c=vec3(0.);
  if(floorD<wall&&floorD<600.){
    float radiusAt=length(p.xz);
    float lod=clamp(log2(1.+foot*260./max(.14,-d.y)),0.,8.);
    float pebble=textureLod(uTar,p.xz*.31,lod).g;
    float broad=textureLod(uTar,p.xz*.073+.28,lod*.42).r;
    float cracks=rdNoise(p.xz*vec2(.8,1.7));
    float value=clamp(1.+(pebble-.43)*1.22+(broad-.43)*.97+.12*(cracks-.5),.36,1.64);
    float wear=1.-.51*smoothstep(radius-.76,radius,radiusAt);
    vec3 tar=key*(city?.056:.092)*wear*value*(.75+.25*uDrive.z);
    if(city){
      vec2 tile=abs(fract((p.xz+vec2(1.31,.37))*vec2(.50,.8))-.5);
      float join=rdStrip(min(tile.x,tile.y),.002,.0005+foot/max(.18,-d.y));
      tar*=1.-.41*join;
      tar+=vec3(.039,.027,.011)*rdFall((radiusAt-radius)*.86);
    }else{
      float outer=smoothstep(radius-2.6,radius-.35,radiusAt+cracks*.4);
      tar=mix(tar,vec3(.13,.115,.09)*value,outer*.63);
    }
    c=rdCoat(tar,p,d,foot);
  }else{
    c=rdSky(normalize(d),city?1.12:.78);
    if(p.y<=1.33&&wall<=600.){
      // Separate post, parapet and rail intersections along the near edge.
      float s=atan(p.z,p.x)*radius;
      float width=.002+foot*.7;
      float shade=textureLod(uTar,vec2(s*.237,p.y*.5),2.).g;
      float curb=city?.46:.21;
      vec3 stone=key*(.053+shade*.135)*(.49+.51*smoothstep(.0,.17,p.y));
      stone*=1.-.48*rdStrip(rdRepeat(s,city?3.1:2.7),.016,width);
      stone+=key*rdStrip(p.y-curb+.026,.019,width)*.12;
      c=mix(c,stone,1.-smoothstep(curb-width,curb+width,p.y));
      if(city){
        float post=rdStrip(rdRepeat(s,3.1),.031,width);
        c=mix(c,key*.037,post*rdStrip(p.y-.74,.335,width));
        c=mix(c,key*.096,rdStrip(p.y-1.07,.035,width));
        c+=vec3(1.05,.63,.31)*rdStrip(p.y-.404,.014,width);
        c+=vec3(.14,.069,.029)*rdFall((p.y-.404)*19.);
      }else{
        float post=rdStrip(rdRepeat(s,3.64),.063,width);
        float frost=rdStrip(p.y-.67,.124,width);
        c=mix(c,vec3(.104,.105,.104)*(.78+.48*shade),post*rdStrip(p.y-.43,.27,width));
        c=mix(c,vec3(.28,.30,.315)*(.85+.37*cos((p.y-.65)*46.)),frost);
        c+=vec3(.87,.33,.04)*rdStrip(rdRepeat(s,7.28),.085,width)*rdStrip(p.y-.676,.055,width);
      }
    }
  }
  return c*uRoad.w;
}

vec3 rdPass(vec3 p,vec3 d,float foot){
  float x=p.x+uRoad.y,y=p.y,fx=foot/max(.075,abs(d.z))+uRoad.z*.45,fy=.003+foot;
  float night=step(2.5,uDrive.y);
  vec3 color=rdSky(normalize(d+vec3(.03*sin(uRoad.y*.002),.022,0.)),.94+.41*uRoad.z);
  vec3 fill=rdKey()*mix(.87+.13*uDrive.z,.28+.29*rdPool(x*.5),night);
  if(y>1.3)return color;
  float grit=textureLod(uTar,vec2(x*.123,y*.51),clamp(log2(1.+fx*37.),0.,7.)).g;
  // Broken mountain verge, galvanized barriers and black/white marker posts.
  float grass=rdNoise(vec2(x*1.8,1.))*.039+rdNoise(vec2(x*.25,2.))*.15;
  vec3 verge=fill*vec3(.159,.171,.07)*(.59+grit+.11*rdNoise(vec2(x,1.)));
  color=mix(color,verge,1.-smoothstep(grass-.021,grass+.021+fy,y));
  float post=rdStrip(rdRepeat(x,3.8),.086,fx)*rdStrip(y-.36,.32,fy);
  color=mix(color,fill*vec3(.09,.087,.076),post);
  float guard=rdStrip(y-.62,.162,fy);
  vec3 steel=fill*(.192+.141*cos(42.*(y-.63))+.092*grit);
  steel*=1.-.45*rdStrip(rdRepeat(x,3.8),.022,fx);
  steel+=fill*(rdStrip(y-.763,.010,fy)+rdStrip(y-.579,.011,fy))*.45;
  color=mix(color,steel,guard);
  float mark=rdStrip(rdRepeat(x+1.9,15.2),.086,fx);
  color=mix(color,mix(fill*.73,fill*.039,rdStrip(y-.917,.117,fy)),mark*rdStrip(y-.58,.55,fy));
  color+=mark*vec3(1.13,.85,.38)*rdStrip(y-.93,.035,fy)*(1.+night*2.);
  return color;
}

// Intersect the camera ray with the pavement and four tunnel planes. The
// near wall is cut away when a long side lens moves outside the carriageway.
vec3 rdScene(vec3 eye,vec3 d,float pixel){
  vec3 result=vec3(0.);
  if(uRoad.x>3.5){
    result=rdTurnout(eye,d,pixel);
  }else{
    bool mountain=uRoad.x>2.5;
    bool tunnel=uRoad.x>1.5&&!mountain;
    float side=sign(d.z);
    float tFloor=d.y<-.0001?eye.y/-d.y:1e5;
    float tWall=((mountain?5.1:7.2)-side*eye.z)/max(abs(d.z),.00001);
    float tRoof=(5.38-eye.y)/max(d.y,.00001);
    float tCorner=(11.26-side*eye.z-eye.y)/max(side*d.z+d.y,.00001);
    if(tWall<=0.)tWall=1e5;
    if(tRoof<=0.||d.y<=0.||!tunnel)tRoof=1e5;
    if(tCorner<=0.||side*d.z+d.y<=0.||!tunnel)tCorner=1e5;
    float t=min(min(tFloor,tRoof),min(tWall,tCorner));
    vec3 p=eye+d*t;
    float foot=max(.0005,min(1.,t*pixel));
    float night=step(2.5,uDrive.y);
    vec3 fog=tunnel?vec3(.072,.092,.122):mix(rdKey()*.67,vec3(.024,.033,.068),night);
    // The infinite sky lies behind the barrier. Fading the entire wall into
    // fog painted a bright column at the highway vanishing point, even well
    // above the horizon. Fade distant steel and concrete into the same sky.
    vec3 ray=normalize(d+(mountain?vec3(.03*sin(uRoad.y*.002),.022,0.):vec3(.042*sin(uRoad.y*.0015),.021,0.)));
    if(!tunnel&&d.y>-.018){
      float haze=smoothstep(-.018,.039,d.y);
      fog=mix(fog,rdSky(ray,mountain?.94+.41*uRoad.z:.62+uRoad.z*.55),haze);
    }
    vec3 c=fog;
    if(t<600.){
      if(t==tFloor)c=rdCoat(rdFloor(p,d,foot),p,d,foot);
      else if(mountain)c=rdPass(p,d,foot);
      else if(tunnel)c=rdTunnel(p,t==tRoof,t==tCorner,foot,d);
      else {
        vec3 bg=rdSky(ray,.62+uRoad.z*.55);
        c=rdViaduct(p,d,foot,bg);
      }
      float fade=1.-exp(-max(0.,t-10.)*(tunnel?.013:.005));
      c=mix(c,fog,fade);
    }
    result=c*uRoad.w;
  }
  return result;
}
`;
  // Project a true circle in the plane of each outward rim. The inverse
  // homography maps each sample back to wheel coordinates, so the blur
  // follows perspective even on close tracking shots. Fixed caliper meshes
  // remain on the upright. Very oblique faces are occluded by the fender.
  function discs(road,eye,vp){
    const travel=road?road.speed*road.shutter/8640:0;
    if(travel<.0004||!road.hubs?.length)return null;
    return road.hubs.filter(h=>h[2]*eye[2]>0).map(([x,y,z])=>{
      const h=[];
      for(const k of [0,1,3])h.push(vp[k]*x+vp[k+4]*y+vp[k+8]*z+vp[k+12]);
      const cos=Math.abs(eye[2]-z)/Math.hypot(eye[0]-x,eye[1]-y,eye[2]-z);
      const blend=Math.min(1,Math.max(0,(cos-.17)*3.1))*(Math.abs(eye[2])>Math.abs(z)?1:0);
      return {H:[vp[0]*y,vp[1]*y,vp[3]*y,vp[4]*y,vp[5]*y,vp[7]*y,...h],angle:travel/y,blend};
    });
  }
  const radial=`
uniform mat3 uRim0,uRim1;
uniform vec4 uSpin;
vec3 rdSweep(sampler2D plate,vec2 st,vec3 orig,mat3 H,float sweep,float weight){
  if(weight<.001||H[2].z<.11)return orig;
  vec3 p=inverse(H)*vec3(st*2.-1.,1.);
  if(p.z<.001)return orig;
  vec2 uv=p.xy/p.z;
  float radius=length(uv);
  weight*=1.-smoothstep(.685,.845,radius);
  if(weight<.001)return orig;
  float stride=sweep/18.,theta=-sweep*.5+stride*.5;
  vec2 q=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*uv;
  mat2 advance=mat2(cos(stride),sin(stride),-sin(stride),cos(stride));
  vec3 color=vec3(0.);
  for(int i=0;i<18;i++){
    vec3 pos=H*vec3(q,1.);
    vec2 hit=clamp(.5+.5*pos.xy/pos.z,vec2(.0001),vec2(.9999));
    vec3 tap=textureLod(plate,hit,0.).rgb;
    color+=tap*tap;
    q=advance*q;
  }
  return mix(orig,sqrt(color/18.),weight*.98);
}
vec3 rdWheels(sampler2D plate,vec2 st,vec3 c){
  if(uSpin.z>0.)c=rdSweep(plate,st,c,uRim0,uSpin.x,uSpin.z);
  if(uSpin.w>0.)c=rdSweep(plate,st,c,uRim1,uSpin.y,uSpin.w);
  return c;
}
`;
  // Empty Warehouse 01. The height of the wall bases in the panorama gives
// an approximate distance to the rolling doors, office and distant bay.
// Solve against upright walls so the verticals stay straight during orbits.
const warehouse=`
float whWall(vec3 eye,vec3 d,vec2 turn){
  vec2 v=d.xz, e=eye.xz;
  float a=max(1e-5,dot(v,v)),b=dot(e,v),k=dot(e,e),t=0.,r=11.;
  for(int i=0;i<3;i++){
    t=(-b+sqrt(max(.01,b*b+a*(r*r-k))))/a;
    vec2 p=e+v*t, n=mat2(turn.x,turn.y,-turn.y,turn.x)*normalize(p+vec2(.00001));
    float farBay=smoothstep(.0,.86,dot(n,vec2(.42,.9075)));
    float office=smoothstep(.59,.90,dot(n,vec2(.775,-.632)));
    float post=smoothstep(.89,.989,dot(n,vec2(-.93,.367)));
    r=11.+farBay*9.-3.35*office-2.55*post;
  }
  return max(.1,min(t,d.y>.001?4.45/d.y:1e5));
}
`;
// Use the very same pavement, lane phase, camera exposure and lamps for
// the three rearward views. Calibrate mirror tilt for each seated driver.
// A convex side mirror broadens the field without re-rendering the car.
const mirror=ground.slice(common.length)+walls+`
vec3 rdMirrorView(vec3 eye,vec3 p,int chassis){
  bool center=abs(p.z)<.45;
  float hand=center?0.:sign(p.z);
  vec3 origin,driver;
  if(chassis==46){
    origin=center?vec3(.146,1.193,0.):vec3(.426,.976,hand*.90);
    driver=vec3(-.37,1.109,-.355);
  }else if(chassis==80){
    origin=center?vec3(.270,1.195,0.):vec3(.351,.989,hand*.94);
    driver=vec3(-.293,1.073,-.355);
  }else{
    origin=center?vec3(.258,1.210,-.016):vec3(.373,1.018,hand*.944);
    driver=vec3(-.218,1.12,-.369);
  }
  vec3 bias=normalize(vec3(-1.,center?-.007:-.037,hand*.131));
  vec3 m=normalize(normalize(driver-origin)+bias);
  vec3 dp=p-origin;
  if(!center)m=normalize(m+dp*(hand>.1?.94:.47));
  vec3 d=normalize(reflect(normalize(p-eye),m));
  float pixel=clamp(1.54/max(1.,length(driver-origin))*.00196,.0013,.0051);
  vec3 lit=rdScene(p,d,pixel);
  // Blue-green anti-glare tint and a bevel inside the black surround.
  vec2 span=vec2(length(dp.xz),abs(dp.y))/(center?vec2(.125,.046):vec2(.102,.064));
  float edge=mix(1.,.57,smoothstep(.80,1.19,length(span)));
  vec3 glass=lit*vec3(.69,.79,.82)*edge;
  return glass+.0038*rdKey();
}
`;
window.M3Road={prepare,lamps,stage,values,resources,surface,mirror,ground:ground+walls+warehouse,radial,discs};
})();
