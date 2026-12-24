// Orthographic ambient occlusion, in metres. Depth comes from the same
// multisampled render that fills the cut planes, so tiny hardware stays sharp.
import * as T from './assets/three.js';

export function contactPass(renderer,capture){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return null;
  const depthTexture=new T.DepthTexture(1,1,T.UnsignedInt248Type);
  depthTexture.format=T.DepthStencilFormat;
  const buffer=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,stencilBuffer:true,depthBuffer:true,
    samples:Math.min(renderer.capabilities.maxSamples,capture?4:2),
    depthTexture,
  });
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const scene=new T.Scene();
  const u={
    frame:{value:buffer.texture},zTex:{value:depthTexture},pixels:{value:new T.Vector2()},
    pitch:{value:.001},range:{value:30},radius:{value:.028},
  };
  const mat=new T.ShaderMaterial({
    uniforms:u,blending:T.NoBlending,depthTest:false,depthWrite:false,
    defines:{TAPS:capture?32:16},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:/*glsl*/`
      uniform sampler2D frame,zTex;
      uniform vec2 pixels;
      uniform float pitch,range,radius;
      varying vec2 v;
      float zAt(vec2 point){return texture2D(zTex,point).x;}
      float slope(float a,float b){return abs(a)<abs(b)?a:b;}
      void main(){
        vec4 src=texture2D(frame,v);
        float z=zAt(v);
        float shadow=0.;
        if(z<.999999&&src.a>.001){
          vec2 x=vec2(pixels.x,0),y=vec2(0,pixels.y);
          float dx=slope(z-zAt(v-x),zAt(v+x)-z);
          float dy=slope(z-zAt(v-y),zAt(v+y)-z);
          vec3 n=normalize(vec3(dx*range,dy*range,pitch));
          float rnd=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          float a=rnd*6.283185;
          vec2 direction=vec2(cos(a),sin(a));
          mat2 spin=mat2(-.7373689,.6754903,-.6754903,-.7373689);
          float scale=clamp(radius/pitch,4.,105.);
          for(int i=0;i<TAPS;++i){
            float k=(float(i)+.45)/float(TAPS);
            vec2 off=direction*(1.2+scale*k*k);
            vec3 ray=vec3(off*pitch,(z-zAt(v+off*pixels))*range);
            float weight=1.-smoothstep(.08,1.65,length(ray)/radius);
            shadow+=max(dot(n,normalize(ray))-.105,0.)*weight;
            direction=spin*direction;
          }
          shadow=clamp(shadow*(2.75/float(TAPS)),0.,.67);
        }
        gl_FragColor=vec4(src.rgb*(1.-shadow)/max(src.a,.00001),src.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb*=src.a;
      }`
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  return {
    start(cam){
      const size=renderer.getDrawingBufferSize(u.pixels.value);
      buffer.setSize(size.x,size.y);
      u.pitch.value=(cam.top-cam.bottom)/(cam.zoom*size.y);
      u.range.value=cam.far-cam.near;
      u.radius.value=Math.min(.035,.12*(cam.top-cam.bottom)/cam.zoom);
      size.set(1/size.x,1/size.y);
      renderer.setRenderTarget(buffer);
    },
    finish(){
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(scene,camera);
    },
  };
}
