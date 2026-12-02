import * as T from 'three';
import {RoomEnvironment} from './assets/three/RoomEnvironment.js';
import {Reflector} from './assets/three/Reflector.js';
const canvas=document.querySelector('#world'),status=document.querySelector('#scene-status');
let renderer,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,rotation=0,target=0,drag=false,last=0;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0xeeedf6);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const scene=new T.Scene();scene.fog=new T.Fog(0xeeedf6,15,43);
 const camera=new T.PerspectiveCamera(38,1,.1,100),group=new T.Group();scene.add(group);
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;env.dispose();pm.dispose();scene.environmentIntensity=.9;
 scene.add(new T.HemisphereLight(0xf1f2ff,0x6a2d23,2));
 const light=new T.DirectionalLight(0xfff0de,4);light.position.set(-3,7,5);scene.add(light);
 const fill=new T.DirectionalLight(0xf0eaff,2);fill.position.set(4,4,-3);scene.add(fill);
 const curve=new T.CatmullRomCurve3([[-3.4,.5,.8],[-2.5,1,-.4],[-1.25,3.3,-.9],[0,4,0],[1.5,2.6,1.2],[2.8,1,0],[3.4,.45,-1]].map(p=>new T.Vector3(...p)));
 const n=220,m=32,frames=curve.computeFrenetFrames(n,false),positions=[],indices=[];
 for(let i=0;i<=n;i++){
  const u=i/n,p=curve.getPointAt(u),twist=Math.sin(u*Math.PI*2)*.7+u*.65;
  const a=frames.normals[i].clone().multiplyScalar(Math.cos(twist)).addScaledVector(frames.binormals[i],Math.sin(twist));
  const b=new T.Vector3().crossVectors(frames.tangents[i],a).normalize();
  for(let j=0;j<=m;j++){
   const v=j/m-.5,w=v*1.65,pleat=Math.sin(v*Math.PI*10+u*3)*.07*Math.sin(Math.PI*u);
   const q=p.clone().addScaledVector(a,w).addScaledVector(b,pleat);positions.push(q.x,q.y,q.z);
   if(i<n&&j<m){const k=i*(m+1)+j;indices.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2);}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const material=new T.MeshPhysicalMaterial({color:0xeb3619,metalness:.45,roughness:.23,clearcoat:1,clearcoatRoughness:.18,side:T.DoubleSide});
 const sail=new T.Mesh(geometry,material);group.add(sail);
 const water=new Reflector(new T.PlaneGeometry(100,100),{textureWidth:Math.min(innerWidth,1440),textureHeight:Math.min(innerHeight,1000),color:0x7e8ca9});
 water.rotation.x=-Math.PI/2;water.position.y=-.1;scene.add(water);
 water.material.uniforms.uTime={value:0};
 water.material.fragmentShader=water.material.fragmentShader.replace('uniform vec3 color;','uniform vec3 color;\nuniform float uTime;').replace('texture2DProj( tDiffuse, vUv )','texture2D( tDiffuse, vUv.xy / vUv.w + vec2(sin(vUv.y * 130.0 + uTime), cos(vUv.x * 100.0 - uTime)) * 0.0015 )');
 let mobile=false;
 function resize(){mobile=innerWidth<650;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera.position.set(mobile?8:7,mobile?5.2:4.8,mobile?16:10);camera.lookAt(0,1.6,0);}
 addEventListener('resize',resize);resize();
 let elapsed=0,previous=0,frame=0;
 function draw(now){const dt=Math.min((now-previous)/1000,.05);previous=now;if(!paused)elapsed+=dt;rotation+=(target-rotation)*.07;group.rotation.y=rotation+(mobile?.5:0);group.rotation.z=paused?0:Math.sin(elapsed*.3)*.015;water.material.uniforms.uTime.value=elapsed*.4;renderer.render(scene,camera);frame++;window.portScene={ready:true,frame,view:document.querySelector('[data-view][aria-pressed="true"]')?.dataset.view,rotation,paused,triangles:renderer.info.render.triangles};requestAnimationFrame(draw);}
 requestAnimationFrame(draw);canvas.hidden=false;document.body.classList.add('scene-ready');status.textContent='Потяните ленту, чтобы сменить ракурс';
 canvas.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;target+=(e.clientX-last)*.009;last=e.clientX;});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=false;});
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();target+=e.key==='ArrowLeft'?-.22:.22;}if(e.key==='Home'){e.preventDefault();target=0;}});
 for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>{target=Number(button.dataset.angle);for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b===button));status.textContent=button.textContent.trim()+'. Лента поворачивается к выбранному ракурсу.';});
 const pause=document.querySelector('#pause');function setPause(){pause.textContent=paused?'Включить движение':'Остановить движение';pause.setAttribute('aria-pressed',String(paused));}setPause();pause.addEventListener('click',()=>{paused=!paused;setPause();});
}catch(error){status.textContent='Объёмный просмотр недоступен. Программа фестиваля доступна в меню.';document.body.classList.add('scene-unavailable');console.error(error);}
const dialog=document.querySelector('#programme'),open=document.querySelector('#open-programme');open.addEventListener('click',()=>dialog.showModal());document.querySelector('#close-programme').addEventListener('click',()=>dialog.close());
