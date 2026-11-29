import { useEffect, useRef, useState } from 'react';

const vertex = 'attribute vec2 aPosition; void main(){gl_Position=vec4(aPosition,0.,1.);}';
const fragment = [
 'precision highp float;',
 'uniform vec2 uSize;',
 'uniform vec2 uPointer;',
 'uniform float uTime;',
 'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
 'float torus(vec3 p,float r,float w){return length(vec2(length(p.xz)-r,p.y))-w;}',
 'vec2 closer(vec2 a,vec2 b){return a.x<b.x?a:b;}',
 'vec2 scene(vec3 p){',
 ' p.y-=0.10+0.045*sin(uTime*.65);',
 ' p.xz=rot(uTime*.15+uPointer.x*.24)*p.xz;',
 ' vec2 h=vec2(length(p)-.72,1.);',
 ' vec3 q=p;q.xy=rot(.73)*q.xy;q.yz=rot(.47)*q.yz;',
 ' h=closer(h,vec2(torus(q,1.025,.064),2.));',
 ' q=p;q.xy=rot(-.8)*q.xy;q.xz=rot(.54)*q.xz;q.yz=rot(-.6)*q.yz;',
 ' h=closer(h,vec2(torus(q,1.18,.034),3.));',
 ' q=p;q.xy=rot(1.12)*q.xy;q.yz=rot(-.68)*q.yz;',
 ' h=closer(h,vec2(torus(q,.91,.025),2.));',
 ' return h;',
 '}',
 'vec3 normalAt(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));}',
 'vec3 env(vec3 d){',
 ' vec3 v=vec3(.035,.065,.11)+vec3(.11,.21,.34)*max(d.y,0.);',
 ' v+=vec3(1.9,1.75,1.40)*pow(max(dot(d,normalize(vec3(-.65,.8,.7))),0.),23.);',
 ' v+=vec3(.33,.72,1.4)*pow(max(dot(d,normalize(vec3(.8,.25,.3))),0.),10.);',
 ' v+=vec3(.7,.88,1.08)*pow(max(dot(d,normalize(vec3(.15,.9,-.7))),0.),40.);return v;',
 '}',
 'void main(){',
 ' vec2 uv=(2.*gl_FragCoord.xy-uSize)/uSize.y;',
 ' vec3 ro=vec3(uPointer.x*.22,.27+uPointer.y*.12,4.8);',
 ' vec3 fw=normalize(vec3(0.,.05,0.)-ro);vec3 rt=normalize(cross(fw,vec3(0.,1.,0.)));vec3 up=cross(rt,fw);',
 ' vec3 rd=normalize(fw*1.72+rt*uv.x+up*uv.y);',
 ' float b=dot(ro,rd);float disc=b*b-dot(ro,ro)+1.5*1.5;',
 ' if(disc<0.){gl_FragColor=vec4(0.);return;}',
 ' float t=max(0.,-b-sqrt(disc));float end=-b+sqrt(disc);float id=0.;bool hit=false;',
 ' for(int i=0;i<76;i++){vec2 h=scene(ro+t*rd);if(h.x<.0015){hit=true;id=h.y;break;}t+=max(h.x*.78,.002);if(t>end)break;}',
 ' if(!hit){gl_FragColor=vec4(0.);return;}',
 ' vec3 p=ro+t*rd;vec3 n=normalAt(p);vec3 v=-rd;vec3 l=normalize(vec3(-.7,1.,.9));',
 ' vec3 refl=reflect(rd,n);float ndv=max(dot(n,v),0.);float fres=pow(1.-ndv,4.);float lam=max(dot(n,l),0.);',
 ' vec3 base;vec3 color;',
 ' if(id<1.5){',
 '  vec3 q=normalize(p-vec3(0.,.10+.045*sin(uTime*.65),0.));',
 '  float lat=asin(clamp(q.y,-1.,1.));float lon=atan(q.z,q.x)+uTime*.15;',
 '  float grid=pow(abs(sin(lat*18.)),30.)+pow(abs(sin(lon*12.)),34.);',
 '  base=vec3(.025,.085,.17)+vec3(.01,.055,.1)*grid;',
 '  color=base*(.65+lam*.95)+env(refl)*(.24+.67*fres);',
 '  color+=vec3(.035,.18,.35)*max(0.,1.-abs(q.y)*1.2)*.24;',
 ' }else{',
 '  base=id<2.5?vec3(.83,.57,.24):vec3(.28,.45,.68);',
 '  float brush=.92+.08*sin(p.y*280.+p.x*160.);',
 '  color=base*brush*(.14+.22*lam)+env(refl)*base*(.65+.35*fres);',
 ' }',
 ' float ao=clamp(scene(p+n*.08).x/.08,0.,1.);color*=.70+.30*ao;',
 ' color=color/(color+vec3(.85));color=pow(max(color,vec3(0.)),vec3(.4545));',
 ' gl_FragColor=vec4(color,1.);',
 '}',
].join('\n');

