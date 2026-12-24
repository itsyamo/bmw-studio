// What stands behind and under the car, all in real light levels so it is exposed together with the car.
// Outdoors the photograph is wrapped onto the ground around the point it was taken from, and the car's shadow is taken out of it.
// Studio is a painted sweep: floor, a soft curve and the wall behind, lit by one pool of light.
import * as T from 'three'
import { EQUI } from './light.js'
import { drive, BACKDROP, PAVEMENT } from './drive.js'

export class Ground {
  constructor(small) {
    this.small = small
    this.reflection = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) })
    this.mirror = new T.PerspectiveCamera(); this.fresh = false
    const v = (value) => ({ value })
    this.u = {
      ...drive,
      inverseVP: v(new T.Matrix4()), eye: v(new T.Vector3()), kind: v(0), sky: v(null), skySize: v(new T.Vector2(2048, 1024)), turn: v(0), tripod: v(new T.Vector4(0, 1.58, 0, 40)), haze: v(0),
      envE: v(new T.Vector3(1, 1, 1)), sunE: v(new T.Vector3()), under: v(new T.Vector3()), soft: v(null), hard: v(null), softBox: v(new T.Vector4()), hardBox: v(new T.Vector4()), shaded: v(1),
      mirrorTex: v(this.reflection.texture), mirrorDepth: v(this.reflection.depthTexture), mirrorVP: v(new T.Matrix4()), mirrorInv: v(new T.Matrix4()), polish: v(0), rough: v(.2), seed: v(new T.Vector2()), refined: v(0), pixel: v(.001), angle: v(.4)
    }
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: SHADER }))
    this.quad.frustumCulled = false; this.quad.renderOrder = -1000; this.quad.raycast = () => {}
  }
  light(rig, set) {
    const u = this.u, m = rig.mode
    u.kind.value = m.kind; u.sky.value = rig.wide.texture; u.skySize.value.set(rig.wide.width, rig.wide.height); u.turn.value = rig.around(); u.haze.value = m.haze
    if (m.tripod) u.tripod.value.set(...m.tripod)
    u.envE.value.copy(rig.E); u.sunE.value.copy(rig.strength).multiplyScalar(Math.max(0, rig.dir.y)); u.under.value.copy(rig.under); u.shaded.value = set.shadows ? 1 : 0
    u.polish.value = m.mirror; u.rough.value = m.rough || .2
  }
  shade(s) { const u = this.u; u.soft.value = s.soft[s.on].texture; u.hard.value = s.hard[s.on].texture; u.softBox.value.copy(s.u.box.value); u.hardBox.value.copy(s.hardBox[s.on]) }
  // the car upside down, as seen from under the floor
  reflect(r, scene, camera, target, w, h) {
    if (!this.u.polish.value) return
    const m = this.mirror, k = this.small ? .5 : .6, t = this.reflection; w = Math.max(4, Math.round(w * k)); h = Math.max(4, Math.round(h * k)); if (t.width !== w || t.height !== h) t.setSize(w, h)
    m.copy(camera); m.position.y *= -1; if (m.view) { m.view.offsetY *= -1; m.updateProjectionMatrix() } m.lookAt(target.x, -target.y, target.z); m.updateMatrixWorld()
    this.u.mirrorVP.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse); this.u.mirrorInv.value.copy(this.u.mirrorVP.value).invert()
    this.quad.visible = false; r.setRenderTarget(t); r.setClearAlpha(0); r.clear(); r.render(scene, m); r.setRenderTarget(null); this.quad.visible = true
  }
  update(camera, seed, refined, height) {
    const u = this.u; u.inverseVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.eye.value.copy(camera.position); u.seed.value.set(...seed); u.refined.value = refined; u.angle.value = 2 * Math.tan(camera.fov * Math.PI / 360); u.pixel.value = u.angle.value / height
  }
}
const SHADER = `
varying vec2 st;
uniform mat4 inverseVP,mirrorVP,mirrorInv;uniform vec3 eye,envE,sunE,under;uniform int kind;
uniform sampler2D sky,soft,hard,mirrorTex,mirrorDepth;uniform vec2 skySize,seed;uniform vec4 tripod,softBox,hardBox;
uniform float turn,haze,shaded,polish,rough,refined,pixel,angle;
${EQUI}
${BACKDROP}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,k=.5;for(int i=0;i<4;i++){a+=k*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;k*=.5;}return a/.9375;}
// a photograph is enlarged a lot behind a long lens: a cubic filter keeps its pixels from showing
vec3 cubic(vec2 q,float lod){vec2 n=skySize*exp2(-lod),p=q*n-.5,f=fract(p);p-=f;vec4 x=vec4(1.,2.,3.,4.)-f.x,y=vec4(1.,2.,3.,4.)-f.y;x*=x*x;y*=y*y;
  vec4 a=vec4(x.x,x.y-4.*x.x,x.z-4.*x.y+6.*x.x,0.),b=vec4(y.x,y.y-4.*y.x,y.z-4.*y.y+6.*y.x,0.);a.w=6.-a.x-a.y-a.z;b.w=6.-b.x-b.y-b.z;a/=6.;b/=6.;
  vec4 c=p.xxyy+vec4(-.5,1.5,-.5,1.5),s=vec4(a.xz+a.yw,b.xz+b.yw),o=(c+vec4(a.yw,b.yw)/s)/n.xxyy;float u=s.x/(s.x+s.y),v=s.z/(s.z+s.w);
  return mix(mix(textureLod(sky,o.yw,lod).rgb,textureLod(sky,o.xw,lod).rgb,u),mix(textureLod(sky,o.yz,lod).rgb,textureLod(sky,o.xz,lod).rgb,u),v);}
vec3 far(vec3 d,float lod){vec2 q=equi(turned(d,turn));float l=floor(lod);return mix(cubic(q,l),cubic(q,l+1.),lod-l);}
float inside(vec2 q){return step(0.,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));}
// how much light still reaches the ground, soft part and key light
vec3 lit(vec2 p){
  vec2 a=(p-softBox.xy)/softBox.zw+.5,b=(p-hardBox.xy)/hardBox.zw+.5;vec2 e=smoothstep(.5,.40,abs(a-.5));
  vec3 s=1.-texture2D(soft,a).rgb*e.x*e.y;s=mix(mix(vec3(1.),s,.62),s,shaded);
  float h=1.-texture2D(hard,b).r*inside(b)*shaded;
  return (envE*s+sunE*h)/(envE+sunE);}
// light on the studio sweep, by distance along it from the middle of the floor and on up the wall
vec3 sweep(float s,float side){float a=1./(1.+s*s*.030);return vec3(.98,.995,1.03)*(.345*a*a+.030)*mix(1.,.86,side);}
void main(){
  vec4 w=inverseVP*vec4(st*2.-1.,.1,1.);vec3 d=normalize(w.xyz/w.w-eye);
  float t=eye.y/max(1e-4,-d.y);vec2 p=(eye+d*t).xz;float down=step(d.y,-1e-4),px=t*pixel/max(.02,-d.y),pw=t*pixel;vec3 c;
  // fine texture must vanish before it is smaller than a pixel. Along the line of sight the ground is squeezed the most
  float fine=down*smoothstep(.030,.004,px*.35+pw),mid=down*smoothstep(.25,.03,px);
  ${PAVEMENT}if(kind==0){
    float R=9.5,l=length(p),s;                                    // floor out to R, then a curve of 3 m, then the wall
    vec2 o=eye.xz;float b=dot(o,d.xz),a=dot(d.xz,d.xz),q=(-b+sqrt(max(0.,b*b-a*(dot(o,o)-R*R))))/max(a,1e-5),y=eye.y+q*d.y;
    s=down>.5&&l<R?l:R+max(0.,y);
    float side=smoothstep(.2,1.,abs(d.x*.5));
    c=sweep(s,side);
    // a low, wide glow on the wall behind the car
    c+=vec3(.93,.98,1.06)*.115*exp(-pow(max(0.,y-.2)/2.3,2.))*smoothstep(R-5.,R+.5,s);
    c*=1.-.55*smoothstep(R+1.5,R+7.,s);
    float n=fbm(p*1.3)*.5+fbm(p*7.)*.5-.5,g=noise(p*170.)-.5;
    c*=1.+down*(n*.10*mid+g*.09*fine)*smoothstep(R,4.,s);
    vec3 sh=lit(p);c*=mix(vec3(1.),sh*sh*.35+sh*.65,down*smoothstep(R,5.,l));
  }else{
    // wrap the photograph onto the ground and a dome around the point it was taken from
    vec3 o=eye-tripod.xyz;float b=dot(o,d),T=-b+sqrt(max(0.,b*b+tripod.w*tripod.w-dot(o,o)));
    ${BACKDROP?'if(kind==3)T=whWall(o,d,vec2(cos(turn),sin(turn)));':''}
    float ground=down*step(t,T);vec3 q=normalize(o+d*min(T,down>.5?t:T));
    float l=length(p-tripod.xz),e=ground*smoothstep(tripod.w*.8,tripod.w*.25,l);
    c=far(q,mix(.7,.0,ground*smoothstep(14.,4.,l)));
    if(kind==1){ // sealed concrete deck: keep the photographed joints and lines, add the grain the photograph is too coarse for
      float g=(noise(p*210.)-.5)*.30+(noise(p*88.)-.5)*.2,m=fbm(p*5.)-.5,pits=smoothstep(.74,.9,noise(p*46.));
      c*=1.+e*(g*fine+m*.17*mid-pits*.22*fine);
    }
    if(kind==2||kind==4){ // a country road through the field
      vec2 r=p;float x=r.x,wob=(fbm(vec2(3.,r.y*.9))-.5)*.34+(noise(r*7.)-.5)*.10;
      float right=x-2.05-wob*.5,left=-x-5.5-wob*.5,edge=max(right,left);
      float road=smoothstep(.05,-.05,edge),verge=smoothstep(1.25+wob*2.,.25,edge)*(1.-road);
      vec3 E=(envE+sunE)/3.14159;
      float grit=(noise(r*150.)-.5)*.55+(noise(r*64.)-.5)*.35,patchy=fbm(r*vec2(.9,.35))-.5,wear=.10*(exp(-pow((abs(x)-.80)/.30,2.))+exp(-pow((abs(x+3.55)-.80)/.30,2.)));
      float cracks=smoothstep(.030,.0,abs(fbm(r*vec2(1.2,.55)+4.)-.5))*smoothstep(.5,.7,noise(r*.6+9.));
      vec3 tar=vec3(.060,.066,.076)*(1.+grit*fine*.85+patchy*.42-wear+(fbm(r*9.)-.5)*.30*mid)*(1.-.35*cracks*mid);
      float worn=smoothstep(.20,.50,fbm(r*vec2(9.,5.))+.12),dash=smoothstep(.02,-.02,abs(mod(r.y+2.4,9.)-1.5)-1.5);
      float line=smoothstep(.062,.050,abs(x-1.72))+smoothstep(.062,.050,abs(x+5.17))+smoothstep(.062,.050,abs(x+1.73))*dash;
      tar=mix(tar,vec3(.50,.485,.45),clamp(line,0.,1.)*worn*.82);
      vec3 stone=mix(vec3(.105,.092,.077),vec3(.19,.17,.145),noise(r*52.))*(1.+(noise(r*120.)-.5)*.9*fine+(fbm(r*3.)-.5)*.5);
      c*=1.-.35*smoothstep(2.2,.4,edge)*ground*.6;
      float near=ground*smoothstep(48.,26.,l);
      c=mix(c,stone*E,verge*near*.92);c=mix(c,tar*E,road*near);
    }
    if((kind==2||kind==4)&&down>.5){vec3 air=far(normalize(vec3(d.x,(eye.y-tripod.y)/tripod.w+.004,d.z)),1.5);c=mix(c,air,1.-exp(-t/210.));} // the haze over the field
    if(kind==3){float g=(noise(p*150.)-.5)*.10;c*=1.+e*g*fine;c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.05,1.,.94),.55*ground);}
    c*=mix(vec3(1.),lit(p),ground);
    c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),haze*smoothstep(8.,40.,T));
  }
  if(polish>0.&&down>.5){ // polished floor
    vec4 m=mirrorVP*vec4(p.x,0.,p.y,1.);vec2 q=m.xy/m.w*.5+.5;float n=(fbm(p*6.)-.5)*.6+(noise(p*60.)-.5)*.4;
    // how far above the floor the reflected thing is decides how much the floor blurs it
    float z=texture2D(mirrorDepth,q).x;vec4 h=mirrorInv*vec4(q*2.-1.,z*2.-1.,1.);float up=z<1.?clamp(h.y/h.w,0.,2.):.6;
    float bx=rough*(.03+up)*.9,A=hash(gl_FragCoord.xy+seed*431.)*6.2832,B=hash(gl_FragCoord.yx+seed.yx*317.+7.);
    vec2 texel=vec2(textureSize(mirrorTex,0));float radius=bx/max(.3,t)/angle*texel.y; // in reflection pixels
    vec2 off=vec2(cos(A)*.45,sin(A)*1.25)*sqrt(-2.*log(max(.02,B)))*radius/texel*.75*refined+n*rough*vec2(.004,.012);
    vec4 R=textureLod(mirrorTex,clamp(q+off,vec2(.002),vec2(.998)),log2(1.+radius*mix(1.3,.35,refined)));
    float f=.05+.95*pow(1.-clamp(-d.y,0.,1.),5.);f=polish*mix(f,.35*f+.05,rough)*(1.+n*.35*mid);
    f*=1.-smoothstep(5.,12.,length(p));
    ${BACKDROP ? 'if(uRoad.x>.5)f*=.43+.73*rdWater(rdPoint(vec3(p.x,0.,p.y)));' : ''}
    c=c*(1.-f*R.a)+min(R.rgb,vec3(2.2)*R.a)*f;
  }
  gl_FragColor=vec4(max(c,0.),1.);
}`
