// US F80 instrument graphics. The pointer scales follow BMW's F80/F82
// technical training, 6.3.2. The gear and RPM are descriptive on a roller.
window.F80Dials=(()=>{
  const pi=Math.PI,rad=a=>a*pi/180,dark='#06070a',white='#f8fafc';
  const font='"Barlow",Arial,sans-serif';
  function draw(g,{mph,rpm,gear,running},physical=false){
    g.save();g.setTransform(2,0,0,2,0,0);
    const shade=g.createLinearGradient(0,80,42,400);
    shade.addColorStop(0,'#080a0d');shade.addColorStop(.63,'#1b1c1f');shade.addColorStop(1,'#0b0c0e');
    g.fillStyle=shade;g.fillRect(0,0,960,400);
    const label=(s,x,y,h,color=white,b=600,align='center')=>{
      g.font=`${b} ${h}px ${font}`;g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y);
    };
    const line=(x,y,a,b,w,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
    const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill()};
    const arc=(a,b,r,w,c)=>{g.beginPath();g.arc(0,0,r,rad(a),rad(b));g.lineWidth=w;g.strokeStyle=c;g.stroke()};
    const pol=(r,a)=>[r*Math.cos(rad(a)),r*Math.sin(rad(a))];
    const mark=(a,inner,outer,w=2,color=white)=>line(...pol(inner,a),...pol(outer,a),w,color);
    function hand(a,r){
      g.save();g.rotate(rad(a));
      g.shadowColor='#000';g.shadowOffsetY=2;g.shadowBlur=6;
      if(physical){
        g.translate(2.1,1.27);
        line(-r*.25,0,r,-.48,3.3,'#080706bf');
        disc(0,0,r*.109,'#000a');g.restore();return;
      }
      g.fillStyle='#211e1f';g.fillRect(-r*.24,-3,r*.27,6);
      g.beginPath();g.moveTo(0,-3.15);g.lineTo(r,-1.1);g.lineTo(r,1.2);g.lineTo(0,3.2);g.closePath();
      g.fillStyle='#fa2c18';g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
      line(1,-.85,r-.5,-.45,1.15,'#ffae79');
      g.restore();
      const rr=r*.13,hub=g.createLinearGradient(0,-rr,0,rr);
      hub.addColorStop(0,'#3b3b3c');hub.addColorStop(.28,'#17181a');hub.addColorStop(1,'#050609');
      disc(0,0,rr+.95,'#535456');disc(0,0,rr,hub);
    }
    function bowl(r,small=false){
      const face=g.createRadialGradient(0,0,0,0,0,r);
      for(const [p,c] of [[0,'#434348'],[.25,'#393a3d'],[.58,'#34353a'],[.79,'#252629'],[1,'#101113']])face.addColorStop(p,c);
      disc(0,0,r,face);
      if(!small){
        arc(149,391,r*.64,.9,'#17191b');
        arc(151,389,r*.65,.56,'#505157');
      }
      const metal=g.createLinearGradient(-r,-r,r,r);
      ['#4c5057','#cdd6e8','#717581','#f9fbff','#8e929a','#525965','#c5ced8'].forEach((c,i)=>metal.addColorStop(i/6,c));
      arc(small?0:136,small?360:404,r+2,small?2.8:4,metal);
      arc(150,390,r-6,1.05,'#ced4df');
      if(!small)arc(135,405,r-2,1.2,'#181a1d');
    }
    // Centers in 960 × 400 UV space come from projecting the four raised
    // chrome rings onto the cluster plane of the supplied F80 cabin.
    g.fillStyle='#050914';g.fillRect(434,284,292,98);
    // The two minor dials sit behind the rings of the main gauges.
    for(const right of [false,true]){
      g.save();g.translate(right?758.62:215.15,294.38);g.scale(.707,.707);bowl(54,true);
      for(let i=0;i<=8;i++)mark(163+26.75*i,i%4===0?39:43,48,i%4===0?2.6:1.1);
      for(const [i,t] of (right?['160','250','340']:['0','½','1']).entries())label(t,...pol(32,163+107*i),11);
      label(right?'°F':'FUEL',0,25,9.4,'#cfd3df');hand(right?228:302,46);
      g.restore();
    }
    for(const tach of [false,true]){
      g.save();g.translate(tach?614.12:359.04,234.28);g.scale(.811,.811);
      const radius=118;
      bowl(radius);
      const count=tach?9:10,angle=i=>tach?149+(i+.29)*26.6:149+24.2*i;
      for(let i=0;i<=count*4;i++){
        const a=angle(i/4),major=i%4===0;
        if(a>392.1)continue;
        mark(a,major?100:i%2===0?104:107,112,major?3.1:1.2);
        if(major&&(!tach||i>0)){
          const [x,y]=pol(85,a);
          label(tach?i/4:i*5,x,y,21.2,white,600);
        }
      }
      if(tach){
        label('1/min × 1000',0,-36,10.8);
        label('READY',-73,30,10.4);
        label('OFF',-73,48,10.4);
        for(let j=0;j<3;j++)arc(348+j*14,360+j*14,116,5.3,j?'#ff2531':'#ffbb38');
      }else label('mph',0,-36,13.5);
      // The display in the lower rim masks the underside of the dial.
      g.beginPath();g.moveTo(-97,71);g.lineTo(-33,38);g.lineTo(33,38);g.lineTo(97,71);g.lineTo(65,122);g.lineTo(-65,122);g.closePath();g.fillStyle=dark;g.fill();
      hand(tach?(rpm?angle(rpm/1000):149):angle(mph/20),112);
      g.restore();
    }
    g.save();g.translate(359,303);g.transform(1,0,-.46,1,0,0);
    ['#66bbff','#234ebb','#fa2846'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(-18+i*6,-7,5,14)});
    label('M',2,.5,20,'#fff',900,'left');g.restore();
    label(String(mph),493,297,29,white,650,'right');label('mph',498,302,13,white,500,'left');
    label(gear||'N',614,287,29);
    label('+72 °F',473,335,16);label('10∶24',654,365,14);
    line(438,350,564,350,.9,'#c8d1e5');label('01436   mi    103.8',502,365,13);
    for(const [i,s] of ['Efficient','Sport','Sport'].entries()){
      g.save();g.translate(614,252);g.rotate(rad((1-i)*38));arc(72,108,66,1.55,'#b0c4d6');
      label(s,0,56,9,'#ccd9e8');g.restore();
    }
    if(!running)label('BRAKE',487,256,10,'#ff3d28');
    g.restore();
  }
  function setup(E,gauge,needles=[]){
    const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=800;
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return;
    let current;
    const update=state=>{
      if(current===state.rpm+':'+state.mph)return;
      current=state.rpm+':'+state.mph;
      draw(ctx,state,needles.length>0);
      for(const {speed,item} of needles){
        if(!state.running){
          if(item.rest){item.M=item.rest;delete item.rest}
          continue;
        }
        item.rest??=item.M;
        // Each pointer and its counterweight share a spindle. Gauge
        // artwork and physical geometry use the same zero and tick spacing.
        const angle=speed?state.mph*1.21:(state.rpm/1000+.29)*26.6;
        const a=-rad(angle)/2,s=Math.sin(a);
        const r=M4.quat([-.929518*s,.368776*s,0,Math.cos(a)]);
        const pivot=[.520341,.922472,speed?-.40182:-.301861];
        const shift=M4.mul(M4.tr(...pivot),M4.mul(r,M4.tr(...pivot.map(v=>-v))));
        item.M=M4.mul(item.rest,shift);
      }
      const gl=E.gl;
      if(!gauge.dial){gauge.t=gauge.dial=E.tex(canvas,1);return}
      gl.bindTexture(gl.TEXTURE_2D,gauge.t);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
    update({mph:0,rpm:0,gear:0,running:false});
    E.dials=update;
  }
  return {setup,draw};
})();
