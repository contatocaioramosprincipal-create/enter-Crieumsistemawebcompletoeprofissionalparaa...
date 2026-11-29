import { useEffect, useRef, useState } from 'react';
import type * as Three from 'three';
import { RotateCcw, Minus, Plus, Move, RotateCw } from 'lucide-react';

// Locally generated studio environment; no CDN, external assets or service calls.
export default function AMCFExecutiveScene(){
 const hostRef=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const actions=useRef<{reset:()=>void;zoom:(factor:number)=>void;turn:()=>void}|null>(null);
 useEffect(()=>{
  const host=hostRef.current;
  if(!host||typeof IntersectionObserver==='undefined'||typeof ResizeObserver==='undefined')return;
  let disposed=false,cleanup=()=>{};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  void (async()=>{
   let renderer:Three.WebGLRenderer|undefined;
   try{
    const T=await import('three');
    const [{RoomEnvironment},{OrbitControls}]=await Promise.all([import('three/addons/environments/RoomEnvironment.js'),import('three/addons/controls/OrbitControls.js')]);
    if(disposed)return;
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    const r=renderer;
    r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.98;
    r.setClearColor(0x000000,0);r.transmissionResolutionScale=.72;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,50);
    const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(r),environment=pmrem.fromScene(room,.045);
    scene.environment=environment.texture;scene.environmentIntensity=.92;room.dispose();pmrem.dispose();
    const model=new T.Group();scene.add(model);
    const brushCanvas=document.createElement('canvas');brushCanvas.width=256;brushCanvas.height=128;
    const bc=brushCanvas.getContext('2d');
    let brush:Three.CanvasTexture|undefined;
    if(bc){for(let i=0;i<128;i++){const v=180+Math.round(45*(.5+.5*Math.sin(i*9.71)));bc.fillStyle='rgb('+v+','+v+','+v+')';bc.fillRect(0,i,256,1);}brush=new T.CanvasTexture(brushCanvas);brush.wrapS=brush.wrapT=T.RepeatWrapping;brush.repeat.set(4,3);brush.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy());}
    const gold=new T.MeshStandardMaterial({color:0xb88a40,metalness:1,roughness:.29,roughnessMap:brush??null,bumpMap:brush??null,bumpScale:.006,envMapIntensity:1.05});
    const bright=new T.MeshStandardMaterial({color:0xd6b67b,metalness:1,roughness:.19,envMapIntensity:1.15});
    const silver=new T.MeshStandardMaterial({color:0x7793aa,metalness:1,roughness:.28,roughnessMap:brush??null,bumpMap:brush??null,bumpScale:.004,envMapIntensity:1.05});
    const darkMetal=new T.MeshStandardMaterial({color:0x152c44,metalness:.83,roughness:.27});
    const meshes:Three.Mesh[]=[];
    const mesh=(geo:Three.BufferGeometry,material:Three.Material,parent:Three.Object3D=model)=>{
      const m=new T.Mesh(geo,material);parent.add(m);meshes.push(m);return m;
    };
    // Stylized sculptural brain, not a medical diagnostic/anatomical model.
    const sculpture=new T.Group();model.add(sculpture);sculpture.position.y=.35;sculpture.rotation.y=-.62;
    const tissue=new T.MeshPhysicalMaterial({color:0x527c9f,metalness:.36,roughness:.29,clearcoat:1,clearcoatRoughness:.18,envMapIntensity:1.1});
    const groove=new T.MeshStandardMaterial({color:0x21415d,metalness:.3,roughness:.42});
    const trace=new T.MeshStandardMaterial({color:0xffd18a,emissive:0xdba051,emissiveIntensity:1.5,metalness:.65,roughness:.25});
    const dot=new T.MeshStandardMaterial({color:0xffe7b1,emissive:0xffac44,emissiveIntensity:2.1,roughness:.28});
    // Each hemisphere has a convoluted surface defined by smooth procedural folds.
    const point=(side:number,u:number,v:number,offset=0)=>{
     const x=Math.sin(u)*Math.cos(v),y=Math.cos(u),z=Math.sin(u)*Math.sin(v);
     const f=1+.048*Math.sin(17*z+5*Math.sin(9*y)+3*Math.cos(8*x))+.038*Math.sin(23*y+4*Math.sin(13*x)+3*Math.sin(11*z))+.016*Math.cos(39*z+13*y);
     const a=Math.max(-.92,x);
     return new T.Vector3(side*(.55+a*.54*(f+offset)),y*.79*(f+offset)+.055*z,z*1.04*(f+offset));
    };
    for(const side of [-1,1]){
     const geo=new T.SphereGeometry(1,132,100);
     const pos=geo.attributes.position;
     for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const u=Math.acos(T.MathUtils.clamp(y,-1,1)),v=Math.atan2(z,x);const p=point(side,u,v);pos.setXYZ(i,p.x,p.y,p.z);}
     geo.computeVertexNormals();if(side===-1){const idx=geo.index;if(idx)for(let i=0;i<idx.count;i+=3){const x=idx.getX(i+1);idx.setX(i+1,idx.getX(i+2));idx.setX(i+2,x);}geo.computeVertexNormals();}
     mesh(geo,tissue,sculpture);
     // Visible shallow sulci and luminous network paths on the outer surface.
     for(let j=0;j<12;j++){const pts:Three.Vector3[]=[];for(let i=0;i<=65;i++){const t=i/65;const u=.36+t*2.32;const v=-1.36+j*.244+.115*Math.sin(t*15+j*.81)+.055*Math.sin(t*33+j);pts.push(point(side,u,v,.01));}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,.012,5,false),groove,sculpture);}
     for(let j=0;j<5;j++){const pts:Three.Vector3[]=[];for(let i=0;i<=42;i++){const t=i/42;const u=.48+t*2.04+.06*Math.sin(t*18+j);const v=-1.22+j*.55+.24*Math.sin(t*8+j*1.7);pts.push(point(side,u,v,.045));}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.008,6,false),trace,sculpture);for(const k of [8,23,37]){const m=mesh(new T.SphereGeometry(.027,10,8),dot,sculpture);m.position.copy(pts[k]);}}
    }
    // Cerebellar folds and brainstem.
    for(let i=0;i<12;i++){const m=mesh(new T.SphereGeometry(1,24,16),tissue,sculpture);m.scale.set(.46-Math.abs(i-5.5)*.014,.075,.31);m.position.set(0,-.50-i*.033,-.55);}
    const stem=mesh(new T.CylinderGeometry(.14,.10,.49,32),tissue,sculpture);stem.position.set(0,-.83,-.17);stem.rotation.x=-.18;
    const neuralOrbit=mesh(new T.TorusGeometry(1.22,.018,10,120),gold,sculpture);neuralOrbit.rotation.x=Math.PI/2+.2;neuralOrbit.position.y=-.29;
    const orbit2=mesh(new T.TorusGeometry(1.32,.009,8,120),bright,sculpture);orbit2.rotation.x=Math.PI/2-.34;orbit2.rotation.y=.38;orbit2.position.y=-.18;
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
    const key=new T.DirectionalLight(0xf8f5eb,2.1);key.position.set(-3,5,4);scene.add(key);
    const fill=new T.DirectionalLight(0xa5ccff,.95);fill.position.set(3,1,2);scene.add(fill);
    const rimLight=new T.DirectionalLight(0xffd59b,1.7);rimLight.position.set(2,4,-3);scene.add(rimLight);
    scene.add(new T.HemisphereLight(0xe4f3ff,0x172337,.45));
    let frame=0,visible=true,lost=false,painted=false,dirty=true,last=-1000;
    const canvas=r.domElement;canvas.className='amcf-executive-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label','Cérebro de inteligência 3D interativo. Arraste para girar, use a roda ou os botões para ampliar. Setas giram a vista. Home restaura.');host.appendChild(canvas);
    const controls=new OrbitControls(camera,canvas);
    controls.target.set(0,.04,0);controls.enablePan=false;controls.enableDamping=!motion.matches;controls.dampingFactor=.14;controls.rotateSpeed=.72;controls.zoomSpeed=.78;controls.minDistance=3.8;controls.maxDistance=10;controls.minPolarAngle=.28;controls.maxPolarAngle=Math.PI*.52;
    const initial=()=>{const aspect=Math.max(.4,host.clientWidth/Math.max(1,host.clientHeight));camera.position.set(.65,1.1,6.15*Math.max(1,.82/aspect));controls.update();controls.saveState();};
    initial();
    const draw=()=>{
     if(disposed||lost||!visible||document.hidden)return;
     const w=host.clientWidth,h=host.clientHeight;if(w<2||h<2)return;
     const dpr=Math.min(window.devicePixelRatio||1,1.7,880/w,680/h);
     const dw=Math.floor(w*dpr),dh=Math.floor(h*dpr);
     if(canvas.width!==dw||canvas.height!==dh){r.setPixelRatio(dpr);r.setSize(w,h,false);}
     if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix();}
     r.render(scene,camera);
     if(!painted){painted=true;setReady(true);}
    };
    const schedule=()=>{dirty=true;if(!frame&&!disposed&&!lost&&visible&&!document.hidden)frame=requestAnimationFrame(tick);};
    function tick(t:number){frame=0;if(disposed||lost||!visible||document.hidden)return;if(t-last<32){frame=requestAnimationFrame(tick);return;}last=t;const pending=dirty;dirty=false;const changed=controls.update();if(pending||changed)draw();if((dirty||changed)&&!frame)frame=requestAnimationFrame(tick);}
    controls.addEventListener('change',schedule);
    const restart=()=>{if(frame)cancelAnimationFrame(frame);frame=0;if(!disposed&&!lost&&visible&&!document.hidden)schedule();};
    const resize=new ResizeObserver(restart);resize.observe(host);
    const io=new IntersectionObserver(e=>{visible=e[0]?.isIntersecting??false;restart();});io.observe(host);
    const reset=()=>{controls.reset();schedule();};
    const zoom=(factor:number)=>{const delta=camera.position.clone().sub(controls.target);const distance=T.MathUtils.clamp(delta.length()*factor,controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(delta.setLength(distance));controls.update();schedule();};
    const orbit=(yaw:number,pitch=0)=>{const sphere=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));sphere.theta+=yaw;sphere.phi=T.MathUtils.clamp(sphere.phi+pitch,controls.minPolarAngle,controls.maxPolarAngle);camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(sphere));controls.update();schedule();};
    actions.current={reset,zoom,turn:()=>orbit(Math.PI/4)};
    const keydown=(e:KeyboardEvent)=>{switch(e.key){case 'ArrowLeft':orbit(-.15);break;case 'ArrowRight':orbit(.15);break;case 'ArrowUp':orbit(0,-.12);break;case 'ArrowDown':orbit(0,.12);break;case '+':case '=':zoom(.85);break;case '-':zoom(1.18);break;case 'Home':reset();break;default:return;}e.preventDefault();};
    const onLost=(e:Event)=>{e.preventDefault();lost=true;if(frame)cancelAnimationFrame(frame);frame=0;actions.current=null;setReady(false);};
    const onMotion=()=>{controls.enableDamping=!motion.matches;restart();};
    canvas.addEventListener('keydown',keydown);canvas.addEventListener('webglcontextlost',onLost);
    document.addEventListener('visibilitychange',restart);motion.addEventListener('change',onMotion);
    cleanup=()=>{actions.current=null;if(frame)cancelAnimationFrame(frame);resize.disconnect();io.disconnect();document.removeEventListener('visibilitychange',restart);motion.removeEventListener('change',onMotion);canvas.removeEventListener('keydown',keydown);canvas.removeEventListener('webglcontextlost',onLost);controls.removeEventListener('change',schedule);controls.dispose();const materials=new Set<Three.Material>();meshes.forEach(m=>{m.geometry.dispose();materials.add(m.material as Three.Material);});materials.forEach(m=>m.dispose());brush?.dispose();shadowTexture?.dispose();environment.dispose();r.dispose();canvas.remove();};
    restart();
   }catch{cleanup();renderer?.dispose();if(!disposed)setReady(false);}
  })();
  return()=>{disposed=true;cleanup();};
 },[]);
 return <><div ref={hostRef} className={'amcf-executive-scene'+(ready?' is-ready':'')} aria-hidden={!ready}/>{ready&&<div className="amcf-model-toolbar" aria-label="Controles do cérebro 3D"><span className="amcf-model-hint"><Move size={13}/> Arraste para girar</span><button type="button" title="Girar 45 graus" aria-label="Girar 45 graus" onClick={()=>actions.current?.turn()}><RotateCw size={15}/></button><button type="button" title="Aproximar" aria-label="Aproximar" onClick={()=>actions.current?.zoom(.82)}><Plus size={15}/></button><button type="button" title="Afastar" aria-label="Afastar" onClick={()=>actions.current?.zoom(1.22)}><Minus size={15}/></button><button type="button" title="Restaurar vista" aria-label="Restaurar vista" onClick={()=>actions.current?.reset()}><RotateCcw size={15}/></button></div>}</>;
}
