// From light levels to a picture. The scene is drawn in high dynamic range, given contact shading, a little lens glow and one
// exposure curve for car and surroundings alike. While nothing moves, more pictures are taken with the camera, the lens and the light
// shifted by a hair and averaged, which smooths edges, softens shadows and gives a real depth of field. Then drawing stops.
import * as T from 'three'
import { SPIN } from './drive.js'

const VERT = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
const pass = (uniforms, fragmentShader, more = {}) => { const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, ...more })); q.frustumCulled = false; s.add(q); return s }
const v = (value) => ({ value })

export class Frame {
  constructor(r, small) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) })
    this.sum = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })
    this.glow = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
    this.n = 0; this.full = small ? 14 : 28
    this.u = { color: v(this.hdr.texture), depth: v(this.hdr.depthTexture), glow: v(this.glow.texture), pixel: v(new T.Vector2()), invP: v(new T.Matrix4()), focal: v(1), exposure: v(1), seed: v(0), bloom: v(.035), contact: v(1.15) }
    this.bright = pass({ color: this.u.color, exposure: this.u.exposure }, `varying vec2 st;uniform sampler2D color;uniform float exposure;
      void main(){vec3 c=texture2D(color,st).rgb;if(!(c.r+c.g+c.b<1e6))c=vec3(0.);c*=exposure;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.9,2.6,m)*min(1.,9./max(m,.01)),1.);}`)
    this.develop = pass(this.u, DEVELOP, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true })
    this.p = { uSpin:v(new T.Vector4()), uRim0:v(new T.Matrix3()), uRim1:v(new T.Matrix3()), sum: v(this.sum.texture), k: v(1), seed: v(0) }
    this.print = pass(this.p, `varying vec2 st;uniform sampler2D sum;uniform float k;
      ${SPIN}
      float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=rdWheels(sum,st,texture2D(sum,st).rgb)*k;c=mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));
      float g=hash(gl_FragCoord.xy)+hash(gl_FragCoord.xy+71.3)-1.;gl_FragColor=vec4(c+g*.0072,1.);}`)
  }
  size(w, h) { if (this.hdr.width === w && this.hdr.height === h) return; this.hdr.setSize(w, h); this.sum.setSize(w, h); this.glow.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)) }
  reset() { this.n = 0 }
  // one more picture into the average, then show it
  take(scene, camera, exposure) {
    const { r, u } = this, { width: w, height: h } = r.domElement, keep = [r.toneMapping, r.autoClear, r.getClearAlpha()]
    this.size(w, h); r.toneMapping = T.NoToneMapping; r.setClearAlpha(1)
    u.pixel.value.set(1 / w, 1 / h); u.invP.value.copy(camera.projectionMatrixInverse); u.focal.value = camera.projectionMatrix.elements[5] * h * .5; u.exposure.value = exposure; u.seed.value = this.n
    r.setRenderTarget(this.hdr); r.render(scene, camera)
    r.setRenderTarget(this.glow); r.render(this.bright, this.cam)
    r.setRenderTarget(this.sum); if (!this.n) { r.setClearAlpha(0); r.clear() }
    r.autoClear = false; r.render(this.develop, this.cam); this.n++; r.autoClear = true
    this.p.k.value = 1 / this.n; r.setRenderTarget(null); r.render(this.print, this.cam)
    ;[r.toneMapping, r.autoClear] = keep; r.setClearAlpha(keep[2])
  }
}
const DEVELOP = `
varying vec2 st;uniform sampler2D color,depth,glow;uniform mat4 invP;uniform vec2 pixel;uniform float focal,exposure,seed,bloom,contact;
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 at(vec2 q){float d=texture2D(depth,q).x;vec4 p=invP*vec4(q*2.-1.,2.*d-1.,1.);return p.xyz/p.w;}
vec3 slope(vec3 a,vec3 p,vec3 b){return abs(p.z-a.z)<abs(p.z-b.z)?p-a:b-p;}
// short-range occlusion in view space, so hinges, brakes and ducts shade what is next to them even as they move. From G80 Studio
float ambient(vec3 p){
  vec3 dx=slope(at(st-vec2(pixel.x,0.)),p,at(st+vec2(pixel.x,0.))),dy=slope(at(st-vec2(0.,pixel.y)),p,at(st+vec2(0.,pixel.y)));
  vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1e-10));
  float a=6.283185*hash(gl_FragCoord.xy+5.588238*seed);vec2 dir=vec2(cos(a),sin(a));
  float rad=clamp(.148*focal/max(.16,-p.z),6.,100.),sum=0.,j=hash(gl_FragCoord.yx+3.7*seed+11.);
  for(int i=0;i<18;i++){
    float t=(float(i)+j)/18.;vec3 d=at(st+dir*pixel*(1.6+rad*t*t))-p;float l=length(d);
    sum+=max(0.,(dot(d,n)-.00024)/max(.0001,l)-.09)*(1.-smoothstep(.023,.158,l));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;}
  return exp(-contact*sum/6.);}
vec3 soft(vec2 q,float l){vec2 e=pixel*2.*exp2(l)*.75;return (textureLod(glow,q+e*vec2(1.,.4),l).rgb+textureLod(glow,q+e*vec2(-.4,1.),l).rgb+textureLod(glow,q+e*vec2(-1.,-.4),l).rgb+textureLod(glow,q+e*vec2(.4,-1.),l).rgb)*.25;}
// filmic curve (Hill's fit of the ACES film look), eased off a little so strong paint colours stay themselves
vec3 film(vec3 c){
  const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  c=a*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
void main(){
  vec3 c=texture2D(color,st).rgb,p=at(st);
  // one broken pixel must not spread
  if(!(c.r+c.g+c.b<1e6))c=vec3(0.);c=clamp(c,0.,80.);
  if(p.z>-95.){float o=ambient(p),l=dot(c,vec3(.3,.6,.1))*exposure;c*=mix(o,1.,.55*smoothstep(.8,3.,l));}
  c*=exposure;
  c+=bloom*(soft(st,1.)+soft(st,2.3)*.9+soft(st,3.6)*.8+soft(st,5.)*.6);
  vec2 q=st-.5;c*=1.-.42*dot(q,q)*1.1;
  // film alone bleaches strong colours as they get brighter; keep some of the hue
  vec3 a=film(c);float l=dot(c,vec3(.2126,.7152,.0722));vec3 b=c*(film(vec3(l)).g/max(l,1e-4));
  gl_FragColor=vec4(mix(a,clamp(b,0.,1.),.34),1.);
}`
