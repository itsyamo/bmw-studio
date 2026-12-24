// WebGL2 renderer, shared by the F80 and E46 pages. A panorama (.hdr, see light.js) lights the car: sharp or blurred reflections by roughness, soft light from
// all sides, and one main light with real shadows. How much of the surroundings each point can see is worked out from the parts that are on the car.
const M4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
  id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},
  tr(x,y,z){const m=M4.id();m[12]=x;m[13]=y;m[14]=z;return m},
  sc(x,y=x,z=x){const m=M4.id();m[0]=x;m[5]=y;m[10]=z;return m},
  ry(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
  quat(q){const[x,y,z,w]=q;return new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,0,0,0,1])},
  persp(f,a,n,r){const t=1/Math.tan(f/2),m=new Float32Array(16);m[0]=t/a;m[5]=t;m[10]=(r+n)/(n-r);m[11]=-1;m[14]=2*r*n/(n-r);return m},
  ortho(w,h,n,f){const m=M4.id();m[0]=1/w;m[5]=1/h;m[10]=-2/(f-n);m[14]=-(f+n)/(f-n);return m},
  look(e,t,u=[0,1,0]){const z=V.nrm(V.sub(e,t)),x=V.nrm(V.crs(u,z)),y=V.crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
  pt(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]},
  inv(m){const[a,b,c,d,e,f,g,h,i,j,k,l,n,o,p,q]=m,A=a*f-b*e,B=a*g-c*e,C=a*h-d*e,D=b*g-c*f,E=b*h-d*f,F=c*h-d*g,G=i*o-j*n,H=i*p-k*n,I=i*q-l*n,J=j*p-k*o,K=j*q-l*o,L=k*q-l*p,t=1/(A*L-B*K+C*J+D*I-E*H+F*G);
    return new Float32Array([(f*L-g*K+h*J)*t,(c*K-b*L-d*J)*t,(o*F-p*E+q*D)*t,(k*E-j*F-l*D)*t,(g*I-e*L-h*H)*t,(a*L-c*I+d*H)*t,(p*C-n*F-q*B)*t,(i*F-k*C+l*B)*t,(e*K-f*I+h*G)*t,(b*I-a*K-d*G)*t,(n*E-o*C+q*A)*t,(j*C-i*E-l*A)*t,(f*H-e*J-g*G)*t,(a*J-b*H+c*G)*t,(o*B-n*D-p*A)*t,(i*D-j*B+k*A)*t])}
};
const V={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  crs:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm(a){const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
};
const Engine=(()=>{
const ROAD=globalThis.M3Road;
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler2DShadow;
`;
// colour: keeps a paint's hue (after Khronos PBR Neutral, with a softer toe so tinted light does not stain black trim), then gentle contrast
const TONE=`
vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),f=(x<.08?x-6.25*x*x:.04)*.3;c-=f;float p=max(c.r,max(c.g,c.b));if(p>.56){float d=.44,n=1.-d*d/(p+d-.56);c*=n/p;float g=1.-1./(.15*(p-n)+1.);c=mix(c,vec3(n),g);}return c;}
vec3 srgb(vec3 c){c=max(c,0.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 grade(vec3 c){c=srgb(tone(c));return mix(c,c*c*(3.-2.*c),.26);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const VS=HEAD+`invariant gl_Position;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 uv;layout(location=3) in vec3 ex;
uniform mat4 uM,uVP;uniform sampler2D uAt;uniform int uBase;out vec3 wp,op,on,vx,vf,vr;centroid out vec3 wn;out vec2 vuv;out vec4 va;
void main(){vx=ex;vec2 rd=p.xy/max(length(p.xy),1e-5);vf=mat3(uM)*vec3(-rd*ex.z,1.);vr=mat3(uM)*vec3(rd,ex.z);vec4 w=uM*vec4(p,1.);wp=w.xyz;wn=mat3(uM)*n;op=p;on=n;vuv=uv;
  va=vec4(0.,0.,0.,1.);if(uBase>=0){int k=uBase+gl_VertexID;va=texelFetch(uAt,ivec2(k&2047,k>>11),0);}gl_Position=uVP*w;}`;
const FS=HEAD+`in vec3 wp,op,on,vx,vf,vr;centroid in vec3 wn;in vec2 vuv;in vec4 va;out vec4 o;
uniform vec3 uCam,uCol,uEmi,uAcc,uFlop,uSH[9],uL,uLc,uKe,uGr;uniform float uMetal,uRough,uCoat,uCr,uPulse,uAlpha,uMir,uAmb,uTaskLight,uDim,uIn,uBs,uSeed,uLr,uLs,uExp,uAvg,uShad,uFk,uLive;
uniform int uFlags;uniform vec2 uRes,uRot;uniform vec4 uReg,uLat,uFbR;uniform mat4 uSL;
uniform sampler2DShadow uSh;uniform sampler2D uMap,uOrm,uNor,uSsao,uFb,uDet;uniform samplerCube uEnv;
bool F(int b){return(uFlags&b)!=0;}`+TONE+ROAD.surface+ROAD.mirror+`
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 rot(vec3 d){return vec3(uRot.x*d.x-uRot.y*d.z,d.y,uRot.y*d.x+uRot.x*d.z);}
float onFloor(vec2 q){vec2 t=(q-uFbR.xy)*uFbR.zw;vec2 e=smoothstep(vec2(.5),vec2(.40),abs(t-.5));vec2 r=texture(uFb,t).rg;return mix(1.,r.x/max(r.y,1e-4),e.x*e.y*uLive);}
// what the surroundings look like in direction d, blurred for roughness r. The ground near the car is as dark as it really is there
vec3 env(vec3 d,float r){vec4 e=textureLod(uEnv,rot(d),r*float(LEVELS));vec3 c=(e.rgb+e.a*uKe)*uExp;if(d.y<.02){vec2 q=wp.xz+d.xz*(max(wp.y,0.)/max(-d.y,.05));c*=mix(1.,mix(1.,onFloor(q),.92),smoothstep(.02,-.08-r*.4,d.y));}return rdReflection(c,wp,d,r);}
vec3 soft(vec3 w){vec3 n=rot(w);return max(uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y),0.)*uExp;}
float shadow(vec3 N){if(uShad<.5)return 1.;float nl=dot(N,uL);vec3 q=(uSL*vec4(wp+N*(.005+.012*(1.-max(nl,0.))),1.)).xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;
  float s=0.,a=6.2832*ign(gl_FragCoord.xy+uSeed*5.588),R=clamp(uLr*.045,.00055,.006);for(int i=0;i<TAPS;i++){float t=a+float(i)*2.39996;s+=texture(uSh,vec3(q.xy+vec2(cos(t),sin(t))*R*sqrt((float(i)+.5)/float(TAPS)),q.z-.0006));}return s/float(TAPS);}
// how strongly a surface mirrors, by angle and roughness
vec3 fres(vec3 F0,float r,float nv){vec4 a=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float k=min(a.x*a.x,exp2(-9.28*nv))*a.x+a.y;vec2 b=vec2(-1.04,1.04)*k+a.zw;return F0*b.x+b.y;}
// highlight of the main light
float ggx(vec3 N,vec3 Vv,float r){vec3 H=normalize(uL+Vv);float a=max(r*r,.0016)+uLr*.5,a2=a*a,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.,k=a*.5,nl=max(dot(N,uL),0.),nv=max(dot(N,Vv),.02);return a2/(3.1416*d*d)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 bumpN(vec3 N,vec3 m){vec3 a=dFdx(wp),b=dFdy(wp);vec2 u=dFdx(vuv),v=dFdy(vuv);vec3 A=cross(b,N),B=cross(N,a);vec3 T=A*u.x+B*v.x,W=A*u.y+B*v.y;float i=inversesqrt(max(max(dot(T,T),dot(W,W)),1e-20));return normalize(T*i*m.x+W*i*m.y+N*m.z);}
vec3 rise(vec3 N,vec2 dh){vec3 X=dFdx(wp),Y=dFdy(wp),a=cross(Y,N),b=cross(N,X);float d=dot(X,a);return normalize(abs(d)*N-sign(d)*(dh.x*a+dh.y*b));}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void main(){
  vec3 N=normalize(wn),Vv=normalize(uCam-wp);bool fl=!gl_FrontFacing&&dot(N,Vv)<0.||dot(N,Vv)<-.25;if(fl)N=-N;
  float d0=dot(N,Vv);if(d0<.07)N=normalize(N+Vv*(.07-d0));vec3 G=N;
  vec3 col=uCol,emi=uEmi;float ro=uRough,me=uMetal,al=uAlpha,ao=1.;vec3 tq=vec3(1.);bool cab=F(2048);
  if(F(1)){vec4 t=texture(uMap,vuv);vec3 q=pow(t.rgb,vec3(2.2));if(F(8)){emi*=q*t.a;col=vec3(0.);al=0.;}else{col*=q;tq=q;al*=t.a;if(F(4096))emi*=q;if(!F(256)&&al<.3)discard;}
    if(uBs>0.){vec2 a=dFdx(vuv),b=dFdy(vuv);float h=texture(uMap,vuv).g;N=rise(N,vec2(texture(uMap,vuv+a).g-h,texture(uMap,vuv+b).g-h)*uBs);}}
  if(F(2)){vec3 t=texture(uOrm,vuv).rgb;ao=t.r;if(!F(128)){ro*=mix(1.,t.g,.8);me*=t.b;}else ao=smoothstep(.02,.34,ao);}
  if(F(4))N=bumpN(N,texture(uNor,vuv).xyz*2.-1.);
  if(F(131072)){
    vec2 g=op.xy*593.;
    g.x+=mod(floor(g.y),2.)*.5;
    float fade=1.-smoothstep(.33,1.2,length(fwidth(op.xy*593.)));
    float cell=length(fract(g)-.5);
    col*=mix(1.,.06+.94*smoothstep(.20,.37,cell),fade);
    ro+=fade*(1.-smoothstep(.23,.32,cell))*.22;
  }
  if(uGr.y>0.){ // leather, weave or moulded plastic, laid over the part in metres
    vec3 a=abs(on);vec2 c=(a.y>a.x&&a.y>a.z?op.xz:a.x>a.z?op.zy:op.xy)*uGr.x,x=dFdx(c),y=dFdy(c);int k=int(uGr.z);float h=texture(uDet,c)[k],f=clamp(1.7-1.5*max(length(x),length(y))*90./6.,0.,1.);
    N=rise(N,vec2(texture(uDet,c+x)[k]-h,texture(uDet,c+y)[k]-h)*uGr.y*f);col*=mix(1.,.72+.42*h,f*.8);ro=clamp(ro+(.5-h)*.16*f,.05,1.);}
  // how open this point is to the surroundings, and which way
  float li=vx.x*vx.x,op1=cab?1.:clamp(va.w,0.,1.);vec3 bn=cab||dot(va.xyz,va.xyz)<1e-4?G:normalize(va.xyz);if(dot(bn,G)<0.)bn=G;if(fl&&!cab){op1=max(op1,.6);bn=G;} // seen from the side nothing was worked out for
 if(!cab)op1=min(op1,1.-vx.x*.92);
  float la=0.;vec3 rv=vec3(0.);
  if(F(1024)){ // diamond-turned face: fine rings bend light along the radius. A textured one is a brake rotor, which spreads it further
    float w=max(fwidth(vx.y),1e-6);la=clamp((vx.y+.00085)/w+.5,0.,1.);vec3 fN=normalize(vf);la*=smoothstep(.25,.5,abs(dot(normalize(wn),fN)));if(dot(fN,Vv)<0.)fN=-fN;col=mix(col,uLat.rgb*tq,la);me=mix(me,1.,la);ro=mix(ro,uLat.a,la);N=normalize(mix(N,fN,la));rv=normalize(vr);ao=mix(ao,1.,la*.55);op1=mix(op1,sqrt(op1),la*.6);}
  float ss=1.;if(uMir<.5&&(!cab||uIn>.5))ss=texture(uSsao,gl_FragCoord.xy/uRes).r;
  bool cf=F(16)||(uReg.w>.5&&op.x>uReg.x&&op.y<uReg.y+uReg.z*smoothstep(.40,.52,abs(op.z)));vec3 T=vec3(0.);float an=0.;
  if(cf){ // 2x2 twill under clear coat: each tow bends light across its own run, so neighbours trade places as the car turns
    vec3 a=abs(on);bool X=a.x>a.y&&a.x>a.z,Y=!X&&a.y>=a.z;vec2 c=(Y?op.xz:(X?op.zy:op.xy))*(cab?330.:230.);if(F(65536))c=mat2(.854,.52,-.52,.854)*c;vec2 f=floor(c),q=fract(c)-.5;float w=mod(f.x+f.y,4.)<2.?1.:0.,fw=clamp(1.6-1.3*max(fwidth(c.x),fwidth(c.y)),0.,1.);
    vec3 tu=Y?vec3(1.,0.,0.):(X?vec3(0.,0.,1.):vec3(1.,0.,0.)),tv=Y?vec3(0.,0.,1.):vec3(0.,1.,0.),B=normalize(mix(tv,tu,w));T=normalize(mix(tu,tv,w));float s=mix(q.y,q.x,w),l=mix(q.x,q.y,w);
    T=normalize(T-G*dot(T,G));col=vec3(.050,.051,.053)*(1.-fw*((F(65536)?.44:.55)*smoothstep(.30,.5,abs(s))+.25*smoothstep(.36,.5,abs(l))));if(F(65536)){
      float fibre=.5+.5*sin(31.416*s);
      col*=mix(1.,(.47+.53*w)*(.69+.4*fibre),fw);
    }
    N=normalize(N+fw*(B*s*.42+T*l*.16));me=.85;ro=F(65536)?.31:.40;an=fw;}
  float nv=max(dot(N,Vv),.001);vec3 R=reflect(-Vv,N);
  if(an>0.){vec3 A=cross(T,Vv),b=normalize(mix(N,normalize(cross(A,T)),.62*an));R=reflect(-Vv,dot(b,N)<0.?N:b);}
  if(F(128)){ // metallic paint: flakes lie nearly flat, so the colour is bright facing you and deepens as the panel turns away
    float lit=lum(env(R,.62))/(uAvg*uExp);col=mix(uCol,uFlop,smoothstep(.7,3.,lit));col*=mix(.70,1.12,pow(nv,1.1));
    vec3 q=op*1900.;float w=max(length(dFdx(q)),length(dFdy(q))),k=clamp(1.5-w*.75,0.,1.);if(k>0.){vec3 h=hash3(floor(q))-.5;N=normalize(N+h*k*.22);R=reflect(-Vv,N);nv=max(dot(N,Vv),.001);}}
  // openings: a reflection is only as bright as the part of the surroundings its cone can reach
  float cv=acos(sqrt(clamp(1.-op1,0.,1.)))*(1.+.75*smoothstep(.55,.95,op1)),cs=mix(.10,1.15,ro),be=acos(clamp(dot(bn,R),-1.,1.)),so=smoothstep(cv+cs*.6+.10,cv-cs*.6-.10,be)*mix(1.,op1,.35);so*=mix(ss,1.,.25)*mix(1.,ao,.85);
  float low=op1*ss*mix(1.,ao,.9)*uAmb;
  float sh=uMir>.5?1.:shadow(G),nl=max(dot(N,uL),0.);sh*=mix(1.,ao,.6)*smoothstep(-.02,.10,dot(G,uL));
  vec3 F0=mix(vec3(.04*(1.-.92*uCoat)),col,me),Kr=fres(F0,ro,nv);
  vec3 dif=col*(1.-me)*(soft(normalize(mix(G,bn,.45)*.7+N*.6))*low+uLc*.31831*nl*sh*uAmb);
  vec3 er=env(R,ro);if(la>0.){float u=F(1)?.17:.12;vec3 s=er*.30;for(int i=1;i<4;i++){float t=float(i)*u,g=F(1)?.15:i==1?.19:i==2?.11:.05;s+=g*(env(reflect(-Vv,normalize(N+rv*t)),ro)+env(reflect(-Vv,normalize(N-rv*t)),ro));}er=mix(er,s,la);so=mix(so,max(so,op1*mix(1.,ss,.6)),la);}
  vec3 sp=er*Kr*so*uAmb+Kr*uLc*uLs*min(ggx(N,Vv,ro),60.)*nl*sh;
  if(F(128)){dif*=.85;}
  if(F(8192)&&uTaskLight>.0005){
    // Wide inspection source under the open E46 hood. Keep the distinction
    // between the felt liner, mouldings, castings and machined fasteners.
    vec3 strip=vec3(1.46,1.34,clamp(wp.z,-.46,.46))-wp;
    vec3 L=normalize(strip);
    vec3 E=vec3(.97,.992,1.)*(uTaskLight/(.48+dot(strip,strip)));
    float access=clamp(1.-vx.x,.16,1.)*mix(1.,ss,.61);
    float edge=pow(max(.0,dot(R,L)),mix(47.,4.,ro));
    dif+=col*(1.-me)*E*access*(.13+.41*max(dot(N,L),0.));
    sp+=Kr*E*access*(.16+edge*.74);
  }
  if(cab){ // cabin: daylight worked out ahead of time, plus direct sun through the glass
    float ex=mix(.95,5.6,uIn)/(1.+li*1.7);vec3 am=soft(vec3(0.,1.,0.));am=mix(am,vec3(lum(am)),.65);dif=col*(1.-me)*(am*(li*ex+.012*ex)*(.88+.12*N.y)*mix(1.,ss,.85)+uLc*.31831*nl*sh*mix(.8,.95,uIn));
    so=clamp(li*mix(1.7,3.6,uIn),0.,1.)*mix(1.,ss,.8)*mix(1.,.72,me*uIn);sp=env(R,max(ro,.10))*Kr*so+Kr*uLc*uLs*min(ggx(N,Vv,ro),30.)*nl*sh;}
  if(cab&&uIn>.5){
    // Through the side windows the trim sees long rectangular highlights.
    // The front screen and seats provide broader, more diffuse bounce.
    bool coupe=!F(65536);
    float aperture=coupe?.743:.883;
    float sideX=clamp(wp.x,coupe?-.42:-.18,.25);
    float sideY=coupe?1.061:1.108;
    vec3 left=normalize(vec3(sideX,sideY,-aperture)-wp);
    vec3 right=normalize(vec3(sideX,sideY,aperture)-wp);
    vec3 front=normalize(vec3(coupe?.595:.69,coupe?1.131:1.185,clamp(wp.z,-.31,.28))-wp);
    vec3 sky=soft(vec3(0.,1.,0.));
    vec3 lCol=mix(sky,soft(vec3(.05,.37,-.93)),.65);
    vec3 rCol=mix(sky,soft(vec3(-.14,.33,.93)),.68);
    float sideL=max(dot(N,left),0.),sideR=max(dot(N,right),0.),face=max(dot(N,front),0.);
    float openArea=clamp(li*2.95,.07,1.)*mix(ss,1.,.35);
    vec3 bounce=(lCol*sideL+rCol*sideR)*.45+sky*face*.61;
    dif=dif*mix(.82,.52,smoothstep(.06,.45,lum(col)))+col*(1.-me)*bounce*openArea*.91;
    float lightLeather=smoothstep(.06,.29,lum(col))*(1.-me);
    dif*=mix(1.,.58+.12*clamp(N.y,-1.,1.),lightLeather);
    vec3 reflected=normalize(R);
    float range=mix(.041,.49,ro*ro),y=reflected.y;
    float edge=1.-smoothstep(.63-range,.69+range,abs(reflected.x));
    float level=1.-smoothstep(.123,.235+range,abs(y-(sideY+.011-wp.y)*.83));
    float ports=edge*level;
    float ledge=edge*(1.-smoothstep(range*.29,range+.048,abs(y-(sideY+.142-wp.y)*.83)));
    float wind=(1.-smoothstep(.47,.69+range,abs(reflected.z)))*max(.0,reflected.x)
      *(1.-smoothstep(.15,.28+range,abs(y-.47)));
    vec3 windowColor=mix(lCol,rCol,smoothstep(-.25,.25,reflected.z));
    float sheen=mix(1.,.16,smoothstep(.1,.72,ro));
    vec3 panes=windowColor*(ports*.86+ledge*1.82)+sky*wind*1.55;
    float silver=smoothstep(.08,.5,me);
    vec3 rim=sky*pow(clamp(1.-nv,0.,1.),4.)*.12*openArea*sheen;
    sp=sp*mix(.79,1.07,silver)+Kr*panes*openArea*sheen*mix(.84,.56,silver)+rim;
    sp+=Kr*(.24*lCol+.15*rCol)*openArea*silver*(.2+.8*abs(N.y));
    if(coupe&&me>.58&&ro>.21){
      // Fine directional grain along the satin door pull, dash and console.
      float strip=abs(N.x)>.61?op.y:op.z;
      vec2 line=vec2(strip*1610.,(op.x+op.z)*8.2);
      float grain=hash3(vec3(floor(line),2.)).r-.5;
      float weight=1.-smoothstep(.74,3.6,fwidth(line.x));
      sp*=1.+grain*.115*weight;
      sp+=Kr*sky*openArea*.15*smoothstep(-.6,.97,reflected.z);
    }
  }
  vec3 c=dif+sp;
  if(uCoat>0.){vec3 Nc=cf?normalize(mix(G,N,.12)):G;float n2=max(dot(Nc,Vv),.001),fc=(.04+.96*pow(1.-n2,5.)*mix(1.,.45,uCr))*uCoat;vec3 R2=reflect(-Vv,Nc);float b2=acos(clamp(dot(bn,R2),-1.,1.)),s2=smoothstep(cv+.16,cv-.16,b2)*mix(ss,1.,.35)*mix(1.,ao,.8);if(cab)s2=so;
    c=c*(1.-fc)+(env(R2,uCr)*s2*uAmb+uLc*uLs*min(ggx(Nc,Vv,uCr),220.)*max(dot(Nc,uL),0.)*sh)*fc;}
  if(uMir>.5)c*=clamp(smoothstep(.76,.88,abs(wp.z))+smoothstep(.34,.55,wp.y)+smoothstep(1.78,1.95,abs(wp.x)),.03,1.); // it is dark under a car
  if(F(32768)&&uIn>.5&&(uDrive.y>2.5||uRoad.x==2.)){
    // The E46 face has warm illuminated graduations but a dark dial at night.
    float scale=smoothstep(.29,.79,lum(tq));
    c*=.44;
    emi+=vec3(1.22,.233,.044)*scale+vec3(.63,.055,.01)*smoothstep(.32,.62,tq.r-tq.g);
  }
  c=rdShade(c,wp,N)+emi;
  if(F(16384)&&uIn>.5&&uRoad.x>.5){
    c=rdMirrorView(uCam+op-wp,op,F(262144)?46:80);
  }
  if(uPulse>0.)c=mix(c,uAcc*1.4,uPulse*(.25+.75*pow(1.-nv,1.5)));
  if(F(256)){float fg=F(8)?0.:clamp(.04+.96*pow(1.-nv,5.),0.,1.);float s2=smoothstep(cv+.14,cv-.14,acos(clamp(dot(bn,R),-1.,1.)))*mix(ss,1.,.5);if(cab)s2=1.;
    vec3 g=F(8)?tone(emi):tone(((env(R,.0)*fg*1.1+env(R,.5)*.006)*s2+uLc*uLs*min(ggx(N,Vv,.02),90.)*nl*sh*fg)*uDim+col*.02);o=vec4(srgb(g),F(8)?0.:clamp(al+fg*.6*uDim,0.,1.));return;}
  o=vec4(grade(c),1.);
}`;
const DV=HEAD+`invariant gl_Position;layout(location=0) in vec3 p;uniform mat4 uM,uL;void main(){vec4 w=uM*vec4(p,1.);gl_Position=uL*w;}`,DF=HEAD+`void main(){}`;
const QV=HEAD+`out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
// ---- stage: a graphite studio cove, or the photographed place with the ground laid flat under the car. Both take the car's shadow and mirror it a little
const GF=HEAD+`in vec2 u;out vec4 o;uniform mat4 uIV,uSL;uniform vec3 uEye,uL,uKt;uniform vec2 uRot;uniform vec4 uFbR,uCyc;uniform float uExp,uFk,uLr,uShad,uSeed,uLive,uSky,uDome;
uniform vec4 uPad;uniform sampler2D uPlan,uBack,uRef,uDet,uFb,uSd,uOld;uniform sampler2DShadow uSh;uniform float uPxRay;`+TONE+ROAD.ground+`
float spot(vec2 p,vec2 s){vec2 d=p/s;return exp(-dot(d,d));}
float shade(vec2 p){if(uShad<.5)return 1.;vec3 q=(uSL*vec4(p.x,.001,p.y,1.)).xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  float a=6.2832*ign(gl_FragCoord.xy+uSeed*5.588),R=clamp(uLr*.36,.004,.06),b=0.,n=0.;for(int i=0;i<8;i++){float t=a+float(i)*2.39996;vec2 k=q.xy+vec2(cos(t),sin(t))*R*sqrt((float(i)+.5)/8.);float z=texture(uSd,k).r;if(z<q.z-.001){b+=z;n++;}}
  if(n<.5)return 1.;float w=clamp((q.z-b/n)*SPAN*uLr/SIZE,.0006,.06),s=0.;for(int i=0;i<FTAPS;i++){float t=a+float(i)*2.39996;s+=texture(uSh,vec3(q.xy+vec2(cos(t),sin(t))*w*sqrt((float(i)+.5)/float(FTAPS)),q.z-.0008));}return s/float(FTAPS);}
vec2 eq(vec3 d){d=vec3(uRot.x*d.x-uRot.y*d.z,d.y,uRot.y*d.x+uRot.x*d.z);return vec2(atan(d.z,d.x)*.159154943+.5,.5-asin(clamp(d.y,-1.,1.))*.318309886);}
void main(){
  vec4 w=uIV*vec4(u*2.-1.,1.,1.);vec3 d=normalize(w.xyz/w.w-uEye);float t=uEye.y/max(1e-4,-d.y);vec2 p=uEye.xz+d.xz*t,c0=p-vec2(-.10,0.);bool fl=d.y<0.;float len=length(c0),g=ign(gl_FragCoord.xy+uSeed*3.3);vec2 q=u-.5;vec3 c;float k=0.;
  float n1=texture(uDet,p*.61).g*.6+texture(uDet,p*2.3).g*.4-.5,n2=texture(uDet,p*7.7).b-.5;n2*=smoothstep(9.,2.,t);
  if(uRoad.x>.5){c=rdScene(uEye,d,uPxRay);k=fl?mix(.14,1.,uWeather.x)*(1.-smoothstep(4.,9.,len)):0.;}
  else if(uCyc.x>.5){
    c=mix(vec3(.046,.048,.053),vec3(.300,.310,.326),spot(q+vec2(.02,-.03),vec2(.62,.40)));
    if(fl){k=smoothstep(.010,.13,-d.y)*(1.-smoothstep(5.,13.,len));float pool=spot(c0,vec2(4.6,4.2));c=mix(c,vec3(.97,.985,1.02)*(.115+.265*pool+.040*n1+.022*n2),k);}
    c=pow(c,vec3(2.2))*uCyc.w;}
  else{ // stand inside a dome centred where the panorama was taken, so the ground stays put as you walk around
    vec3 e=uEye-vec3(0.,uDome<20.?2.08:1.55,0.);
    float b=dot(e,d),D=uDome<20.?whWall(e,d,uRot):-b+sqrt(max(0.,b*b+uDome*uDome-dot(e,e)));D=min(D,fl?t:1e9);vec3 r=normalize(e+d*D);k=fl?1.-smoothstep(9.,20.,len):0.;
    vec4 b4=textureLod(uBack,eq(r),0.);c=(b4.rgb+b4.a*uKt)*uExp*uSky;
    if(fl){vec2 m=vec2(uRot.x*p.x-uRot.y*p.y,uRot.y*p.x+uRot.x*p.y);vec4 g4=texture(uPlan,m/GROUND+.5);vec3 gc=(g4.rgb+g4.a*uKt)*uExp*(1.+n2*.30);
      if(uPad.w>.5)gc=uPad.rgb*(1.+n1*.30+n2*.75+(texture(uDet,p*3.1).r-.5)*.35*smoothstep(7.,1.5,t));c=mix(c,gc,smoothstep(8.5,uPad.w>.5?6.6:4.,len+(uPad.w>.5?n1*1.6:0.)))*mix(1.,uCyc.z,k);}}
  if(fl){
    vec2 f=(p-uFbR.xy)*uFbR.zw;vec2 e=smoothstep(vec2(.5),vec2(.36),abs(f-.5));vec2 r=texture(uFb,f).rg;float ao=mix(1.,r.x/max(r.y,1e-4),e.x*e.y*uLive);if(uLive<.5){vec2 z=(p-vec2(-3.4,-2.1))/vec2(6.8,4.2);if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.)ao=texture(uOld,z).r;}
    float sh=shade(p);c*=pow(ao,1.25)*(1.-uFk)+sh*uFk*mix(1.,ao,.35);
    float ny=clamp(-d.y,0.,1.),fr=uCyc.y*(.30+.70*pow(1.-ny,3.)),z=clamp(1.2+max(0.,length(max(abs(c0)-vec2(1.9,.72),0.))-.05)*3.2,1.2,5.);
    float wet=uRoad.x>.5?rdWater(vec3(p.x,0.,p.y)):0.;
    if(wet>.001){fr=mix(.042,.87,pow(1.-ny,4.))*1.14;k=(.25+.75*wet)*(1.-smoothstep(5.,12.,len));z=mix(z,1.1,wet*.82);}
    vec4 m=textureLod(uRef,vec2(u.x,1.-u.y)+vec2(n1*.004+n2*.003,n2*.006+(g-.5)*.004*z),z);vec3 mc=m.a>.01?pow(m.rgb/m.a,vec3(2.2)):vec3(0.);k*=clamp(1.+n1*.35,0.,1.3);c=mix(c,mc,m.a*fr*k);}
  if(uCyc.x>.5&&uRoad.x<.5)c*=1.-.55*dot(q*vec2(1.,1.25),q*vec2(1.,1.25));else c*=1.-.20*dot(q,q);
  o=vec4(grade(c)+(g-.5)*.006,1.);}`;
// ---- panorama to cube, then one level per roughness
const CF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uP;uniform int uF;uniform float uS;
vec3 dir(vec2 u,int f){vec2 a=u*2.-1.;return normalize(f==0?vec3(1.,-a.y,-a.x):f==1?vec3(-1.,-a.y,a.x):f==2?vec3(a.x,1.,a.y):f==3?vec3(a.x,-1.,-a.y):f==4?vec3(a.x,-a.y,1.):vec3(-a.x,-a.y,-1.));}
void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec3 d=dir(u+(vec2(i&1,i>>1)-.5)*.5*uS,uF);s+=textureLod(uP,vec2(atan(d.z,d.x)*.159154943+.5,.5-asin(d.y)*.318309886),0.);}o=s*.25;}`;
const PF=HEAD+`in vec2 u;out vec4 o;uniform samplerCube uC;uniform int uF;uniform float uR,uS;
vec3 dir(vec2 u,int f){vec2 a=u*2.-1.;return normalize(f==0?vec3(1.,-a.y,-a.x):f==1?vec3(-1.,-a.y,a.x):f==2?vec3(a.x,1.,a.y):f==3?vec3(a.x,-1.,-a.y):f==4?vec3(a.x,-a.y,1.):vec3(-a.x,-a.y,-1.));}
void main(){vec3 N=dir(u,uF);if(uR<.001){o=textureLod(uC,N,0.);return;}vec3 T=normalize(abs(N.y)<.95?cross(vec3(0.,1.,0.),N):cross(vec3(1.,0.,0.),N)),B=cross(N,T);float a=uR*uR,W=0.;vec4 s=vec4(0.);
  for(int i=0;i<96;i++){float x=(float(i)+.5)/96.,h=float(i)*2.39996323,c2=(1.-x)/(1.+(a*a-1.)*x),c=sqrt(c2),k=sqrt(1.-c2);vec3 H=T*(cos(h)*k)+B*(sin(h)*k)+N*c,L=2.*c*H-N;float nl=dot(N,L);if(nl<=0.)continue;
    float d=c2*(a*a-1.)+1.,D=a*a/(3.1416*d*d),m=.5*log2(4./(96.*D*.25+1e-5)/(12.5664/(6.*uS*uS)))+1.;s+=textureLod(uC,L,max(m,0.))*nl;W+=nl;}
  o=s/W;}`;
// the photographed ground, straightened into a plan view
const UF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uP;uniform float uHeight;void main(){vec2 p=(u-.5)*GROUND;vec3 d=normalize(vec3(p.x,-uHeight,p.y));o=textureLod(uP,vec2(atan(d.z,d.x)*.159154943+.5,.5-asin(d.y)*.318309886),0.);}`;
// a soft lens blur for the backdrop, so the car is what is in focus
const LF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uP;void main(){vec4 s=vec4(0.);float c=max(.12,cos((u.y-.5)*3.14159)),W=0.;for(int i=0;i<48;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/48.)*.00148;vec2 t=u+vec2(cos(a)/c,sin(a)*2.)*r;vec4 e=textureLod(uP,vec2(t.x,clamp(t.y,.001,.999)),0.);float k=1.+.15*min(max(e.r,e.g),20.);s+=e*k;W+=k;}o=s/W;}`;
// ---- how open every corner of the car is: the car is looked at from many sides, and each corner counts the views that can see it
const PV=HEAD+`layout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform mat4 uM;uniform int uBase;uniform vec2 uS;out vec3 a,b;void main(){a=(uM*vec4(p,1.)).xyz;b=mat3(uM)*n;int k=uBase+gl_VertexID;gl_Position=vec4((vec2(k&2047,k>>11)+.5)/uS*2.-1.,0.,1.);gl_PointSize=1.;}`,PG=HEAD+`in vec3 a,b;layout(location=0) out vec4 o;layout(location=1) out vec4 q;void main(){o=vec4(a,1.);q=vec4(normalize(b),1.);}`;
const VF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uP,uN,uFb;uniform sampler2DShadow uZ;uniform mat4 uV;uniform vec3 uD;uniform vec4 uFbR;uniform float uK;
void main(){ivec2 t=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(uP,t,0);if(p.w<.5)discard;vec3 n=texelFetch(uN,t,0).xyz;float c=dot(n,uD);if(c<=0.)discard;vec3 q=(uV*vec4(p.xyz+n*.026,1.)).xyz*.5+.5;float v=texture(uZ,vec3(q.xy,q.z-.0012));
  if(uD.y<0.){vec2 f=(p.xz+uD.xz*(max(p.y,0.)/max(-uD.y,.05))-uFbR.xy)*uFbR.zw;if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){vec2 r=texture(uFb,f).rg;v*=mix(.25,1.,r.x/max(r.y,1e-4));}}
  o=vec4(uD*c*v,c*v)*uK;}`;
const FF=HEAD+`in vec2 u;out vec4 o;uniform sampler2DShadow uZ;uniform mat4 uV;uniform vec4 uFbR;uniform float uK;void main(){vec2 p=uFbR.xy+u/uFbR.zw;vec3 q=(uV*vec4(p.x,.002,p.y,1.)).xyz*.5+.5;float v=0.;for(int i=0;i<4;i++)v+=texture(uZ,vec3(q.xy+(vec2(i&1,i>>1)-.5)*.004,q.z-.001))*.25;o=vec4(v*uK,uK,0.,1.);}`;
const AF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uD;uniform mat4 uIP,uP;uniform vec2 uPx;uniform float uSeed;
vec3 vp(vec2 t){float d=texture(uD,t).r;vec4 q=uIP*vec4(vec3(t,d)*2.-1.,1.);return q.xyz/q.w;}
void main(){float d=texture(uD,u).r;if(d>.99999){o=vec4(1.);return;}vec3 p=vp(u);vec3 a=vp(u+vec2(uPx.x,0.))-p,a2=p-vp(u-vec2(uPx.x,0.)),b=vp(u+vec2(0.,uPx.y))-p,b2=p-vp(u-vec2(0.,uPx.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
  float r0=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588,vec2(.06711056,.00583715)))),oc=0.;const float R=.11;vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),B=cross(n,T);
  for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,g=float(i)*2.39996+r0,rr=R*mix(.06,1.,t*t),z=1.-t*.92;vec3 h=vec3(cos(g)*sqrt(1.-z*z),sin(g)*sqrt(1.-z*z),z);
    vec3 s=p+n*.004+(T*h.x+B*h.y+n*h.z)*rr;vec4 q=uP*vec4(s,1.);vec2 t2=q.xy/q.w*.5+.5;float z2=vp(t2).z;float df=z2-s.z;oc+=step(.0022,df)*smoothstep(R*2.,R*.4,df);}
  o=vec4(pow(clamp(1.-oc/14.*1.2,0.,1.),1.3));}`;
const BF=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uA,uD;uniform vec2 uPx;uniform mat4 uIP;
float z(vec2 t){vec4 q=uIP*vec4(0.,0.,texture(uD,t).r*2.-1.,1.);return q.z/q.w;}
void main(){float c=z(u),s=0.,w=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 t=u+(vec2(i,j)+.5)*uPx;float k=exp(-abs(z(t)-c)*28.);s+=texture(uA,t).r*k;w+=k;}o=vec4(s/w);}`;
const TF=HEAD+ROAD.radial+`in vec2 u;out vec4 o;uniform sampler2D uP;uniform float uK;void main(){o=vec4(rdWheels(uP,u,texture(uP,u).rgb),uK);}`;
const GL=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uP;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0.);for(int i=-4;i<=4;i++){vec3 c=texture(uP,u+uPx*float(i)*1.4).rgb;if(uK>0.)c*=smoothstep(uK,1.,max(c.r,max(c.g,c.b)));s+=c*exp(-float(i*i)*.12);}o=vec4(s/4.9,1.);}`;
return class Engine{
  constructor(cv){
    const gl=this.gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});this.cv=cv;if(!gl)throw Error('webgl2');
    const full=gl.getExtension('EXT_color_buffer_float'),half=gl.getExtension('EXT_color_buffer_half_float');this.f32=!!full;this.hf=!!(full||half);
    this.small=matchMedia('(pointer:coarse)').matches||Math.min(screen.width||9e3,screen.height||9e3)<700;this.lv=this.small?5:6;
    const def=(s,o)=>s.replace(HEAD,HEAD+Object.entries(o).map(([k,v])=>`#define ${k} ${v}\n`).join(''));
    const mk=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
      gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}};
    this.main=mk(VS,def(FS,{LEVELS:this.lv,TAPS:this.small?7:12}));this.gnd=mk(QV,def(GF,{SPAN:'14.',SIZE:'6.4',GROUND:'18.',FTAPS:this.small?10:18}));this.dep=mk(DV,DF);this.aoP=mk(QV,AF);this.blP=mk(QV,BF);this.cubP=mk(QV,CF);this.pfP=mk(QV,PF);this.lnP=mk(QV,LF);this.unP=mk(QV,def(UF,{GROUND:'18.'}));this.ptP=mk(PV,PG);this.viP=mk(QV,VF);this.flP=mk(QV,FF);this.cpP=mk(QV,TF);this.gwP=mk(QV,GL);
    this.sm=this.small?1536:2048;this.st=this.dtex(this.sm,this.sm,true);this.fb=this.fbo(null,this.st);this.vz=this.dtex(384,384,true);this.vfb=this.fbo(null,this.vz);
    this.raw=gl.createSampler();for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.NONE]])gl.samplerParameteri(this.raw,k,v);
    this.white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));this.floor=this.white;
    this.roadMaps=ROAD.resources(img=>{this.still=0;gl.activeTexture(gl.TEXTURE14);return this.tex(img)},t=>gl.deleteTexture(t));
    this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');this.vao=gl.createVertexArray();this.det=this.tex(this.grain());
    this.fbR=[-4.2,-2.7,1/8.2,1/5.4];if(this.hf){this.fl=[0,1].map(()=>{const t=this.ctex(164,108,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT);return{t,f:this.fbo(t)}})}
    this.slab={h:this.geo({p:new Float32Array([[-2.12,.37],[-1.62,.21],[1.62,.20],[1.98,.22]].flatMap(([x,y])=>[x,y,-.58,x,y,.58])),n:new Float32Array(Array(8).fill([0,-1,0]).flat()),i:new Uint16Array([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7])}),M:M4.id(),mat:{c:[.004,.004,.004],r:.9}};
    this.items=[];this.cam={yaw:.75,pitch:.2,dist:6.4,tgt:[-.1,.62,0],fov:.5};this.acc=[.8,.05,.03];this.reg=[0,0,0,0];this.q=1;this.dirty=true;this.set={exposure:0,rotation:0,intensity:1,shadows:true};this.maps=new Map();this.still=0;this.mv=-1e9;this.nid=0;this.more=false;this.VP=M4.id();
  }
  // tiling surface detail: leather cells, soft mottling, fine grit, fabric weave
  grain(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),I=g.createImageData(n,n),D=I.data;let s=7;const rnd=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296,m=32,S=Array.from({length:m*m},()=>[rnd(),rnd()]);
    const oct=[8,16,32,64].map(k=>[k,Float32Array.from({length:k*k},rnd)]),vn=(k,a,x,y)=>{x=x/n*k;y=y/n*k;const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a1,b)=>a[(b%k)*k+a1%k];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
    for(let y=0,o=0;y<n;y++)for(let x=0;x<n;x++,o+=4){const a=x/8,b=y/8;let d1=9,d2=9;for(let i=Math.floor(a)-1;i<=Math.floor(a)+1;i++)for(let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++){const q=S[((j+m)%m)*m+(i+m)%m],d=(i+q[0]-a)**2+(j+q[1]-b)**2;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
      let f=0,w=.5;for(const[k,arr]of oct){f+=vn(k,arr,x,y)*w;w*=.62}D[o]=70+165*Math.min(1,(Math.sqrt(d2)-Math.sqrt(d1))*2.4)+rnd()*20;D[o+1]=Math.max(0,Math.min(255,(f/1.13-.5)*430+128));D[o+2]=60+rnd()*150;D[o+3]=255}
    g.putImageData(I,0,0);return c}
  ctex(w,h,f,fmt,ty,mip){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,f,w,h,0,fmt,ty,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  fbo(c,d,r){const gl=this.gl,f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const a=c?[c].flat():[];a.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(r)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);gl.drawBuffers(a.length?a.map((_,i)=>gl.COLOR_ATTACHMENT0+i):[gl.NONE]);return f}
  dtex(w,h,cmp){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);const f=cmp?gl.LINEAR:gl.NEAREST;for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(cmp)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);return t}
  geo(g){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const bufs=[],b=(d,l,s)=>{const x=gl.createBuffer();bufs.push(x);gl.bindBuffer(gl.ARRAY_BUFFER,x);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)};
    b(g.p,0,3);b(g.n,1,3);if(g.uv)b(g.uv,2,2);if(g.ex)b(g.ex,3,3);if(g.i){const x=gl.createBuffer();bufs.push(x);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.i,gl.STATIC_DRAW)}gl.bindVertexArray(null);
    return{id:++this.nid,v,n:g.i?g.i.length:g.p.length/3,nv:g.p.length/3,ix:g.i?(g.i.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT):0,bufs,src:g}}
  free(h){this.gl.deleteVertexArray(h.v);h.bufs.forEach(b=>this.gl.deleteBuffer(b))}
  tex(img,clamp){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(clamp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}if(this.aniso)gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
  bind(n,t,cube){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(cube?gl.TEXTURE_CUBE_MAP:gl.TEXTURE_2D,t)}
  tri(){const gl=this.gl;gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,3)}
  put(P,it){const gl=this.gl;gl.uniformMatrix4fv(P.u.uM,false,it.M);gl.bindVertexArray(it.h.v);it.h.ix?gl.drawElements(gl.TRIANGLES,it.h.n,it.h.ix,0):gl.drawArrays(gl.TRIANGLES,0,it.h.n)}
  // ---- light
  // settings as the lighting control sends them: {id,url,exposure,rotation,intensity,shadows}. Resolves when the new light is on the car; if it cannot be loaded the old one stays and the promise rejects
  async setLight(s={}){Object.assign(this.set,s);this.relit();const url=s.url,k=this.want=url||'room';let m=this.maps.get(k);
    if(!m){this.maps.set(k,m=(async()=>{const look=Light.look[s.id]||Light.look[url?'garage':'room'];if(!url)return this.panorama(Light.room(),Light.look.room);const r=await fetch(url);if(!r.ok)throw Error('Lighting file missing: '+r.status);return this.panorama(Light.parse(await r.arrayBuffer(),this.small?1024:2048),look)})());m.catch(()=>this.maps.delete(k))}
    else{this.maps.delete(k);this.maps.set(k,m)}
    if(ROAD.stage(s,this.road))this.roadMaps.get(s,this.road);
    const e=await m;if(this.want!==k)return;this.env=e;for(const[q,p]of[...this.maps].slice(0,-3)){this.maps.delete(q);p.then(e=>e!==this.env&&this.drop(e),()=>{})}this.relit();this.onlight?.(e)}
  relit(){this.dirty=true;this.wait=performance.now();this.still=0}
  drop(e){const gl=this.gl;gl.deleteTexture(e.cube);gl.deleteTexture(e.back);if(e.plan!==this.white)gl.deleteTexture(e.plan)}
  panorama(img,look){const gl=this.gl,a=Light.analyse(img,look),hf=this.hf,F=hf?gl.RGBA16F:gl.RGBA8,Y=hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;const src=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,src);
    if(hf)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,a.w,a.h,0,gl.RGBA,gl.FLOAT,a.px);else{const k=255/(a.avg*6),q=new Uint8Array(a.px.length);for(let i=0;i<q.length;i++)q[i]=Math.min(255,a.px[i]*k);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,a.w,a.h,0,gl.RGBA,gl.UNSIGNED_BYTE,q);a.gain=a.avg*6}
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const N=this.small?256:Math.min(512,Math.max(256,a.w/4)),lv=this.lv,cube=(top)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,top,F,N,N);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const s of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_CUBE_MAP,s,gl.CLAMP_TO_EDGE);return t},c0=cube(Math.log2(N)+1|0),c1=cube(lv+1),f=gl.createFramebuffer();
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,f);const each=(P,t,l,n)=>{gl.viewport(0,0,n,n);for(let i=0;i<6;i++){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,l);gl.uniform1i(P.u.uF,i);this.tri()}};
    gl.useProgram(this.cubP.p);this.bind(0,src);gl.uniform1i(this.cubP.u.uP,0);gl.uniform1f(this.cubP.u.uS,1/N);each(this.cubP,c0,0,N);this.bind(0,c0,1);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.useProgram(this.pfP.p);gl.uniform1i(this.pfP.u.uC,0);gl.uniform1f(this.pfP.u.uS,N);for(let l=0;l<=lv;l++){gl.uniform1f(this.pfP.u.uR,l/lv);each(this.pfP,c1,l,N>>l)}
    gl.deleteTexture(c0);const bw=1024,bh=512,back=this.ctex(bw,bh,F,gl.RGBA,Y,1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,back,0);gl.viewport(0,0,bw,bh);gl.useProgram(this.lnP.p);this.bind(0,src);gl.uniform1i(this.lnP.u.uP,0);this.tri();this.bind(0,back);gl.generateMipmap(gl.TEXTURE_2D);
    let plan=this.white;if(!look.cyc){const n=this.small?512:1024;plan=this.ctex(n,n,F,gl.RGBA,Y,1);if(this.aniso)gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,plan,0);gl.viewport(0,0,n,n);gl.useProgram(this.unP.p);this.bind(0,src);gl.uniform1i(this.unP.u.uP,0);gl.uniform1f(this.unP.u.uHeight,look.height||1.55);this.tri();this.bind(0,plan);gl.generateMipmap(gl.TEXTURE_2D)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(src);delete a.px;return Object.assign(a,{cube:c1,back,plan})}
  // the light as it stands with the visitor's settings
  now(){const e=this.env,s=this.set,r=(s.rotation+(e.look.turn||0))*Math.PI/180,c=Math.cos(r),n=Math.sin(r),k=e.key,d=[c*k[0]+n*k[2],k[1],-n*k[0]+c*k[2]],exp=e.exp*2**s.exposure,kf=e.floor*s.intensity;
    // a very low sun is lifted a little so its shadow stays on the stage
    const L=V.nrm([d[0],Math.max(d[1],.20),d[2]]),fill=s.fill??1,tint=globalThis.M3Lighting?.keyTint?.(s.warmth)||[1,1,1];
    const ke=e.tint.map((x,i)=>x*tint[i]*s.intensity);
    return{rot:[c,n],L,exp,Lc:e.E.map((x,i)=>x*tint[i]*s.intensity*exp),ke,reflected:ke.map(x=>x/fill),
      fill,fk:s.shadows?kf/(kf+fill*(1-e.floor)+1e-6):0}}
  litKey(){return this.env.exp+'|'+this.set.rotation}
  bake(){this.open(1);this.lit=this.litKey();this.due=0}
  // ---- openness of every corner, and the car's soft shadow on the floor
  open(all){if(!this.hf)return;const gl=this.gl,cast=this.items.filter(i=>!i.hide&&!i.mat.glass&&!i.mat.cab);
    if(all){let n=0;const rec=this.items.filter(i=>!i.hide&&!i.mat.cab&&!i.mat.et);for(const i of rec){i.at=n;n+=i.h.nv}const H=Math.max(1,Math.ceil(n/2048));if(H>4096){for(const i of rec)i.at=-1}
      else{if(!this.ah2||this.ah2<H||this.ah2>H*3){for(const k of['pt','nt','at'])if(this[k])gl.deleteTexture(this[k]);for(const k of['pf','af'])if(this[k])gl.deleteFramebuffer(this[k]);const h=this.ah2=Math.min(4096,Math.ceil(H*1.25)),near=t=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return t};
          this.pt=near(this.ctex(2048,h,this.f32?gl.RGBA32F:gl.RGBA16F,gl.RGBA,this.f32?gl.FLOAT:gl.HALF_FLOAT));this.nt=near(this.ctex(2048,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT));this.at=near(this.ctex(2048,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT));this.pf=this.fbo([this.pt,this.nt]);this.af=this.fbo(this.at)}
        const P=this.ptP;gl.bindFramebuffer(gl.FRAMEBUFFER,this.pf);gl.viewport(0,0,2048,this.ah2);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P.p);gl.uniform2f(P.u.uS,2048,this.ah2);for(const i of rec){gl.uniformMatrix4fv(P.u.uM,false,i.M);gl.uniform1i(P.u.uBase,i.at);gl.bindVertexArray(i.h.v);gl.drawArrays(gl.POINTS,0,i.h.nv)}}}
    const N=this.small?84:128,L=this.now(),F=this.fl[1],box=2.95,wl=[];let sum=0;for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.39996323;const d=[Math.cos(a)*r,y,Math.sin(a)*r];wl.push(d)}
    // brightness of the surroundings toward each view, from the same nine numbers that light a card
    const sh=this.env.sh,lu=d=>{const[c,s]=L.rot,x=c*d[0]-s*d[2],y=d[1],z=s*d[0]+c*d[2],b=[1,y,z,x,x*y,y*z,3*z*z-1,x*z,x*x-y*y];let v=0;for(let k=0;k<9;k++)v+=b[k]*(sh[k*3]*.2126+sh[k*3+1]*.7152+sh[k*3+2]*.0722);return Math.max(v,this.env.avg*.1)};
    for(const f of[F.f,all&&this.af]){if(!f)continue;gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
    for(let i=0;i<N;i++){const d=wl[i],up=d[1]>0;if(!up&&!all)break;const VM=M4.mul(M4.ortho(box,box,.1,14),M4.look(V.add([-.12,.6,0],V.mul(d,7)),[-.12,.6,0],Math.abs(d[1])>.98?[1,0,0]:[0,1,0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.vfb);gl.viewport(0,0,384,384);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.dep.p);gl.uniformMatrix4fv(this.dep.u.uL,false,VM);for(const it of cast)this.put(this.dep,it);this.put(this.dep,this.slab);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      if(up){const P=this.flP;gl.bindFramebuffer(gl.FRAMEBUFFER,F.f);gl.viewport(0,0,164,108);gl.useProgram(P.p);this.bind(0,this.vz);gl.uniform1i(P.u.uZ,0);gl.uniformMatrix4fv(P.u.uV,false,VM);gl.uniform4fv(P.u.uFbR,this.fbR);gl.uniform1f(P.u.uK,d[1]*lu(d)/this.env.avg/N);this.tri()}
      if(all){const P=this.viP;gl.bindFramebuffer(gl.FRAMEBUFFER,this.af);gl.viewport(0,0,2048,this.ah2);gl.useProgram(P.p);this.bind(0,this.vz);this.bind(1,this.pt);this.bind(2,this.nt);this.bind(3,F.t);gl.uniform1i(P.u.uZ,0);gl.uniform1i(P.u.uP,1);gl.uniform1i(P.u.uN,2);gl.uniform1i(P.u.uFb,3);gl.uniformMatrix4fv(P.u.uV,false,VM);gl.uniform3fv(P.u.uD,d);gl.uniform4fv(P.u.uFbR,this.fbR);gl.uniform1f(P.u.uK,4/N);this.tri()}}
    gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.fl.reverse();this.live=1}
  // ---- camera
  eye(){const c=this.cam,p=Math.cos(c.pitch)*c.dist;return[c.tgt[0]+p*Math.cos(c.yaw),Math.max(c.in?-9:.09,c.tgt[1]+Math.sin(c.pitch)*c.dist),c.tgt[2]+p*Math.sin(c.yaw)]}
  fovOf(a){if(this.cam.in)return Math.min(1.95,2*Math.atan(Math.tan(this.cam.fov/2)*Math.max(1,1.15/a)));return 2*Math.atan(Math.tan(this.cam.fov/2)*Math.max(1,(1.72-.5*(this.hoodAt||0))/a))}
  sized(w,h,W,H){if(this.aw===w&&this.ah===h&&this.W===W&&this.H===H)return;const gl=this.gl;this.aw=w;this.ah=h;this.W=W;this.H=H;this.still=0;for(const k of['zt','a1','a2','rt','ct','sa','g1','g2'])if(this[k])gl.deleteTexture(this[k]);for(const k of['zf','f1','f2','rf','sf','h1','h2'])if(this[k])gl.deleteFramebuffer(this[k]);if(this.rz)gl.deleteRenderbuffer(this.rz);
    this.zt=this.dtex(w,h);this.zf=this.fbo(null,this.zt);const r8=()=>{const t=this.ctex(w,h,gl.R8,gl.RED,gl.UNSIGNED_BYTE);return[t,this.fbo(t)]};[this.a1,this.f1]=r8();[this.a2,this.f2]=r8();
    this.rh=this.small?256:384;this.rw=Math.max(2,Math.min(1024,Math.round(this.rh*W/H)));this.rt=this.ctex(this.rw,this.rh,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,1);this.rz=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.rz);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,this.rw,this.rh);this.rf=this.fbo(this.rt,null,this.rz);
    this.ct=this.ctex(W,H,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE);if(this.hf){this.sa=this.ctex(W,H,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT);this.sf=this.fbo(this.sa)}
    this.gw=Math.max(2,W>>2);this.gh=Math.max(2,H>>2);const g=()=>{const t=this.ctex(this.gw,this.gh,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE);return[t,this.fbo(t)]};[this.g1,this.h1]=g();[this.g2,this.h2]=g()}
  // uIn: 1 inside the cabin, a little more in the studio, where a camera would open up. One picture. While nothing changes, later calls each add a slightly shifted picture and show the average, which smooths edges, shadows and grain; .more says whether another would help
  draw(pulse=0){
    const gl=this.gl,cv=this.cv,cam=this.cam,t0=performance.now(),key=[cam.yaw,cam.pitch,cam.dist,...cam.tgt,cam.fov,cam.in|0,pulse].join();if(this.key!=null&&key!==this.key)this.mv=t0;const moving=t0-this.mv<160,dpr=Math.min(2,Math.max(1,devicePixelRatio||1),Math.sqrt(3.6e6/(cv.clientWidth*cv.clientHeight||1)))*(moving?this.q:1),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    if(!this.env)this.env=this.panorama(Light.room(),Light.look.room);
    const L=this.now(),E=this.env,put=(P,it)=>this.put(P,it),bind=(n,t,c)=>this.bind(n,t,c),solid=this.items.filter(i=>!i.hide&&!i.mat.glass);this.sized(Math.max(2,w>>1),Math.max(2,h>>1),w,h);
    if(key!==this.key||pulse||this.dirty){this.key=key;this.still=0}
    // which parts are where decides what has to be worked out again: nothing for a new colour, and only once a slider has come to rest for a move
    if(this.dirty){const vis=this.items.filter(i=>!i.hide),what=vis.map(i=>i.h.id+(i.mat.cab?'c':i.mat.et?'e':i.mat.glass?'g':'')).join(),where=vis.map(i=>i.M[0].toFixed(3)+i.M[12].toFixed(4)+i.M[13].toFixed(4)+i.M[14].toFixed(4)).join();
      if(what===this.what&&this.recs)vis.forEach((i,k)=>i.at=this.recs[k]);if(what!==this.what)this.bake();else if(where!==this.where)this.due=t0;this.what=what;this.where=where;this.recs=vis.map(i=>i.at)
      const D=this.L=M4.mul(M4.ortho(3.2,3.2,.1,14.1),M4.look(V.add([-.1,.4,0],V.mul(L.L,7)),[-.1,.4,0]));gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,this.sm,this.sm);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.dep.p);gl.uniformMatrix4fv(this.dep.u.uL,false,D);for(const it of solid)put(this.dep,it);put(this.dep,this.slab);this.dirty=false}
    if(this.due&&t0-this.due>140){this.bake();this.recs=this.items.filter(i=>!i.hide).map(i=>i.at);this.still=0}const lit=this.litKey();if(this.hf&&lit!==this.lit&&performance.now()-this.wait>90){this.lit=lit;this.open(0);this.still=0}
    const n=this.still++,seed=n,jx=n?((n*.7548776662)%1-.5)*1.1:0,jy=n?((n*.5698402910)%1-.5)*1.1:0;
    const e=this.eye(),asp=w/h,PJ=M4.persp(this.fovOf(asp),asp,cam.in?.035:.12,60),VW=M4.look(e,cam.tgt);this.VP=M4.mul(PJ,VW);PJ[8]=jx*2/w;PJ[9]=jy*2/h;const VP=M4.mul(PJ,VW),aw=this.aw,ah=this.ah;
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
    gl.viewport(0,0,aw,ah);gl.bindFramebuffer(gl.FRAMEBUFFER,this.zf);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.dep.p);gl.uniformMatrix4fv(this.dep.u.uL,false,VP);for(const it of solid)if(!it.mat.print&&(cam.in||!it.mat.cab))put(this.dep,it);
    const ip=M4.inv(PJ);gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.f1);gl.useProgram(this.aoP.p);bind(0,this.zt);gl.uniform1i(this.aoP.u.uD,0);gl.uniformMatrix4fv(this.aoP.u.uIP,false,ip);gl.uniformMatrix4fv(this.aoP.u.uP,false,PJ);gl.uniform2f(this.aoP.u.uPx,1/aw,1/ah);gl.uniform1f(this.aoP.u.uSeed,seed);this.tri();
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.f2);gl.useProgram(this.blP.p);bind(1,this.a1);gl.uniform1i(this.blP.u.uD,0);gl.uniform1i(this.blP.u.uA,1);gl.uniformMatrix4fv(this.blP.u.uIP,false,ip);gl.uniform2f(this.blP.u.uPx,1/aw,1/ah);this.tri();
    const P=this.main,u=P.u,live=this.live?1:0;gl.useProgram(P.p);
    const road=ROAD.stage(this.set,this.road)?this.roadMaps.get(this.set,this.road):null;
    const [travel,drive,weather]=ROAD.values(this.road,this.set,!!road?.sky);
    const roadSet=uniforms=>{
      gl.uniform4fv(uniforms.uRoad,travel);gl.uniform4fv(uniforms.uDrive,drive);gl.uniform4fv(uniforms.uWeather,weather);
      gl.uniform1i(uniforms.uVista,15);bind(15,road?.sky||this.white);
      gl.uniform1i(uniforms.uTar,14);bind(14,road?.tar||this.white);
    };
    roadSet(u);
    ['uSh','uMap','uOrm','uNor','uSsao','uFb','uEnv','uAt','uDet'].forEach((k,i)=>gl.uniform1i(u[k],i));
    gl.uniformMatrix4fv(u.uSL,false,this.L);gl.uniform3fv(u.uAcc,this.acc);gl.uniform1f(u.uIn,cam.in?(E.look.cyc?1.7:1):0);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uSeed,seed);gl.uniform3fv(u.uSH,E.sh);gl.uniform3fv(u.uL,L.L);gl.uniform3fv(u.uLc,L.Lc);gl.uniform3fv(u.uKe,L.reflected);gl.uniform2fv(u.uRot,L.rot);gl.uniform1f(u.uLr,E.rad);gl.uniform1f(u.uLs,E.sun?1:0);gl.uniform1f(u.uExp,L.exp*L.fill);gl.uniform1f(u.uTaskLight,(this.hoodAt||0)*this.set.intensity*2**this.set.exposure);gl.uniform1f(u.uAvg,E.avg);gl.uniform1f(u.uShad,this.set.shadows?1:0);gl.uniform4fv(u.uFbR,this.fbR);gl.uniform1f(u.uLive,live);
    // Increase the original DRL colour so a fitted amber module remains amber.
    const beams=weather[1]>.5;
    const lamp=(slot,normal)=>{
      if(!beams)return normal;
      if(slot==='hlball')return [2.1,2.07,1.96];
      if(slot==='hlring')return [.52,.51,.46];
      if(slot==='tail')return [.68,.026,.005];
      if(slot==='tailglow')return [2.55,.023,.007];
      if(slot==='drl'&&normal)return normal.map(x=>x*1.78);
      return normal;
    };
    const Z=[0,0,0],Z4=[0,0,0,0],set=(it)=>{const m=it.mat;let f=0;if(m.t||m.et){f|=1;bind(1,m.t||m.et)}if(m.o){f|=2;bind(2,m.o)}if(m.n){f|=4;bind(3,m.n)}if(m.et)f|=8;if(m.cf)f|=16;if(m.pt)f|=128;if(m.glass)f|=256;if(m.cab)f|=2048;if(m.cab===2)f|=65536;if(m.grille)f|=131072;if(m.rearView||it.slot==='mglass'||it.slot==='mirrortrim')f|=16384;
    if(m.rearView===46||it.slot==='mglass')f|=262144;
    if(m.dial===1)f|=32768;if(m.glow)f|=4096;if(it.slot==='bay')f|=8192;if(m.lat){f|=1024;gl.uniform4fv(u.uLat,m.lat)}gl.vertexAttrib3f(3,m.occ||0,m.lat?1:0,0);gl.uniform3fv(u.uFlop,m.f||m.c);gl.uniform1i(u.uFlags,f);gl.uniform1i(u.uBase,live&&!m.cab&&!m.et?it.at??-1:-1);gl.uniform1f(u.uBs,m.bs||0);gl.uniform3fv(u.uGr,m.gr||Z);
      const emission=lamp(it.slot,m.e);gl.uniform3fv(u.uCol,m.c);gl.uniform3fv(u.uEmi,emission?emission.map(x=>x*2**this.set.exposure):Z);gl.uniform1f(u.uMetal,m.m??0);gl.uniform1f(u.uRough,m.r??.5);gl.uniform1f(u.uCoat,m.k??0);gl.uniform1f(u.uCr,m.kr??.03);gl.uniform1f(u.uAlpha,m.a??1);gl.uniform1f(u.uAmb,m.amb??1);gl.uniform1f(u.uDim,m.dim??1);gl.uniform1f(u.uPulse,it.hot?pulse:0);gl.uniform4fv(u.uReg,m.reg?this.reg:Z4)};
    const tex=()=>{bind(0,this.st);bind(4,this.a2);bind(5,live?this.fl[0].t:this.white);bind(6,E.cube,1);bind(7,live?this.at:this.white);bind(8,this.det)};tex();
    // the car upside down, for the floor to mirror
    gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,this.rf);gl.viewport(0,0,this.rw,this.rh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!cam.in){gl.uniform1f(u.uMir,1);gl.uniform3f(u.uCam,e[0],-e[1],e[2]);gl.uniformMatrix4fv(u.uVP,false,M4.mul(M4.sc(1,-1,1),M4.mul(VP,M4.sc(1,-1,1))));for(const it of[...solid,this.slab]){if(it.mat.cab)continue;set(it);put(P,it)}}
    bind(9,this.rt);gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    {const Q=this.dep;gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u.uL,false,VP);gl.colorMask(false,false,false,false);for(const it of solid)if(!it.mat.t||it.mat.solid)put(Q,it);gl.colorMask(true,true,true,true);gl.useProgram(P.p)}
    gl.uniform1f(u.uMir,0);gl.uniform3fv(u.uCam,e);gl.uniformMatrix4fv(u.uVP,false,VP);for(const it of solid){set(it);put(P,it)}
    {const G=this.gnd,g=G.u,k=E.look;gl.useProgram(G.p);
      roadSet(g);gl.uniform1f(g.uPxRay,2*Math.tan(this.fovOf(asp)/2)/h);gl.uniform1i(g.uTar,14);bind(14,road?.tar||this.white);
      bind(10,E.back);bind(11,this.st);gl.bindSampler(11,this.raw);bind(12,this.floor);bind(13,E.plan);gl.uniform1i(g.uPlan,13);{const p=k.pad||0,q=E.up.map((v,i)=>p*(v*L.exp+L.Lc[i]*L.L[1]/Math.PI));gl.uniform4f(g.uPad,...q,p?1:0)}for(const[a,i]of[['uSh',0],['uFb',5],['uDet',8],['uRef',9],['uBack',10],['uSd',11],['uOld',12]])gl.uniform1i(g[a],i);gl.uniformMatrix4fv(g.uIV,false,M4.inv(VP));gl.uniformMatrix4fv(g.uSL,false,this.L);gl.uniform3fv(g.uEye,e);gl.uniform3fv(g.uL,L.L);gl.uniform2fv(g.uRot,L.rot);gl.uniform4fv(g.uFbR,this.fbR);{const i=1-E.floor+E.floor*this.set.intensity;gl.uniform4f(g.uCyc,k.cyc?1:0,k.shine,i,2**(this.set.exposure*.8)*i)}gl.uniform3fv(g.uKt,L.ke);gl.uniform1f(g.uExp,L.exp);gl.uniform1f(g.uSky,k.sky);gl.uniform1f(g.uDome,k.dome||42);gl.uniform1f(g.uFk,L.fk);gl.uniform1f(g.uLr,Math.max(.012,E.rad));gl.uniform1f(g.uShad,this.set.shadows?1:0);gl.uniform1f(g.uSeed,seed);gl.uniform1f(g.uLive,live);gl.depthMask(false);this.tri();gl.depthMask(true);gl.bindSampler(11,null);gl.useProgram(P.p)}
    const gls=this.items.filter(i=>!i.hide&&i.mat.glass).map(i=>{const c=i.ctr||[0,.8,0],p=M4.pt(i.M,c);return[i,(i.mat.et?-.02:0)+Math.hypot(p[0]-e[0],p[1]-e[1],p[2]-e[2])]}).sort((a,b)=>b[1]-a[1]);
    gl.enable(gl.BLEND);gl.depthMask(false);gl.enable(gl.CULL_FACE);for(const[it]of gls){gl.blendFunc(gl.ONE,it.mat.et?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);set(it);if(it.mat.et){gl.disable(gl.CULL_FACE);put(P,it);gl.enable(gl.CULL_FACE)}else{gl.cullFace(gl.FRONT);put(P,it);gl.cullFace(gl.BACK);put(P,it)}}
    gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);
    // averaging, then a faint glow around lamps and the brightest glints
    gl.disable(gl.DEPTH_TEST);const max=this.hf?(this.small?10:18):0;bind(1,this.ct);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);const C=this.cpP;
    if(this.hf&&!pulse&&(n||max)){gl.useProgram(C.p);gl.uniform1i(C.u.uP,1);gl.bindFramebuffer(gl.FRAMEBUFFER,this.sf);gl.uniform1f(C.u.uK,1/(n+1));if(n){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE)}this.tri();gl.disable(gl.BLEND);if(n){gl.bindFramebuffer(gl.FRAMEBUFFER,null);bind(1,this.sa);gl.uniform1f(C.u.uK,1);this.tri()}}
    const discs=ROAD.discs(this.road,e,this.VP);
    if(discs?.length===2){
      const [a,b]=discs;gl.useProgram(C.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.uniform1i(C.u.uP,1);gl.uniform1f(C.u.uK,1);
      gl.uniformMatrix3fv(C.u.uRim0,false,a.H);gl.uniformMatrix3fv(C.u.uRim1,false,b.H);
      gl.uniform4f(C.u.uSpin,a.angle,b.angle,a.blend,b.blend);this.tri();
      gl.uniform4f(C.u.uSpin,0,0,0,0);
    }
    {const W=this.gwP;gl.useProgram(W.p);gl.uniform1i(W.u.uP,1);gl.viewport(0,0,this.gw,this.gh);gl.bindFramebuffer(gl.FRAMEBUFFER,this.h1);gl.uniform1f(W.u.uK,.86);gl.uniform2f(W.u.uPx,1/this.gw,0);this.tri();gl.uniform1f(W.u.uK,0);bind(1,this.g1);gl.bindFramebuffer(gl.FRAMEBUFFER,this.h2);gl.uniform2f(W.u.uPx,0,1/this.gh);this.tri();bind(1,this.g2);gl.bindFramebuffer(gl.FRAMEBUFFER,this.h1);gl.uniform2f(W.u.uPx,2.6/this.gw,0);this.tri();bind(1,this.g1);gl.bindFramebuffer(gl.FRAMEBUFFER,this.h2);gl.uniform2f(W.u.uPx,0,2.6/this.gh);this.tri();
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(C.p);gl.uniform1i(C.u.uP,1);bind(1,this.g2);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.uniform1f(C.u.uK,.20);this.tri();gl.disable(gl.BLEND)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(null);this.more=!pulse&&(this.still<max||moving||!!this.due||lit!==this.lit&&this.hf);
  }
  ray(px,py){const c=this.cam,e=this.eye(),f=V.nrm(V.sub(c.tgt,e)),r=V.nrm(V.crs(f,[0,1,0])),u=V.crs(r,f),w=this.cv.clientWidth,h=this.cv.clientHeight,asp=w/h,t=Math.tan(this.fovOf(asp)/2),x=(2*px/w-1)*t*asp,y=(1-2*py/h)*t;return[e,V.nrm(V.add(f,V.add(V.mul(r,x),V.mul(u,y))))]}
  pick(px,py,list){const[o,d]=this.ray(px,py);let best=1e9,hit=null;
    for(const it of list){if(it.hide)continue;const g=it.h.src,n=it.h.n,I=g.i,p=g.p,m=it.M;const get=k=>{const j=I?I[k]:k;return M4.pt(m,[p[j*3],p[j*3+1],p[j*3+2]])};
      for(let k=0;k<n;k+=3){const a=get(k),b=get(k+1),c=get(k+2),e1=V.sub(b,a),e2=V.sub(c,a),q=V.crs(d,e2),det=V.dot(e1,q);if(Math.abs(det)<1e-12)continue;const s=V.sub(o,a),uu=V.dot(s,q)/det;if(uu<0||uu>1)continue;const r=V.crs(s,e1),vv=V.dot(d,r)/det;if(vv<0||uu+vv>1)continue;const t=V.dot(e2,r)/det;if(t>0&&t<best){best=t;hit=it}}}
    return hit}
}})();
