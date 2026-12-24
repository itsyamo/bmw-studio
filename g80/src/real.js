// How surfaces answer light. Every material on the car goes through real(), which adds to three's physical shading:
//   the baked occlusion dims light arriving from the surroundings, reflections included, instead of tinting the colour
//   panels that face the ground see the car's own shadow on it, so sills and lower doors sit down into the scene
//   and, by finish: orange peel and metal flake in paint, moulded grain in plastic, lathe marks in turned metal, tinted glass
import * as T from 'three'
import { drive, SURFACE, BEFORE_ENV, BEFORE_OUTPUT } from './drive.js'

const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true
// shared by every material; the ground bake and the light rig fill these in
export const U = {
  ...drive,
  uShade: { value: white }, uShadeBox: { value: new T.Vector4(0, 0, .1, .1) }, uShadeOn: { value: 0 },
  uCabin: { value: new T.Vector3() },
  uTaskLight: { value: 0 }, uCargo: { value: new T.Vector2() },
  uOpen: { value: 0 }, // how far the hood is up, which lets light into the bay
  uRoom: { value: new T.Vector4() }, // centre and radius of the room the reflections come from, or radius 0 in the open
  uPolar: { value: 1 },
  uGloss: { value: 1 } // how much the key light shows as a highlight of its own. Zero when its source is already in the reflections
}
const wants = new WeakMap()