export default function AMCFRealisticCore(){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const canvas=canvasRef.current;
  if(!canvas)return;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl||typeof ResizeObserver==='undefined'||typeof IntersectionObserver==='undefined')return;
  const shaders:WebGLShader[]=[];
  let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,raf=0,disposed=false;
  let visible=true,intersecting=true,lastFrame=-1000,origin=0,painted=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=[0,0];
  const makeShader=(type:number,source:string)=>{
   const s=gl.createShader(type);if(!s)throw new Error('shader');
   shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('shader compilation');
   return s;
  };
  let size:WebGLUniformLocation|null,time:WebGLUniformLocation|null,mouse:WebGLUniformLocation|null;
  try{
   program=gl.createProgram();if(!program)throw new Error('program');
   gl.attachShader(program,makeShader(gl.VERTEX_SHADER,vertex));
   gl.attachShader(program,makeShader(gl.FRAGMENT_SHADER,fragment));
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('link');
   gl.useProgram(program);
   buffer=gl.createBuffer();if(!buffer)throw new Error('buffer');
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const loc=gl.getAttribLocation(program,'aPosition');if(loc<0)throw new Error('attribute');
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   size=gl.getUniformLocation(program,'uSize');time=gl.getUniformLocation(program,'uTime');mouse=gl.getUniformLocation(program,'uPointer');
  }catch{
   if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer);shaders.forEach(s=>gl.deleteShader(s));return;
  }
  const draw=(stamp:number)=>{
   if(disposed||!visible||!intersecting||document.hidden||gl.isContextLost())return;
   const w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2)return;
   const scale=Math.min(1.25,window.devicePixelRatio||1,460/w,340/h);
   const dw=Math.max(2,Math.round(w*scale)),dh=Math.max(2,Math.round(h*scale));
   if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;}
   if(!origin)origin=stamp;
   gl.viewport(0,0,dw,dh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform2f(size,dw,dh);gl.uniform1f(time,motion.matches?0:(stamp-origin)/1000);gl.uniform2f(mouse,motion.matches?0:pointer[0],motion.matches?0:pointer[1]);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(!painted){painted=true;setReady(true);}
  };
  const tick=(stamp:number)=>{
   raf=0;if(disposed||!visible||!intersecting||document.hidden||motion.matches)return;
   if(stamp-lastFrame>=48){draw(stamp);lastFrame=stamp;}
   raf=requestAnimationFrame(tick);
  };
  const restart=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(disposed||!visible||!intersecting||document.hidden)return;draw(performance.now());if(!motion.matches)raf=requestAnimationFrame(tick);};
  const resize=new ResizeObserver(restart);resize.observe(canvas);
  const io=new IntersectionObserver(entries=>{intersecting=entries[0]?.isIntersecting??false;restart();});io.observe(canvas);
  const onVisibility=()=>restart();
  const onPointer=(e:PointerEvent)=>{if(motion.matches)return;const r=canvas.getBoundingClientRect();pointer[0]=Math.max(-1,Math.min(1,(e.clientX-r.left)/Math.max(r.width,1)*2-1));pointer[1]=Math.max(-1,Math.min(1,1-(e.clientY-r.top)/Math.max(r.height,1)*2));};
  const resetPointer=()=>{pointer[0]=0;pointer[1]=0;};
  const lost=(e:Event)=>{e.preventDefault();visible=false;setReady(false);if(raf)cancelAnimationFrame(raf);raf=0;};
  document.addEventListener('visibilitychange',onVisibility);motion.addEventListener('change',restart);
  canvas.addEventListener('pointermove',onPointer);canvas.addEventListener('pointerleave',resetPointer);canvas.addEventListener('webglcontextlost',lost);
  restart();
  return()=>{disposed=true;if(raf)cancelAnimationFrame(raf);resize.disconnect();io.disconnect();document.removeEventListener('visibilitychange',onVisibility);motion.removeEventListener('change',restart);canvas.removeEventListener('pointermove',onPointer);canvas.removeEventListener('pointerleave',resetPointer);canvas.removeEventListener('webglcontextlost',lost);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));};
 },[]);
 return <canvas ref={canvasRef} className={'amcf-realistic-canvas'+(ready?' is-ready':'')} aria-hidden="true"/>;
}
