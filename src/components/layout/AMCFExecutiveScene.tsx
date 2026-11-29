import { useEffect, useRef, useState } from 'react';
import type * as Three from 'three';

// Locally generated studio environment; no CDN, external assets or service calls.
export default function AMCFExecutiveScene(){
 const hostRef=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const host=hostRef.current;
  if(!host||typeof IntersectionObserver==='undefined'||typeof ResizeObserver==='undefined')return;
  let disposed=false,cleanup=()=>{};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  void (async()=>{
   let renderer:Three.WebGLRenderer|undefined;
   try{
    const T=await import('three');
    const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');
    if(disposed)return;
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    const r=renderer;
    r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.3;
    r.setClearColor(0x000000,0);r.transmissionResolutionScale=.5;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,50);
    const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(r),environment=pmrem.fromScene(room,.045);
    scene.environment=environment.texture;scene.environmentIntensity=1.15;room.dispose();pmrem.dispose();
    const model=new T.Group();scene.add(model);
    const gold=new T.MeshStandardMaterial({color:0xcaa366,metalness:1,roughness:.21,envMapIntensity:1.3});
    const bright=new T.MeshStandardMaterial({color:0xf2d8a1,metalness:1,roughness:.15,envMapIntensity:1.4});
    const silver=new T.MeshStandardMaterial({color:0x8eabc3,metalness:.96,roughness:.24,envMapIntensity:1.1});
    const darkMetal=new T.MeshStandardMaterial({color:0x152c44,metalness:.83,roughness:.27});
    const coreMat=new T.MeshPhysicalMaterial({color:0x1d527a,metalness:.28,roughness:.15,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.4});
    const glass=new T.MeshPhysicalMaterial({color:0xb7d6ec,metalness:0,roughness:.075,transmission:.88,thickness:.45,ior:1.48,attenuationColor:new T.Color(0x79adce),attenuationDistance:2.2,clearcoat:1,envMapIntensity:1.0});
    const luminous=new T.MeshStandardMaterial({color:0x9ee5ff,emissive:0x337baf,emissiveIntensity:1.1,metalness:.35,roughness:.24});
    const meshes:Three.Mesh[]=[];
    const mesh=(geo:Three.BufferGeometry,material:Three.Material,parent:Three.Object3D=model)=>{
      const m=new T.Mesh(geo,material);parent.add(m);meshes.push(m);return m;
    };
    // Machined metal sculpture: real thickness, curved edges and nested rings.
    const sculpture=new T.Group();model.add(sculpture);sculpture.position.y=.28;
    const inner=mesh(new T.SphereGeometry(.64,64,40),coreMat,sculpture);
    const shell=mesh(new T.SphereGeometry(.82,64,48),glass,sculpture);
    shell.renderOrder=3;
    const bands=new T.Group();sculpture.add(bands);
    function ring(radius:number,tube:number,material:Three.Material,x:number,y:number,z:number){
     const g=new T.Group();g.rotation.set(x,y,z);bands.add(g);
     mesh(new T.TorusGeometry(radius,tube,18,144),material,g);
     for(const side of [-1,1]){
      const edge=mesh(new T.TorusGeometry(radius,.012,8,120),bright,g);edge.position.z=side*tube*.83;
     }
     return g;
    }
    const outer=ring(1.31,.067,gold,.38,-.44,.39);
    const middle=ring(1.10,.048,silver,1.18,.3,-.64);
    const innerRing=ring(.94,.028,gold,-.76,.7,.12);
    // Small machined details, not simulated activity indicators.
    for(let i=0;i<36;i++){
     const a=i*Math.PI/18;
     const pin=mesh(new T.BoxGeometry(.018,.038,.018),i%3===0?bright:darkMetal,outer);
     pin.position.set(Math.cos(a)*1.31,Math.sin(a)*1.31,.058);pin.rotation.z=a-Math.PI/2;
    }
    for(let i=0;i<3;i++){
      const track=mesh(new T.TorusGeometry(.652,.009,8,100),luminous,inner);
      track.rotation.set(.62+i*.8,i*.9,0);
    }
    // Low, sculpted pedestal, concentric bevel-like stepped metal.
    const baseY=-1.22;
    const plinth=mesh(new T.CylinderGeometry(.94,1.07,.12,96,1),darkMetal);plinth.position.y=baseY;
    const rim=mesh(new T.CylinderGeometry(.96,.98,.035,96),gold);rim.position.y=baseY+.075;
    const top=mesh(new T.CylinderGeometry(.85,.94,.07,96),darkMetal);top.position.y=baseY+.122;
    const collar=mesh(new T.CylinderGeometry(.38,.54,.10,64),silver);collar.position.y=baseY+.205;
    const neck=mesh(new T.CylinderGeometry(.18,.28,.14,48),gold);neck.position.y=baseY+.30;
    // Soft procedural contact shadow, with no downloaded texture.
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
    const ctx=shadowCanvas.getContext('2d');
    let shadowTexture:Three.CanvasTexture|undefined;
    if(ctx){const grad=ctx.createRadialGradient(64,64,4,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.65)');grad.addColorStop(.45,'rgba(0,0,0,.35)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);shadowTexture=new T.CanvasTexture(shadowCanvas);const sh=mesh(new T.PlaneGeometry(3.5,2.4),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=baseY-.075;}
    const key=new T.DirectionalLight(0xf8f5eb,3.2);key.position.set(-3,5,4);scene.add(key);
    const fill=new T.DirectionalLight(0xa5ccff,1.65);fill.position.set(3,1,2);scene.add(fill);
    const rimLight=new T.DirectionalLight(0xffd59b,2.5);rimLight.position.set(2,4,-3);scene.add(rimLight);
    scene.add(new T.HemisphereLight(0xe4f3ff,0x172337,.85));
    let frame=0,last=-1000,visible=true,lost=false,started=0,painted=false;
    let px=0,py=0;
    const canvas=r.domElement;canvas.className='amcf-executive-canvas';canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
    const draw=(t:number)=>{
     if(disposed||lost||!visible||document.hidden)return;
     const w=host.clientWidth,h=host.clientHeight;if(w<2||h<2)return;
     const dpr=Math.min(window.devicePixelRatio||1,1.4,680/w,520/h);
     if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){r.setPixelRatio(dpr);r.setSize(w,h,false);}
     camera.aspect=w/h;camera.updateProjectionMatrix();
     if(!started)started=t;
     const sec=motion.matches?0:(t-started)/1000;
     const x=motion.matches?0:px;
     const y=motion.matches?0:py;
     const distance=5.55*Math.max(1, .84/camera.aspect);
     camera.position.set(x*.37,1.0+y*.22,distance);camera.lookAt(0,.05,0);
     sculpture.rotation.y=.2+Math.sin(sec*.35)*.20;
     middle.rotation.z=-.64+Math.sin(sec*.33)*.12;
     innerRing.rotation.y=.7+Math.sin(sec*.38)*.13;
     r.render(scene,camera);
     if(!painted){painted=true;setReady(true);}
    };
    const loop=(t:number)=>{frame=0;if(disposed||lost||!visible||document.hidden||motion.matches)return;if(t-last>=50){draw(t);last=t;}frame=requestAnimationFrame(loop);};
    const restart=()=>{if(frame)cancelAnimationFrame(frame);frame=0;draw(performance.now());if(!disposed&&!lost&&visible&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(loop);};
    const resize=new ResizeObserver(restart);resize.observe(host);
    const io=new IntersectionObserver(e=>{visible=e[0]?.isIntersecting??false;restart();});io.observe(host);
    const move=(e:PointerEvent)=>{const b=host.getBoundingClientRect();px=T.MathUtils.clamp(2*(e.clientX-b.left)/b.width-1,-1,1);py=T.MathUtils.clamp(1-2*(e.clientY-b.top)/b.height,-1,1);};
    const leave=()=>{px=0;py=0;};
    const onLost=(e:Event)=>{e.preventDefault();lost=true;if(frame)cancelAnimationFrame(frame);frame=0;setReady(false);};
    host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);canvas.addEventListener('webglcontextlost',onLost);
    document.addEventListener('visibilitychange',restart);motion.addEventListener('change',restart);
    cleanup=()=>{if(frame)cancelAnimationFrame(frame);resize.disconnect();io.disconnect();document.removeEventListener('visibilitychange',restart);motion.removeEventListener('change',restart);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);canvas.removeEventListener('webglcontextlost',onLost);const materials=new Set<Three.Material>();meshes.forEach(m=>{m.geometry.dispose();materials.add(m.material as Three.Material);});materials.forEach(m=>m.dispose());shadowTexture?.dispose();environment.dispose();r.dispose();canvas.remove();};
    restart();
   }catch{cleanup();renderer?.dispose();if(!disposed)setReady(false);}
  })();
  return()=>{disposed=true;cleanup();};
 },[]);
 return <div ref={hostRef} className={'amcf-executive-scene'+(ready?' is-ready':'')} aria-hidden="true"/>;
}