const VERT = `
vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
vWpos=(modelMatrix*wp_).xyz;`
const HEAD = SURFACE + `
varying vec3 vWpos;
uniform sampler2D uShade;uniform vec4 uShadeBox;uniform float uShadeOn,uGloss,uOpen,uTaskLight,uPeel,uGrain;uniform vec4 uRoom;uniform vec2 uCargo;uniform vec3 uCabin;
// in a room, what a panel reflects depends on where the panel is, not only on which way it faces
vec3 inRoom(vec3 r){if(uRoom.w<=0.)return r;vec3 o=vWpos-uRoom.xyz;float b=dot(o,r),c=dot(o,o)-uRoom.w*uRoom.w;return normalize(o+r*(sqrt(max(0.,b*b-c))-b));}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// value noise and its slope
vec4 noised(vec3 x){vec3 i=floor(x),f=x-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  float a=h13(i),b=h13(i+vec3(1,0,0)),c=h13(i+vec3(0,1,0)),e=h13(i+vec3(1,1,0)),g=h13(i+vec3(0,0,1)),h=h13(i+vec3(1,0,1)),k=h13(i+vec3(0,1,1)),l=h13(i+1.);
  float k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+k,k6=a-b-g+h,k7=-a+b+c-e+g-h-k+l;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
    d*(vec3(k1,k2,k3)+u.yzx*vec3(k4,k5,k6)+u.zxy*vec3(k6,k4,k5)+k7*u.yzx*u.zxy));}
vec3 groundShade(vec2 p,float lod){vec2 q=(p-uShadeBox.xy)*uShadeBox.zw,e=smoothstep(.5,.4,abs(q));return mix(vec3(1.),textureLod(uShade,q+.5,lod).rgb,e.x*e.y*uShadeOn);}
// what a reflection that heads for the ground finds there
vec3 mirrored(vec3 n,vec3 v,float rough){vec3 r=transformDirectionByInverseViewMatrix(reflect(-v,n),viewMatrix);if(r.y>-.004)return vec3(1.);
  float t=min(6.,max(0.,vWpos.y)/-r.y);return mix(vec3(1.),groundShade(vWpos.xz+r.xz*t,clamp(log2(1.+rough*rough*t*160.),0.,6.)),smoothstep(.004,.06,-r.y));}
float corner(float nv,float ao,float rough){return saturate(pow(max(nv+ao,1e-4),exp2(-16.*rough-1.))-1.+ao);}
`
const NORMALS = `
vec3 nWorld=transformDirectionByInverseViewMatrix(normal,viewMatrix);float px=length(fwidth(vWpos));
#ifdef FLAKE
{ // flakes lie nearly flat in the paint. Each one catches the light on its own, and they fade out before they are smaller than a pixel
  float k=uFlake*saturate(1.7-px*1400.);
  if(k>0.){vec3 q=vWpos*2400.;vec3 a=h33(floor(q))-.5,b=h33(floor(q*.47+7.))-.5;normal=normalize(normal+(mat3(viewMatrix)*(a+b*.6))*k);}
  float facing=saturate(dot(nonPerturbedNormal,normalize(vViewPosition)));
  diffuseColor.rgb*=mix(uFlop,vec3(1.),smoothstep(.1,.9,facing));}
#endif
#ifdef BRUSHED
{ // fine parallel scratches along the part
  float f=saturate(1.5-px*900.);vec3 q=vWpos*vec3(2600.,2600.,36.);float s=noised(q).x-.5;
  roughnessFactor=clamp(roughnessFactor+s*.16*f,.05,1.);vec3 g=vec3(noised(q+5.).y,noised(q+5.).z,0.);g-=nWorld*dot(g,nWorld);normal=normalize(normal-(mat3(viewMatrix)*g)*.05*float(BRUSHED)*f);}
#endif
#ifdef SEATING
{ // Punched hides are in the center cushions. Use the actual seat axes
  // and fade before the piping, around the bolsters and at subpixel size.
  vec3 nSeat=abs(nWorld);
  float front=1.-smoothstep(.49,.57,vWpos.z);
  float off=abs(abs(vWpos.x)-mix(.414,.384,front));
  float panel=(1.-smoothstep(.195,.223,off))*(1.-smoothstep(.41,.69,nSeat.x))
    *(1.-smoothstep(.99,1.043,vWpos.y))*smoothstep(.40,.45,vWpos.y);
  vec2 coords=vec2(vWpos.x,nSeat.z>nSeat.y?vWpos.y*.976+vWpos.z*.215:vWpos.z);
  vec2 pt=coords*259.;
  pt.x+=.5*mod(floor(pt.y),2.);
  vec2 dd=fract(pt)-.5;
  float size=length(dd);
  float width=clamp(110.*px,.021,.4);
  float focus=panel*(1.-smoothstep(.0014,.004,px));
  float hole=(1.-smoothstep(.135-width,.135+width,size))*focus;
  diffuseColor.rgb*=1.-hole*.88;
  roughnessFactor*=1.+.12*hole;
  vec3 rim=normalize(vec3(dd.x,dd.y*step(nSeat.y,nSeat.z),dd.y*step(nSeat.z,nSeat.y))+.00001);
  normal=normalize(normal-mat3(viewMatrix)*rim*(hole*.32));
}
#endif
#ifdef GRAIN
{ // moulded plastic: a fine pebbled skin, and slightly uneven sheen
  float f=saturate(1.6-px*1500.);
  if(f>0.){vec3 g=noised(vWpos*1500.).yzw*.7+noised(vWpos*690.+9.).yzw;g-=nWorld*dot(g,nWorld);normal=normalize(normal-(mat3(viewMatrix)*g)*uGrain*f);}
  roughnessFactor=clamp(roughnessFactor+(noised(vWpos*26.).x-.5)*.11,.05,1.);}
#endif`
const COAT = `
#if defined(PEEL)&&defined(USE_CLEARCOAT)
{ // orange peel: sprayed clear coat is never quite flat
  float f=uPeel>0.?saturate(1.5-px*180.):0.;
  if(f>0.){vec3 g=noised(vWpos*230.).yzw*.5+noised(vWpos*88.+3.).yzw;g-=nWorld*dot(g,nWorld);clearcoatNormal=normalize(clearcoatNormal+(mat3(viewMatrix)*g)*uPeel*f);}}
#endif`
// lathe marks run round the axle, so the highlight fans out from the hub
const TURNED = `
#ifdef TURNED
{vec2 q=vWpos.yz-vec2(.338,vWpos.z<0.?-1.515:1.336);vec3 rad=vec3(0.,normalize(q+1e-5));rad-=nWorld*dot(rad,nWorld);
 rad=normalize((viewMatrix*vec4(rad+1e-5,0.)).xyz);material.anisotropyT=rad;material.anisotropyB=normalize(cross(normal,rad));}
#endif`
const AMBIENT = `
{ float ao=1.;
#if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
  ao=clamp(vColor.r,.001,1.);
#endif
  vec3 b=vec3(1.-smoothstep(.77,.90,abs(vWpos.x)),smoothstep(.37,.6,vWpos.y),1.-smoothstep(.52,.715,abs(vWpos.z+1.55)));
  float bay=uOpen*b.x*b.y*b.z;
  ao=mix(ao,pow(ao,.45),bay);
  // Baked occlusion assumes a closed lid. Let the aperture and a lamp
  // below the parcel shelf illuminate the felt when it swings open.
  float boot=0.;
  vec3 pBoot=vWpos+vec3(0.,uCargo.y,0.);
  if(uCargo.x>.001){
    vec3 a=abs(pBoot-vec3(0.,.72,1.696));
    vec3 edge=vec3(1.)-smoothstep(vec3(.55,.219,.44),vec3(.68,.28,.535),a);
    boot=edge.x*edge.y*edge.z*uCargo.x;
    ao=mix(ao,.39+.61*sqrt(ao),boot);
  }
#ifdef GROUNDED
  // wheels and brakes change size, so nothing is baked into them. Shade them by where they sit: up inside the arch and inboard
  float inb=smoothstep(.93,.79,abs(vWpos.x)),up=smoothstep(.30,.64,vWpos.y);ao*=(1.-.62*inb)*(1.-.78*up*max(inb,.22));
#endif
  float nv=saturate(dot(geometryNormal,geometryViewDir));
#ifdef FELT
  // Mixed-length fibers and soft directional nap in the boot and footwells.
  // Object-space sampling keeps it stable through suspension movement.
  vec3 ft=pBoot*775.;
  float fpx=max(length(fwidth(ft)),.1);
  float fleck=h13(floor(ft))-.5;
  float grain=noised(pBoot*197.).x-.5;
  float nap=noised(pBoot*35.).x-.5;
  float marling=1.+.21*nap+.83*grain/(1.+.14*fpx)+1.41*fleck/(1.+.38*fpx);
  material.diffuseColor*=max(.28,marling)*(.99+.74*(1.-nv)*(1.-nv));
  // Indirect light reaches the underside of the lid as it rotates up.
  float liner=smoothstep(1.01,1.2,pBoot.y)*smoothstep(1.83,2.13,pBoot.z)*uCargo.x;
  ao=mix(ao,.41+.59*sqrt(ao),liner);
#endif
  float so=corner(nv,ao,material.roughness);
  reflectedLight.directDiffuse*=mix(1.,ao,.55);reflectedLight.directSpecular*=uGloss*mix(1.,ao,.7);
#ifdef USE_ENVMAP
  vec3 nw=transformDirectionByInverseViewMatrix(geometryNormal,viewMatrix);
  iblIrradiance*=ao*mix(vec3(1.),groundShade(vWpos.xz+nw.xz*(.12+vWpos.y*.6),4.),saturate(.5-.62*nw.y));
  ${BEFORE_ENV}
#ifdef FELT
  iblIrradiance+=vec3(.89,.925,1.)*liner*.87;
#endif
  // A soft inspection strip under the raised hood. Constrain the spill to
  // the opening and integrate its reflection through each material's BRDF.
  float work=bay*uTaskLight;
  if(work>.0001){
    vec3 strip=vec3(clamp(vWpos.x,-.47,.47),1.47,-1.67)-vWpos;
    float d2=dot(strip,strip);
    vec3 L=normalize(strip+vec3(0.,.001,0.));
    vec3 E=vec3(.97,1.,1.05)*(work/(.28+d2));
    iblIrradiance+=E*ao*(.16+.84*max(0.,dot(nw,L)));
    vec3 r=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,geometryNormal),viewMatrix);
    float gloss=pow(max(0.,dot(r,L)),mix(48.,3.,material.roughness));
    radiance+=E*(.075+.85*gloss);
  }
#ifdef CONSOLE_TRIM
  {
    // Side glass and windshield are the dominant apertures at console
    // height. Integrate their lobes on the actual material and let the
    // broad overhead reflection die away beneath the opaque roof.
    vec3 v=transformDirectionByInverseViewMatrix(geometryViewDir,viewMatrix);
    vec3 r=reflect(-v,nw);
    vec3 left=normalize(vec3(-.693,1.11,-.17)-vWpos);
    vec3 right=normalize(vec3(.71,1.075,-.149)-vWpos);
    vec3 screen=normalize(vec3(-.18,1.22,-.841)-vWpos);
    float rough=material.roughness;
    float k=2./max(.048,rough*rough);
    float d0=max(0.,dot(nw,left)),d1=max(0.,dot(nw,right)),d2=max(0.,dot(nw,screen));
    vec3 diffuse=uCabin*(.36+d0*1.18+d1*.83+d2*.58);
    iblIrradiance=iblIrradiance*.73+diffuse*ao;
    float side=pow(max(0.,dot(r,left)),k)*1.32+pow(max(0.,dot(r,right)),k*1.4)*.83;
    float front=pow(max(0.,dot(r,screen)),k*.67);
    // Even a vertical surface reflects the window sills and bright seats.
    // Integrate the long strip along the direction of each metal brushing.
    vec2 horizontal=normalize(r.xz+vec2(.00001));
    float flank=max(0.,1.-abs(nw.y)*1.37);
    float strip=pow(abs(dot(horizontal,vec2(.957,.29))),18.)*flank;
    float skyRim=pow(max(0.,dot(horizontal,vec2(-.633,-.774))),23.)*flank;
    vec3 sheen=uCabin*(.062+1.28*side+.90*front+.41*strip+.48*skyRim);
    sheen+=vec3(.072,.029,.02)*flank*(1.-d2)*uCabin;
    radiance*=.48+.29*(1.-max(0.,r.y));
    radiance+=sheen*(.82+.64*flank);
#ifdef USE_CLEARCOAT
    clearcoatRadiance=clearcoatRadiance*.47+sheen*.66;
#endif
  }
#endif
  if(boot>.001){
    vec3 lamp=vec3(.018,.914,1.691)-pBoot;
    vec3 daylight=vec3(0.,1.24,2.02)-pBoot;
    float falloff=boot/(.13+dot(lamp,lamp));
    float pupil=.115+.885*max(0.,dot(nw,normalize(lamp+vec3(.0001))));
    float aperture=.19+.81*max(0.,dot(nw,normalize(daylight)));
    vec3 beam=vec3(1.,.935,.82)*(2.09*falloff*pupil);
    beam+=vec3(.84,.91,1.)*aperture*boot*2.84;
    iblIrradiance+=beam*(.53+.47*ao);
    radiance+=beam*.15;
  }
  radiance*=so*mirrored(geometryNormal,geometryViewDir,material.roughness);
#ifdef USE_CLEARCOAT
  clearcoatSpecularDirect*=uGloss*mix(1.,ao,.7);
  clearcoatRadiance*=corner(saturate(dot(geometryClearcoatNormal,geometryViewDir)),ao,.25)*mirrored(geometryClearcoatNormal,geometryViewDir,material.clearcoatRoughness);
#endif
#endif
}`
// Glass: the reflection sits on top at full strength, and the tint only dims what is behind it
const GLASSY = `{float f=.04+.96*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);
  gl_FragColor=vec4(outgoingLight*uPolar,1.-uSee*(1.-f));}`

