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
    const [{RoomEnvironment},{OrbitControls},{GLTFLoader}]=await Promise.all([import('three/addons/environments/RoomEnvironment.js'),import('three/addons/controls/OrbitControls.js'),import('three/addons/loaders/GLTFLoader.js')]);
    const asset=await new GLTFLoader().loadAsync('/models/amcf-brain.glb');
    if(disposed){asset.scene.traverse(o=>{if((o as Three.Mesh).isMesh){const m=o as Three.Mesh;m.geometry.dispose();(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());}});return;}
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    const r=renderer;
    r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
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
    // Actual source-backed anatomical geometry, not procedural hemisphere approximations.
    const sculpture=new T.Group();model.add(sculpture);
    const anatomy=asset.scene;sculpture.add(anatomy);
    const discarded=new Set<Three.Material>();
    const cortical=new T.MeshPhysicalMaterial({color:0xc68b7c,metalness:0,roughness:.37,clearcoat:.36,clearcoatRoughness:.28,envMapIntensity:.56,sheen:.28,sheenColor:new T.Color(0xe8b6a0),sheenRoughness:.65});
    const cerebellar=new T.MeshPhysicalMaterial({color:0xa56757,metalness:0,roughness:.43,clearcoat:.23,envMapIntensity:.55});
    const stemMat=new T.MeshPhysicalMaterial({color:0xc3a08a,metalness:0,roughness:.45,clearcoat:.18,envMapIntensity:.45});
    anatomy.traverse(o=>{
      if(!(o as Three.Mesh).isMesh)return;
      const m=o as Three.Mesh;const name=(m.name+' '+(m.parent?.name||'')).toLowerCase();
      (Array.isArray(m.material)?m.material:[m.material]).forEach(x=>discarded.add(x));
      // Deep hippocampal and ventricular models must not obscure the outer surface.
      if(/hippocamp|ventric|aqueduct/.test(name))m.visible=false;
      m.material=/cerebell/.test(name)?cerebellar:/midbrain|pons|medulla|brainstem/.test(name)?stemMat:cortical;
      meshes.push(m);
    });
    discarded.forEach(m=>m.dispose());
    anatomy.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(anatomy),dimensions=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    const size=Math.max(dimensions.x,dimensions.y,dimensions.z);if(!Number.isFinite(size)||size<=0)throw Error('Invalid anatomy dimensions');
    const scale=2.66/size;anatomy.scale.multiplyScalar(scale);anatomy.position.sub(center.multiplyScalar(scale));
    sculpture.rotation.y=Math.PI*.39;sculpture.position.y=-.64+dimensions.y*scale*.5;
    // One slender warm metallic orbital accent; not anatomy or simulated activity.
    const neuralOrbit=mesh(new T.TorusGeometry(1.44,.012,12,160),bright);
    neuralOrbit.rotation.set(Math.PI*.42,.13,-.24);neuralOrbit.position.y=.18;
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
    const key=new T.DirectionalLight(0xffeee0,3.0);key.position.set(-3,5,4);scene.add(key);
    const fill=new T.DirectionalLight(0xc9dfff,1.1);fill.position.set(3,1,2);scene.add(fill);
    const rimLight=new T.DirectionalLight(0xffd59b,2.4);rimLight.position.set(2,4,-3);scene.add(rimLight);
    scene.add(new T.HemisphereLight(0xe4f3ff,0x172337,.45));
    let frame=0,visible=true,lost=false,painted=false,dirty=true,last=-1000;
    const canvas=r.domElement;canvas.className='amcf-executive-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label','Cérebro de inteligência 3D interativo. Arraste para girar, use a roda ou os botões para ampliar. Setas giram a vista. Home restaura.');host.appendChild(canvas);
    const controls=new OrbitControls(camera,canvas);
    controls.target.set(0,.04,0);controls.enablePan=false;controls.enableDamping=!motion.matches;controls.dampingFactor=.14;controls.rotateSpeed=.72;controls.zoomSpeed=.78;controls.minDistance=3.8;controls.maxDistance=10;controls.minPolarAngle=.28;controls.maxPolarAngle=Math.PI*.52;
    const initial=()=>{const aspect=Math.max(.4,host.clientWidth/Math.max(1,host.clientHeight));camera.position.set(.65,.65,5.9*Math.max(1,.88/aspect));controls.update();controls.saveState();};
    initial();
    const draw=()=>{
     if(disposed||lost||!visible||document.hidden)return;
     const w=host.clientWidth,h=host.clientHeight;if(w<2||h<2)return;
     const dpr=Math.min(window.devicePixelRatio||1,1.8,980/w,750/h);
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