/** o: {peel, flake, grain, turned, grounded, glass}. Amounts for peel and grain, how much light gets through for glass. */
export function real(m, o = {}) {
  if (!m.isMeshStandardMaterial) return m
  wants.set(m, o)
  const d = m.defines = { ...m.defines }, own = {}
  // clear coat always carries the peel code and rough plastic the grain code, so few different shaders have to be prepared
  if (m.clearcoat > 0) d.PEEL = ''
  if (o.grain) d.GRAIN = ''
  if (m.name === 'Gloss' || m.name === 'Satin') d.ROAD_MIRRORS = ''
  own.uPeel = { value: o.peel || 0 }; own.uGrain = { value: o.grain || 0 }
  if (o.consoleTrim) d.CONSOLE_TRIM = ''
  if (o.seating) d.SEATING = ''
  if (o.felt) d.FELT = ''
  if (o.grounded) d.GROUNDED = ''
  if (o.brushed) d.BRUSHED = o.brushed.toFixed(3)
  if (o.turned && m.isMeshPhysicalMaterial) { d.TURNED = ''; m.anisotropy = o.turned }
  if (o.flake) { d.FLAKE = ''; own.uFlop = o.flake.flop; own.uFlake = o.flake.amount }
  if (o.glass) {
    own.uSee = { value: o.glass }
    Object.assign(m, { transparent: true, depthWrite: false, opacity: 1, metalness: 0, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor })
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWpos;').replace('#include <project_vertex>', '#include <project_vertex>' + VERT)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + HEAD + (o.flake ? 'uniform vec3 uFlop;uniform float uFlake;' : '') + (o.glass ? 'uniform float uSee,uPolar;' : ''))
      .replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace('envMapRotation * reflectVec', 'envMapRotation * inRoom( reflectVec )'))
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + NORMALS)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>' + COAT)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + TURNED)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + AMBIENT)
      .replace('#include <opaque_fragment>', BEFORE_OUTPUT + (o.glass ? GLASSY : '#include <opaque_fragment>'))
  }
  const key = 'real' + (o.flake ? 'f' : '') + (o.glass ? 'g' : '')
  m.customProgramCacheKey = () => key
  m.needsUpdate = true
  return m
}
// a copy that keeps the behaviour above; three's own clone() drops it
export function twin(m) { const c = m.clone(); if (wants.has(m)) { const o = wants.get(m), g = o.glass; real(c, o); if (g) c.opacity = m.opacity } return c }
export const known = (m) => wants.has(m)
