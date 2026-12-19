// CreaPlástica 3D · beta 1.0 · Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {OrbitControls} from './lib/OrbitControls.js';
import {TransformControls} from './lib/TransformControls.js';
import {STLExporter} from './lib/STLExporter.js';
import ManifoldModule from './lib/manifold.js';
import {mergeVertices} from './lib/BufferGeometryUtils.js';
import {STLLoader} from './lib/STLLoader.js';
import {TextGeometry} from './lib/TextGeometry.js';
import {FontLoader} from './lib/FontLoader.js';
import {OBJExporter} from './lib/OBJExporter.js';
import {GLTFExporter} from './lib/GLTFExporter.js';
import {qrcode} from './lib/qrcode.js';

THREE.Object3D.DEFAULT_UP.set(0,0,1);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const view=$('#view'),D2R=Math.PI/180,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),r1=v=>Math.round(v*10)/10;
const fmt=v=>(Math.abs(v-Math.round(v))<.05?String(Math.round(v)):v.toFixed(1)).replace('.',',');

/* ---------- booleanas (manifold), se carga en paralelo ---------- */
let MF=null;ManifoldModule().then(w=>{w.setup();MF=w;console.info('manifold listo');}).catch(err=>console.error('No se han podido cargar las operaciones booleanas',err));

/* ---------- escena ---------- */
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});}catch(e){view.innerHTML='<div style="max-width:460px;margin:12vh auto;padding:22px;background:#fff;border:1px solid #dcd6c8;border-radius:16px;font:15px/1.5 Inter,sans-serif"><b style="font-size:17px">Este navegador no puede mostrar el 3D</b><p>CreaPlástica 3D necesita WebGL, que está desactivado o no lo admite este equipo. Prueba con Chrome, Edge o Firefox actualizados, o activa la aceleración por hardware en la configuración del navegador.</p></div>';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
view.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xE3E9F1);scene.fog=new THREE.Fog(0xE3E9F1,2200,7000);
const pcam=new THREE.PerspectiveCamera(30,1,1,20000),ocam=new THREE.OrthographicCamera(-1,1,1,-1,-10000,20000);
let cam=pcam;pcam.position.set(-420,-620,420);ocam.position.copy(pcam.position);
const orbit=new OrbitControls(cam,renderer.domElement);orbit.target.set(0,0,40);orbit.enableDamping=true;orbit.dampingFactor=.12;
orbit.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.PAN};orbit.maxPolarAngle=Math.PI*.995;
scene.add(new THREE.HemisphereLight(0xf0f4fb,0x7d8597,1.1));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-1100,right:1100,top:1100,bottom:-1100,near:10,far:5000});sun.shadow.bias=-.0006;sun.shadow.normalBias=.15;
scene.add(sun,sun.target);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000),new THREE.MeshLambertMaterial({color:0xD6DBE3}));ground.receiveShadow=true;ground.position.z=-.05;scene.add(ground);
const grid=new THREE.Group();scene.add(grid);
(function(){const mk=(step,size,col,op)=>{const p=[];for(let v=-size;v<=size;v+=step){p.push(v,-size,0,v,size,0,-size,v,0,size,v,0);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));};
 grid.add(mk(10,500,0x8FA6C4,.28),mk(100,500,0x4E6E9E,.42));grid.children.forEach(c=>c.position.z=.02);})();
const axes=new THREE.Group();scene.add(axes);
[[0xd6402b,[1,0,0]],[0x2f9d5b,[0,1,0]],[0x2f6fd6,[0,0,1]]].forEach(([c,v])=>{
 const g=new THREE.BufferGeometry().setFromPoints([V3(),V3(...v).multiplyScalar(5000)]);axes.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:c})));
 const g2=new THREE.BufferGeometry().setFromPoints([V3(),V3(...v).multiplyScalar(-5000)]);const l=new THREE.Line(g2,new THREE.LineDashedMaterial({color:c,dashSize:12,gapSize:10,transparent:true,opacity:.55}));l.computeLineDistances();axes.add(l);});
axes.children.forEach(c=>c.position.z=.08);


/* ---------- piezas ---------- */
const TYPES={
 box:{n:'Prisma rectangular',p:{w:60,d:40,h:30},f:[['w','Ancho (X)'],['d','Fondo (Y)'],['h','Alto (Z)']],m:'ancho;fondo;alto'},
 cyl:{n:'Cilindro',p:{r:20,h:40},f:[['r','Radio'],['h','Altura']],m:'radio;altura'},
 cone:{n:'Cono',p:{r:20,h:45},f:[['r','Radio de la base'],['h','Altura']],m:'radio;altura'},
 pyr:{n:'Pirámide',p:{l:40,h:45,n:4},f:[['l','Lado de la base'],['h','Altura'],['n','Lados']],m:'lado;altura;lados'},
 hex:{n:'Prisma hexagonal',p:{l:20,h:40},f:[['l','Lado'],['h','Altura']],m:'lado;altura'},
 sph:{n:'Esfera',p:{r:20},f:[['r','Radio']],m:'radio'},
 ext:{n:'Pieza extruida',p:{pts:[],h:0},f:[['h','Altura de extrusión']],m:'altura'},
 rev:{n:'Pieza de revolución',p:{pts:[]},f:[],m:''},
 mesh:{n:'Pieza combinada',p:{},f:[],m:''},
 txt:{n:'Texto en 3D',p:{s:'Texto',size:20,h:6},f:[['size','Altura de letra'],['h','Grosor']],m:'altura;grosor'},
 dim:{n:'Cota',p:{},f:[],m:''}};
let FONT=null;new FontLoader().load('fonts/lexend600.typeface.json',f=>{FONT=f;objs.filter(o=>o.type==='txt').forEach(o=>{build(o);});},undefined,()=>console.error('No se ha podido cargar la fuente del texto'));
const COLORS=['#F2F4F7','#8FA6C4','#B5584A','#D8B04A','#4F6F65','#4E6E9E','#C98E7F','#E8D49A','#9FB5AC','#343A56'];
let objs=[],sel=null,nid=1,tool='select',edgesOn=true,snap=true,ver=0;
let LAYERS=[{n:'Capa 1',v:true}];const vis=o=>!o.hid&&(LAYERS[o.L||0]||LAYERS[0]).v!==false;
const isSolid=o=>o.type!=='dim',solids=()=>objs.filter(o=>isSolid(o)&&vis(o));
const regPts=(n,R,a0)=>Array.from({length:n},(_,i)=>{const a=(a0+i*360/n)*D2R;return [R*Math.cos(a),R*Math.sin(a)];});
const area=pts=>pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2;
const ccw=pts=>area(pts)<0?[...pts].reverse():pts;
function polyOf(o){const p=o.p;if(o.type==='hex')return regPts(6,p.l,0);if(o.type==='pyr'){const n=Math.max(3,Math.round(p.n));return regPts(n,p.l/(2*Math.sin(Math.PI/n)),-90-180/n);}return p.pts;}
const shapeOf=pts=>new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y)));
function geoFor(o){const p=o.p;let g;
 switch(o.type){
  case 'box':g=new THREE.BoxGeometry(p.w,p.d,p.h);g.translate(0,0,p.h/2);break;
  case 'cyl':g=new THREE.CylinderGeometry(p.r,p.r,p.h,64);g.rotateX(Math.PI/2);g.translate(0,0,p.h/2);break;
  case 'cone':g=new THREE.CylinderGeometry(0,p.r,p.h,64);g.rotateX(Math.PI/2);g.translate(0,0,p.h/2);break;
  case 'sph':g=new THREE.SphereGeometry(p.r,48,32);g.translate(0,0,p.r);break;
  case 'hex':g=new THREE.ExtrudeGeometry(shapeOf(polyOf(o)),{depth:p.h,bevelEnabled:false});break;
  case 'ext':g=p.h>.01?new THREE.ExtrudeGeometry(shapeOf(p.pts),{depth:p.h,bevelEnabled:false,curveSegments:1}):new THREE.ShapeGeometry(shapeOf(p.pts));break;
  case 'pyr':{const b=polyOf(o),v=[];const n=b.length;for(let i=0;i<n;i++){const a=b[i],c=b[(i+1)%n];v.push(a[0],a[1],0,c[0],c[1],0,0,0,p.h);v.push(0,0,0,c[0],c[1],0,a[0],a[1],0);}
   g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();break;}
  case 'rev':g=new THREE.LatheGeometry(p.pts.map(([r,z])=>new THREE.Vector2(Math.max(0,r),z)),64);g.rotateX(Math.PI/2);break;
  case 'txt':{if(!FONT){g=new THREE.BoxGeometry(.01,.01,.01);break;}g=new TextGeometry(p.s&&p.s.trim()?p.s:' ',{font:FONT,size:p.size,depth:p.h,curveSegments:5});g.rotateX(Math.PI/2);g.computeBoundingBox();const bb=g.boundingBox;g.translate(-(bb.min.x+bb.max.x)/2,-(bb.min.y+bb.max.y)/2,-bb.min.z);break;}
  case 'mesh':g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.v,3));g.setIndex(p.t);g=g.toNonIndexed();g.computeVertexNormals();break;}
 return g;}
const textSprite=t=>{const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.roundRect(28,14,200,68,14);x.fill();x.fillStyle='#1d1b18';x.font='700 50px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,50);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,sizeAttenuation:false}));s.scale.set(.075,.028,1);s.renderOrder=20;return s;};
function buildDim(o){const a=V3(...o.p.a),b=V3(...o.p.b),off=V3(...o.p.o),A=a.clone().add(off),B=b.clone().add(off),u=B.clone().sub(A).normalize(),w=off.lengthSq()>0?off.clone().normalize():V3(0,0,1),ex=w.clone().multiplyScalar(3);
 const pts=[a,A.clone().add(ex),b,B.clone().add(ex),A,B];const ar=(P,s)=>{const q=P.clone().addScaledVector(u,6*s);pts.push(P,q.clone().addScaledVector(w,2),P,q.clone().addScaledVector(w,-2));};ar(A,1);ar(B,-1);
 const g=new THREE.Group(),ls=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x1d1b18}));g.add(ls);
 const s=textSprite(fmt(a.distanceTo(b)));s.position.copy(A).add(B).multiplyScalar(.5).addScaledVector(w,4);s.userData.o=o;g.add(s);g.userData.o=o;return g;}
function build(o){if(o.mesh){scene.remove(o.mesh);o.mesh.traverse(c=>{c.geometry&&c.geometry.dispose();});}ver++;
 if(o.type==='dim'){o.mesh=buildDim(o);scene.add(o.mesh);return o;}
 let g=geoFor(o);const flat=o.type==='ext'&&o.p.h<=.01||!!o.p.open,MT=MATS[o.mat]||null;if(MT&&MT.tex)g=boxUV(g);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:o.c,roughness:MT?MT.rough:.82,metalness:MT?MT.metal:0,map:MT&&MT.tex?texOf(o.mat):null,polygonOffset:true,polygonOffsetFactor:flat&&!o.p.open?-2:1,polygonOffsetUnits:flat&&!o.p.open?-2:1,side:flat?THREE.DoubleSide:THREE.FrontSide,flatShading:o.type==='pyr',transparent:flat&&!o.p.open||o.mat==='vidrio',opacity:o.mat==='vidrio'?.38:flat&&!o.p.open?.85:1,depthWrite:o.mat!=='vidrio'}));
 m.castShadow=!(o.type==='ext'&&o.p.h<=.01);m.receiveShadow=true;m.userData.o=o;
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,28),new THREE.LineBasicMaterial({color:0x1F2433}));e.visible=edgesOn;e.raycast=()=>{};m.add(e);
 const cap=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xB5584A,side:THREE.BackSide}));cap.raycast=()=>{};m.add(cap);clipApply(m);
 m.position.set(...o.pos);m.rotation.set(o.rot[0]*D2R,o.rot[1]*D2R,o.rot[2]*D2R);m.visible=vis(o);scene.add(m);m.updateMatrixWorld(true);o.mesh=m;mark(o);return o;}
function mark(o){if(!o.mesh||o.type==='dim')return;const s=o===sel||multi.includes(o),b=o===boolA;o.mesh.material.emissive.setHex(s?0x2a4a7e:b?0x8a6a10:0);o.mesh.material.emissiveIntensity=s||b?.22:0;o.mesh.children[0].material.color.setHex(s?0x4E6E9E:0x1F2433);}
function add(type,pos,extra){const o={id:nid++,type,p:{...JSON.parse(JSON.stringify(TYPES[type].p)),...(extra||{})},pos:pos||[0,0,0],rot:[0,0,0],c:COLORS[0]};objs.push(o);build(o);return o;}
function remove(o){multi=multi.filter(x=>x!==o);scene.remove(o.mesh);o.mesh.traverse(c=>{c.geometry&&c.geometry.dispose();});objs=objs.filter(x=>x!==o);ver++;if(sel===o)select(null);if(boolA===o)boolA=null;}
const ser=()=>JSON.stringify({v:4,nid,layers:LAYERS,objs:objs.map(({id,type,p,pos,rot,c,g,mat,hid,L,name})=>({id,type,p,pos,rot,c,...(g?{g}:{}),...(mat?{mat}:{}),...(hid?{hid}:{}),...(L?{L}:{}),...(name?{name}:{})}))});
const serFull=()=>{const d=JSON.parse(ser());try{if(window.CP2D&&CP2D.dump){const l=CP2D.dump();if(l&&l.E&&l.E.length)d.l2d=l;}}catch(e){}return JSON.stringify(d);};
function loadFull(j){const d=typeof j==='string'?JSON.parse(j):j;load(d);try{if(d&&d.l2d&&window.CP2D&&CP2D.restore)CP2D.restore(d.l2d);}catch(e){}}
function load(json){objs.forEach(o=>{scene.remove(o.mesh);});objs=[];select(null);const d=typeof json==='string'?JSON.parse(json):json;nid=d.nid||1;LAYERS=d.layers&&d.layers.length?d.layers:[{n:'Capa 1',v:true}];(d.objs||[]).forEach(o=>{objs.push(o);build(o);});if(typeof outlinerUI==='function')outlinerUI();}

/* ---------- deshacer ---------- */
let hist=[],hi=-1;
function commit(){if(typeof outlinerUI==='function')outlinerUI();const s=ser();if(hist[hi]===s)return;hist=hist.slice(0,hi+1);hist.push(s);if(hist.length>200)hist.shift();hi=hist.length-1;ui();try{localStorage.setItem('cp3d',s);}catch(e){}lessonCheck();}
function undo(){cancelDraw();if(hi>0){hi--;const id=sel&&sel.id;load(hist[hi]);reselect(id);ui();lessonCheck();}}
function redo(){cancelDraw();if(hi<hist.length-1){hi++;const id=sel&&sel.id;load(hist[hi]);reselect(id);ui();lessonCheck();}}
function reselect(id){const o=objs.find(x=>x.id===id);select(o||null);}

/* ---------- transformar ---------- */
const tc=new TransformControls(cam,renderer.domElement);tc.setSize(.85);scene.add(tc.getHelper?tc.getHelper():tc);
tc.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;if(tc.object===pivot){if(e.value){pivot.updateMatrixWorld();const inv=pivot.matrixWorld.clone().invert();pivRel=multi.map(o=>{o.mesh.updateMatrixWorld();return inv.clone().multiply(o.mesh.matrixWorld);});}else{pivRel=null;commit();attachTC();}return;}if(subSel&&subSel.kind!=='face'){if(e.value)subDragStart();else subDragEnd();return;}if(!e.value&&sel){bake();commit();}});
tc.addEventListener('objectChange',()=>{if(subMove){subDragMove();return;}if(tc.object===pivot&&pivRel){pivot.updateMatrixWorld();const q=new THREE.Quaternion(),sc=V3(),pp=V3(),eu=new THREE.Euler();multi.forEach((o,i)=>{const M=pivot.matrixWorld.clone().multiply(pivRel[i]);M.decompose(pp,q,sc);eu.setFromQuaternion(q,'XYZ');o.pos=[pp.x,pp.y,Math.max(0,pp.z)].map(r1);o.rot=[eu.x,eu.y,eu.z].map(a=>r1(a/D2R));o.mesh.position.set(...o.pos);o.mesh.rotation.set(eu.x,eu.y,eu.z);});ver++;return;}if(sel){const m=sel.mesh;if(tool==='move'&&m.position.z<0)m.position.z=0;sel.pos=[m.position.x,m.position.y,m.position.z].map(r1);sel.rot=[m.rotation.x,m.rotation.y,m.rotation.z].map(a=>r1(a/D2R));ver++;panel(true);}});
function bake(){const o=sel,m=o.mesh,s=m.scale;if(Math.abs(s.x-1)+Math.abs(s.y-1)+Math.abs(s.z-1)<1e-6)return;const p=o.p;
 if(o.type==='box'){p.w=r1(p.w*s.x);p.d=r1(p.d*s.y);p.h=r1(p.h*s.z);}
 else if(o.type==='sph'){p.r=r1(p.r*(s.x+s.y+s.z)/3);}
 else if(o.type==='ext'){p.pts=p.pts.map(([x,y])=>[r1(x*s.x),r1(y*s.y)]);p.h=r1(p.h*s.z);}
 else if(o.type==='rev'){const k=(s.x+s.y)/2;p.pts=p.pts.map(([r,z])=>[r1(r*k),r1(z*s.z)]);}
 else if(o.type==='mesh'){for(let i=0;i<p.v.length;i+=3){p.v[i]=r1(p.v[i]*s.x);p.v[i+1]=r1(p.v[i+1]*s.y);p.v[i+2]=r1(p.v[i+2]*s.z);}}
 else{const k=(s.x+s.y)/2;if('r' in p)p.r=r1(p.r*k);if('l' in p)p.l=r1(p.l*k);p.h=r1(p.h*s.z);}
 m.scale.set(1,1,1);build(o);if(sel===o)tc.attach(o.mesh);panel();}
function applySnap(){tc.setTranslationSnap(snap?5:null);tc.setRotationSnap(snap?15*D2R:null);tc.setScaleSnap(snap?.05:null);}applySnap();

/* ---------- herramientas ---------- */
const DRAW={rect:1,circle:1,poly:1,line:1,free:1,bez:1};let bezD=false,bezDone=false;
const HINT={select:['Seleccionar','Haz clic en una pieza para elegirla · arrastra para girar la vista · botón derecho o central para desplazar · rueda para acercar'],
 move:['Mover','Arrastra las flechas para mover en un eje o los cuadrados para mover en un plano · escribe X;Y;Z en Medidas para colocar la pieza exacta'],
 rotate:['Girar','Arrastra los anillos para girar · el azul gira sobre el suelo · escribe los grados en Medidas para girar alrededor de Z'],
 scale:['Escalar','Arrastra los cubos para estirar en un eje o el centro para escalar entero · las medidas se actualizan en el panel'],
 rect:['Rectángulo','Haz clic en el suelo o en una cara para la primera esquina y otra vez para la esquina opuesta · o escribe ancho;fondo y pulsa Intro'],
 circle:['Círculo','Haz clic para el centro y otra vez para el radio · o escribe el radio y pulsa Intro'],
 poly:['Polígono','Haz clic para el centro y otra vez para el radio · o escribe radio;lados y pulsa Intro'],
 free:['Mano alzada','Mantén pulsado y dibuja sobre el suelo o sobre una cara · al soltar la forma se cierra sola'],
 bez:['Curva Bézier','Haz clic para poner nodos sobre el suelo o una cara · arrastra al hacer clic para curvar · Intro, doble clic o clic en el primer nodo para cerrar la forma'],
 line:['Línea','Haz clic punto a punto · cierra la forma haciendo clic en el primer punto · escribe una longitud y pulsa Intro para avanzar en la dirección del ratón'],
 push:['Empujar y tirar','Arrastra una cara plana para estirar la pieza · también puedes hacer clic en la cara y escribir la nueva medida'],
 dim:['Cota','Haz clic en dos puntos y otra vez para separar la línea de cota · los puntos se enganchan a vértices, puntos medios y centros'],
 tape:['Medir','Haz clic en dos puntos para conocer la distancia entre ellos'],
 paint:['Pintar','Elige un color en el panel y haz clic en las piezas que quieras pintar'],
 erase:['Borrar','Haz clic en la pieza o la cota que quieras borrar · también puedes usar la tecla Supr']};
let paintCol=COLORS[1],polySides=6;
function setTool(t){cancelDraw();if(typeof clearSub==='function')clearSub();tool=t;boolPending=null;boolA=null;objs.forEach(mark);$$('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===t));
 const ty=TYPES[t];if(ty&&!HINT[t]){$('#hTool').textContent=ty.n;$('#hTxt').textContent=`Haz clic en el suelo o encima de otra pieza para colocar el ${ty.n.toLowerCase()} · después escribe en Medidas ${ty.m.replace(/;/g,' ; ')} y pulsa Intro`;}
 else{$('#hTool').textContent=HINT[t][0];$('#hTxt').textContent=HINT[t][1];}
 const mode={move:'translate',rotate:'rotate',scale:'scale'}[t];if(mode){tc.setMode(mode);attachTC();if(multi.length>1&&t==='scale')toast('Para escalar, selecciona una sola pieza');}else tc.detach();
 if(t==='paint')tab('obj');panel();measHint();snapHide();}
let multi=[];const groupOf=o=>o&&o.g?objs.filter(x=>x.g===o.g):o?[o]:[];
function setSelection(list,primary){setTimeout(()=>{if(typeof outlinerUI==='function'&&!$('#p-luz').hidden)outlinerUI();},0);const old=[...multi,sel].filter(Boolean);multi=list.filter(x=>x&&isSolid(x));sel=primary&&multi.includes(primary)?primary:multi[multi.length-1]||null;old.forEach(mark);multi.forEach(mark);attachTC();panel();measHint();}
function select(o){setSelection(groupOf(o),o);}
const pivot=new THREE.Object3D();scene.add(pivot);let pivRel=null;
function selBox(list){const b=new THREE.Box3();(list||multi).forEach(o=>b.expandByObject(o.mesh));return b;}
function attachTC(){const mode=['move','rotate','scale'].includes(tool);if(!mode||(typeof subSel!=='undefined'&&subSel)){if(tc.object!==subHandle)tc.detach();return;}
 if(multi.length>1){if(tool==='scale'){tc.detach();return;}const b=selBox(),c=b.getCenter(V3());c.z=b.min.z;pivot.position.copy(c);pivot.rotation.set(0,0,0);pivot.updateMatrixWorld();tc.attach(pivot);}
 else if(sel&&isSolid(sel))tc.attach(sel.mesh);else tc.detach();}
function measHint(t){const i=$('#mIn');if(t!=null){i.placeholder=t;return;}
 if(DRAW[tool])i.placeholder={rect:'ancho;fondo',circle:'radio',poly:'radio;lados',line:'longitud',free:'—',bez:'—'}[tool];
 else if(tool==='push')i.placeholder='medida';else if(tool==='dim')i.placeholder='separación';
 else if(subSel&&subSel.kind!=='face')i.placeholder='desplazar X;Y;Z';else if(sel&&!TYPES[tool]){i.placeholder=tool==='move'?'X;Y;Z':tool==='rotate'?'grados':TYPES[sel.type].m||'—';}else i.placeholder=TYPES[tool]?TYPES[tool].m:'—';}

/* ---------- rayos y enganches ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let mouse={x:0,y:0};
function setRay(e){const r=renderer.domElement.getBoundingClientRect();mouse={x:e.clientX-r.left,y:e.clientY-r.top};ndc.set(mouse.x/r.width*2-1,-mouse.y/r.height*2+1);ray.setFromCamera(ndc,cam);}
function pick(){const hs=ray.intersectObjects(solids().map(o=>o.mesh),false);if(!hs.length)return null;const d0=hs[0].distance,f=hs.find(h=>h.distance-d0<.05&&h.object.userData.o.type==='ext'&&h.object.userData.o.p.h<=.01);return f||hs[0];}
function rayPlane(o,n){const v=V3();return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n,o),v)?v:null;}
let snapCache={ver:-1,pts:[]};
function snapPts(){if(snapCache.ver===ver)return snapCache.pts;const pts=[],seen=new Set(),push=(p,k)=>{const key=k+Math.round(p.x*10)+','+Math.round(p.y*10)+','+Math.round(p.z*10);if(!seen.has(key)){seen.add(key);pts.push({p,k});}};
 push(V3(),'end');
 solids().forEach(o=>{const m=o.mesh;m.updateMatrixWorld(true);const e=m.children[0].geometry.attributes.position;
  for(let i=0;i<e.count&&pts.length<6000;i+=2){const a=V3().fromBufferAttribute(e,i).applyMatrix4(m.matrixWorld),b=V3().fromBufferAttribute(e,i+1).applyMatrix4(m.matrixWorld);push(a,'end');push(b,'end');if(a.distanceTo(b)>8)push(a.clone().add(b).multiplyScalar(.5),'mid');}
  if(['cyl','cone','sph','rev'].includes(o.type)||o.type==='ext'&&o.p.circ){push(V3().applyMatrix4(m.matrixWorld),'cen');const h=o.type==='sph'?o.p.r*2:o.type==='ext'||o.type==='cyl'?o.p.h:0;if(h)push(V3(0,0,h).applyMatrix4(m.matrixWorld),'cen');}});
 snapCache={ver,pts};return pts;}
function toScreen(p){const v=p.clone().project(cam),r=renderer.domElement.getBoundingClientRect();return {x:(v.x+1)/2*r.width,y:(1-v.y)/2*r.height,z:v.z};}
function findSnap(extra){if(!snap)return null;let best=null,bd=13;const PR={end:0,cen:1,mid:2,first:-1};
 [...snapPts(),...(extra||[])].forEach(c=>{const s=toScreen(c.p);if(s.z>1)return;const d=Math.hypot(s.x-mouse.x,s.y-mouse.y)+PR[c.k]*1.5;if(d<bd){bd=d;best=c;}});return best;}
const SNAPLAB={end:'Extremo',mid:'Punto medio',cen:'Centro',first:'Cerrar la forma'};
function snapShow(c){const m=$('#snapM');if(!c){m.hidden=true;return;}const s=toScreen(c.p);m.hidden=false;m.style.left=s.x+'px';m.style.top=s.y+'px';m.className='snap '+c.k;m.dataset.l=SNAPLAB[c.k];}
const snapHide=()=>{$('#snapM').hidden=true;};

/* ---------- dibujo sobre el suelo o sobre una cara ---------- */
const prevMat=new THREE.LineBasicMaterial({color:0x4E6E9E,depthTest:false,transparent:true});
const prev=new THREE.Line(new THREE.BufferGeometry(),prevMat);prev.renderOrder=999;prev.frustumCulled=false;scene.add(prev);
let D=null;
function setPrev(pts){prev.geometry.dispose();prev.geometry=new THREE.BufferGeometry().setFromPoints(pts);prev.visible=true;}
function frameAt(hit,P){let n=V3(0,0,1);if(hit&&hit.face){n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();}
 const u=Math.abs(n.z)>.9?V3(1,0,0):V3(0,0,1).cross(n).normalize(),v=n.clone().cross(u).normalize();return {o:P.clone(),n,u,v};}
const toL=(F,P)=>{const d=P.clone().sub(F.o);return [d.dot(F.u),d.dot(F.v)];},toW=(F,[x,y])=>F.o.clone().addScaledVector(F.u,x).addScaledVector(F.v,y);
function startPoint(){const c=findSnap();const hit=pick();let P=c?c.p.clone():hit?hit.point.clone():rayPlane(V3(),V3(0,0,1));if(!P)return null;
 if(!c&&snap&&(!hit||hit.face&&Math.abs(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).z)>.9)){P.x=Math.round(P.x/5)*5;P.y=Math.round(P.y/5)*5;}
 const F=frameAt(hit,P);if(hit){const ho=hit.object.userData.o;F.host=ho.type==='ext'&&ho.p.h<=.01&&ho.p.host?ho.p.host:ho.id;}else F.host=null;return {F,c};}
function curLocal(extra){const c=findSnap(extra);snapShow(c);if(c&&c.k==='first')return {l:D.pts[0].slice(),first:true};
 let P=c?c.p.clone():rayPlane(D.F.o,D.F.n);if(!P)return null;if(c)P.addScaledVector(D.F.n,-P.clone().sub(D.F.o).dot(D.F.n));
 let l=toL(D.F,P);if(!c&&snap){l=l.map(v=>Math.round(v/5)*5);if(tool==='line'&&D.pts.length){const a=D.pts[D.pts.length-1],dx=l[0]-a[0],dy=l[1]-a[1],L=Math.hypot(dx,dy),an=Math.round(Math.atan2(dy,dx)/D2R/15)*15*D2R;l=[a[0]+Math.round(L)*Math.cos(an),a[1]+Math.round(L)*Math.sin(an)].map(r1);}}
 return {l};}
function bezPts(closed){if(!D||!D.A)return [];const A=D.A.slice();if(!closed&&!bezD&&D.cur){const a=A[A.length-1];if(Math.hypot(D.cur[0]-a.p[0],D.cur[1]-a.p[1])>.5)A.push({p:D.cur,h:[0,0]});}const n=A.length,o=[A[0].p.slice()],m=closed?n:n-1;
 for(let i=0;i<m;i++){const P=A[i],Q=A[(i+1)%n],c=[P.p,[P.p[0]+P.h[0],P.p[1]+P.h[1]],[Q.p[0]-Q.h[0],Q.p[1]-Q.h[1]],Q.p];for(let k=1;k<=20;k++){const t=k/20,u=1-t;o.push([u*u*u*c[0][0]+3*u*u*t*c[1][0]+3*u*t*t*c[2][0]+t*t*t*c[3][0],u*u*u*c[0][1]+3*u*u*t*c[1][1]+3*u*t*t*c[2][1]+t*t*t*c[3][1]].map(r1));}}
 if(closed)o.pop();return o;}
function bezFinish(){if(!D||!D.A)return;D.A=D.A.filter((a,i)=>i===0||Math.hypot(a.p[0]-D.A[i-1].p[0],a.p[1]-D.A[i-1].p[1])>.8);if(D.A.length<2){toast('Pon al menos dos nodos');cancelDraw();return;}const pts=bezPts(true);if(pts.length>=3&&Math.abs(area(pts))>20){finishShape(pts);bezDone=true;}else{toast('La curva es demasiado pequeña');cancelDraw();}}
function shapePts(){if(!D)return [];if(tool==='free')return D.pts;if(tool==='bez')return bezPts(false);const c=D.cur;if(!c)return [];
 if(tool==='rect')return [[0,0],[c[0],0],[c[0],c[1]],[0,c[1]]];
 if(tool==='circle'||tool==='poly'){const r=Math.hypot(c[0],c[1]);if(r<.5)return [];const a0=Math.atan2(c[1],c[0])/D2R;return regPts(tool==='circle'?64:polySides,r,a0);}
 return tool==='free'?D.pts:[...D.pts,c];}
function drawPrev(){if(!D){prev.visible=false;return;}const pts=shapePts();if(pts.length<2){prev.visible=false;return;}
 const w=pts.map(p=>toW(D.F,p).addScaledVector(D.F.n,.3));if(tool!=='line'&&tool!=='free'&&tool!=='bez')w.push(w[0]);setPrev(w);
 if(tool==='free'||tool==='bez')return;const c=D.cur||[0,0];measHint(tool==='rect'?`${fmt(Math.abs(c[0]))} ; ${fmt(Math.abs(c[1]))}`:tool==='line'&&D.pts.length?fmt(Math.hypot(c[0]-D.pts[D.pts.length-1][0],c[1]-D.pts[D.pts.length-1][1])):fmt(Math.hypot(c[0],c[1])));}
function cancelDraw(){D=null;prev.visible=false;snapHide();pushArm=null;dimS=null;tapeS=null;faceArm=null;faceDrag=null;freeD=false;tmpShow(null);measHint();}
function finishShape(pts){if(!D||pts.length<3||Math.abs(area(pts))<1){toast('La forma es demasiado pequeña');cancelDraw();return;}
 const F=D.F,m=new THREE.Matrix4().makeBasis(F.u,F.v,F.n),e=new THREE.Euler().setFromRotationMatrix(m,'XYZ');
 const o=add('ext',[F.o.x,F.o.y,F.o.z].map(r1),{pts:ccw(pts.map(p=>p.map(r1))),h:0,circ:tool==='circle',host:F.host||null});o.rot=[e.x,e.y,e.z].map(a=>r1(a/D2R));o.c=COLORS[objs.length%COLORS.length];build(o);
 D=null;prev.visible=false;snapHide();select(o);commit();
 measHint();toast(F.host?'Forma dibujada en la cara. En el panel puedes extruirla, vaciarla o quitar la cara para abrir un agujero.':'Forma dibujada. En el panel puedes extruirla o girarla para hacer una pieza de revolución.');}

/* ---------- empujar y tirar ---------- */
let pushArm=null,pushDrag=null,lastPush=null;
function pushInfo(hit){const o=hit.object.userData.o,nl=hit.face.normal;if(!['box','cyl','hex','ext'].includes(o.type))return {o,bad:true};
 if(nl.z>.95)return {o,key:'h',dir:V3(0,0,1).transformDirection(o.mesh.matrixWorld),shift:false};
 if(o.type==='box'&&Math.abs(nl.x)>.95)return {o,key:'w',dir:V3(Math.sign(nl.x),0,0).transformDirection(o.mesh.matrixWorld),shift:true};
 if(o.type==='box'&&Math.abs(nl.y)>.95)return {o,key:'d',dir:V3(0,Math.sign(nl.y),0).transformDirection(o.mesh.matrixWorld),shift:true};
 return {o,bad:true};}
function axisParam(P0,dir){const w0=P0.clone().sub(ray.ray.origin),a=dir.dot(dir),b=dir.dot(ray.ray.direction),c=ray.ray.direction.dot(ray.ray.direction),d=dir.dot(w0),e=ray.ray.direction.dot(w0),den=a*c-b*b;
 return Math.abs(den)<1e-8?0:(b*e-c*d)/den;}
function applyPush(info,L0,pos0,newL){const o=info.o;newL=Math.max(info.key==='h'&&o.type==='ext'?0:.5,newL);o.p[info.key]=r1(newL);
 if(info.shift){const s=(newL-L0)/2;o.pos=[pos0[0]+info.dir.x*s,pos0[1]+info.dir.y*s,pos0[2]+info.dir.z*s].map(r1);}build(o);mark(o);measHint(fmt(newL));}

/* ---------- cotas y medir ---------- */
let dimS=null,tapeS=null;
function dimOffset(a,b){const u=b.clone().sub(a).normalize();let q=Math.abs(u.z)<.9?V3(0,0,1).cross(u).normalize():V3(1,0,0).applyQuaternion(cam.quaternion).setZ(0).normalize();
 const nP=u.clone().cross(q).normalize(),M=rayPlane(a,nP);if(!M)return q.multiplyScalar(15);return q.multiplyScalar(r1(M.clone().sub(a).dot(q)));}
const tmp=new THREE.Group();scene.add(tmp);
function tmpShow(o){tmp.clear();if(o)tmp.add(o);}
const pointAt=()=>{const c=findSnap();return c?c.p.clone():(pick()||{}).point||rayPlane(V3(),V3(0,0,1));};

/* ---------- puntero ---------- */
let down=null;
view.addEventListener('pointerdown',e=>{if(e.target!==renderer.domElement)return;if(document.activeElement&&document.activeElement.tagName==='INPUT')document.activeElement.blur();
 down={x:e.clientX,y:e.clientY,b:e.button};if(e.button!==0)return;setRay(e);
 if(tool==='free'){const s=startPoint();if(!s)return;e.stopPropagation();D={F:s.F,pts:[[0,0]],cur:null};freeD=true;snapHide();return;}
 if(tool==='bez'){e.stopPropagation();if(!D){const s=startPoint();if(!s)return;D={F:s.F,pts:[[0,0]],A:[{p:[0,0],h:[0,0]}],cur:null};bezD=true;snapHide();drawPrev();return;}
  if(D.first&&D.A.length>=3){bezD=false;bezFinish();return;}const l=(D.cur||[0,0]).slice();D.A.push({p:l,h:[0,0]});bezD=true;drawPrev();return;}
 if(tool==='push'&&!pushArm&&!faceArm){const hit=pick();if(hit){const info=pushInfo(hit);if(info.bad){const R=faceRegion(hit.object.userData.o,hit.faceIndex);if(!R){toast('Esa cara no es plana. Usa Escalar para cambiar su tamaño.');return;}e.stopPropagation();faceDrag={R,fw:faceWorld(R),moved:false,t:0};return;}
  e.stopPropagation();pushDrag={info,P0:hit.point.clone(),L0:info.o.p[info.key],pos0:[...info.o.pos],moved:false};select(info.o);lastPush={info,L0:info.o.p[info.key],pos0:[...info.o.pos]};}}},true);
addEventListener('pointermove',e=>{if(e.target!==renderer.domElement&&!pushDrag&&!faceDrag&&!freeD&&!bezD)return;setRay(e);
 if(bezD&&D&&D.A){const P=rayPlane(D.F.o,D.F.n);if(P){const l=toL(D.F,P),a=D.A[D.A.length-1];a.h=[r1(l[0]-a.p[0]),r1(l[1]-a.p[1])];if(Math.hypot(a.h[0],a.h[1])<1)a.h=[0,0];drawPrev();}return;}
 if(e.target===renderer.domElement)coordShow();
 if(freeD&&D){const P=rayPlane(D.F.o,D.F.n);if(P){const l=toL(D.F,P),a=D.pts[D.pts.length-1];if(Math.hypot(l[0]-a[0],l[1]-a[1])>1.5){D.pts.push(l.map(r1));drawPrev();}}return;}
 if(faceDrag||faceArm){const A=faceDrag||faceArm;let t=axisParam(A.fw.p,A.fw.n);t=snap?Math.round(t):r1(t);A.t=t;if(Math.abs(t)>.5&&faceDrag)faceDrag.moved=true;facePreview(A.R,t);measHint((t<0?'−':'')+fmt(Math.abs(t)));return;}
 if(pushDrag){let t=axisParam(pushDrag.P0,pushDrag.info.dir);if(snap)t=Math.round(t);if(Math.abs(t)>.5)pushDrag.moved=true;applyPush(pushDrag.info,pushDrag.L0,pushDrag.pos0,pushDrag.L0+t);return;}
 if(pushArm){const o=pushArm.o;if(!pushArm.P0){pushArm.P0=V3().applyMatrix4(o.mesh.matrixWorld);pushArm.dir=V3(0,0,1).transformDirection(o.mesh.matrixWorld);}let t=axisParam(pushArm.P0,pushArm.dir);if(snap)t=Math.round(t/5)*5;
  if(t<0&&o.p.host){if(o.p.h!==0){o.p.h=0;build(o);mark(o);}pushArm.neg=-t;pocketPreview(o,-t);measHint('−'+fmt(-t));return;}
  pushArm.neg=0;tmpShow(null);o.p.h=Math.max(0,r1(t));build(o);mark(o);measHint(fmt(o.p.h));return;}
 if(tool==='select'&&selMode!=='obj'){subHover();return;}
 if(DRAW[tool]){if(D){const extra=(tool==='line'&&D.pts.length>=3)||(tool==='bez'&&D.A&&D.A.length>=3)?[{p:toW(D.F,D.pts[0]),k:'first'}]:null;const r=curLocal(extra);if(r){D.cur=r.l;D.first=!!r.first;}drawPrev();}else snapShow(findSnap());return;}
 if(tool==='dim'||tool==='tape'){const S=tool==='dim'?dimS:tapeS;if(dimS&&dimS.b){dimS.off=dimOffset(dimS.a,dimS.b);tmpShow(buildDim({type:'dim',p:{a:dimS.a.toArray(),b:dimS.b.toArray(),o:dimS.off.toArray()}}));snapHide();return;}
  const c=findSnap();snapShow(c);if(S&&S.a){const P=pointAt();if(P){setPrev([S.a,P]);measHint(fmt(S.a.distanceTo(P)));}}}});
addEventListener('pointerup',e=>{
 if(bezD){bezD=false;down=null;return;}
 if(freeD){freeD=false;down=null;if(D){const pts=rdpC(D.pts,1.2);if(pts.length>=3&&Math.abs(area(pts))>20){finishShape(pts);freeDone=true;}else{toast('Dibuja una forma más grande y ciérrala volviendo cerca del inicio');cancelDraw();}}return;}
 if(faceDrag){const fd=faceDrag;faceDrag=null;down=null;tmpShow(null);if(fd.moved)faceExtrude(fd.R,fd.t);else{faceArm={R:fd.R,fw:fd.fw,t:0};measHint('distancia');toast('Escribe la distancia y pulsa Intro. En negativo se hunde la cara.');$('#mIn').focus();}return;}
 if(pushDrag){const pd=pushDrag;pushDrag=null;if(pd.moved)commit();else{measHint('medida');toast('Escribe la nueva medida en Medidas y pulsa Intro');$('#mIn').focus();}down=null;panel();return;}
 if(!down||e.target!==renderer.domElement||e.button!==0||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down=null;return;}down=null;if(tc.dragging)return;setRay(e);
 if(faceArm){const fa=faceArm;faceArm=null;tmpShow(null);if(Math.abs(fa.t)>.5)faceExtrude(fa.R,fa.t);return;}
 if(pushArm){const o=pushArm.o,neg=pushArm.neg;pushArm=null;tmpShow(null);if(neg>0){cutFromHost(o,neg);return;}commit();panel();measHint();if(o.p.h>0)toast('Extruido a '+fmt(o.p.h)+' mm');return;}
 if(DRAW[tool]){if(!D){const s=startPoint();if(!s)return;D={F:s.F,pts:[],cur:null};if(tool==='line')D.pts.push([0,0]);snapHide();return;}
  if(tool==='line'){if(D.first){finishShape(D.pts);return;}if(D.cur){const a=D.pts[D.pts.length-1];if(Math.hypot(D.cur[0]-a[0],D.cur[1]-a[1])>.5)D.pts.push(D.cur.slice());}drawPrev();return;}
  const pts=shapePts();if(pts.length)finishShape(pts);return;}
 if(tool==='dim'){const P=pointAt();if(!P)return;
  if(!dimS){dimS={a:P};return;}if(!dimS.b){if(P.distanceTo(dimS.a)<.5)return;dimS.b=P;dimS.off=dimOffset(dimS.a,dimS.b);prev.visible=false;return;}
  add('dim',[0,0,0],{a:dimS.a.toArray().map(r1),b:dimS.b.toArray().map(r1),o:dimS.off.toArray().map(r1)});dimS=null;tmpShow(null);commit();return;}
 if(tool==='tape'){const P=pointAt();if(!P)return;
  if(!tapeS){tapeS={a:P};return;}const d=tapeS.a.distanceTo(P);toast('Distancia '+fmt(d)+' mm');measHint(fmt(d));const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([tapeS.a,P]),new THREE.LineDashedMaterial({color:0xd6402b,dashSize:4,gapSize:3,depthTest:false}));l.computeLineDistances();l.renderOrder=998;tmpShow(l);prev.visible=false;tapeS=null;measured=true;lessonCheck();setTimeout(()=>{if(tmp.children[0]===l)tmpShow(null);},4000);return;}
 const hit=pick();
 if(followPending){const pr=followPending;followPending=null;const tg=hit&&hit.object.userData.o;if(tg&&tg!==pr&&tg.type==='ext'){followMe(pr,tg);}else toast('Haz clic en una forma plana distinta del perfil');return;}
 if(boolPending){if(hit&&hit.object.userData.o!==boolA){doBool(boolPending,boolA,hit.object.userData.o);}else toast('Haz clic en otra pieza distinta');return;}
 if(TYPES[tool]&&!HINT[tool]){let p;if(hit&&hit.face&&hit.face.normal.clone().transformDirection(hit.object.matrixWorld).z>.7)p=hit.point;else p=rayPlane(V3(),V3(0,0,1));if(!p)return;
  const sn=v=>snap?Math.round(v/5)*5:r1(v);const o=add(tool,[sn(p.x),sn(p.y),r1(Math.max(0,p.z))]);o.c=COLORS[(objs.length-1)%COLORS.length];build(o);select(o);commit();if(o.type==='txt'){const ti=$('#txtIn');if(ti){ti.focus();ti.select();}}else $('#mIn').focus();toast(TYPES[tool].n+' colocado. Escribe sus medidas o sigue colocando.');return;}
 if(tool==='paint'){if(hit){const o=hit.object.userData.o;painted.add(o.id);o.c=paintCol;o.mesh.material.color.set(paintCol);commit();panel();}return;}
 if(tool==='erase'){const sp=ray.intersectObjects(objs.filter(o=>o.type==='dim').map(o=>o.mesh),true)[0];if(sp&&(!hit||sp.distance<hit.distance)){let q=sp.object;while(q&&!(q.userData&&q.userData.o))q=q.parent;if(q){remove(q.userData.o);commit();}return;}if(hit){const o=hit.object.userData.o;if(onHost(o)){removeFace(o);return;}remove(o);commit();}return;}
 if(['move','rotate','scale','push'].includes(tool)&&!hit)return;
 if(tool==='select'&&selMode!=='obj'){subPick();return;}
 if(e.shiftKey&&hit&&['select','move','rotate'].includes(tool)){const g=groupOf(hit.object.userData.o),on=g.every(x=>multi.includes(x));setSelection(on?multi.filter(x=>!g.includes(x)):[...multi,...g.filter(x=>!multi.includes(x))],on?null:hit.object.userData.o);return;}
 select(hit?hit.object.userData.o:null);});

/* ---------- booleanas ---------- */
let boolPending=null,boolA=null;
function toMF(o){const W=MF,M=W.Manifold,p=o.p;let m;
 switch(o.type){case 'box':m=M.cube([p.w,p.d,p.h],true).translate([0,0,p.h/2]);break;case 'cyl':m=M.cylinder(p.h,p.r,p.r,64);break;case 'cone':m=M.cylinder(p.h,p.r,0,64);break;
  case 'sph':m=M.sphere(p.r,48).translate([0,0,p.r]);break;case 'hex':m=M.extrude(ccw(polyOf(o)),p.h);break;case 'pyr':m=M.extrude(ccw(polyOf(o)),p.h,0,0,[0,0]);break;
  case 'ext':if(p.h<=.01)throw new Error('plana');m=M.extrude(ccw(p.pts),p.h);break;case 'rev':m=M.revolve(ccw(p.pts),64);break;
  case 'txt':m=geoMF(o,true);break;
  case 'mesh':{if(p.open)throw new Error('abierta');const mesh=new W.Mesh({numProp:3,vertProperties:new Float32Array(p.v),triVerts:new Uint32Array(p.t)});mesh.merge();m=new M(mesh);break;}}
 o.mesh.updateMatrixWorld(true);return m.transform(Array.from(o.mesh.matrixWorld.elements));}
function geoMF(o,local){let g=geoFor(o);g=g.index?g.toNonIndexed():g;const q=new THREE.BufferGeometry();q.setAttribute('position',g.attributes.position.clone());const mg=mergeVertices(q,1e-4);
 const mesh=new MF.Mesh({numProp:3,vertProperties:new Float32Array(mg.attributes.position.array),triVerts:new Uint32Array(mg.index.array)});mesh.merge();return new MF.Manifold(mesh);}
function doBool(op,A,B){if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 try{const a=toMF(A),b=toMF(B),r=op==='sub'?a.subtract(b):op==='add'?a.add(b):a.intersect(b);const mesh=r.getMesh(),np=mesh.numProp,vp=mesh.vertProperties,tv=mesh.triVerts;
  if(!tv.length){toast('El resultado está vacío. Las piezas no se tocan.');boolPending=null;boolA=null;objs.forEach(mark);return;}
  const col=A.c;remove(B);boolPending=null;boolA=null;replaceWithMesh(A,r,op,col);
  toast(op==='sub'?'Pieza restada':op==='add'?'Piezas unidas':'Intersección hecha');}
 catch(err){toast(String(err.message).includes('plana')?'Primero extruye la forma plana':String(err.message).includes('abierta')?'Las piezas abiertas, con una cara quitada, no se pueden combinar':'No se ha podido hacer la operación con estas piezas');boolPending=null;boolA=null;objs.forEach(mark);}}

function replaceWithMesh(A,r,op,col){const mesh=r.getMesh(),np=mesh.numProp,vp=mesh.vertProperties,tv=mesh.triVerts;if(!tv.length){toast('El resultado está vacío');return null;}
 let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<vp.length;i+=np)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],vp[i+k]);mx[k]=Math.max(mx[k],vp[i+k]);}
 const c=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,mn[2]],v=[];for(let i=0;i<vp.length;i+=np)v.push(+(vp[i]-c[0]).toFixed(3),+(vp[i+1]-c[1]).toFixed(3),+(vp[i+2]-c[2]).toFixed(3));
 col=col||A.c;const mt=A.mat,ly=A.L,nm=A.name;remove(A);clearSub();const o=add('mesh',c.map(r1),{v,t:Array.from(tv),op});o.c=col;if(mt)o.mat=mt;if(ly)o.L=ly;if(nm)o.name=nm;build(o);select(o);commit();return o;}

/* ---------- revolución ---------- */
function toRev(o){const pts=o.p.pts,mnx=Math.min(...pts.map(p=>p[0])),mny=Math.min(...pts.map(p=>p[1]));
 const P=V3(mnx,mny,0).applyMatrix4(o.mesh.matrixWorld),col=o.c;remove(o);const n=add('rev',[P.x,P.y,P.z].map(r1),{pts:ccw(pts.map(([x,y])=>[r1(x-mnx),r1(y-mny)]))});n.c=col;build(n);select(n);commit();toast('Pieza de revolución creada. El borde izquierdo del perfil hace de eje.');}

/* ---------- medidas ---------- */
$('#mIn').addEventListener('keydown',e=>{if(e.key==='Escape'){e.target.blur();cancelDraw();setTool('select');return;}if(e.key!=='Enter')return;
 const v=e.target.value.trim().replace(/,/g,'.').replace(/−/g,'-').split(/\s*[;x×*\s]\s*/i).filter(Boolean).map(Number);
 if(tool==='line'&&D&&D.pts.length>=3&&!v.length){finishShape(D.pts);e.target.value='';return;}
 if(!v.length||v.some(isNaN)){toast('Escribe números separados por punto y coma, por ejemplo 60;40;30');return;}e.target.value='';
 if(faceArm){const fa=faceArm;faceArm=null;tmpShow(null);faceExtrude(fa.R,v[0]);return;}
 if(pushArm){const o=pushArm.o;pushArm=null;tmpShow(null);if(v[0]<0&&o.p.host){cutFromHost(o,-v[0]);return;}o.p.h=Math.max(0,v[0]);build(o);select(o);commit();measHint();return;}
 if(DRAW[tool]&&D){const c=D.cur||[1,1];
  if(tool==='rect'){const w=v[0],d=v[1]??v[0];finishShape([[0,0],[Math.sign(c[0]||1)*w,0],[Math.sign(c[0]||1)*w,Math.sign(c[1]||1)*d],[0,Math.sign(c[1]||1)*d]]);return;}
  if(tool==='circle'||tool==='poly'){if(tool==='poly'&&v[1])polySides=Math.max(3,Math.min(24,Math.round(v[1])));const a0=Math.atan2(c[1],c[0])/D2R;finishShape(regPts(tool==='circle'?64:polySides,v[0],a0));return;}
  if(tool==='line'){const a=D.pts[D.pts.length-1],an=Math.atan2(c[1]-a[1],c[0]-a[0]);D.pts.push([r1(a[0]+v[0]*Math.cos(an)),r1(a[1]+v[0]*Math.sin(an))]);drawPrev();return;}}
 if(tool==='poly'&&!D&&v[1]){polySides=Math.max(3,Math.min(24,Math.round(v[1])));toast('Polígono de '+polySides+' lados');panel();return;}
 if(tool==='push'&&lastPush){applyPush(lastPush.info,lastPush.L0,lastPush.pos0,v[0]);commit();panel();return;}
 if(tool==='dim'&&dimS&&dimS.b){dimS.off.setLength(v[0]);add('dim',[0,0,0],{a:dimS.a.toArray().map(r1),b:dimS.b.toArray().map(r1),o:dimS.off.toArray().map(r1)});dimS=null;tmpShow(null);commit();return;}
 if(subSel&&subSel.kind!=='face'){subMoveTyped(V3(v[0]||0,v[1]||0,v[2]||0));return;}
 if(!sel||!isSolid(sel)){toast('Primero selecciona o coloca una pieza');return;}
 if(tool==='move'){sel.pos=[v[0]??sel.pos[0],v[1]??sel.pos[1],Math.max(0,v[2]??sel.pos[2])];build(sel);tc.attach(sel.mesh);}
 else if(tool==='rotate'){sel.rot[2]=v[0];build(sel);tc.attach(sel.mesh);}
 else{const f=TYPES[sel.type].f;f.forEach(([k],i)=>{if(v[i]!=null&&v[i]>=0)sel.p[k]=k==='n'?Math.max(3,Math.min(12,Math.round(v[i]))):v[i];});build(sel);if(['move','rotate','scale'].includes(tool))tc.attach(sel.mesh);}
 mark(sel);commit();panel();});

/* ---------- panel de la pieza ---------- */
function panel(onlyNums){const P=$('#p-obj');
 if(tool==='paint'){P.innerHTML=`<h3>Pintar</h3><p class="muted">Elige un color y haz clic en las piezas.</p><div class="sw" id="pw">${COLORS.map(c=>`<button style="background:${c}" data-c="${c}" class="${c===paintCol?'on':''}"></button>`).join('')}</div>
  <div class="row" style="margin-top:12px"><label>Otro color</label><input type="color" id="pwc" value="${paintCol}"></div>`;
  P.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{paintCol=b.dataset.c;panel();});$('#pwc').oninput=e=>{paintCol=e.target.value;};return;}
 if(tool==='poly'){P.innerHTML=`<h3>Polígono regular</h3><div class="row"><label>Número de lados</label><input type="number" id="pSides" value="${polySides}" min="3" max="24"></div><p class="muted">Haz clic para el centro y otra vez para el radio. El radio es la distancia del centro a un vértice.</p>`;$('#pSides').onchange=e=>{polySides=Math.max(3,Math.min(24,Math.round(+e.target.value||6)));};return;}
 if(subSel){panelSub(P);return;}
 if(multi.length>1){panelMulti(P);return;}
 if(!sel||!isSolid(sel)){P.innerHTML=`<h3>Pieza</h3><p class="empty">No hay ninguna pieza seleccionada. Elige un cuerpo o una herramienta de dibujo en la barra de la izquierda.</p>
  <h3>En la escena</h3><p class="muted">${solids().length?solids().length+(solids().length===1?' pieza':' piezas'):'La escena está vacía.'}</p>
  <h3>Atajos</h3><p class="muted">M mover · R girar · S escalar · L línea · C círculo · P empujar y tirar · T medir · D cota · Mayús+clic varias piezas · Ctrl+A todas · Supr borrar · Ctrl+D duplicar · Ctrl+Z deshacer · F encuadrar · Esc seleccionar</p>`;return;}
 if(onlyNums){['px','py','pz','rx','ry','rz'].forEach((k,i)=>{const el=$('#'+k);if(el&&document.activeElement!==el)el.value=i<3?sel.pos[i]:sel.rot[i-3];});return;}
 const t=TYPES[sel.type],flat=sel.type==='ext'&&sel.p.h<=.01;
 let extra='';
 if(sel.type==='ext')extra=`<p class="muted">${flat?'Es una forma plana. Extrúyela para darle volumen o gírala para hacer una pieza de revolución.':'Forma de '+sel.p.pts.length+' vértices extruida.'}</p><div class="btns">${flat?'<button class="btn p" id="bExt">Extruir</button>':''}<button class="btn" id="bRev">Revolución</button></div>${flat?'<div class="btns"><button class="btn" data-pact="xtaper">Cónica o con giro</button><button class="btn" data-pact="sweep">Barrido</button><button class="btn" data-pact="loft">Solevado</button></div>':''}${flat&&sel.p.host&&objs.some(x=>x.id===sel.p.host)?`<h3>Sobre la cara de otra pieza</h3><div class="row"><label>Profundidad</label><input type="number" id="cutD" value="10" min="0.5" step="1"> <span class="muted">mm</span></div><div class="btns"><button class="btn" id="bPocket">Vaciar hacia dentro</button></div><div class="btns"><button class="btn p" id="bDelF">Eliminar solo la cara</button><button class="btn" id="bHole">Agujero pasante</button></div><p class="muted">Eliminar solo la cara deja la pieza abierta por ahí y se ve su interior, como en una caja sin tapa (tecla Supr). Agujero pasante quita el material de arriba abajo. Vaciar hace un hueco con la profundidad indicada. Para borrar solo el dibujo usa el botón Borrar.</p>`:''}`;
 if(sel.type==='rev')extra=`<p class="muted">Pieza obtenida al girar un perfil alrededor de un eje vertical.</p>`;
 if(sel.type==='mesh')extra=sel.p.open?`<p class="muted">Pieza abierta, con una cara quitada. Se puede mover, girar y escalar, pero no combinar con otras ni imprimir en 3D tal cual.</p>`:`<p class="muted">Pieza obtenida con una operación entre sólidos. Se puede mover, girar, escalar y volver a combinar.</p>`;
 P.innerHTML=`<h3>${t.n}</h3>${sel.type==='txt'?`<div class="row"><label>Texto</label><input id="txtIn" value="${(sel.p.s||'').replace(/"/g,'&quot;')}" maxlength="40" style="width:150px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:600 13px Inter"></div>`:''}${t.f.map(([k,n])=>`<div class="row"><label>${n}</label><input type="number" data-p="${k}" value="${sel.p[k]}" min="${k==='n'?3:0}" max="${k==='n'?12:5000}" step="1"> <span class="muted">${k==='n'?'':'mm'}</span></div>`).join('')}${extra}
  <h3>Posición</h3>${['X','Y','Z'].map((a,i)=>`<div class="row"><label>${a}</label><input type="number" id="p${a.toLowerCase()}" data-pos="${i}" value="${sel.pos[i]}" step="5"> <span class="muted">mm</span></div>`).join('')}
  <h3>Giro</h3>${['X','Y','Z'].map((a,i)=>`<div class="row"><label>Alrededor de ${a}</label><input type="number" id="r${a.toLowerCase()}" data-rot="${i}" value="${sel.rot[i]}" step="15"> <span class="muted">°</span></div>`).join('')}
  <h3>Color</h3><div class="sw">${COLORS.map(c=>`<button style="background:${c}" data-c="${c}" class="${c===sel.c?'on':''}"></button>`).join('')}</div>
  ${flat?'':matHTML(sel.mat)}${flat?flatToolsHTML():shellHTML()}
  ${flat||sel.p.open?'':`<h3>Operaciones con otra pieza</h3><div class="btns" style="margin-top:4px"><button class="btn" data-op="sub" title="Quita a esta pieza el volumen de otra">Restar</button><button class="btn" data-op="add">Unir</button><button class="btn" data-op="int" title="Deja solo la parte común">Intersección</button></div><p class="muted" id="opTxt">${boolPending?'Ahora haz clic en la otra pieza.':'Elige la operación y después haz clic en la otra pieza.'}</p>`}
  ${flat||sel.p.open?'':copiesHTML()}<div class="btns"><button class="btn" id="bDup">Duplicar</button><button class="btn" id="bFloor">Apoyar en el suelo</button><button class="btn" id="bDel">Borrar</button></div>`;
 bindCopies([sel]);
 P.querySelectorAll('[data-p]').forEach(i=>i.onchange=()=>{const v=+i.value;if(v>=0){sel.p[i.dataset.p]=i.dataset.p==='n'?Math.max(3,Math.min(12,Math.round(v))):v;rebuildSel();}});
 P.querySelectorAll('[data-pos]').forEach(i=>i.onchange=()=>{const k=+i.dataset.pos;sel.pos[k]=k===2?Math.max(0,+i.value):+i.value;rebuildSel();});
 P.querySelectorAll('[data-rot]').forEach(i=>i.onchange=()=>{sel.rot[+i.dataset.rot]=+i.value;rebuildSel();});
 P.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{sel.c=b.dataset.c;sel.mesh.material.color.set(sel.c);commit();panel();});
 P.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{boolPending=b.dataset.op;boolA=sel;mark(sel);const t=$('#opTxt');if(t)t.textContent='Ahora haz clic en la otra pieza.';toast({sub:'Haz clic en la pieza que quieres restar',add:'Haz clic en la pieza que quieres unir',int:'Haz clic en la otra pieza'}[boolPending]);});
 const be=$('#bExt');if(be)be.onclick=()=>{const o=sel;setTool('push');select(o);pushArm={o};measHint('altura');toast('Mueve el ratón para extruir y haz clic, o escribe la altura');};
 const br=$('#bRev');if(br)br.onclick=()=>toRev(sel);
 const bp=$('#bPocket');if(bp)bp.onclick=()=>cutFromHost(sel,Math.max(.5,+$('#cutD').value||10));const bh=$('#bHole');if(bh)bh.onclick=()=>cutFromHost(sel,null);const bdf=$('#bDelF');if(bdf)bdf.onclick=()=>removeFace(sel);
 bindMat();bindFlatTools();bindShell();
 const ti=$('#txtIn');if(ti){ti.oninput=()=>{sel.p.s=ti.value;build(sel);mark(sel);};ti.onchange=()=>commit();}
 $('#bDup').onclick=dup;$('#bDel').onclick=()=>{remove(sel);commit();};$('#bFloor').onclick=()=>{const b=new THREE.Box3().setFromObject(sel.mesh);sel.pos[2]=r1(sel.pos[2]-b.min.z);rebuildSel();};}
function rebuildSel(){build(sel);mark(sel);if(['move','rotate','scale'].includes(tool))tc.attach(sel.mesh);commit();panel();}
function dup(){if(multi.length>1){const g=multi.some(o=>o.g)?Date.now()%1e9:0,nw=multi.map(o=>cloneObj(o,[20,20,0],g));setSelection(nw);commit();return;}if(!sel||!isSolid(sel))return;const o=add(sel.type,[sel.pos[0]+20,sel.pos[1]+20,sel.pos[2]],JSON.parse(JSON.stringify(sel.p)));o.rot=[...sel.rot];o.c=sel.c;build(o);select(o);commit();}

/* ---------- vistas y cámara ---------- */
let ortho=false;
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);pcam.aspect=w/h;pcam.updateProjectionMatrix();orthoFrustum();}
function orthoFrustum(){const w=view.clientWidth,h=view.clientHeight,d=cam===ocam?ocam.userData.size||400:pcam.position.distanceTo(orbit.target)*Math.tan(15*D2R)*2;ocam.userData.size=d;ocam.left=-d*w/h/2;ocam.right=d*w/h/2;ocam.top=d/2;ocam.bottom=-d/2;ocam.updateProjectionMatrix();}
function useCam(c){const from=cam;if(c===ocam){const d=pcam.position.distanceTo(orbit.target);ocam.userData.size=d*Math.tan(15*D2R)*2;ocam.position.copy(pcam.position);ocam.zoom=1;}
 else{const dir=from.position.clone().sub(orbit.target).normalize(),d=(ocam.userData.size/ocam.zoom)/(2*Math.tan(15*D2R));pcam.position.copy(orbit.target).addScaledVector(dir,d);}
 cam=c;orbit.object=c;tc.camera=c;orthoFrustum();badge();}
function badge(){$('#badge').textContent=ortho?'Proyección paralela (sin deformar las medidas)':'Perspectiva cónica · campo visual 30°';$('#projTxt').textContent=ortho?'Paralela':'Cónica';}
function bounds(){const b=new THREE.Box3();solids().forEach(o=>b.expandByObject(o.mesh));if(b.isEmpty())b.set(V3(-100,-100,0),V3(100,100,80));return b;}
let anim=null;
function goView(dir,orth){const b=bounds(),c=b.getCenter(V3()),r=Math.max(60,b.getSize(V3()).length()/2),asp=view.clientWidth/Math.max(1,view.clientHeight),ha=Math.min(15*D2R,Math.atan(Math.tan(15*D2R)*asp)),d=r/Math.sin(ha)*1.15;
 if(orth!==undefined&&orth!==ortho){ortho=orth;useCam(orth?ocam:pcam);}
 const to=c.clone().addScaledVector(dir.clone().normalize(),d),from=cam.position.clone(),t0=orbit.target.clone(),st=performance.now(),z0=ocam.zoom,size=r*2.3/Math.min(1,asp);
 if(cam===ocam){ocam.userData.size=size;}
 anim=tt=>{const k=Math.min(1,(tt-st)/450),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;cam.position.lerpVectors(from,to,e);orbit.target.lerpVectors(t0,c,e);if(cam===ocam){ocam.zoom=z0+(1-z0)*e;orthoFrustum();}if(k>=1)anim=null;};}
const VIEWS={iso:[[-1,-1,1.15],false],front:[[0,-1,0.0001],true],top:[[0.0001,-0.0001,1],true],left:[[-1,0,0.0001],true]};
$$('[data-view]').forEach(b=>b.onclick=()=>{const v=VIEWS[b.dataset.view];goView(V3(...v[0]),b.dataset.view==='iso'?ortho:v[1]);viewSeen.add(b.dataset.view);lessonCheck();});
$('#bProj').onclick=()=>{ortho=!ortho;useCam(ortho?ocam:pcam);};
$('#bFit').onclick=()=>goView(cam.position.clone().sub(orbit.target));

/* ---------- plano de vistas diédricas con aristas ocultas ---------- */
let planR=null,planURL='';
function makePlan(S0,opt){opt=opt&&opt.silent!==undefined?opt:{};const S=Array.isArray(S0)?S0:solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01));if(!S.length){if(!opt.silent)toast('No hay piezas con volumen para dibujar el plano');return null;}
 const W=1754,H=1240,PX=W/297;if(!planR){planR=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});planR.setPixelRatio(1);}planR.setSize(W,H,false);
 const sc=new THREE.Scene(),b=new THREE.Box3();S.forEach(o=>b.expandByObject(o.mesh));const sz=b.getSize(V3()),c=b.getCenter(V3());
 const scales=[[5,'5:1'],[2,'2:1'],[1,'1:1'],[.5,'1:2'],[.2,'1:5'],[.1,'1:10'],[.05,'1:20'],[.02,'1:50']],gap=80,aw=W-2*90,ah=H-2*90-150;
 let k=scales[scales.length-1];for(const s of scales){const px=PX*s[0];if((sz.x+sz.y)*px+gap<=aw&&(sz.z+sz.y)*px+gap<=ah){k=s;break;}}const px=PX*k[0];
 const faceM=new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2,side:THREE.DoubleSide}),visM=new THREE.LineBasicMaterial({color:0x111111}),
  hidM=new THREE.LineDashedMaterial({color:0x555555,dashSize:2.6/k[0],gapSize:1.6/k[0],depthFunc:THREE.GreaterDepth,depthWrite:false});
 // caras blancas que tapan, y para cada vista aristas vivas más siluetas (aristas entre una cara vista y otra de espaldas)
 const data=S.map(o=>{o.mesh.updateMatrixWorld(true);const m=new THREE.Mesh(o.mesh.geometry,faceM);m.matrixAutoUpdate=false;m.matrix.copy(o.mesh.matrixWorld);sc.add(m);
  const g=o.mesh.geometry.index?o.mesh.geometry.toNonIndexed():o.mesh.geometry,pa=g.attributes.position,W4=o.mesh.matrixWorld,P=[];for(let i=0;i<pa.count;i++)P.push(V3().fromBufferAttribute(pa,i).applyMatrix4(W4));
  const key=v=>Math.round(v.x*100)+','+Math.round(v.y*100)+','+Math.round(v.z*100),E=new Map(),N=[];
  for(let t=0;t<P.length;t+=3){const n=P[t+1].clone().sub(P[t]).cross(P[t+2].clone().sub(P[t]));if(n.lengthSq()<1e-10){N.push(null);continue;}n.normalize();N.push(n);const f=t/3;
   for(let k=0;k<3;k++){const A=P[t+k],B=P[t+(k+1)%3],ka=key(A),kb=key(B),kk=ka<kb?ka+'|'+kb:kb+'|'+ka;let e=E.get(kk);if(!e){e={a:A,b:B,f:[]};E.set(kk,e);}e.f.push(f);}}
  const sharp=[],cos=Math.cos(28*D2R);E.forEach(e=>{const n1=N[e.f[0]],n2=N[e.f[1]];if(e.f.length===1||!n1||!n2||n1.dot(n2)<cos)sharp.push(e.a,e.b);});
  return {E,N,sharp};});
 const linesFor=dir=>{const pts=[];data.forEach(d=>{pts.push(...d.sharp);d.E.forEach(e=>{if(e.f.length!==2)return;const n1=d.N[e.f[0]],n2=d.N[e.f[1]];if(!n1||!n2)return;const s1=n1.dot(dir),s2=n2.dot(dir);if(s1*s2<0||(Math.abs(s1)<1e-6)!==(Math.abs(s2)<1e-6))pts.push(e.a,e.b);});});
  const g=new THREE.BufferGeometry().setFromPoints(pts),hv=new THREE.LineSegments(g,hidM),vv=new THREE.LineSegments(g,visM);hv.computeLineDistances();hv.renderOrder=1;vv.renderOrder=2;return [hv,vv];};
 const wA=sz.x*px,hA=sz.z*px,dP=sz.y*px,totW=wA+gap+dP,totH=hA+gap+dP,x0=90+(aw-totW)/2,y0=90+(ah-totH)/2;
 const views=[{n:'ALZADO',x:x0,y:y0,w:wA,h:hA,pos:V3(0,-1,0),up:V3(0,0,1),hw:sz.x,hh:sz.z},{n:'PLANTA',x:x0,y:y0+hA+gap,w:wA,h:dP,pos:V3(0,0,1),up:V3(0,1,0),hw:sz.x,hh:sz.y},{n:'PERFIL IZQUIERDO',x:x0+wA+gap,y:y0,w:dP,h:hA,pos:V3(-1,0,0),up:V3(0,0,1),hw:sz.y,hh:sz.z}];
 planR.setScissorTest(true);planR.setClearColor(0xffffff,1);planR.setScissor(0,0,W,H);planR.setViewport(0,0,W,H);planR.clear();
 views.forEach(v=>{const pad=6,cm=new THREE.OrthographicCamera(-v.hw/2-pad/px,v.hw/2+pad/px,v.hh/2+pad/px,-v.hh/2-pad/px,-10000,10000);cm.up.copy(v.up);cm.position.copy(c).addScaledVector(v.pos,3000);cm.lookAt(c);cm.updateMatrixWorld();
  const ls=linesFor(v.pos);sc.add(...ls);const vx=Math.round(v.x-pad),vy=Math.round(H-(v.y+v.h)-pad),vw=Math.round(v.w+2*pad),vh=Math.round(v.h+2*pad);planR.setViewport(vx,vy,vw,vh);planR.setScissor(vx,vy,vw,vh);planR.render(sc,cm);sc.remove(...ls);ls[0].geometry.dispose();});
 planR.setScissorTest(false);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(planR.domElement,0,0);
 x.strokeStyle='#111';x.lineWidth=3;x.strokeRect(59,59,W-118,H-118);x.font='600 22px Inter,sans-serif';x.fillStyle='#111';x.textAlign='center';
 views.forEach(v=>x.fillText(v.n,v.x+v.w/2,v.y+v.h+42));
 if(opt.ret){const cx0=Math.max(0,x0-50),cy0=Math.max(0,y0-30),cw=Math.min(W-cx0,totW+100),ch=Math.min(H-cy0,totH+90),c2=document.createElement('canvas');c2.width=cw;c2.height=ch;const x2=c2.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,cw,ch);x2.drawImage(cv,cx0,cy0,cw,ch,0,0,cw,ch);return c2.toDataURL('image/png');}
 if($('#planCot')&&$('#planCot').checked){x.strokeStyle='#333';x.fillStyle='#333';x.lineWidth=1.3;x.font='500 19px Inter,sans-serif';
  const arr=(ax,ay,dx,dy)=>{x.beginPath();x.moveTo(ax,ay);x.lineTo(ax+dx*12-dy*4,ay+dy*12+dx*4);x.lineTo(ax+dx*12+dy*4,ay+dy*12-dx*4);x.closePath();x.fill();};
  const dH=(x1,x2,y,yr,t)=>{x.beginPath();x.moveTo(x1,yr);x.lineTo(x1,y-8);x.moveTo(x2,yr);x.lineTo(x2,y-8);x.moveTo(x1,y);x.lineTo(x2,y);x.stroke();arr(x1,y,1,0);arr(x2,y,-1,0);x.textAlign='center';x.fillText(t,(x1+x2)/2,y-7);};
  const dV=(y1,y2,xx,xr,t)=>{x.beginPath();x.moveTo(xr,y1);x.lineTo(xx-8,y1);x.moveTo(xr,y2);x.lineTo(xx-8,y2);x.moveTo(xx,y1);x.lineTo(xx,y2);x.stroke();arr(xx,y1,0,1);arr(xx,y2,0,-1);x.save();x.translate(xx-7,(y1+y2)/2);x.rotate(-Math.PI/2);x.textAlign='center';x.fillText(t,0,0);x.restore();};
  const a=views[0],pl=views[1],r0=v=>String(Math.round(v*10)/10).replace('.',',');dH(a.x,a.x+a.w,a.y-34,a.y-4,r0(sz.x));dV(a.y,a.y+a.h,a.x-34,a.x-4,r0(sz.z));dV(pl.y,pl.y+pl.h,pl.x-34,pl.x-4,r0(sz.y));x.textAlign='left';}
 const bx=W-59-640,by=H-59-130;x.lineWidth=2;x.strokeRect(bx,by,640,130);[[bx,by+44,bx+640,by+44],[bx,by+88,bx+640,by+88],[bx+380,by+44,bx+380,by+130]].forEach(l=>{x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();});
 x.textAlign='left';x.font='600 24px Lexend,Inter,sans-serif';x.fillStyle='#343A56';x.fillText('creaplástica 3D · Plano de vistas',bx+14,by+31);x.fillStyle='#111';x.font='400 19px Inter,sans-serif';
 x.fillText('Nombre',bx+14,by+72);x.fillText('Curso y grupo',bx+14,by+116);x.fillText('Escala  '+k[1],bx+394,by+72);x.fillText('Sistema europeo',bx+394,by+116);
 x.font='400 15px Inter,sans-serif';x.fillStyle='#555';x.fillText('Imprime en A4 horizontal al 100 % para que la escala sea real.',70,H-30);
 const url=cv.toDataURL('image/png');if(opt.silent)return url;planURL=url;$('#planImg').src=planURL;$('#planBox').hidden=false;planOpened=true;lessonCheck();return url;}
$('#bPlan').onclick=()=>makePlan();$('#planClose').onclick=()=>{$('#planBox').hidden=true;};
$('#planDl').onclick=()=>{fetch(planURL).then(r=>r.blob()).then(b=>dl('plano-vistas.png',b));};

/* ---------- sol ---------- */
function sunUpdate(){const az=+$('#sAz').value*D2R,al=+$('#sAl').value*D2R,b=bounds(),c=b.getCenter(V3());c.z=0;
 sun.position.set(c.x+Math.sin(az)*Math.cos(al)*1500,c.y+Math.cos(az)*Math.cos(al)*1500,Math.sin(al)*1500);sun.target.position.copy(c);sun.intensity=2.9*$('#sIn').value/100;
 $('#oAz').textContent=$('#sAz').value+'°';$('#oAl').textContent=$('#sAl').value+'°';$('#oIn').textContent=$('#sIn').value;}
['#sAz','#sAl','#sIn'].forEach(s=>$(s).oninput=()=>{sunUpdate();sunMoved=true;lessonCheck();});
$('#cSh').onchange=e=>{sun.castShadow=e.target.checked;};
const DAY={m:[100,22,0xfff1dc],d:[180,62,0xffffff],t:[250,30,0xffe8c8],o:[285,10,0xffb27a]};
$$('#sDay button').forEach(b=>b.onclick=()=>{$$('#sDay button').forEach(x=>x.classList.toggle('on',x===b));const d=DAY[b.dataset.d];$('#sAz').value=d[0];$('#sAl').value=d[1];sun.color.setHex(d[2]);sunUpdate();sunMoved=true;lessonCheck();});
$('#cGrid').onchange=e=>grid.visible=e.target.checked;$('#cAx').onchange=e=>axes.visible=e.target.checked;
$('#cSnap').onchange=e=>{snap=e.target.checked;applySnap();};$('#cEdge').onchange=e=>{edgesOn=e.target.checked;solids().forEach(o=>o.mesh.children[0].visible=edgesOn);};

/* ---------- archivos ---------- */
function dl(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
$('#bSave').onclick=()=>{dl('modelo.cp3d',new Blob([serFull()],{type:'application/json'}));toast('Modelo guardado en tu carpeta de descargas');};
$('#bOpen').onclick=()=>$('#fileIn').click();
$('#fileIn').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{loadFull(t);commit();goView(cam.position.clone().sub(orbit.target));toast('Modelo abierto');}catch(err){toast('Ese archivo no es un modelo de CreaPlástica 3D');}});e.target.value='';};
$('#bNew').onclick=()=>{if(objs.length&&!confirmNew())return;cancelDraw();load({objs:[]});commit();};
let newArmed=0;function confirmNew(){const t=Date.now();if(t-newArmed<2500)return true;newArmed=t;toast('Pulsa otra vez «Nuevo» para vaciar la escena');return false;}
$('#bPng').onclick=()=>{tc.detach();renderer.render(scene,cam);renderer.domElement.toBlob(b=>{dl('captura.png',b);if(sel&&isSolid(sel)&&['move','rotate','scale'].includes(tool))tc.attach(sel.mesh);});};
$('#bStl').onclick=()=>{const S=solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01));if(!S.length){toast('No hay piezas con volumen para exportar');return;}const g=new THREE.Group();S.forEach(o=>{const m=new THREE.Mesh(o.mesh.geometry.clone());m.position.copy(o.mesh.position);m.rotation.copy(o.mesh.rotation);g.add(m);});g.updateMatrixWorld(true);
 const data=new STLExporter().parse(g,{binary:true});dl('modelo.stl',new Blob([data],{type:'model/stl'}));toast('STL exportado. Ábrelo en Tinkercad o en el programa de tu impresora 3D');};
$('#bUndo').onclick=undo;$('#bRedo').onclick=redo;
$('#bPanel').onclick=()=>{const a=$('#app');if(innerWidth<=900)a.classList.toggle('showpanel');else a.classList.toggle('nopanel');setTimeout(resize,30);};

/* ---------- entregar al profesor ---------- */
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
let entregado=false,ENT_EXTRA=null;
function snapPNG(){tc.detach();renderer.render(scene,cam);const u=renderer.domElement.toDataURL('image/png');attachTC();return u;}
function entOpen(extra){ENT_EXTRA=extra||null;const cl=lsGet('ap.clase'),p=lsGet('ap.perfil')||{},shared=localStorage.getItem('ap.compartido')==='1';
 $('#entClase').innerHTML=cl&&cl.u?`Se enviará a la clase de <b>${String(cl.p||'tu profesor').replace(/</g,'&lt;')}</b>.`:'Todavía no estás conectado a ninguna clase. Abre en este navegador el enlace o el código QR que te dé tu profesor en la web CreaPlástica y vuelve aquí. Mientras tanto puedes descargar el archivo y entregarlo a mano.';
 $('#entSend').disabled=!(cl&&cl.u);$('#entN').value=shared?'':p.n||'';$('#entG').value=shared?'':p.g||'';$('#entC').value=shared?'':p.c||'';
 $('#entAct').value=extra?extra.actividad:'Modelo 3D';$('#entWhat').querySelector('[value=vistas]').hidden=!(extra&&extra.what==='vistas');if(!(extra&&extra.what==='vistas'))ENT_PNG=null;$('#entWhat').value=extra&&extra.what?extra.what:'img';$('#entMsg').textContent='';$('#entBox').hidden=false;}
function entFile(){const w=$('#entWhat').value,name=($('#entAct').value.trim()||'modelo').replace(/[^\wáéíóúñü -]/gi,'').slice(0,40)||'modelo';
 if(w==='plan'){const u=makePlan(null,{silent:true});return u?{data:u.split(',')[1],mime:'image/png',ext:'png',name}:null;}
 if(w==='cp3d'){const t=serFull();return {data:btoa(unescape(encodeURIComponent(t))),mime:'application/json',ext:'cp3d',name,raw:t};}
 if(w==='vistas'&&ENT_PNG)return {data:ENT_PNG.split(',')[1],mime:'image/png',ext:'png',name};
 const u=snapPNG();return {data:u.split(',')[1],mime:'image/png',ext:'png',name};}
function entDl(f){if(!f)return;const b=f.raw?new Blob([f.raw],{type:f.mime}):new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))],{type:f.mime});dl(f.name+'.'+f.ext,b);}
$('#entDl').onclick=()=>{const f=entFile();if(!f){$('#entMsg').textContent='No hay piezas para dibujar el plano.';return;}entDl(f);};
$('#entClose').onclick=()=>$('#entBox').hidden=true;$('#bEnt').onclick=()=>entOpen();
function cpTok(){let t=null;try{t=JSON.parse(localStorage.getItem('ap.tok'));}catch(e){}if(typeof t==='string'&&t.length>=24)return t;const a=new Uint8Array(16);crypto.getRandomValues(a);t=Array.from(a,b=>('0'+b.toString(16)).slice(-2)).join('');try{localStorage.setItem('ap.tok',JSON.stringify(t));}catch(e){}return t;}
function cpMini(src,cb){try{const im=new Image();im.onload=()=>{const k=Math.min(1,180/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.62));};im.onerror=()=>cb('');im.src=src;}catch(e){cb('');}}
function cpLog(it,src){let log=[];try{log=JSON.parse(localStorage.getItem('ap.entregas'))||[];}catch(e){}log.unshift(it);log.forEach((e,i)=>{if(i>=40&&e.mini)delete e.mini;});try{localStorage.setItem('ap.entregas',JSON.stringify(log.slice(0,100)));}catch(e){}
 if(src)cpMini(src,m=>{if(!m)return;try{const L=JSON.parse(localStorage.getItem('ap.entregas'))||[],e=L.find(x=>x.id===it.id);if(e){e.mini=m;localStorage.setItem('ap.entregas',JSON.stringify(L));}}catch(e){}});}
$('#entSend').onclick=()=>{const n=$('#entN').value.trim(),g=$('#entG').value.trim(),c=$('#entC').value.trim().toUpperCase(),cl=lsGet('ap.clase');
 if(!n){$('#entN').focus();return;}if(!g){$('#entG').focus();return;}if(!c){$('#entC').focus();return;}if(!cl||!cl.u)return;
 const f=entFile();if(!f){$('#entMsg').textContent='No hay piezas para dibujar el plano.';return;}
 if(localStorage.getItem('ap.compartido')!=='1')lsSet('ap.perfil',{...(lsGet('ap.perfil')||{}),n,g,c});
 const S=solids(),act='CreaPlástica CAD · '+($('#entAct').value.trim()||'Modelo 3D'),ex=ENT_EXTRA||{};
 const d={fecha:new Date().toLocaleString('es-ES'),nombre:n,grupo:g,codigo:c,actividad:act,resultado:ex.resultado||'Entregado',
  detalle:(ex.detalle?ex.detalle+'. ':'')+S.length+' piezas, '+bbSize().join(' × ')+' mm'+($('#entCom').value.trim()?'. Comentario '+$('#entCom').value.trim():''),enlace:'',archivo:f.data,mime:f.mime,eid:Date.now().toString(36)+Math.random().toString(36).slice(2,7),tok:cpTok()};
 cpLog({id:d.eid,fecha:d.fecha,actividad:act,resultado:d.resultado,enviada:true,sec:'cad',tipo:'cad'},/^image\//.test(f.mime)?'data:'+f.mime+';base64,'+f.data:snapPNG());
 $('#entSend').disabled=true;$('#entMsg').textContent='Enviando…';
 fetch(cl.u,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(d)}).then(()=>{$('#entMsg').textContent='✓ Entregado a '+(cl.p||'tu profesor')+'.';entregado=true;lessonCheck();toast('Entregado');setTimeout(()=>{$('#entBox').hidden=true;$('#entSend').disabled=false;},1400);},
  ()=>{$('#entMsg').textContent='No se ha podido enviar. Comprueba la conexión o descarga el archivo.';$('#entSend').disabled=false;});};

/* ---------- retos ---------- */
const RETOS=[
 {t:'Escalón',c:'2',k:'pieza',ops:[['box',0,0,0,80,40,25],['box',0,0,25,40,40,25]]},
 {t:'Escalera de tres peldaños',c:'2',k:'vistas',ops:[['box',0,0,0,90,40,20],['box',0,0,20,60,40,20],['box',0,0,40,30,40,20]]},
 {t:'Bloque con ranura',c:'2',k:'pieza',ops:[['box',0,0,0,80,50,40],['-box',25,0,20,30,50,20]]},
 {t:'Pieza en T',c:'3',k:'vistas',ops:[['box',0,0,0,90,40,20],['box',30,0,20,30,40,50]]},
 {t:'Placa con agujero',c:'3',k:'pieza',ops:[['box',0,0,0,100,60,20],['-cyl',50,30,0,15,20]]},
 {t:'Cuña con escalón',c:'3',k:'vistas',ops:[['prism',[[0,0],[80,0],[80,20],[40,50],[0,50]],0,40]]},
 {t:'Bloque con ranura y rampa',c:'3',k:'vistas',ops:[['prism',[[0,0],[90,0],[90,20],[60,40],[0,40]],0,50],['-box',0,15,20,30,20,20]]},
 {t:'Soporte en L con taladros',c:'B',k:'pieza',ops:[['box',0,0,0,80,50,15],['box',0,0,15,15,50,55],['-cyl',50,25,0,8,15],['-cylx',25,45,0,15,8]]},
 {t:'Guía en cola de milano',c:'B',k:'pieza',ops:[['prism',[[0,0],[90,0],[90,40],[60,40],[70,20],[20,20],[30,40],[0,40]],0,50]]},
 {t:'Pieza con hueco interior',c:'B',k:'vistas',ops:[['box',0,0,0,80,60,40],['-box',20,0,0,40,20,20],['box',0,40,40,80,20,20]]},
 {t:'Soporte con nervio',c:'B',k:'vistas',ops:[['box',0,0,0,90,50,10],['box',0,0,10,10,50,50],['prism',[[10,10],[50,10],[10,50]],20,10]]}];
let retoSel=-1,retoDone=new Set(),vistasDone=new Set();
try{(lsGet('cp3d.retos')||[]).forEach(k=>retoDone.add(k));(lsGet('cp3d.vistas')||[]).forEach(k=>vistasDone.add(k));}catch(e){}
function retoMF(R){const M=MF.Manifold;if(R.mesh){const v=new Float32Array(R.mesh.v.map(a=>a/10));return new M(new MF.Mesh({numProp:3,vertProperties:v,triVerts:new Uint32Array(R.mesh.f)}));}if(R.req)return null;let acc=null;R.ops.forEach(op=>{const k=op[0].replace('-','');let m;
  if(k==='box')m=M.cube([op[4],op[5],op[6]]).translate([op[1],op[2],op[3]]);
  else if(k==='cyl')m=M.cylinder(op[5],op[4],op[4],64).translate([op[1],op[2],op[3]]);
  else if(k==='cylx')m=M.cylinder(op[4],op[5],op[5],64).rotate([0,90,0]).translate([op[3],op[1],op[2]]);
  else if(k==='prism'){m=new MF.CrossSection([op[1]],'NonZero').extrude(op[3]).rotate([90,0,0]).translate([0,op[2]+op[3],0]);}
  acc=op[0][0]==='-'?acc.subtract(m):acc?acc.add(m):m;});return acc;}
function mfGeo(r){const m=r.getMesh(),np=m.numProp,vp=m.vertProperties,P=new Float32Array(vp.length/np*3);for(let i=0,j=0;i<vp.length;i+=np,j+=3){P[j]=vp[i];P[j+1]=vp[i+1];P[j+2]=vp[i+2];}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.triVerts),1));g=g.toNonIndexed();g.computeVertexNormals();return g;}
const retoCache={};
function retoData(i){if(retoCache[i])return retoCache[i];const R=RETOS[i];if(R.k==='encargo')return retoCache[i]={};const r=retoMF(R),g=mfGeo(r),mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial());mesh.updateMatrixWorld(true);
 const views=makePlan([{mesh}],{silent:true,ret:true});return retoCache[i]={r,g,mesh,views,vol:r.volume(),bb:r.boundingBox()};}
let isoR=null;
function isoPic(g){if(!isoR){isoR=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});isoR.setPixelRatio(1);}isoR.setSize(520,380,false);
 const sc=new THREE.Scene(),m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0xC9D5E6,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));sc.add(m);
 sc.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,28),new THREE.LineBasicMaterial({color:0x343A56})));sc.add(new THREE.AmbientLight(0xffffff,1.6));const dl1=new THREE.DirectionalLight(0xffffff,1.6);dl1.position.set(-1,-2,3);sc.add(dl1);
 g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(V3()),s=b.getSize(V3()).length()*.62,cm=new THREE.OrthographicCamera(-s*520/380,s*520/380,s,-s,-5000,5000);
 cm.up.set(0,0,1);cm.position.copy(c).add(V3(-1,-1.15,.95).normalize().multiplyScalar(1000));cm.lookAt(c);isoR.setClearColor(0xffffff,0);isoR.render(sc,cm);return isoR.domElement.toDataURL('image/png');}
function retoUI(){const P=$('#p-ret');if(!MF){P.innerHTML='<p class="muted">Cargando…</p>';return;}
 let h=`<h3>Retos</h3><p class="muted">Dos tipos de reto. En <b>Pieza misteriosa</b> ves las vistas y construyes la pieza. En <b>Dibuja las vistas</b> ves la pieza y dibujas sus vistas.</p>
 <div class="badges">${badges().map(b=>`<span class="bdg${b[1]?' on':''}" title="${b[1]?'Conseguida':'Por conseguir'}">${b[1]?'★':'☆'} ${b[0]}</span>`).join('')}</div>
 <div class="btns" style="margin:6px 0"><button class="btn" id="retMk">Crear un reto con mi pieza</button><button class="btn" id="retProg">Enviar mi progreso</button></div>
 <div class="seg" id="retF" style="margin:8px 0">${[['todo','Todos'],['2','2.º ESO'],['3','3.º y 4.º'],['B','1.º Bach.']].concat(RETOS.some(R=>R.c==='P')?[['P','Del profe']]:[]).map(([k,n])=>`<button data-f="${k}" class="${retF===k?'on':''}">${n}</button>`).join('')}</div><div class="retL">`;
 RETOS.forEach((R,i)=>{if(retF!=='todo'&&R.c!==retF)return;const ok=R.k==='vistas'?vistasDone.has(R.t):retoDone.has(R.t);
  h+=`<button class="retI${i===retoSel?' on':''}" data-r="${i}"><span class="rk ${R.k}">${R.k==='pieza'?'Pieza misteriosa':R.k==='encargo'?'Encargo de diseño':'Dibuja las vistas'}</span><b>${R.t}</b>${ok?'<span class="rok">✓</span>':''}</button>`;});
 h+='</div><div id="retD"></div>';P.innerHTML=h;
 P.querySelectorAll('#retF button').forEach(b=>b.onclick=()=>{retF=b.dataset.f;retoUI();});P.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{retoSel=+b.dataset.r;retoUI();});
 $('#retMk').onclick=()=>{$('#mkBox').hidden=false;$('#mkOut').innerHTML='';};$('#retProg').onclick=()=>{const p=progressText();entOpen({actividad:'Mi progreso',resultado:p.res,detalle:p.det,what:'img'});};
 if(retoSel>=0)retoDetail();}
let retF='todo';
function retoDetail(){const R=RETOS[retoSel],el=$('#retD');if(R.k==='encargo'){el.innerHTML=`<div class="retBox"><h4>${R.t}</h4><p>${R.txt}</p><p><b>Requisitos</b></p><ul class="encL">${R.req.map(q=>`<li>${q[0]}</li>`).join('')}</ul><div class="btns"><button class="btn p" id="retChk">Comprobar mi diseño</button></div><div id="retOut" class="retOut"></div></div>`;$('#retChk').onclick=encCheck;return;}
 const D=retoData(retoSel),bb=D.bb,sz=[0,1,2].map(k=>Math.round(bb.max[k]-bb.min[k]));
 if(R.k==='pieza'){el.innerHTML=`<div class="retBox"><h4>${R.t}</h4><p>Construye la pieza que corresponde a estas vistas en sistema europeo. Mide ${sz.join(' × ')} mm. Colócala con el alzado mirando hacia ti, es decir, hacia el eje rojo.</p>
  <img class="retImg" src="${D.views}" alt="Vistas de la pieza misteriosa" id="retImg"><div class="btns"><button class="btn" id="retBig">Ampliar las vistas</button><button class="btn p" id="retChk">Comprobar mi pieza</button></div><div id="retOut" class="retOut"></div></div>`;
  $('#retBig').onclick=()=>{planURL=D.views;$('#planImg').src=D.views;$('#planBox').hidden=false;};$('#retImg').onclick=$('#retBig').onclick;$('#retChk').onclick=retoCheck;}
 else{if(!D.iso)D.iso=isoPic(D.g);el.innerHTML=`<div class="retBox"><h4>${R.t}</h4><p>Dibuja el alzado, la planta y el perfil izquierdo de esta pieza en sistema europeo, con las aristas ocultas. Mide ${sz.join(' × ')} mm y la cuadrícula es de 5 mm.</p>
  <img class="retImg" src="${D.iso}" alt="Pieza en perspectiva"><div class="btns"><button class="btn p" id="retDraw">Dibujar las vistas</button><button class="btn" id="retPut">Llevar la pieza a la escena</button></div><div id="retOut" class="retOut"></div></div>`;
  $('#retDraw').onclick=()=>vistasOpen(retoSel);$('#retPut').onclick=()=>{const o=meshFromMF(D.r,'add',COLORS[1]||COLORS[0]);if(o){o.name=R.t;build(o);setSelection([o],o);commit();goView(cam.position.clone().sub(orbit.target));toast('Pieza colocada. Gírala para entenderla mejor.');}};}}
function retoCheck(){const R=RETOS[retoSel],D=retoData(retoSel),out=$('#retOut');let A=null,skip=0;
 solids().forEach(o=>{if(o.type==='ext'&&o.p.h<=.01)return;try{const m=toMF(o);A=A?A.add(m):m;}catch(e){skip++;}});
 if(!A||A.isEmpty()){out.innerHTML='<p class="ko">Todavía no hay ninguna pieza cerrada en la escena.</p>';return;}
 const ba=A.boundingBox(),bt=D.bb,a=A.translate([-ba.min[0],-ba.min[1],-ba.min[2]]),t=D.r.translate([-bt.min[0],-bt.min[1],-bt.min[2]]);
 const inter=a.intersect(t).volume(),uni=a.add(t).volume(),iou=uni>0?inter/uni:0,pct=Math.round(iou*1000)/10,szA=[0,1,2].map(k=>Math.round(ba.max[k]-ba.min[k])),szT=[0,1,2].map(k=>Math.round(bt.max[k]-bt.min[k]));
 if(iou>=.97){retoDone.add(R.t);lsSet('cp3d.retos',[...retoDone]);lessonCheck();retoUI();$('#retOut').innerHTML=`<p class="okm">¡Correcto! Tu pieza coincide en un ${pct} % con la de las vistas.</p><button class="btn" id="retEnt">Entregar este reto</button>`;
  $('#retEnt').onclick=()=>entOpen({actividad:'Reto '+R.t,resultado:'Superado',detalle:'Pieza misteriosa, coincidencia '+pct+' %',what:'cp3d'});return;}
 let tip=near(szA,szT)?'Las medidas exteriores son correctas. Revisa los huecos y los escalones con el plano de vistas.':`Tu pieza mide ${szA.join(' × ')} mm y la del reto ${szT.join(' × ')} mm. Revisa ${['el ancho','el fondo','el alto'].filter((n,k)=>Math.abs(szA[k]-szT[k])>1).join(', ')}.`;
 if(!near(szA,szT)&&near([...szA].sort((a,b)=>a-b),[...szT].sort((a,b)=>a-b)))tip+=' Puede que la pieza esté girada. El alzado debe mirar hacia el eje rojo.';
 out.innerHTML=`<p class="ko">Todavía no. Coincide en un ${pct} %. ${tip}</p>${skip?'<p class="muted">Hay piezas abiertas que no se han tenido en cuenta.</p>':''}`;}

/* dibujar vistas en cuadrícula */
let VS=null;
function projSegs(D,view){const g=D.g,pa=g.attributes.position,E=new Map(),N=[],P=[];for(let i=0;i<pa.count;i++)P.push(V3().fromBufferAttribute(pa,i));
 const key=v=>Math.round(v.x*100)+','+Math.round(v.y*100)+','+Math.round(v.z*100);
 for(let t=0;t<P.length;t+=3){const n=P[t+1].clone().sub(P[t]).cross(P[t+2].clone().sub(P[t]));if(n.lengthSq()<1e-10){N.push(null);continue;}N.push(n.normalize());
  for(let k=0;k<3;k++){const A=P[t+k],B=P[t+(k+1)%3],ka=key(A),kb=key(B),kk=ka<kb?ka+'|'+kb:kb+'|'+ka;let e=E.get(kk);if(!e){e={a:A,b:B,f:[]};E.set(kk,e);}e.f.push(t/3);}}
 const bb=D.bb,mn=bb.min,mx=bb.max,map=view==='a'?p=>[p.x-mn[0],p.z-mn[2]]:view==='p'?p=>[p.x-mn[0],p.y-mn[1]]:p=>[mx[1]-p.y,p.z-mn[2]];
 const dir=view==='a'?V3(0,-1,0):view==='p'?V3(0,0,1):V3(-1,0,0),cos=Math.cos(28*D2R),ray=new THREE.Raycaster(),out=[];D.mesh.material.side=THREE.DoubleSide;
 E.forEach(e=>{const n1=N[e.f[0]],n2=N[e.f[1]];if(!(e.f.length===1||!n1||!n2||n1.dot(n2)<cos))return;const a=map(e.a),b=map(e.b);if(Math.hypot(a[0]-b[0],a[1]-b[1])<.5)return;
  const m=e.a.clone().add(e.b).multiplyScalar(.5),o=m.clone().addScaledVector(dir,1000);ray.set(o,dir.clone().negate());const hit=ray.intersectObject(D.mesh)[0];const hid=!!hit&&hit.distance<1000-.3;
  out.push({a,b,hid});});return {segs:out,w:view==='l'?mx[1]-mn[1]:mx[0]-mn[0],h:view==='p'?mx[1]-mn[1]:mx[2]-mn[2]};}
const segD=(p,s)=>{const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],L=dx*dx+dy*dy;let t=L?((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-s.a[0]-t*dx,p[1]-s.a[1]-t*dy);};
const samples=s=>{const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),n=Math.max(2,Math.ceil(L/2)),o=[];for(let i=0;i<=n;i++){const t=i/n;o.push([s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t]);}return o;};
const covered=(s,L)=>samples(s).every(p=>L.some(q=>segD(p,q)<=1.2));
function vistasOpen(i){const D=retoData(i);VS={i,D,T:{a:projSegs(D,'a'),p:projSegs(D,'p'),l:projSegs(D,'l')},U:{a:[],p:[],l:[]},hist:[],dash:false,er:false,res:null,sol:false};
 const bx=$('#vsBox');bx.hidden=false;$('#vsTitle').textContent=RETOS[i].t;$('#vsMsg').textContent='Arrastra de un punto a otro de la cuadrícula para trazar una línea.';vsLayout();}
function vsLayout(){const T=VS.T,M=10,W=Math.min(innerWidth-80,1180),H=Math.min(innerHeight-190,760),gap=46,tw=T.a.w+T.l.w+4*M,th=T.a.h+T.p.h+4*M;
 const px=Math.max(2,Math.min((W-gap-20)/tw,(H-gap-40)/th));VS.px=px;VS.M=M;
 [['a',T.a.w,T.a.h],['p',T.a.w,T.p.h],['l',T.l.w,T.a.h]].forEach(([k,w,h])=>{const c=$('#vs_'+k);c.width=Math.round((w+2*M)*px);c.height=Math.round((h+2*M)*px);vsDraw(k);});}
function vsDraw(k){const c=$('#vs_'+k),x=c.getContext('2d'),px=VS.px,M=VS.M,T=VS.T[k],H=c.height,X=u=>(u+M)*px,Y=v=>H-(v+M)*px;x.clearRect(0,0,c.width,H);x.fillStyle='#fff';x.fillRect(0,0,c.width,H);
 for(let u=-M;u<=T.w+M+.01;u+=5){x.strokeStyle=(u%10===0)?'#D5DCE7':'#EBEFF5';x.lineWidth=1;x.beginPath();x.moveTo(X(u)+.5,0);x.lineTo(X(u)+.5,H);x.stroke();}
 for(let v=-M;v<=T.h+M+.01;v+=5){x.strokeStyle=(v%10===0)?'#D5DCE7':'#EBEFF5';x.beginPath();x.moveTo(0,Y(v)+.5);x.lineTo(c.width,Y(v)+.5);x.stroke();}
 x.strokeStyle='#B9C9E2';x.setLineDash([4,4]);x.strokeRect(X(0),Y(T.h),T.w*px,T.h*px);x.setLineDash([]);
 const line=(s,col,w,dash)=>{x.strokeStyle=col;x.lineWidth=w;x.setLineDash(dash?[7,5]:[]);x.beginPath();x.moveTo(X(s.a[0]),Y(s.a[1]));x.lineTo(X(s.b[0]),Y(s.b[1]));x.stroke();x.setLineDash([]);};
 if(VS.sol)T.segs.forEach(s=>line(s,'rgba(216,176,74,.95)',4,s.hid));
 VS.U[k].forEach(s=>line(s,s.bad?'#B5584A':'#1F2433',2.4,s.hid));
 if(VS.res&&!VS.sol)VS.res[k].miss.forEach(s=>line(s,'rgba(216,176,74,.75)',3,true));
 if(VS.drag&&VS.drag.k===k&&VS.drag.b)line(VS.drag,'#4E6E9E',2,VS.dash);}
function vsPt(k,e){const c=$('#vs_'+k),r=c.getBoundingClientRect(),sx=c.width/r.width,px=VS.px,M=VS.M,u=(e.clientX-r.left)*sx/px-M,v=(c.height-(e.clientY-r.top)*(c.height/r.height))/px-M,T=VS.T[k];
 return [Math.max(0,Math.min(T.w,Math.round(u/5)*5)),Math.max(0,Math.min(T.h,Math.round(v/5)*5))];}
['a','p','l'].forEach(k=>{const c=$('#vs_'+k);
 c.addEventListener('pointerdown',e=>{if(!VS)return;const p=vsPt(k,e);if(VS.er){const r=c.getBoundingClientRect(),sx=c.width/r.width,px=VS.px,M=VS.M,u=(e.clientX-r.left)*sx/px-M,v=(c.height-(e.clientY-r.top)*(c.height/r.height))/px-M;
   const L=VS.U[k];let bi=-1,bd=3;L.forEach((s,i)=>{const d=segD([u,v],s);if(d<bd){bd=d;bi=i;}});if(bi>=0){VS.hist.push([k,L.slice()]);L.splice(bi,1);VS.res=null;vsDraw(k);}return;}
  VS.drag={k,a:p,b:null};c.setPointerCapture(e.pointerId);});
 c.addEventListener('pointermove',e=>{if(!VS||!VS.drag||VS.drag.k!==k)return;VS.drag.b=vsPt(k,e);vsDraw(k);});
 c.addEventListener('pointerup',e=>{if(!VS||!VS.drag||VS.drag.k!==k)return;const d=VS.drag;d.b=vsPt(k,e);VS.drag=null;
  if(d.b[0]!==d.a[0]||d.b[1]!==d.a[1]){VS.hist.push([k,VS.U[k].slice()]);VS.U[k].push({a:d.a,b:d.b,hid:VS.dash});VS.res=null;VS.U[k].forEach(s=>delete s.bad);}vsDraw(k);});});
$('#vsLine').onclick=()=>{VS.er=false;VS.dash=false;vsTools();};$('#vsDash').onclick=()=>{VS.er=false;VS.dash=true;vsTools();};$('#vsErase').onclick=()=>{VS.er=true;vsTools();};
function vsTools(){$('#vsLine').classList.toggle('on',!VS.er&&!VS.dash);$('#vsDash').classList.toggle('on',!VS.er&&VS.dash);$('#vsErase').classList.toggle('on',VS.er);}
$('#vsUndo').onclick=()=>{const h=VS.hist.pop();if(!h)return;VS.U[h[0]]=h[1];VS.res=null;vsDraw(h[0]);};
$('#vsClear').onclick=()=>{['a','p','l'].forEach(k=>{if(VS.U[k].length)VS.hist.push([k,VS.U[k].slice()]);VS.U[k]=[];});VS.res=null;['a','p','l'].forEach(vsDraw);};
$('#vsClose').onclick=()=>{$('#vsBox').hidden=true;VS=null;};
$('#vsSol').onclick=()=>{VS.sol=!VS.sol;$('#vsSol').textContent=VS.sol?'Ocultar la solución':'Ver la solución';['a','p','l'].forEach(vsDraw);};
$('#vsChk').onclick=()=>{const res={},names={a:'el alzado',p:'la planta',l:'el perfil izquierdo'};let miss=0,bad=0,typ=0;const fb=[];
 ['a','p','l'].forEach(k=>{const T=VS.T[k].segs,U=VS.U[k];U.forEach(s=>{s.bad=!covered(s,T);});
  const m=T.filter(s=>!covered(s,U));const tw=U.filter(s=>!s.bad&&!covered(s,T.filter(t=>t.hid===s.hid)));
  res[k]={miss:m};miss+=m.length;const b=U.filter(s=>s.bad).length;bad+=b;typ+=tw.length;if(m.length||b)fb.push(names[k]+(m.length?' (faltan líneas)':'')+(b?' (sobran '+b+')':''));});
 VS.res=res;['a','p','l'].forEach(vsDraw);const R=RETOS[VS.i];
 if(!miss&&!bad&&!typ){vistasDone.add(R.t);lsSet('cp3d.vistas',[...vistasDone]);lessonCheck();retoUI();$('#vsMsg').innerHTML='<b style="color:#2f7d5b">¡Correcto! Las tres vistas están bien, con sus aristas ocultas.</b> <button class="btn" id="vsEnt">Entregar</button>';
  $('#vsEnt').onclick=()=>{const u=vsPNG();ENT_PNG=u;entOpen({actividad:'Reto vistas '+R.t,resultado:'Superado',detalle:'Dibuja las vistas, correcto a la primera revisión',what:'vistas'});};return;}
 if(!miss&&!bad){$('#vsMsg').innerHTML=`Las líneas están en su sitio. Revisa el tipo de línea en ${typ} ${typ===1?'línea':'líneas'}. Las aristas que no se ven se dibujan discontinuas.`;return;}
 $('#vsMsg').innerHTML='Todavía no. Revisa '+fb.join(', ')+'. En rojo, las líneas que sobran. En amarillo discontinuo, las que faltan.';};
let ENT_PNG=null;
function vsPNG(){const cs=['a','p','l'].map(k=>$('#vs_'+k)),g=40,W=cs[0].width+g+cs[2].width,H=cs[0].height+g+cs[1].height+40,c=document.createElement('canvas');c.width=W+40;c.height=H+40;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 x.drawImage(cs[0],20,20);x.drawImage(cs[1],20,20+cs[0].height+g);x.drawImage(cs[2],20+cs[0].width+g,20);x.font='600 15px Inter,sans-serif';x.fillStyle='#343A56';x.fillText('ALZADO',24,16+cs[0].height+g/2+10);x.fillText('PERFIL IZQUIERDO',24+cs[0].width+g,16+cs[2].height+g/2+10);x.fillText('PLANTA',24,c.height-14);return c.toDataURL('image/png');}

/* ---------- hojas de perspectiva y de corte ---------- */
const C30=Math.cos(Math.PI/6),S30=.5,KC=.5*Math.SQRT1_2;
const PROJ={iso:{M:[C30,-C30,0, S30,S30,1, -1,-1,1],dir:[-1,-1,1]},cab:{M:[1,KC,0, 0,KC,1, 0,-1,0],dir:[KC,-1,KC]},
 front:{M:[1,0,0, 0,0,1, 0,-1,0],dir:[0,-1,0]},top:{M:[1,0,0, 0,1,0, 0,0,1],dir:[0,0,1]}};
function sheetLines(meshes,dir){const pts=[],cos=Math.cos(28*D2R),dv=V3(...dir);meshes.forEach(ms=>{ms.updateMatrixWorld(true);const g=ms.geometry.index?ms.geometry.toNonIndexed():ms.geometry,pa=g.attributes.position,P=[];
 for(let i=0;i<pa.count;i++)P.push(V3().fromBufferAttribute(pa,i).applyMatrix4(ms.matrixWorld));const key=v=>Math.round(v.x*100)+','+Math.round(v.y*100)+','+Math.round(v.z*100),E=new Map(),N=[];
 for(let t=0;t<P.length;t+=3){const n=P[t+1].clone().sub(P[t]).cross(P[t+2].clone().sub(P[t]));if(n.lengthSq()<1e-10){N.push(null);continue;}N.push(n.normalize());for(let k=0;k<3;k++){const A=P[t+k],B=P[t+(k+1)%3],ka=key(A),kb=key(B),kk=ka<kb?ka+'|'+kb:kb+'|'+ka;let e=E.get(kk);if(!e){e={a:A,b:B,f:[]};E.set(kk,e);}e.f.push(t/3);}}
 E.forEach(e=>{const n1=N[e.f[0]],n2=N[e.f[1]];if(e.f.length===1||!n1||!n2||n1.dot(n2)<cos){pts.push(e.a,e.b);return;}const s1=n1.dot(dv),s2=n2.dot(dv);if(s1*s2<0)pts.push(e.a,e.b);});});return pts;}
function sheetPanel(meshes,pr,area,box){const m=pr.M,proj=p=>[m[0]*p.x+m[1]*p.y+m[2]*p.z,m[3]*p.x+m[4]*p.y+m[5]*p.z];let X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9;
 for(let i=0;i<8;i++){const q=proj(V3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z));X0=Math.min(X0,q[0]);X1=Math.max(X1,q[0]);Y0=Math.min(Y0,q[1]);Y1=Math.max(Y1,q[1]);}
 return {X0,X1,Y0,Y1,proj,need:s=>[(X1-X0)*s,(Y1-Y0)*s]};}
function sheetRender(items,title,note,extra){const W=1754,H=1240;if(!planR){planR=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});planR.setPixelRatio(1);}planR.setSize(W,H,false);
 planR.setScissorTest(true);planR.setClearColor(0xffffff,1);planR.setScissor(0,0,W,H);planR.setViewport(0,0,W,H);planR.clear();
 const faceM=new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2,side:THREE.DoubleSide}),lm=new THREE.LineBasicMaterial({color:0x111111});
 items.forEach(it=>{const sc=new THREE.Scene();it.meshes.forEach(ms=>{const c=new THREE.Mesh(ms.geometry,faceM);c.matrixAutoUpdate=false;ms.updateMatrixWorld(true);c.matrix.copy(ms.matrixWorld);sc.add(c);});
  sc.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sheetLines(it.meshes,it.pr.dir)),lm));
  const P=it.P,s=it.s,pad=8/s,cm=new THREE.OrthographicCamera(P.X0-pad,P.X1+pad,P.Y1+pad,P.Y0-pad,-10000,10000);cm.matrixWorldAutoUpdate=false;cm.updateProjectionMatrix();
  const m=it.pr.M,Mx=new THREE.Matrix4().set(m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,0,0,0,1);cm.projectionMatrix.multiply(Mx);cm.projectionMatrixInverse.copy(cm.projectionMatrix).invert();
  const vw=(P.X1-P.X0+2*pad)*s,vh=(P.Y1-P.Y0+2*pad)*s,vx=Math.round(it.x-pad*s),vy=Math.round(H-(it.y+(P.Y1-P.Y0)*s)-pad*s);planR.setViewport(vx,vy,Math.round(vw),Math.round(vh));planR.setScissor(vx,vy,Math.round(vw),Math.round(vh));planR.render(sc,cm);});
 planR.setScissorTest(false);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(planR.domElement,0,0);
 if(extra)extra(x);x.strokeStyle='#111';x.lineWidth=3;x.strokeRect(59,59,W-118,H-118);x.font='600 22px Inter,sans-serif';x.fillStyle='#111';x.textAlign='center';
 items.forEach(it=>x.fillText(it.label,it.x+(it.P.X1-it.P.X0)*it.s/2,it.y+(it.P.Y1-it.P.Y0)*it.s+44));
 x.textAlign='left';x.font='600 24px Lexend,Inter,sans-serif';x.fillStyle='#343A56';x.fillText('creaplástica 3D · '+title,80,100);x.font='400 16px Inter,sans-serif';x.fillStyle='#555';x.fillText(note,80,H-30);return cv.toDataURL('image/png');}
function sheetMeshes(){const S=solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01));return S.map(o=>o.mesh);}
function sheetLayout(defs,box){const W=1754,aw=W-260,ah=1240-330,gap=120;let s=40;
 for(;s>.02;s*=.94){const ws=defs.map(d=>d.P.need(s));if(ws.reduce((a,w)=>a+w[0],0)+gap*(defs.length-1)<=aw&&Math.max(...ws.map(w=>w[1]))<=ah)break;}
 const ws=defs.map(d=>d.P.need(s)),tot=ws.reduce((a,w)=>a+w[0],0)+gap*(defs.length-1);let cx=130+(aw-tot)/2;defs.forEach((d,i)=>{d.s=s;d.x=cx;d.y=150+(ah-ws[i][1])/2;cx+=ws[i][0]+gap;});return s;}
function makePersp(){const ms=sheetMeshes();if(!ms.length){toast('No hay piezas para dibujar');return;}const box=new THREE.Box3();ms.forEach(m=>box.expandByObject(m));
 const defs=[{meshes:ms,pr:PROJ.iso,label:'DIBUJO ISOMÉTRICO'},{meshes:ms,pr:PROJ.cab,label:'PERSPECTIVA CABALLERA · 45° · coef. 0,5'}];defs.forEach(d=>d.P=sheetPanel(ms,d.pr,null,box));sheetLayout(defs,box);
 return sheetRender(defs,'Perspectivas','Isométrico sin coeficiente de reducción. Caballera con el eje Y a 45° y reducido a la mitad.');}
function makeCut(){const S=solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01));if(!S.length){toast('No hay piezas para cortar');return;}
 let A=null;S.forEach(o=>{try{const m=toMF(o);A=A?A.add(m):m;}catch(e){}});if(!A){toast('Las piezas abiertas no se pueden cortar');return;}
 const bb=A.boundingBox(),AR=A.rotate([90,0,0]);let yc=(bb.min[1]+bb.max[1])/2,best=-1;for(let i=1;i<12;i++){const y=bb.min[1]+(bb.max[1]-bb.min[1])*i/12,ar=AR.slice(y).area();if(ar>best+1e-6){best=ar;yc=y;}}const back=A.trimByPlane([0,1,0],yc);if(back.isEmpty()){toast('No se ha podido cortar');return;}
 const g=mfGeo(back),cutMesh=new THREE.Mesh(g),fullMesh=new THREE.Mesh(mfGeo(A)),box=new THREE.Box3().setFromObject(fullMesh);
 const polys=AR.slice(yc).toPolygons().map(pl=>pl.map(p=>[p[0],-p[1]]));
 const defs=[{meshes:[cutMesh],pr:PROJ.front,label:'ALZADO EN CORTE A-A'},{meshes:[fullMesh],pr:PROJ.top,label:'PLANTA'}];defs.forEach(d=>d.P=sheetPanel(null,d.pr,null,box));
 const W=1754,ah=1240-330,s0=(()=>{let s=40;for(;s>.02;s*=.94){const a=defs[0].P.need(s),b=defs[1].P.need(s);if(Math.max(a[0],b[0])<=W-300&&a[1]+b[1]+110<=ah)break;}return s;})();
 const a=defs[0].P.need(s0),b=defs[1].P.need(s0);defs[0].s=defs[1].s=s0;defs[0].x=defs[1].x=150+(W-300-a[0])/2;defs[0].y=150+(ah-(a[1]+b[1]+110))/2;defs[1].y=defs[0].y+a[1]+110;
 return sheetRender(defs,'Corte normalizado','Corte por el plano medio de la pieza, paralelo al alzado. Las superficies cortadas se rayan a 45°.',x=>{
  const d0=defs[0],P=d0.P,X=u=>d0.x+(u-P.X0)*s0,Y=v=>d0.y+(P.Y1-v)*s0;x.save();x.beginPath();polys.forEach(pl=>{pl.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.closePath();});
  x.fillStyle='#fff';x.fill('evenodd');x.clip('evenodd');x.strokeStyle='#222';x.lineWidth=1.4;const L=Math.max(a[0],a[1])*2;for(let t=-L;t<L;t+=11){x.beginPath();x.moveTo(d0.x+t,d0.y+a[1]+20);x.lineTo(d0.x+t+a[1]+40,d0.y-20);x.stroke();}x.restore();
  x.strokeStyle='#111';x.lineWidth=2.4;x.beginPath();polys.forEach(pl=>{pl.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.closePath();});x.stroke();
  const d1=defs[1],Q=d1.P,yy=d1.y+(Q.Y1-yc)*s0,xa=d1.x-40,xb=d1.x+(Q.X1-Q.X0)*s0+40;x.setLineDash([26,6,4,6]);x.lineWidth=1.4;x.beginPath();x.moveTo(xa,yy);x.lineTo(xb,yy);x.stroke();x.setLineDash([]);
  x.lineWidth=4;[xa,xb].forEach(xx=>{x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+(xx===xa?22:-22),yy);x.stroke();const ax=xx+(xx===xa?11:-11);x.beginPath();x.moveTo(ax,yy);x.lineTo(ax,yy-28);x.stroke();
   x.beginPath();x.moveTo(ax-7,yy-20);x.lineTo(ax,yy-32);x.lineTo(ax+7,yy-20);x.stroke();x.font='700 24px Inter';x.fillStyle='#111';x.fillText('A',xx+(xx===xa?-14:6),yy+28);});});}
let planMode='vistas';
function planShow(){const u=planMode==='persp'?makePersp():planMode==='corte'?makeCut():makePlan(null,{silent:true});if(!u)return;planURL=u;$('#planImg').src=u;$('#planBox').hidden=false;planOpened=true;if(planMode==='corte'){sectionDone=true;}lessonCheck();
 $$('#planSeg button').forEach(b=>b.classList.toggle('on',b.dataset.pm===planMode));$('#planCotL').style.display=planMode==='vistas'?'':'none';}
$$('#planSeg button').forEach(b=>b.onclick=()=>{planMode=b.dataset.pm;planShow();});$('#planCot').onchange=()=>planShow();
$('#bPlan').onclick=()=>{planMode='vistas';planShow();};
$('#planDl').onclick=()=>{fetch(planURL).then(r=>r.blob()).then(b=>dl(planMode==='persp'?'perspectivas.png':planMode==='corte'?'corte.png':'plano-vistas.png',b));};

/* ---------- realidad aumentada ---------- */
let mvLoaded=false,arURL=null;
$('#bAR').onclick=()=>{const g=exportGroup(true);if(!g)return;g.scale.setScalar(.001);g.updateMatrixWorld(true);new GLTFExporter().parse(g,r=>{if(arURL)URL.revokeObjectURL(arURL);arURL=URL.createObjectURL(new Blob([r],{type:'model/gltf-binary'}));
 $('#arBox').hidden=false;const show=()=>{$('#arView').innerHTML=`<model-viewer src="${arURL}" ar ar-modes="webxr scene-viewer quick-look" camera-controls auto-rotate shadow-intensity="1" style="width:100%;height:100%;background:#EEF2F8" alt="Tu modelo en 3D"><button slot="ar-button" class="btn p arBtn">Ver en tu mesa</button></model-viewer>`;};
 if(mvLoaded)show();else{const s=document.createElement('script');s.type='module';s.src='https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';s.onload=()=>{mvLoaded=true;show();};s.onerror=()=>{$('#arView').innerHTML='<p class="muted" style="padding:20px">No se ha podido cargar el visor de realidad aumentada. Comprueba la conexión.</p>';};document.head.appendChild(s);$('#arView').innerHTML='<p class="muted" style="padding:20px">Cargando el visor…</p>';}},()=>toast('No se ha podido preparar el modelo'),{binary:true});};
$('#arClose').onclick=()=>{$('#arBox').hidden=true;$('#arView').innerHTML='';};

/* ---------- retos del profesor ---------- */
const b64u=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');},
 unb64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
async function zip(str){const cs=new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'));return new Uint8Array(await new Response(cs).arrayBuffer());}
async function unzip(u8){const ds=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(ds).text();}
const RETO_URL='https://creaplastica.es/3d/';
async function retoLink(){let A=null;solids().forEach(o=>{if(o.type==='ext'&&o.p.h<=.01)return;try{const m=toMF(o);A=A?A.add(m):m;}catch(e){}});if(!A||A.isEmpty())return null;
 const bb=A.boundingBox(),m=A.translate([-bb.min[0],-bb.min[1],-bb.min[2]]).getMesh(),np=m.numProp,v=[];for(let i=0;i<m.vertProperties.length;i+=np)v.push(Math.round(m.vertProperties[i]*10),Math.round(m.vertProperties[i+1]*10),Math.round(m.vertProperties[i+2]*10));
 const d={t:$('#mkT').value.trim().slice(0,40)||'Reto del profe',k:$('#mkK').value,v,f:Array.from(m.triVerts)};return RETO_URL+'#reto='+b64u(await zip(JSON.stringify(d)));}
$('#mkClose').onclick=()=>$('#mkBox').hidden=true;
$('#mkGo').onclick=async()=>{$('#mkOut').innerHTML='<p class="muted">Preparando…</p>';const u=await retoLink();if(!u){$('#mkOut').innerHTML='<p class="ko">No hay ninguna pieza cerrada en la escena.</p>';return;}
 let qr='';try{const q=qrcode(0,'L');q.addData(u);q.make();const n=q.getModuleCount(),mg=4,px=260,s=px/(n+2*mg);let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${((c+mg)*s).toFixed(2)} ${((r+mg)*s).toFixed(2)}h${s.toFixed(2)}v${s.toFixed(2)}h-${s.toFixed(2)}z`;
  qr=`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}"><rect width="${px}" height="${px}" fill="#fff"/><path d="${d}" fill="#1F2433"/></svg>`;}catch(e){qr='<p class="muted">La pieza es demasiado compleja para un código QR. Comparte el enlace.</p>';}
 $('#mkOut').innerHTML=`<div class="mkRes">${qr}<div><p>Enlace del reto, ${u.length} caracteres.</p><textarea readonly id="mkUrl">${u}</textarea><div class="btns"><button class="btn p" id="mkCopy">Copiar el enlace</button></div></div></div>`;
 $('#mkCopy').onclick=()=>{navigator.clipboard.writeText(u).then(()=>toast('Enlace copiado'),()=>{$('#mkUrl').select();});};};
async function retoFromHash(){const h=location.hash;if(!h.startsWith('#reto='))return;try{const d=JSON.parse(await unzip(unb64u(h.slice(6))));if(!d.v||!d.f)throw 0;
  RETOS.unshift({t:d.t,c:'P',k:d.k==='vistas'?'vistas':'pieza',mesh:{v:d.v,f:d.f}});Object.keys(retoCache).forEach(k=>delete retoCache[k]);retoSel=0;retF='todo';tab('ret');toast('Reto del profesor cargado');}catch(e){toast('El enlace del reto no es válido');}}

/* ---------- galería de la clase ---------- */
function jsonp(url){return new Promise((ok,ko)=>{const cb='cpg'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script');const t=setTimeout(()=>{delete window[cb];s.remove();ko(new Error('tiempo'));},15000);
 window[cb]=d=>{clearTimeout(t);delete window[cb];s.remove();ok(d);};s.onerror=()=>{clearTimeout(t);delete window[cb];s.remove();ko(new Error('red'));};s.src=url+(url.includes('?')?'&':'?')+'callback='+cb;document.head.appendChild(s);});}
function galCtx(){const cl=lsGet('ap.clase'),p=lsGet('ap.perfil')||{};return {cl,p};}
async function galUI(){const el=$('#galList'),{cl,p}=galCtx();if(!cl||!cl.u){el.innerHTML='<p class="muted">Para ver y publicar en la galería de tu clase, conéctate antes a la clase de tu profesor desde la web CreaPlástica.</p>';$('#galPub').disabled=true;return;}
 $('#galPub').disabled=false;if(!p.c){el.innerHTML='<p class="muted">Escribe tu código de clase al publicar o al entregar y aparecerá aquí la galería de tu grupo.</p>';return;}
 el.innerHTML='<p class="muted">Cargando la galería…</p>';try{const r=await jsonp(cl.u+'?galeria=lista&codigo='+encodeURIComponent(p.c));if(!r||!r.ok){el.innerHTML=`<p class="muted">${r&&r.error==='sin-galeria'?'Tu profesor todavía no ha activado la galería en su hoja de entregas.':'No se ha podido abrir la galería con tu código.'}</p>`;return;}
  el.innerHTML=r.items.length?r.items.map(it=>`<div class="libC"><img src="${String(it.mini).startsWith('data:image/jpeg')?it.mini:''}" alt=""><div><b>${String(it.titulo).replace(/</g,'&lt;')}</b><span>${String(it.nombre).replace(/</g,'&lt;')} · ${String(it.fecha).slice(0,10)}</span><div class="btns"><button class="btn p" data-go="${String(it.id).replace(/"/g,'')}">Abrir</button></div></div></div>`).join(''):'<p class="muted">Todavía nadie ha publicado. ¡Sé el primero!</p>';
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const m=await jsonp(cl.u+'?galeria='+encodeURIComponent(b.dataset.go)+'&codigo='+encodeURIComponent(p.c));if(!m.ok)throw 0;cancelDraw();loadFull(m.modelo);commit();$('#libBox').hidden=true;goView(cam.position.clone().sub(orbit.target));toast('Modelo de la galería abierto');}catch(e){toast('No se ha podido abrir el modelo');b.disabled=false;}});}
 catch(e){el.innerHTML='<p class="muted">No se ha podido conectar con la galería. Comprueba la conexión.</p>';}}
$('#galPub').onclick=()=>{const {cl,p}=galCtx();if(!cl||!cl.u)return;if(!solids().length){toast('La escena está vacía');return;}const n=p.n||prompt('Tu nombre'),c=(p.c||prompt('Tu código de clase')||'').trim().toUpperCase();if(!n||!c)return;
 if(localStorage.getItem('ap.compartido')!=='1')lsSet('ap.perfil',{...p,n,c});const t=$('#libName').value.trim()||'Mi modelo';
 const d={tipo:'galeria',fecha:new Date().toLocaleString('es-ES'),nombre:String(n).split(' ')[0],grupo:p.g||'',codigo:c,titulo:t.slice(0,40),miniatura:thumb(),modelo:serFull()};
 if(d.modelo.length>400000){toast('El modelo es demasiado grande para la galería');return;}
 fetch(cl.u,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(d)}).then(()=>{toast('Publicado en la galería de la clase');setTimeout(galUI,2500);},()=>toast('No se ha podido publicar'));};

/* ---------- encargos de diseño ---------- */
function encInfo(){let A=null,n=0;solids().forEach(o=>{if(o.type==='ext'&&o.p.h<=.01)return;try{const m=toMF(o);A=A?A.add(m):m;n++;}catch(e){}});if(!A||A.isEmpty())return null;
 const bb=A.boundingBox(),sz=[0,1,2].map(k=>Math.round(bb.max[k]-bb.min[k])),vol=A.volume();return {sz,vol,bbv:sz[0]*sz[1]*sz[2],gen:A.genus(),parts:A.decompose().length};}
function encCheck(){const R=RETOS[retoSel],I=encInfo(),out=$('#retOut');if(!I){out.innerHTML='<p class="ko">Todavía no hay ninguna pieza cerrada en la escena.</p>';return;}
 const res=R.req.map(q=>[q[0],q[1](I)]),ok=res.every(r=>r[1]);
 out.innerHTML=`<ul class="encL">${res.map(r=>`<li class="${r[1]?'y':'n'}">${r[1]?'✓':'✗'} ${r[0]}</li>`).join('')}</ul><p class="muted">Tu diseño mide ${I.sz.join(' × ')} mm y usa ${Math.round(I.vol/1000)} cm³ de material.</p>`;
 if(ok){retoDone.add(R.t);lsSet('cp3d.retos',[...retoDone]);lessonCheck();out.innerHTML+='<p class="okm">¡Encargo cumplido!</p><button class="btn" id="retEnt">Entregar el encargo</button>';$('#retEnt').onclick=()=>entOpen({actividad:'Encargo '+R.t,resultado:'Cumple los requisitos',detalle:'Medidas '+I.sz.join(' × ')+' mm, '+Math.round(I.vol/1000)+' cm³',what:'img'});}}
const one=I=>I.parts===1;
RETOS.push(
 {t:'Portalápices',c:'2',k:'encargo',txt:'Diseña un portalápices para tu mesa. Tiene que caber en una caja de 80 × 80 mm de base y ser lo bastante alto para que no se caigan los lápices.',req:[
  ['Una sola pieza',one],['Base de 80 × 80 mm como máximo',I=>I.sz[0]<=80&&I.sz[1]<=80],['Entre 80 y 110 mm de alto',I=>I.sz[2]>=80&&I.sz[2]<=110],['Hueco por dentro, ocupa menos del 60 % de su caja',I=>I.vol<=.6*I.bbv]]},
 {t:'Llavero con tu inicial',c:'2',k:'encargo',txt:'Diseña un llavero para imprimir en 3D. Debe ser fino, pequeño y tener un agujero para la anilla.',req:[
  ['Una sola pieza',one],['Cabe en 50 × 50 mm',I=>I.sz[0]<=50&&I.sz[1]<=50],['Entre 3 y 6 mm de grosor',I=>I.sz[2]>=3&&I.sz[2]<=6],['Tiene al menos un agujero pasante',I=>I.gen>=1]]},
 {t:'Peana para una figura',c:'3',k:'encargo',txt:'Diseña la peana de una escultura pequeña. Necesita una base ancha y estable y un volumen suficiente para no volcar.',req:[
  ['Una sola pieza',one],['Base de al menos 60 × 60 mm',I=>I.sz[0]>=60&&I.sz[1]>=60],['Entre 15 y 40 mm de alto',I=>I.sz[2]>=15&&I.sz[2]<=40],['Al menos 40 cm³ de material',I=>I.vol>=40000]]},
 {t:'Soporte para el móvil',c:'B',k:'encargo',txt:'Diseña un soporte de mesa para un móvil. Debe ahorrar material y caber en una caja de 90 × 100 × 120 mm.',req:[
  ['Una sola pieza',one],['Ancho entre 60 y 90 mm',I=>I.sz[0]>=60&&I.sz[0]<=90],['Fondo entre 60 y 100 mm',I=>I.sz[1]>=60&&I.sz[1]<=100],['Alto entre 60 y 120 mm',I=>I.sz[2]>=60&&I.sz[2]<=120],['Ocupa menos de la mitad de su caja',I=>I.vol<=.5*I.bbv]]});

/* ---------- insignias y progreso ---------- */
function badges(){const L=lsGet('cp3d.lecc')||[],nr=[...retoDone].filter(t=>RETOS.some(R=>R.t===t&&R.k==='pieza')).length,ne=[...retoDone].filter(t=>RETOS.some(R=>R.t===t&&R.k==='encargo')).length,nv=vistasDone.size;
 return [['Primera lección',L.length>=1],['Cinco lecciones',L.length>=5],['Todas las lecciones',L.length>=LESSONS.length],['Detective de piezas',nr>=1],['Ojo de lince',nr>=4],['Dibujante de vistas',nv>=1],['Maestro del diédrico',nv>=4],['Diseñador',ne>=1],['Entregado',entregado||(lsGet('ap.entregas')||[]).some(e=>/CreaPlástica 3D/.test(e.actividad))]];}
function progressText(){const L=lsGet('cp3d.lecc')||[];return {res:L.length+' lecciones, '+retoDone.size+' retos y encargos, '+vistasDone.size+' vistas',det:'Lecciones '+(L.join(', ')||'ninguna')+'. Retos '+([...retoDone].join(', ')||'ninguno')+'. Vistas '+([...vistasDone].join(', ')||'ninguna')+'. Insignias '+badges().filter(b=>b[1]).map(b=>b[0]).join(', ')};}

/* ---------- lecciones ---------- */
let exported=false,libSaved=false,matDone=false,offsetDone=false,followDone=false,shellDone=false,layerDone=false,arrayDone=false,mirrorDone=false,edgeDone=false,sectionDone=false,faceRemoved=false,holeDone=false,pocketDone=false,faceDone=false,cutDone=false,freeDone=false,painted=new Set(),viewSeen=new Set(),sunMoved=false,orbitMoved=false,planOpened=false,measured=false;
const has=f=>objs.some(f);
const bbSize=()=>{const b=new THREE.Box3();solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01)).forEach(o=>b.expandByObject(o.mesh));return b.isEmpty()?[0,0,0]:b.getSize(V3()).toArray().map(Math.round);};
const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=1);
const LESSONS=[{t:'Primeros pasos',c:'2',d:'2.º ESO · 10 minutos',steps:[
 ['Gira la vista arrastrando con el ratón y acerca con la rueda.',()=>orbitMoved],
 ['Elige el prisma rectangular en la barra de la izquierda y haz clic en el suelo.',()=>has(o=>o.type==='box')],
 ['Con el prisma seleccionado, escribe 80;50;30 en Medidas y pulsa Intro.',()=>has(o=>o.type==='box'&&o.p.w===80&&o.p.d===50&&o.p.h===30)],
 ['Elige el cilindro y colócalo encima del prisma, haciendo clic en su cara de arriba.',()=>{const b=objs.find(o=>o.type==='box');return !!b&&has(o=>o.type==='cyl'&&Math.abs(o.pos[2]-(b.pos[2]+b.p.h))<1);}],
 ['Pinta el cilindro de otro color con la herramienta Pintar.',()=>has(o=>o.type==='cyl'&&painted.has(o.id))],
 ['Abre la pestaña Luz y mueve el sol hasta que la sombra caiga hacia la izquierda.',()=>sunMoved],
 ['Mira la pieza en alzado, en planta y en perfil con los botones de arriba.',()=>['front','top','left'].every(v=>viewSeen.has(v))]]},
 {t:'Dibuja y extruye',c:'2',d:'2.º ESO · 15 minutos',steps:[
 ['Elige el rectángulo, haz clic en el suelo y escribe 100;60 para dibujarlo.',()=>has(o=>o.type==='ext'&&o.p.pts.length===4)],
 ['Extrúyelo a 20 mm con el botón Extruir del panel o con Empujar y tirar.',()=>has(o=>o.type==='ext'&&o.p.pts.length===4&&o.p.h>0)],
 ['Con el círculo, dibuja un círculo de radio 15 sobre la cara de arriba.',()=>has(o=>o.type==='ext'&&o.p.circ&&o.pos[2]>0)],
 ['Sube el círculo hasta 40 mm con Empujar y tirar.',()=>has(o=>o.type==='ext'&&o.p.circ&&o.p.h>=40)],
 ['Mide con Medir la altura total de la pieza.',()=>measured]]},
 {t:'Caras, aristas y vértices',c:'3',d:'3.º y 4.º ESO · 15 minutos',steps:[
 ['Arriba, cambia el modo de selección a Cara y haz clic en un lado del prisma.',()=>!!(subSel&&subSel.kind==='face')||faceDone],
 ['Extruye esa cara 20 mm desde el panel. Fíjate en cómo crece la pieza.',()=>faceDone],
 ['Cambia a Arista, elige una arista y pulsa Acotar esta arista.',()=>has(o=>o.type==='dim')],
 ['Con el rectángulo, dibuja un cuadrado de 20;20 sobre una cara y pulsa Supr para eliminar solo esa cara. Gira la vista para ver el interior.',()=>faceRemoved||cutDone],
 ['Dibuja a mano alzada una forma en el suelo y extrúyela.',()=>freeDone&&has(o=>o.type==='ext'&&o.p.h>0)]]},
 {t:'Herramientas de taller',c:'3',d:'3.º y 4.º ESO · 20 minutos',steps:[
 ['Selecciona dos piezas con Mayús y clic y agrúpalas.',()=>objs.some(o=>o.g)],
 ['Haz copias en fila o en círculo desde el panel.',()=>arrayDone],
 ['Crea una copia simétrica de una pieza.',()=>mirrorDone],
 ['En modo Arista, redondea o achaflana una arista de un prisma.',()=>edgeDone],
 ['Escribe tu nombre con la herramienta Texto en 3D.',()=>has(o=>o.type==='txt'&&o.p.s&&o.p.s!=='Texto')],
 ['Abre Sección y mueve el plano para ver el interior de una pieza.',()=>sectionDone]]},
 {t:'Una pieza con agujero',c:'3',d:'3.º y 4.º ESO · 15 minutos',steps:[
 ['Coloca un prisma rectangular de 80;80;30.',()=>has(o=>o.type==='box'&&o.p.w===80&&o.p.d===80&&o.p.h===30)],
 ['Coloca un cilindro de radio 15 y altura 50 que atraviese el prisma por el centro.',()=>has(o=>o.type==='cyl'&&o.p.r===15&&o.p.h>=50)],
 ['Selecciona el prisma, pulsa Restar en el panel y haz clic en el cilindro.',()=>has(o=>o.type==='mesh'&&o.p.op==='sub')],
 ['Abre el plano de vistas y busca las aristas ocultas del agujero, que salen discontinuas.',()=>planOpened&&has(o=>o.type==='mesh')]]},
 {t:'Un jarrón por revolución',c:'3',d:'3.º y 4.º ESO · 20 minutos',steps:[
 ['Con la herramienta Línea, dibuja en el suelo medio perfil de un jarrón. El lado izquierdo será el eje. Cierra la forma en el primer punto.',()=>has(o=>o.type==='ext'&&o.p.pts.length>=5&&!o.p.circ)||has(o=>o.type==='rev')],
 ['Con la forma seleccionada, pulsa Revolución en el panel.',()=>has(o=>o.type==='rev')],
 ['Coloca un cilindro dentro del jarrón y réstalo para vaciarlo.',()=>has(o=>o.type==='mesh'&&o.p.op==='sub')],
 ['Pon luz de tarde y exporta el STL para imprimirlo.',()=>sunMoved]]},
 {t:'Del modelo al plano',c:'2',d:'2.º ESO · 15 minutos',steps:[
 ['Construye una pieza con al menos tres cuerpos.',()=>solids().length>=3],
 ['Coloca una cota en una arista con la herramienta Cota.',()=>has(o=>o.type==='dim')],
 ['Abre el plano de vistas. Comprueba el alzado, la planta y el perfil izquierdo, colocado a la derecha del alzado.',()=>planOpened],
 ['Descárgalo, imprímelo en A4 horizontal y compara las medidas con la regla.',()=>planOpened]]},
 {t:'De las vistas al modelo',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 20 minutos',steps:[
 ['Pieza en L. El alzado es una L de 80 de ancho y 50 de alto, con un escalón de 40 × 25 arriba a la derecha. El fondo es 40. Empieza por la base, un prisma de 80;40;25.',()=>has(o=>o.type==='box'&&o.p.w===80&&o.p.d===40&&o.p.h===25)],
 ['Coloca encima, alineado a la izquierda, el cuerpo alto, un prisma de 40;40;25.',()=>has(o=>o.type==='box'&&o.p.w===40&&o.p.d===40&&o.p.h===25&&o.pos[2]>=24)],
 ['Une las dos piezas con Unir para que sea un solo sólido.',()=>has(o=>o.type==='mesh'&&o.p.op==='add')],
 ['Comprueba con Medir o con el modo Arista que la pieza mide 80 × 40 × 50.',()=>near(bbSize(),[80,40,50])],
 ['Abre el plano de vistas y compara el alzado, la planta y el perfil izquierdo con el enunciado.',()=>planOpened&&near(bbSize(),[80,40,50])]]},
 {t:'Agujero pasante y vaciado',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 20 minutos',steps:[
 ['Coloca una placa, un prisma de 100;60;20.',()=>has(o=>o.type==='box'&&o.p.w===100&&o.p.d===60&&o.p.h===20)||holeDone||pocketDone],
 ['Dibuja un círculo de radio 10 sobre la cara de arriba y pulsa Agujero pasante en el panel.',()=>holeDone],
 ['Dibuja un rectángulo de 30;20 sobre la misma cara y vacíalo 8 mm hacia dentro.',()=>pocketDone],
 ['Abre el plano. El agujero y el vaciado deben salir con aristas ocultas en el alzado y el perfil.',()=>planOpened&&holeDone&&pocketDone]]},
 {t:'Acotación normalizada',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 15 minutos',steps:[
 ['Construye o abre una pieza con al menos un agujero o un vaciado.',()=>has(o=>o.type==='mesh'&&o.p.op==='sub')],
 ['Acota el ancho, el fondo y el alto de la pieza. Necesitas al menos una cota vertical.',()=>objs.filter(o=>o.type==='dim').length>=3&&has(o=>o.type==='dim'&&Math.abs(o.p.a[2]-o.p.b[2])>1)],
 ['Acota la posición del agujero respecto a una arista, usando el modo Vértice para empezar la cota.',()=>objs.filter(o=>o.type==='dim').length>=4],
 ['Abre el plano de vistas y anota en el cajetín la escala que ha elegido.',()=>planOpened]]},
 {t:'Materiales, capas y Mis modelos',c:'2',d:'2.º ESO · 15 minutos',steps:[
 ['Construye una mesa sencilla con un tablero y cuatro patas.',()=>solids().length>=5],
 ['Pon el tablero de madera y las patas de metal desde el panel de la pieza.',()=>matDone],
 ['En la pestaña Escena crea una capa nueva y pasa las patas a esa capa.',()=>layerDone],
 ['Oculta la capa de las patas con el ojo y vuelve a mostrarla.',()=>layerDone&&LAYERS.length>1],
 ['Guarda el modelo en Mis modelos con tu nombre.',()=>libSaved]]},
 {t:'Una caja con tapa',c:'3',d:'3.º y 4.º ESO · 20 minutos',steps:[
 ['Coloca un prisma de 80;60;40.',()=>has(o=>o.type==='box'&&o.p.w===80&&o.p.d===60&&o.p.h===40)||shellDone],
 ['Vacíalo con grosor de 3 mm, abierta por arriba, con Vaciar en el panel.',()=>shellDone],
 ['Dibuja un rectángulo en el suelo y usa Desfase para hacer el borde de la tapa.',()=>offsetDone],
 ['Exporta la caja en STL, OBJ o GLB desde el menú Exportar.',()=>exported]]},
 {t:'Un marco con Sígueme',c:'3',d:'3.º y 4.º ESO · 15 minutos',steps:[
 ['Dibuja en el suelo un rectángulo de 120;80. Será el recorrido.',()=>has(o=>o.type==='ext'&&o.p.pts&&o.p.pts.length===4)||followDone],
 ['Dibuja un círculo pequeño, de radio 5. Será el perfil.',()=>has(o=>o.type==='ext'&&o.p.circ)||followDone],
 ['Selecciona el círculo, pulsa Sígueme y haz clic en el rectángulo.',()=>followDone],
 ['Grábalo en vídeo 360° desde el menú Exportar.',()=>exported]]},
 {t:'La pieza misteriosa',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 25 minutos',steps:[
 ['Abre la pestaña Retos y elige una pieza misteriosa de 1.º Bach.',()=>retoSel>=0&&RETOS[retoSel].k==='pieza'||retoDone.size>0],
 ['Lee las vistas. Empieza por el volumen que envuelve la pieza y luego resta los huecos.',()=>solids().length>=2||retoDone.size>0],
 ['Pulsa Comprobar mi pieza hasta conseguir el ✓.',()=>retoDone.size>0],
 ['Entrega el reto a tu profesor.',()=>entregado]]},
 {t:'De la pieza a las vistas',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 20 minutos',steps:[
 ['En Retos, elige un reto de Dibuja las vistas.',()=>retoSel>=0&&RETOS[retoSel].k==='vistas'||vistasDone.size>0],
 ['Lleva la pieza a la escena y gírala para entender sus caras ocultas.',()=>has(o=>o.type==='mesh'&&o.name&&RETOS.some(R=>R.t===o.name))||vistasDone.size>0],
 ['Dibuja el alzado, la planta y el perfil izquierdo. Las aristas ocultas, discontinuas.',()=>vistasDone.size>0],
 ['Resuelve un segundo reto de vistas sin llevar la pieza a la escena.',()=>vistasDone.size>1]]},
 {t:'Cortes y secciones',c:'B',d:'1.º Bachillerato · Dibujo Técnico I · 20 minutos',steps:[
 ['Construye una pieza con un agujero o un vaciado interior.',()=>has(o=>o.type==='mesh'&&(o.p.op==='sub'||o.p.op==='shell'))||holeDone||pocketDone],
 ['Abre Sección y coloca el plano de corte por el eje del agujero.',()=>sectionDone],
 ['Observa la superficie cortada, en color teja, y compárala con el rayado de una sección normalizada.',()=>sectionDone],
 ['Abre el plano de vistas y entrega una captura a tu profesor.',()=>planOpened&&entregado]]}];
let lesFilter='todo';
function lessonUI(){const P=$('#p-les');P.innerHTML=`<h3>Lecciones</h3><p class="muted">Sigue los pasos. Se marcan solos cuando los haces.</p><div class="seg" id="lesF" style="margin:8px 0">${[['todo','Todas'],['2','2.º ESO'],['3','3.º y 4.º'],['B','1.º Bach.']].map(([k,n])=>`<button data-f="${k}" class="${lesFilter===k?'on':''}">${n}</button>`).join('')}</div>`+LESSONS.filter(l=>lesFilter==='todo'||l.c===lesFilter).map(l=>{const st=l.steps.map(s=>s[1]());const cur=st.indexOf(false);
  return `<div class="lesson"><h4>${l.t}</h4><span class="muted">${l.d}</span><ol class="steps">${l.steps.map((s,j)=>`<li class="${st[j]?'ok':j===cur?'cur':''}">${s[0]}</li>`).join('')}</ol>${cur<0?(lecSave(l.t),'<p style="color:#2f7d5b;font-weight:700;margin:8px 0 0">¡Lección completada!</p>'):''}</div>`;}).join('');P.querySelectorAll('#lesF button').forEach(b=>b.onclick=()=>{lesFilter=b.dataset.f;lessonUI();});}
function lecSave(t){const L=lsGet('cp3d.lecc')||[];if(!L.includes(t)){L.push(t);lsSet('cp3d.lecc',L);}}
function lessonCheck(){if(!$('#p-les').hidden)lessonUI();}
orbit.addEventListener('start',()=>{if(!orbitMoved){orbitMoved=true;lessonCheck();}});

/* ---------- pestañas, teclado, interfaz ---------- */
function tab(t){$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));['obj','luz','les','ret'].forEach(k=>$('#p-'+k).hidden=k!==t);if(t==='les')lessonUI();if(t==='ret')retoUI();if(t==='luz')outlinerUI();}
$$('.tabs button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
$$('[data-tool]').forEach(b=>b.onclick=()=>{setTool(b.dataset.tool);palShow(false);});
function palShow(on){$('#palette').hidden=!on;$('#bMore').setAttribute('aria-expanded',on?'true':'false');}
$('#bMore').onclick=()=>palShow($('#palette').hidden);$('#palClose').onclick=()=>palShow(false);
const ACTS={union:()=>actBool('add'),sub:()=>actBool('sub'),int:()=>actBool('int'),array:()=>actPanel('lin'),mirror:()=>actPanel('mir'),sec:()=>$('#bSec').click(),plan:()=>$('#bPlan').click(),fit:()=>$('#bFit').click(),
 iso:()=>$('[data-view="iso"]').click(),front:()=>$('[data-view="front"]').click(),top:()=>$('[data-view="top"]').click(),left:()=>$('[data-view="left"]').click()};
$$('[data-act]').forEach(b=>b.onclick=()=>{palShow(false);ACTS[b.dataset.act]&&ACTS[b.dataset.act]();});
/* ---------- apoyar en el suelo, desarrollo imprimible y ver la construcción ---------- */
ACTS.floor=()=>{const L=(multi.length?multi:sel?[sel]:[]).filter(isSolid);if(!L.length){toast('Primero selecciona una o varias piezas');return;}
 L.forEach(o=>o.mesh.updateMatrixWorld(true));const b=selBox(L),dz=-b.min.z;if(Math.abs(dz)<.05){toast('Ya está apoyada en el suelo');return;}
 L.forEach(o=>{o.pos[2]=r1(o.pos[2]+dz);o.mesh.position.z=o.pos[2];});ver++;commit();attachTC();if(typeof panel==='function')panel(true);toast(dz>0?'Pieza subida hasta el suelo':'Pieza bajada hasta el suelo');};
const UN={};
function unNet(o){const p=o.p,F=[],FO=[],TB=[],TT=s=>s;
 const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const tab=(A,B,C,w)=>{const L=len(A,B);if(L<4)return;const t=Math.min(w||7,L*.35),ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;let nx=-uy,ny=ux;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;if((C[0]-mx)*nx+(C[1]-my)*ny>0){nx=-nx;ny=-ny;}
  TB.push([A,[A[0]+nx*t+ux*t,A[1]+ny*t+uy*t],[B[0]+nx*t-ux*t,B[1]+ny*t-uy*t],B]);FO.push([A,B]);};
 const teeth=(A,B,C,skip)=>{const L=len(A,B),n=Math.max(1,Math.round(L/12));for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;if(skip&&skip(a,b))continue;const P=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];tab(P(a+.08/n),P(b-.08/n),C,5);}};
 const prism=(pts,h)=>{pts=ccw(pts);const n=pts.length,E=pts.map((q,i)=>len(q,pts[(i+1)%n])),X=[0];E.forEach(e=>X.push(X[X.length-1]+e));const W=X[n],curvo=n>16;
  for(let i=0;i<n;i++){F.push([[X[i],0],[X[i+1],0],[X[i+1],h],[X[i],h]]);if(i>0&&!curvo)FO.push([[X[i],0],[X[i],h]]);}
  if(curvo)F.push([[0,0],[W,0],[W,h],[0,h]]);
  const p0=pts[0],p1=pts[1],an=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),c=Math.cos(-an),s=Math.sin(-an);
  const rot=pts.map(q=>{const x=q[0]-p0[0],y=q[1]-p0[1];return [x*c-y*s,x*s+y*c];});
  F.push(rot.map(([x,y])=>[x,-y]));F.push(rot.map(([x,y])=>[x,y+h]));FO.push([[0,0],[E[0],0]],[[0,h],[E[0],h]]);
  tab([W,0],[W,h],[W/2,h/2]);
  if(curvo){teeth([0,0],[W,0],[W/2,h],(a,b)=>b*W<E[0]+2||a*W<E[0]+2);teeth([0,h],[W,h],[W/2,0],(a,b)=>a*W<E[0]+2);}
  else for(let i=1;i<n;i++){tab([X[i],0],[X[i+1],0],[(X[i]+X[i+1])/2,h]);tab([X[i],h],[X[i+1],h],[(X[i]+X[i+1])/2,0]);}};
 if(o.type==='box'){prism([[0,0],[p.w,0],[p.w,p.d],[0,p.d]],p.h);return {F,FO,TB,n:'prisma rectangular'};}
 if(o.type==='hex'||o.type==='ext'){if(!(p.h>.01)){return null;}prism(polyOf(o),p.h);return {F,FO,TB,n:o.type==='hex'?'prisma hexagonal':'prisma'};}
 if(o.type==='pyr'){const n=Math.max(3,Math.round(p.n)),base=ccw(regPts(n,p.l/(2*Math.sin(Math.PI/n)),-90-180/n)),a=p.l/(2*Math.tan(Math.PI/n)),sl=Math.hypot(p.h,a);F.push(base);
  for(let i=0;i<n;i++){const A=base[i],B=base[(i+1)%n],L=len(A,B),mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,nx=(B[1]-A[1])/L,ny=-(B[0]-A[0])/L,T=[mx+nx*sl,my+ny*sl];F.push([A,B,T]);FO.push([A,B]);tab(B,T,A);}
  return {F,FO,TB,n:'pirámide'};}
 if(o.type==='cyl'){const r=p.r,h=p.h,W=2*Math.PI*r,N=72;F.push([[0,0],[W,0],[W,h],[0,h]]);const cx=W/4,circ=cy=>Array.from({length:N},(_,i)=>[cx+r*Math.cos(i/N*2*Math.PI),cy+r*Math.sin(i/N*2*Math.PI)]);
  F.push(circ(-r));F.push(circ(h+r));tab([W,0],[W,h],[W/2,h/2]);const sk=(a,b)=>Math.abs((a+b)/2*W-cx)<r*.5;teeth([0,0],[W,0],[W/2,h],sk);teeth([0,h],[W,h],[W/2,0],sk);return {F,FO,TB,n:'cilindro'};}
 if(o.type==='cone'){const r=p.r,g=Math.hypot(r,p.h),th=2*Math.PI*r/g,N=Math.max(24,Math.round(th/(2*Math.PI)*96)),a0=-Math.PI/2-th/2;const sec=[[0,0]];for(let i=0;i<=N;i++){const a=a0+th*i/N;sec.push([g*Math.cos(a),g*Math.sin(a)]);}F.push(sec);
  const M=72,cy=-g-r;F.push(Array.from({length:M},(_,i)=>[r*Math.cos(i/M*2*Math.PI),cy+r*Math.sin(i/M*2*Math.PI)]));
  tab([0,0],sec[sec.length-1],sec[1]);const sl=g*th/N,st=Math.max(1,Math.ceil(11/sl));for(let i=1;i+st<=N+1;i+=st){const A=sec[i],B=sec[i+st];const mid=(i-1+st/2)/N;if(Math.abs(mid-.5)<.1)continue;if(((i-1)/st)%2===0)tab(A,B,[0,0],5);}
  return {F,FO,TB,n:'cono'};}
 return null;}
function unSVG(net,k){const all=[...net.F.flat(),...net.TB.flat()];let x0=Math.min(...all.map(q=>q[0])),x1=Math.max(...all.map(q=>q[0])),y0=Math.min(...all.map(q=>q[1])),y1=Math.max(...all.map(q=>q[1]));
 const m=10,W=(x1-x0)*k+2*m,H=(y1-y0)*k+2*m+16,X=q=>((q[0]-x0)*k+m).toFixed(2),Y=q=>((y1-q[1])*k+m).toFixed(2),P=L=>L.map(q=>X(q)+','+Y(q)).join(' ');
 const g=[];net.TB.forEach(t=>g.push(`<polygon points="${P(t)}" fill="#e3e3e3" stroke="#000" stroke-width="0.3"/>`));
 net.F.forEach(f=>g.push(`<polygon points="${P(f)}" fill="#fff" stroke="#000" stroke-width="0.35"/>`));
 net.FO.forEach(([a,b])=>g.push(`<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="#fff" stroke-width="0.6"/><line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="#000" stroke-width="0.3" stroke-dasharray="3 2"/>`));
 const yb=H-8;g.push(`<line x1="${m}" y1="${yb}" x2="${m+50}" y2="${yb}" stroke="#d6402b" stroke-width="0.6"/><line x1="${m}" y1="${yb-2}" x2="${m}" y2="${yb+2}" stroke="#d6402b" stroke-width="0.6"/><line x1="${m+50}" y1="${yb-2}" x2="${m+50}" y2="${yb+2}" stroke="#d6402b" stroke-width="0.6"/><text x="${m+54}" y="${yb+1.4}" font-size="4" font-family="Arial" fill="#d6402b">50 mm a escala real (control de impresión)</text>`);
 return {w:W,h:H,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(1)}mm" height="${H.toFixed(1)}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}">${g.join('')}</svg>`};}
function unDraw(){const net=UN.net;if(!net)return;const all=[...net.F.flat(),...net.TB.flat()];const w=Math.max(...all.map(q=>q[0]))-Math.min(...all.map(q=>q[0])),h=Math.max(...all.map(q=>q[1]))-Math.min(...all.map(q=>q[1]));
 const v=$('#unEsc').value,k=v==='a4'?Math.min(1,Math.max(Math.min(180/w,257/h),Math.min(257/w,180/h))):+v;
 UN.k=k;UN.out=unSVG(net,k);$('#unView').innerHTML=UN.out.svg;const fits=(a,b)=>(UN.out.w<=a&&UN.out.h<=b)||(UN.out.w<=b&&UN.out.h<=a);
 $('#unInfo').textContent=`${net.n} · ${Math.round(UN.out.w)} × ${Math.round(UN.out.h)} mm · ${fits(200,287)?'cabe en un A4':fits(287,410)?'cabe en un A3':'no cabe en un A3, elige otra escala'}${k!==1?' · escala '+(k===.5?'1:2':'reducida al '+Math.round(k*100)+' %'):''}`;}
ACTS.unfold=()=>{if(!sel||!isSolid(sel)){toast('Primero selecciona un prisma, una pirámide, un cilindro, un cono o una pieza extruida');return;}const net=unNet(sel);
 if(!net){toast(sel.type==='sph'?'La esfera no se puede desarrollar en un plano':'Esta pieza no tiene desarrollo. Funciona con prismas, pirámides, cilindros, conos y piezas extruidas');return;}
 if(sel.mesh.scale&&Math.abs(sel.mesh.scale.x-1)+Math.abs(sel.mesh.scale.y-1)+Math.abs(sel.mesh.scale.z-1)>1e-3)bake();UN.net=unNet(sel);UN.name=(sel.name||TYPES[sel.type].n);unDraw();$('#unBox').hidden=false;};
$('#unEsc').onchange=unDraw;$('#unClose').onclick=()=>{$('#unBox').hidden=true;};
$('#unSvg').onclick=()=>{if(!UN.out)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([UN.out.svg],{type:'image/svg+xml'}));a.download='desarrollo_'+String(UN.name).replace(/[^\wáéíóúñ]+/gi,'_')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
$('#unPrint').onclick=()=>{if(!UN.out)return;const w=open('','_blank');if(!w){toast('El navegador ha bloqueado la ventana de impresión');return;}w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Desarrollo · ${UN.name}</title><style>@page{size:auto;margin:8mm}body{margin:0}svg{display:block}</style></head><body>${UN.out.svg}<script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();};
/* ver la construcción paso a paso */
const RP={on:false,k:0,S:[],t:null,back:null};
function rpShow(){load(RP.S[RP.k]);$('#rpT').textContent=`Paso ${RP.k+1} de ${RP.S.length}`;}
function rpStop(){clearTimeout(RP.t);RP.t=null;$('#rpPlay').textContent='Reproducir';}
function rpTick(){if(RP.k>=RP.S.length-1){rpStop();return;}RP.k++;rpShow();RP.t=setTimeout(rpTick,+$('#rpVel').value);}
ACTS.replay=()=>{if(hi<1){toast('Todavía no hay pasos que ver. Se guardan desde que abres el modelo');return;}cancelDraw();setTool('select');select(null);RP.S=hist.slice(0,hi+1);RP.back=hist[hi];RP.k=0;RP.on=true;
 const sh=document.createElement('div');sh.id='rpShield';document.body.appendChild(sh);$('#rpBar').hidden=false;rpShow();RP.t=setTimeout(rpTick,700);$('#rpPlay').textContent='Pausa';};
function rpExit(){if(!RP.on)return;rpStop();RP.on=false;load(RP.back);select(null);$('#rpBar').hidden=true;const sh=$('#rpShield');if(sh)sh.remove();ui();}
$('#rpPlay').onclick=()=>{if(RP.t){rpStop();return;}if(RP.k>=RP.S.length-1){RP.k=0;rpShow();}$('#rpPlay').textContent='Pausa';RP.t=setTimeout(rpTick,300);};
$('#rpNext').onclick=()=>{rpStop();if(RP.k<RP.S.length-1){RP.k++;rpShow();}};$('#rpPrev').onclick=()=>{rpStop();if(RP.k>0){RP.k--;rpShow();}};
$('#rpFirst').onclick=()=>{rpStop();RP.k=0;rpShow();};$('#rpExit').onclick=rpExit;addEventListener('keydown',e=>{if(RP.on&&e.key==='Escape'){e.stopPropagation();rpExit();}},true);
/* ---------- extrusión cónica o con giro, barrido, solevado, matriz en un camino y caminar ---------- */
const isFlat=o=>o&&o.type==='ext'&&o.p.h<=.01;
function wPts(o){o.mesh.updateMatrixWorld(true);return o.p.pts.map(([x,y])=>V3(x,y,0).applyMatrix4(o.mesh.matrixWorld));}
function ringLen(P,closed){let L=0;for(let i=0;i<P.length-(closed?0:1);i++)L+=P[i].distanceTo(P[(i+1)%P.length]);return L;}
function resample(P,N,closed){const n=P.length,seg=[];let L=0;for(let i=0;i<n-(closed?0:1);i++){const d=P[i].distanceTo(P[(i+1)%n]);seg.push(d);L+=d;}
 const out=[],m=closed?N:N-1;let i=0,acc=0;for(let k=0;k<N;k++){const t=L*k/m;while(i<seg.length-1&&acc+seg[i]<t){acc+=seg[i];i++;}const a=P[i],b=P[(i+1)%n],u=seg[i]>0?(t-acc)/seg[i]:0;out.push(a.clone().lerp(b,Math.min(1,Math.max(0,u))));}return out;}
function capTris(R){/* triangula un contorno 3D casi plano */const n=R.length;const N=V3();for(let i=0;i<n;i++){const a=R[i],b=R[(i+1)%n];N.x+=(a.y-b.y)*(a.z+b.z);N.y+=(a.z-b.z)*(a.x+b.x);N.z+=(a.x-b.x)*(a.y+b.y);}N.normalize();
 const u=Math.abs(N.z)<.9?V3(0,0,1).cross(N).normalize():V3(1,0,0).cross(N).normalize(),v=N.clone().cross(u);const c=R.map(p=>new THREE.Vector2(p.dot(u),p.dot(v)));
 return THREE.ShapeUtils.triangulateShape(c,[]);}
function meshFromRings(rings,opt){/* anillos con el mismo número de puntos; opt.closed une el último con el primero; opt.caps tapa los extremos */
 const v=[],t=[],m=rings[0].length,R=rings.length;rings.forEach(r=>r.forEach(p=>v.push(p.x,p.y,p.z)));
 const idx=(j,i)=>j*m+(i%m),last=opt.closed?R:R-1;
 for(let j=0;j<last;j++){const j2=(j+1)%R;for(let i=0;i<m;i++){const a=idx(j,i),b=idx(j,i+1),c=idx(j2,i+1),d=idx(j2,i);t.push(a,b,c,a,c,d);}}
 if(!opt.closed&&opt.caps){capTris(rings[0]).forEach(([a,b,c])=>t.push(idx(0,a),idx(0,c),idx(0,b)));if(!opt.apex)capTris(rings[R-1]).forEach(([a,b,c])=>t.push(idx(R-1,a),idx(R-1,b),idx(R-1,c)));}
 /* orientación hacia fuera: si el volumen sale negativo se dan la vuelta todos los triángulos */
 let vol=0;for(let k=0;k<t.length;k+=3){const A=V3(v[t[k]*3],v[t[k]*3+1],v[t[k]*3+2]),B=V3(v[t[k+1]*3],v[t[k+1]*3+1],v[t[k+1]*3+2]),C=V3(v[t[k+2]*3],v[t[k+2]*3+1],v[t[k+2]*3+2]);vol+=A.dot(B.cross(C))/6;}
 if(vol<0)for(let k=0;k<t.length;k+=3){const x=t[k+1];t[k+1]=t[k+2];t[k+2]=x;}
 return {v:v.map(r1),t,vol:Math.abs(vol)};}
function addMesh(M,col,nombre){if(!M||M.vol<1){toast('La pieza resultante no tiene volumen');return null;}const o=add('mesh',[0,0,0],{v:M.v,t:M.t});o.c=col||o.c;if(nombre)o.name=nombre;build(o);return o;}
/* cuadro de opciones */
function opAsk(tit,txt,campos,ok){const B=$('#opBox');$('#opT').textContent=tit;$('#opTxt').textContent=txt;
 $('#opF').innerHTML=campos.map(c=>c.t==='sel'?`<div class="row"><label for="op_${c.k}">${c.l}</label><select id="op_${c.k}">${c.o.map(([v,l])=>`<option value="${v}"${v===c.v?' selected':''}>${l}</option>`).join('')}</select></div>`:c.t==='chk'?`<div class="row"><label><input type="checkbox" id="op_${c.k}"${c.v?' checked':''}> ${c.l}</label></div>`:`<div class="row"><label for="op_${c.k}">${c.l}</label><input type="number" id="op_${c.k}" value="${c.v}" step="${c.s||1}"${c.min!=null?' min="'+c.min+'"':''}>${c.u?` <span class="muted">${c.u}</span>`:''}</div>`).join('');
 B.hidden=false;$('#opOk').onclick=()=>{const r={};campos.forEach(c=>{const e=$('#op_'+c.k);r[c.k]=c.t==='chk'?e.checked:c.t==='sel'?e.value:+String(e.value).replace(',','.');});B.hidden=true;ok(r);};}
$('#opNo').onclick=()=>{$('#opBox').hidden=true;};
/* elegir una segunda forma haciendo clic en la vista */
let PK=null;
view.addEventListener('pointerdown',e=>{if(!PK||e.button!==0)return;e.stopPropagation();e.preventDefault();setRay(e);const h=pick(),o=h&&h.object.userData.o;
 if(!o||o===PK.a){toast(PK.msg);return;}if(PK.flat&&!isFlat(o)){toast('Tiene que ser una forma plana, sin extruir');return;}const f=PK.fn;PK=null;view.style.cursor='';f(o);},true);
addEventListener('keydown',e=>{if(PK&&e.key==='Escape'){PK=null;view.style.cursor='';toast('Cancelado');}});
function pkStart(a,msg,fn){PK={a,msg,fn,flat:true};view.style.cursor='crosshair';toast(msg);}
/* 1 · extrusión cónica o con giro */
ACTS.xtaper=()=>{if(!isFlat(sel)){toast('Primero dibuja y selecciona una forma plana');return;}const A=sel;
 opAsk('Extrusión cónica o con giro','La forma sube hasta la altura indicada. La tapa de arriba puede ser más pequeña o más grande, y la forma puede girar mientras sube.',
  [{k:'h',l:'Altura',v:40,u:'mm',min:.5},{k:'k',l:'Tamaño de la tapa',v:50,u:'% (0 acaba en punta)',min:0,s:5},{k:'g',l:'Giro',v:0,u:'grados',s:15}],r=>{
  if(!(r.h>0)){toast('La altura tiene que ser mayor que cero');return;}const pts=ccw(A.p.pts),cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length,k=Math.max(0,r.k)/100,g=(r.g||0)*D2R;
  const L=Math.abs(g)>.01?Math.max(2,Math.ceil(Math.abs(r.g)/6)):1,apex=k<.001,rings=[];A.mesh.updateMatrixWorld(true);const W=A.mesh.matrixWorld;
  for(let j=0;j<=L;j++){const t=j/L,s=1+(k-1)*t,a=g*t,c=Math.cos(a),sn=Math.sin(a);
   if(apex&&j===L){rings.push(pts.map(()=>V3(cx,cy,r.h).applyMatrix4(W)));continue;}
   rings.push(pts.map(([x,y])=>{const X=(x-cx)*s,Y=(y-cy)*s;return V3(cx+X*c-Y*sn,cy+X*sn+Y*c,r.h*t).applyMatrix4(W);}));}
  const o=addMesh(meshFromRings(rings,{caps:true,apex}),A.c,apex?'Pirámide o cono de la forma':Math.abs(g)>.01?'Extrusión con giro':'Extrusión cónica');if(!o)return;remove(A);select(o);commit();toast('Pieza creada');});};
/* 2 · barrido */
ACTS.sweep=()=>{if(!isFlat(sel)){toast('Primero selecciona la forma plana que hará de perfil');return;}const A=sel;
 pkStart(A,'Ahora haz clic en la forma que hará de camino. Esc para cancelar',B=>{
  opAsk('Barrido','El perfil recorre el camino y deja el volumen a su paso. Un camino cerrado da un aro o un marco. Si lo usas abierto, se quita el tramo que une el último punto con el primero.',
   [{k:'c',l:'El camino es',t:'sel',v:'cerrado',o:[['cerrado','Cerrado'],['abierto','Abierto']]},{k:'q',l:'Quitar el perfil y el camino al terminar',t:'chk',v:true}],r=>sweepDo(A,B,r.c==='cerrado',r.q));});};
function sweepDo(A,B,closed,quitar){let P=wPts(B);if(P.length>200)P=resample(P,200,true);if(!closed){/* el tramo de cierre de la forma es el que une el último punto con el primero */}
 const n=P.length;if(n<2){toast('El camino es demasiado corto');return;}
 const prof=ccw(A.p.pts),cx=prof.reduce((s,p)=>s+p[0],0)/prof.length,cy=prof.reduce((s,p)=>s+p[1],0)/prof.length,pr=prof.map(([x,y])=>[x-cx,y-cy]);
 const T=P.map((p,i)=>{const a=closed||i>0?P[(i-1+n)%n]:null,b=closed||i<n-1?P[(i+1)%n]:null;const t1=a?p.clone().sub(a).normalize():null,t2=b?b.clone().sub(p).normalize():null;return {t:(t1&&t2?t1.clone().add(t2):t1||t2).normalize(),t1,t2};});
 let Nn=V3(0,0,1);if(Math.abs(Nn.dot(T[0].t))>.95)Nn=V3(1,0,0);Nn.sub(T[0].t.clone().multiplyScalar(Nn.dot(T[0].t))).normalize();
 const rings=[];let prevT=T[0].t.clone();
 for(let i=0;i<n;i++){const ti=T[i].t;if(i>0){const q=new THREE.Quaternion().setFromUnitVectors(prevT,ti);Nn.applyQuaternion(q).normalize();}prevT=ti.clone();const Bn=ti.clone().cross(Nn).normalize();
  let mit=null,f=1;if(T[i].t1&&T[i].t2){const cosH=Math.max(.2,T[i].t1.dot(ti));f=1/cosH;const d=T[i].t2.clone().sub(T[i].t1);if(d.lengthSq()>1e-8){d.normalize();mit=[d.dot(Bn),d.dot(Nn)];}}
  rings.push(pr.map(([x,y])=>{let X=x,Y=y;if(mit){const c=X*mit[0]+Y*mit[1];X+=mit[0]*c*(f-1);Y+=mit[1]*c*(f-1);}return P[i].clone().addScaledVector(Bn,X).addScaledVector(Nn,Y);}));}
 const o=addMesh(meshFromRings(rings,{closed,caps:!closed}),A.c,'Barrido');if(!o)return;if(quitar){remove(A);remove(B);}select(o);commit();toast('Barrido creado');}
/* 3 · solevado */
ACTS.loft=()=>{if(!isFlat(sel)){toast('Primero selecciona la primera sección, una forma plana');return;}const A=sel;
 pkStart(A,'Ahora haz clic en la segunda sección, otra forma plana en otro sitio o a otra altura. Esc para cancelar',B=>{
  const N=Math.min(128,Math.max(32,A.p.pts.length,B.p.pts.length)),RA=resample(wPts(A),N,true);let RB=resample(wPts(B),N,true);
  const ca=RA.reduce((s,p)=>s.add(p),V3()).multiplyScalar(1/N),cb=RB.reduce((s,p)=>s.add(p),V3()).multiplyScalar(1/N);let best=null;
  [RB,[...RB].reverse()].forEach(R=>{for(let s=0;s<N;s++){let d=0;for(let i=0;i<N;i++)d+=RA[i].clone().sub(ca).distanceToSquared(R[(i+s)%N].clone().sub(cb));if(!best||d<best.d)best={d,R,s};}});
  RB=RA.map((_,i)=>best.R[(i+best.s)%N]);const dist=ca.distanceTo(cb);if(dist<.5){toast('Las dos secciones están en el mismo sitio. Sube o mueve una de ellas');return;}
  const o=addMesh(meshFromRings([RA,RB],{caps:true}),A.c,'Solevado');if(!o)return;remove(A);remove(B);select(o);commit();toast('Solevado creado');});};
/* 4 · matriz a lo largo de un camino */
ACTS.arrpath=()=>{if(!sel||!isSolid(sel)||isFlat(sel)){toast('Primero selecciona la pieza que quieres repetir');return;}const A=sel;
 pkStart(A,'Ahora haz clic en la forma que hará de camino. Esc para cancelar',B=>{
  opAsk('Matriz a lo largo de un camino','Las copias se reparten a la misma distancia sobre el camino. Si el camino es abierto, se quita el tramo que une el último punto con el primero.',
   [{k:'n',l:'Número de copias',v:8,min:2},{k:'c',l:'El camino es',t:'sel',v:'cerrado',o:[['cerrado','Cerrado'],['abierto','Abierto']]},{k:'or',l:'Girar las copias para que sigan el camino',t:'chk',v:true},{k:'q',l:'Quitar la pieza original',t:'chk',v:true}],r=>{
   const n=Math.max(2,Math.min(200,Math.round(r.n))),closed=r.c==='cerrado',P=resample(wPts(B),closed?n:n,closed),Q=resample(wPts(B),closed?n*8:(n-1)*8+1,closed);
   const tang=i=>{const k=closed?i*8:i*8,a=Q[Math.max(0,k-1)]||Q[0],b=Q[Math.min(Q.length-1,k+1)];const d=(closed?Q[(k+1)%Q.length].clone().sub(Q[(k-1+Q.length)%Q.length]):b.clone().sub(a));return Math.atan2(d.y,d.x);};
   const a0=tang(0),g=Date.now()%1e9,out=[];
   for(let i=0;i<n;i++){const p=P[i],c=cloneObj(A,[p.x-A.pos[0],p.y-A.pos[1],Math.max(0,p.z)-A.pos[2]],g);if(r.or)c.rot=[c.rot[0],c.rot[1],r1(c.rot[2]+(tang(i)-a0)/D2R)];build(c);out.push(c);}
   if(r.q)remove(A);setSelection(out,out[0]);commit();toast(n+' copias sobre el camino');});});};
/* 5 · caminar por el modelo */
const WK={on:false,keys:{},yaw:0,pitch:0,t:0};
ACTS.walk=()=>{if(WK.on)return;if(cam!==pcam){$('#bProj').click();}cancelDraw();setTool('select');select(null);const b=bounds(),c=b.getCenter(V3()),sz=b.getSize(V3());
 WK.back={p:pcam.position.clone(),t:orbit.target.clone(),fov:pcam.fov};WK.eye=sz.z>1500||Math.max(sz.x,sz.y)>3000?1600:Math.max(8,Math.round(Math.max(sz.z,Math.max(sz.x,sz.y)*.25)*.6));
 WK.pos=V3(c.x,b.min.y-Math.max(sz.y,40)*.8,WK.eye);WK.yaw=Math.PI/2;WK.pitch=-.05;WK.on=true;orbit.enabled=false;pcam.fov=60;pcam.updateProjectionMatrix();$('#wkEye').value=WK.eye;$('#wkBar').hidden=false;wkCam();WK.t=performance.now();requestAnimationFrame(wkTick);};
function wkCam(){const d=V3(Math.cos(WK.pitch)*Math.cos(WK.yaw),Math.cos(WK.pitch)*Math.sin(WK.yaw),Math.sin(WK.pitch));WK.pos.z=WK.eye;pcam.position.copy(WK.pos);orbit.target.copy(WK.pos).addScaledVector(d,10);pcam.lookAt(orbit.target);}
function wkTick(now){if(!WK.on)return;const dt=Math.min(.05,(now-WK.t)/1000);WK.t=now;const K=WK.keys,v=WK.eye*(K.Shift?2.4:1.1)*dt,f=V3(Math.cos(WK.yaw),Math.sin(WK.yaw),0),s=V3(Math.sin(WK.yaw),-Math.cos(WK.yaw),0);
 if(K.ArrowUp||K.w||K.W)WK.pos.addScaledVector(f,v);if(K.ArrowDown||K.s||K.S)WK.pos.addScaledVector(f,-v);if(K.d||K.D)WK.pos.addScaledVector(s,v);if(K.a||K.A)WK.pos.addScaledVector(s,-v);
 if(K.ArrowLeft)WK.yaw+=1.6*dt;if(K.ArrowRight)WK.yaw-=1.6*dt;wkCam();requestAnimationFrame(wkTick);}
function wkExit(){if(!WK.on)return;WK.on=false;WK.keys={};pcam.fov=WK.back.fov;pcam.updateProjectionMatrix();pcam.position.copy(WK.back.p);orbit.target.copy(WK.back.t);orbit.enabled=true;$('#wkBar').hidden=true;}
addEventListener('keydown',e=>{if(!WK.on||e.target.tagName==='INPUT')return;if(e.key==='Escape'){wkExit();e.stopPropagation();return;}WK.keys[e.key]=true;if(e.key.startsWith('Arrow')||e.key===' ')e.preventDefault();e.stopPropagation();},true);
addEventListener('keyup',e=>{if(WK.on)WK.keys[e.key]=false;},true);
{let dr=null;view.addEventListener('pointerdown',e=>{if(!WK.on)return;dr={x:e.clientX,y:e.clientY};e.stopPropagation();},true);
 addEventListener('pointermove',e=>{if(!WK.on||!dr)return;WK.yaw-=(e.clientX-dr.x)*.005;WK.pitch=Math.max(-1.3,Math.min(1.3,WK.pitch-(e.clientY-dr.y)*.005));dr={x:e.clientX,y:e.clientY};});addEventListener('pointerup',()=>{dr=null;});}
$('#wkExit').onclick=wkExit;$('#wkEye').onchange=e=>{const v=+e.target.value;if(v>0)WK.eye=v;};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pact]');if(b&&ACTS[b.dataset.pact])ACTS[b.dataset.pact]();});
/* teclas en pantalla */
{const k=$('#cKeys');if(k){k.checked=!!(window.CPAyuda&&CPAyuda.teclasOn());k.onchange=()=>{window.CPAyuda&&CPAyuda.teclas(k.checked);};}}

function actBool(op){if(!sel||multi.length>1||!isSolid(sel)){toast('Primero selecciona una pieza y después elige la operación');return;}if(tool!=='select')setTool('select');boolPending=op;boolA=sel;mark(sel);tab('obj');panel();toast({sub:'Haz clic en la pieza que quieres restar',add:'Haz clic en la pieza que quieres unir',int:'Haz clic en la otra pieza'}[op]);}
function actPanel(k){if(!multi.length){toast('Primero selecciona una o varias piezas');return;}tab('obj');panel();const b=$(`#cpT [data-t="${k}"]`);if(b){b.click();b.scrollIntoView({block:'center'});}}
addEventListener('pointerdown',e=>{const p=$('#palette');if(!p.hidden&&!p.contains(e.target)&&!e.target.closest('#bMore'))palShow(false);},true);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.target.tagName==='INPUT'){if(!(e.target.id==='mIn'&&!e.target.value&&(e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')))return;e.target.blur();}
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}
 if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();redo();return;}
 if((e.ctrlKey||e.metaKey)&&k==='d'){e.preventDefault();dup();return;}
 if((e.ctrlKey||e.metaKey)&&k==='a'){e.preventDefault();if(tool!=='select')setTool('select');setSelection(solids());return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='enter'&&tool==='line'&&D&&D.pts.length>=3){finishShape(D.pts);return;}
 if(/^[0-9.,]$/.test(e.key)&&(D||pushArm||dimS||lastPush&&tool==='push')){$('#mIn').focus();return;}
 if(k==='escape'&&(D||pushArm||dimS||tapeS||boolPending)){if(pushArm){pushArm=null;commit();}cancelDraw();boolPending=null;boolA=null;objs.forEach(mark);panel();return;}
 const map={escape:'select',m:'move',r:'rotate',s:'scale',l:'line',c:'circle',p:'push',t:'tape',d:'dim'};
 if(k==='escape')palShow(false);
 if(map[k])setTool(map[k]);else if(k==='f')$('#bFit').click();
 else if(k==='delete'||k==='backspace'){const f=subSel&&subSel.kind==='face'?subSel.o:null;if(onHost(f)){removeFace(f);return;}if(onHost(sel)){removeFace(sel);return;}if(multi.length>1){[...multi].forEach(remove);commit();}else if(sel){remove(sel);commit();}else if(subSel&&subSel.kind==='face')toast('Para hacer un hueco, dibuja una forma sobre la cara y elimínala');}});
function ui(){$('#bUndo').disabled=hi<=0;$('#bRedo').disabled=hi>=hist.length-1;}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800);}
new ResizeObserver(resize).observe(view);

/* ---------- exportar OBJ y GLB, vídeo 360° y Mis modelos ---------- */
const expM=$('#expMenu');$('#bExp').onclick=e=>{e.stopPropagation();expM.hidden=!expM.hidden;$('#bExp').setAttribute('aria-expanded',String(!expM.hidden));};
addEventListener('pointerdown',e=>{if(!expM.hidden&&!e.target.closest('.dd'))expM.hidden=true;},true);
expM.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{expM.hidden=true;}));
function exportGroup(withMat){const S=solids().filter(o=>!(o.type==='ext'&&o.p.h<=.01));if(!S.length){toast('No hay piezas con volumen para exportar');return null;}const g=new THREE.Group();g.name='CreaPlastica3D';
 S.forEach(o=>{const m=new THREE.Mesh(o.mesh.geometry.clone(),withMat?new THREE.MeshStandardMaterial({color:o.c,roughness:o.mesh.material.roughness,metalness:o.mesh.material.metalness,transparent:o.mat==='vidrio',opacity:o.mat==='vidrio'?.4:1}):undefined);m.name=o.name||TYPES[o.type].n;m.position.copy(o.mesh.position);m.rotation.copy(o.mesh.rotation);g.add(m);});
 g.rotation.x=withMat?-Math.PI/2:0;g.updateMatrixWorld(true);return g;}
$('#bObj').onclick=()=>{const g=exportGroup(false);if(!g)return;dl('modelo.obj',new Blob([new OBJExporter().parse(g)],{type:'text/plain'}));toast('OBJ exportado');exported=true;lessonCheck();};
$('#bGlb').onclick=()=>{const g=exportGroup(true);if(!g)return;new GLTFExporter().parse(g,r=>{dl('modelo.glb',new Blob([r],{type:'model/gltf-binary'}));toast('GLB exportado, con colores');exported=true;lessonCheck();},err=>toast('No se ha podido exportar en GLB'),{binary:true});};
$('#bVid').onclick=()=>{if(!renderer.domElement.captureStream||typeof MediaRecorder==='undefined'){toast('Este navegador no puede grabar vídeo. Prueba con Chrome o Edge.');return;}
 const st=renderer.domElement.captureStream(30),types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'],mt=types.find(t=>MediaRecorder.isTypeSupported(t))||'';let rec;try{rec=new MediaRecorder(st,mt?{mimeType:mt,videoBitsPerSecond:6e6}:{});}catch(e){toast('No se ha podido empezar a grabar');return;}
 const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const was=tc.object;tc.detach();clearG(hov);const b=bounds(),c=b.getCenter(V3()),off=cam.position.clone().sub(orbit.target),r=Math.hypot(off.x,off.y),z=off.z,a0=Math.atan2(off.y,off.x);orbit.target.copy(c);
 const badge=document.createElement('div');badge.className='rec';badge.textContent='● Grabando vídeo 360°';view.appendChild(badge);const T=6000,t0=performance.now();rec.start();
 spin=t=>{const k=Math.min(1,(t-t0)/T),a=a0+k*Math.PI*2;cam.position.set(c.x+r*Math.cos(a),c.y+r*Math.sin(a),c.z+z);cam.lookAt(c);if(k>=1){spin=null;setTimeout(()=>rec.stop(),120);}};
 rec.onstop=()=>{badge.remove();if(was)tc.attach(was);const ext=(rec.mimeType||'').includes('mp4')?'mp4':'webm';dl('modelo-360.'+ext,new Blob(chunks,{type:rec.mimeType||'video/webm'}));toast('Vídeo guardado en tu carpeta de descargas');exported=true;lessonCheck();};};
let spin=null;
const LIBK='cp3d.lib',libGet=()=>{try{return JSON.parse(localStorage.getItem(LIBK))||[];}catch(e){return [];}},libSet=a=>{try{localStorage.setItem(LIBK,JSON.stringify(a));return true;}catch(e){toast('No queda espacio en el navegador. Borra algún modelo o usa Guardar archivo.');return false;}};
function thumb(){tc.detach();renderer.render(scene,cam);const c=document.createElement('canvas');c.width=320;c.height=200;const x=c.getContext('2d'),s=renderer.domElement,k=Math.max(320/s.width,200/s.height);x.drawImage(s,(320-s.width*k)/2,(200-s.height*k)/2,s.width*k,s.height*k);attachTC();return c.toDataURL('image/jpeg',.72);}
function libUI(){const L=libGet();$('#libList').innerHTML=L.length?L.map((m,i)=>`<div class="libC"><img src="${m.th}" alt=""><div><b>${m.n.replace(/</g,'&lt;')}</b><span>${m.f}</span><div class="btns"><button class="btn p" data-lo="${i}">Abrir</button><button class="btn" data-ld="${i}">Borrar</button></div></div></div>`).join(''):'<p class="muted">Todavía no has guardado ningún modelo.</p>';
 $$('[data-lo]').forEach(b=>b.onclick=()=>{const m=libGet()[+b.dataset.lo];if(!m)return;cancelDraw();loadFull(m.d);commit();$('#libBox').hidden=true;goView(cam.position.clone().sub(orbit.target));toast('Modelo «'+m.n+'» abierto');});
 $$('[data-ld]').forEach(b=>b.onclick=()=>{const L=libGet();L.splice(+b.dataset.ld,1);libSet(L);libUI();});}
$('#bLib').onclick=()=>{$('#libBox').hidden=false;$('#libName').value='';libUI();galUI();};$('#libClose').onclick=()=>$('#libBox').hidden=true;
$('#libAdd').onclick=()=>{if(!solids().length){toast('La escena está vacía');return;}const n=$('#libName').value.trim()||'Modelo '+new Date().toLocaleDateString('es-ES'),L=libGet();L.unshift({n,f:new Date().toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'}),th:thumb(),d:serFull()});if(libSet(L.slice(0,30))){libUI();libSaved=true;lessonCheck();toast('Guardado en Mis modelos');}};

/* ---------- materiales y texturas ---------- */
const MATS={madera:{n:'Madera',c:'#B98A5E',rough:.75,metal:0,tex:1},metal:{n:'Metal',c:'#B9C0CA',rough:.38,metal:.45,tex:1},ladrillo:{n:'Ladrillo',c:'#B5584A',rough:.9,metal:0,tex:1},hormigon:{n:'Hormigón',c:'#A9ABAE',rough:.95,metal:0,tex:1},marmol:{n:'Mármol',c:'#EEEEEC',rough:.25,metal:0,tex:1},vidrio:{n:'Vidrio',c:'#8FA6C4',rough:.05,metal:.1,tex:0}};
const TEX={};
function texOf(k){if(TEX[k])return TEX[k];const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 x.fillStyle='#fff';x.fillRect(0,0,256,256);
 if(k==='madera'){for(let y=0;y<256;y+=2){const v=200+Math.sin(y*.11+Math.sin(y*.03)*3)*30+rnd()*14;x.fillStyle=`rgb(${v},${v*.93|0},${v*.85|0})`;x.fillRect(0,y,256,2);}for(let i=0;i<5;i++){x.strokeStyle='rgba(90,60,30,.18)';x.lineWidth=2;x.beginPath();const cx=rnd()*256,cy=rnd()*256;x.ellipse(cx,cy,8+rnd()*10,3+rnd()*4,0,0,7);x.stroke();}}
 else if(k==='metal'){for(let y=0;y<256;y++){const v=215+rnd()*30;x.fillStyle=`rgb(${v|0},${v|0},${v|0})`;x.fillRect(0,y,256,1);}}
 else if(k==='ladrillo'){x.fillStyle='#d8d2c8';x.fillRect(0,0,256,256);for(let r=0;r<8;r++)for(let q=-1;q<4;q++){const off=r%2?32:0,v=205+rnd()*45;x.fillStyle=`rgb(${v|0},${v*.92|0},${v*.88|0})`;x.fillRect(q*64+off+3,r*32+3,58,26);}}
 else if(k==='hormigon'){for(let i=0;i<9000;i++){const v=170+rnd()*85;x.fillStyle=`rgba(${v|0},${v|0},${v|0},.5)`;x.fillRect(rnd()*256,rnd()*256,2,2);}}
 else if(k==='marmol'){for(let i=0;i<14;i++){x.strokeStyle=`rgba(120,125,135,${.08+rnd()*.18})`;x.lineWidth=1+rnd()*2.5;x.beginPath();let px=rnd()*256,py=0;x.moveTo(px,py);while(py<256){px+=rnd()*30-15;py+=10+rnd()*14;x.lineTo(px,py);}x.stroke();}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;TEX[k]=t;return t;}
function boxUV(g){g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,uv=[];
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let u,v;if(az>=ax&&az>=ay){u=p.getX(i);v=p.getY(i);}else if(ax>=ay){u=p.getY(i);v=p.getZ(i);}else{u=p.getX(i);v=p.getZ(i);}uv.push(u/80,v/80);}
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;}
function matHTML(cur){return `<h3>Material</h3><div class="mats">${[['','Liso']].concat(Object.entries(MATS).map(([k,v])=>[k,v.n])).map(([k,n])=>`<button data-mat="${k}" class="${(cur||'')===k?'on':''}"><i style="${k?`background:${MATS[k].c}`:'background:#fff'}${k&&MATS[k].tex?`;background-image:url(${texOf(k).image.toDataURL()});background-size:cover;background-blend-mode:multiply`:''}"></i>${n}</button>`).join('')}</div>`;}
function bindMat(L){$$('[data-mat]').forEach(b=>b.onclick=()=>{const k=b.dataset.mat,list=L||multi;list.forEach(o=>{o.mat=k||undefined;if(k)o.c=MATS[k].c;build(o);mark(o);});attachTC();commit();panel();matDone=true;lessonCheck();});}

/* ---------- desfase, sígueme y vaciar con grosor ---------- */
function flatToolsHTML(){return `<h3>Desfase</h3><div class="row"><label>Distancia</label><input type="number" id="ofD" value="5" min="0.5" step="1"> <span class="muted">mm</span></div><div class="btns"><button class="btn" id="ofOut">Hacia fuera</button><button class="btn" id="ofIn">Hacia dentro</button></div><p class="muted">Crea un contorno paralelo a la forma, como un marco.</p>
 <h3>Sígueme</h3><div class="btns"><button class="btn" id="bFollow">Recorrer un camino</button></div><p class="muted">Esta forma hace de perfil. Después haz clic en otra forma plana, que hará de camino, por ejemplo un rectángulo o un círculo. Sirve para marcos, molduras, anillos o tubos.</p>`;}
function bindFlatTools(){const o=sel;if(!$('#ofOut'))return;const go=k=>{if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}const d=Math.max(.5,+$('#ofD').value||5)*k;
  try{const cs=new MF.CrossSection([ccw(o.p.pts)],'Positive').offset(d,'Miter',2),polys=cs.toPolygons();if(!polys.length){toast('La forma desaparece con ese desfase');return;}
   const big=polys.reduce((a,b)=>Math.abs(area(b))>Math.abs(area(a))?b:a),n=add('ext',[...o.pos],{pts:ccw(big.map(p=>[r1(p[0]),r1(p[1])])),h:0,host:o.p.host||null});n.rot=[...o.rot];n.c=o.c;build(n);select(n);commit();offsetDone=true;lessonCheck();toast('Desfase de '+fmt(Math.abs(d))+' mm '+(k>0?'hacia fuera':'hacia dentro'));}catch(e){toast('No se ha podido hacer el desfase');}};
 $('#ofOut').onclick=()=>go(1);$('#ofIn').onclick=()=>go(-1);$('#bFollow').onclick=()=>{followPending=o;toast('Ahora haz clic en la forma plana que hará de camino');};}
let followPending=null;
function followMe(prof,path){const pp=prof.p.pts,mnx=Math.min(...pp.map(p=>p[0])),mny=Math.min(...pp.map(p=>p[1])),P2=ccw(pp.map(([x,y])=>[x-mnx,y-mny]));
 path.mesh.updateMatrixWorld(true);const M=path.mesh.matrixWorld,N=V3(0,0,1).transformDirection(M),C=ccw(path.p.pts).map(([x,y])=>V3(x,y,0).applyMatrix4(M)),n=C.length;
 const out=i=>{const d=C[(i+1)%n].clone().sub(C[i]).normalize();return d.cross(N).normalize();};const v=[],t=[],m=P2.length;
 for(let i=0;i<n;i++){const o1=out((i-1+n)%n),o2=out(i),mi=o1.clone().add(o2).normalize(),sc=1/Math.max(.25,mi.dot(o1));P2.forEach(([x,y])=>{const q=C[i].clone().addScaledVector(mi,x*sc).addScaledVector(N,y);v.push(q.x,q.y,q.z);});}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=((i+1)%n)*m+j,c=((i+1)%n)*m+(j+1)%m,d=i*m+(j+1)%m;t.push(a,b,c,a,c,d);}
 let vol=0;for(let k=0;k<t.length;k+=3){const A=V3(v[t[k]*3],v[t[k]*3+1],v[t[k]*3+2]),B=V3(v[t[k+1]*3],v[t[k+1]*3+1],v[t[k+1]*3+2]),Cc=V3(v[t[k+2]*3],v[t[k+2]*3+1],v[t[k+2]*3+2]);vol+=A.dot(B.cross(Cc));}
 if(vol<0)for(let k=0;k<t.length;k+=3){const z=t[k+1];t[k+1]=t[k+2];t[k+2]=z;}
 try{const r=new MF.Manifold(new MF.Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(t)}));const o=meshFromMF(r,'follow',prof.c);if(o){remove(prof);select(o);commit();followDone=true;lessonCheck();toast('Perfil recorrido a lo largo del camino');return;}}catch(e){}
 toast('No se ha podido recorrer ese camino. Prueba con un perfil más pequeño o un camino sin entrantes.');}
function shellHTML(){if(!['box','cyl','hex','ext','sph'].includes(sel.type)||sel.p.open)return '';return `<h3>Vaciar con grosor</h3><div class="row"><label>Grosor de pared</label><input type="number" id="shT" value="2" min="0.4" step="0.5"> <span class="muted">mm</span></div><div class="row"><label><input type="checkbox" id="shO" ${sel.type==='sph'?'':'checked'}> Abierta por arriba</label></div><div class="btns"><button class="btn" id="bShell">Vaciar</button></div><p class="muted">Deja la pieza hueca con paredes del grosor indicado, como un vaso o una caja.</p>`;}
function bindShell(){const b=$('#bShell');if(!b)return;b.onclick=()=>{const o=sel,tk=Math.max(.4,+$('#shT').value||2),open=$('#shO').checked;if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 try{const Mf=MF.Manifold,p=o.p,top=open?tk+1:0;let inn;
  if(o.type==='box'){if(p.w<=2*tk||p.d<=2*tk||p.h<=tk*(open?1:2)){toast('La pared es demasiado gruesa para esta pieza');return;}inn=Mf.cube([p.w-2*tk,p.d-2*tk,p.h-tk*(open?1:2)+top],true).translate([0,0,tk+(p.h-tk*(open?1:2)+top)/2]);}
  else if(o.type==='cyl'){inn=Mf.cylinder(p.h-tk*(open?1:2)+top,p.r-tk,p.r-tk,64).translate([0,0,tk]);}
  else if(o.type==='sph'){inn=Mf.sphere(p.r-tk,48).translate([0,0,p.r]);if(open)inn=inn.add(Mf.cylinder(p.r+2,p.r*.5,p.r*.5,48).translate([0,0,p.r]));}
  else{const cs=new MF.CrossSection([ccw(polyOf(o))],'Positive').offset(-tk,'Miter',2);if(!cs.toPolygons().length){toast('La pared es demasiado gruesa para esta pieza');return;}inn=Mf.extrude(cs,p.h-tk*(open?1:2)+top).translate([0,0,tk]);}
  o.mesh.updateMatrixWorld(true);const r=toMF(o).subtract(inn.transform(Array.from(o.mesh.matrixWorld.elements)));if(replaceWithMesh(o,r,'shell')){shellDone=true;lessonCheck();toast('Pieza vaciada con paredes de '+fmt(tk)+' mm');}}
 catch(e){toast('No se ha podido vaciar esta pieza');}};}

/* ---------- capas y lista de piezas ---------- */
function outlinerUI(){const B=$('#outl');if(!B)return;const S=objs.filter(isSolid);
 B.innerHTML=`<div class="lays">${LAYERS.map((l,i)=>`<div class="lay"><button class="eye ${l.v!==false?'on':''}" data-lv="${i}" title="Mostrar u ocultar la capa">${l.v!==false?'👁':'–'}</button><input data-ln="${i}" value="${l.n.replace(/"/g,'&quot;')}"><span class="muted">${S.filter(o=>(o.L||0)===i).length}</span></div>`).join('')}</div>
 <div class="btns"><button class="btn" id="layAdd">Nueva capa</button>${multi.length?`<select id="layTo"><option value="">Pasar la selección a…</option>${LAYERS.map((l,i)=>`<option value="${i}">${l.n}</option>`).join('')}</select>`:''}</div>
 <div class="pcs">${S.map(o=>`<div class="pc ${multi.includes(o)?'on':''}" data-po="${o.id}"><button class="eye ${o.hid?'':'on'}" data-ph="${o.id}" title="Mostrar u ocultar">${o.hid?'–':'👁'}</button><span>${o.name||TYPES[o.type].n}</span><em>${LAYERS[o.L||0]?LAYERS[o.L||0].n:''}</em></div>`).join('')||'<p class="muted">No hay piezas.</p>'}</div>`;
 B.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{const l=LAYERS[+b.dataset.lv];l.v=l.v===false;objs.forEach(o=>{if(o.mesh)o.mesh.visible=vis(o);});if(multi.some(o=>!vis(o)))setSelection([]);ver++;commit();});
 B.querySelectorAll('[data-ln]').forEach(i=>i.onchange=()=>{LAYERS[+i.dataset.ln].n=i.value.trim()||'Capa';commit();});
 $('#layAdd').onclick=()=>{LAYERS.push({n:'Capa '+(LAYERS.length+1),v:true});commit();};
 const lt=$('#layTo');if(lt)lt.onchange=()=>{if(lt.value==='')return;multi.forEach(o=>{o.L=+lt.value||undefined;});commit();layerDone=true;lessonCheck();};
 B.querySelectorAll('[data-ph]').forEach(b=>b.onclick=e=>{e.stopPropagation();const o=objs.find(x=>x.id===+b.dataset.ph);o.hid=!o.hid||undefined;o.mesh.visible=vis(o);if(!vis(o)&&multi.includes(o))setSelection(multi.filter(x=>x!==o));ver++;commit();});
 B.querySelectorAll('[data-po]').forEach(r=>r.onclick=()=>{const o=objs.find(x=>x.id===+r.dataset.po);if(!vis(o)){toast('Esa pieza está oculta');return;}if(tool!=='select'&&!['move','rotate','scale'].includes(tool))setTool('select');select(o);tab('obj');});}

/* ---------- varias piezas, grupos y alinear ---------- */
function cloneObj(o,off,g){const n=add(o.type,[o.pos[0]+off[0],o.pos[1]+off[1],o.pos[2]+off[2]].map(r1),JSON.parse(JSON.stringify(o.p)));n.rot=[...o.rot];n.c=o.c;if(g)n.g=g;build(n);return n;}
function panelMulti(P){const L=multi,b=selBox(),sz=b.getSize(V3()),gs=new Set(L.map(o=>o.g||0)),grouped=gs.size===1&&!gs.has(0);
 const al=(ax,lab)=>`<div class="row"><label>${lab}</label><div class="seg" style="flex:1.6">${['min','mid','max'].map((w,i)=>`<button data-al="${ax}${w}">${[['Izq.','Centro','Der.'],['Delante','Centro','Detrás'],['Abajo','Centro','Arriba']]['xyz'.indexOf(ax)][i]}</button>`).join('')}</div></div>`;
 P.innerHTML=`<h3>${L.length} piezas seleccionadas</h3><p class="muted">Conjunto de ${fmt(sz.x)} × ${fmt(sz.y)} × ${fmt(sz.z)} mm. Mayús y clic para añadir o quitar piezas. Ctrl+A selecciona todas.</p>
  <div class="btns">${grouped?'<button class="btn" id="mUngroup">Desagrupar</button>':'<button class="btn p" id="mGroup">Agrupar</button>'}<button class="btn" id="mUnion">Unir en una sola pieza</button></div>
  <h3>Alinear</h3>${al('x','En X')}${al('y','En Y')}${al('z','En Z')}<p class="muted">Alinea las piezas con el borde o el centro del conjunto.</p>
  <h3>Color de todas</h3><div class="sw">${COLORS.map(c=>`<button style="background:${c}" data-c="${c}"></button>`).join('')}</div>
  ${matHTML('')}  ${copiesHTML()}<div class="btns"><button class="btn" id="mDup">Duplicar</button><button class="btn" id="mFloor">Apoyar en el suelo</button><button class="btn" id="mDel">Borrar</button></div>`;
 const g=$('#mGroup');if(g)g.onclick=()=>{const id=Date.now()%1e9;L.forEach(o=>o.g=id);commit();panel();toast('Piezas agrupadas. Al hacer clic en una se elige el grupo entero.');};
 const u=$('#mUngroup');if(u)u.onclick=()=>{L.forEach(o=>delete o.g);commit();panel();toast('Grupo deshecho');};
 $('#mUnion').onclick=()=>unionAll(L);
 P.querySelectorAll('[data-al]').forEach(bt=>bt.onclick=()=>{const ax='xyz'.indexOf(bt.dataset.al[0]),w=bt.dataset.al.slice(1),B=selBox(),tgt=w==='min'?B.min.getComponent(ax):w==='max'?B.max.getComponent(ax):(B.min.getComponent(ax)+B.max.getComponent(ax))/2;
  L.forEach(o=>{const ob=new THREE.Box3().setFromObject(o.mesh),cur=w==='min'?ob.min.getComponent(ax):w==='max'?ob.max.getComponent(ax):(ob.min.getComponent(ax)+ob.max.getComponent(ax))/2;o.pos[ax]=r1(o.pos[ax]+tgt-cur);if(ax===2)o.pos[2]=Math.max(0,o.pos[2]);build(o);mark(o);});attachTC();commit();});
 P.querySelectorAll('[data-c]').forEach(bt=>bt.onclick=()=>{L.forEach(o=>{o.c=bt.dataset.c;o.mesh.material.color.set(o.c);});commit();});
 $('#mDup').onclick=dup;$('#mDel').onclick=()=>{[...L].forEach(remove);commit();};$('#mFloor').onclick=()=>{L.forEach(o=>{const ob=new THREE.Box3().setFromObject(o.mesh);o.pos[2]=r1(o.pos[2]-ob.min.z);build(o);mark(o);});attachTC();commit();};
 bindMat(L);bindCopies(L);}
function unionAll(L){if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}try{let r=null;L.forEach(o=>{const m=toMF(o);r=r?r.add(m):m;});const first=L[0];L.slice(1).forEach(remove);multi=[];replaceWithMesh(first,r,'add');toast('Piezas unidas en una sola');}
 catch(err){toast(String(err.message).includes('abierta')?'Hay piezas abiertas que no se pueden unir':'No se han podido unir estas piezas');}}

/* ---------- copias en fila, en círculo y simetría ---------- */
const inp=(id,v,w)=>`<input id="${id}" value="${v}" style="width:${w||96}px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:600 13px Inter;text-align:right">`;
function copiesHTML(){return `<h3>Copias</h3><div class="seg" id="cpT" style="margin-bottom:8px"><button data-t="lin" class="on">En fila</button><button data-t="pol">En círculo</button><button data-t="mir">Simetría</button></div>
 <div id="cp-lin"><div class="row"><label>Número total</label>${inp('cpN',3,70)}</div><div class="row"><label>Separación X;Y;Z</label>${inp('cpS','60;0;0')}</div><div class="btns"><button class="btn" id="cpLin">Copiar en fila</button></div></div>
 <div id="cp-pol" hidden><div class="row"><label>Número total</label>${inp('cpPN',6,70)}</div><div class="row"><label>Centro X;Y</label>${inp('cpPC','0;0')}</div><div class="row"><label>Ángulo total</label>${inp('cpPA',360,70)} <span class="muted">°</span></div><div class="btns"><button class="btn" id="cpPol">Copiar en círculo</button></div><p class="muted">Las copias giran alrededor de un eje vertical que pasa por el centro.</p></div>
 <div id="cp-mir" hidden><div class="row"><label>Plano de simetría</label><div class="seg" id="cpMA" style="flex:1.4"><button data-a="0" class="on">X</button><button data-a="1">Y</button><button data-a="2">Z</button></div></div><div class="row"><label>Posición del plano</label>${inp('cpMP','',70)} <span class="muted">mm</span></div><div class="btns"><button class="btn" id="cpMir">Crear copia simétrica</button></div><p class="muted">Si dejas la posición vacía, el plano pasa por el borde de la pieza y la copia queda pegada a ella.</p></div>`;}
function bindCopies(L){const T=$('#cpT');if(!T)return;let ax=0;
 T.querySelectorAll('button').forEach(b=>b.onclick=()=>{T.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));['lin','pol','mir'].forEach(k=>$('#cp-'+k).hidden=k!==b.dataset.t);});
 $('#cpMA').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#cpMA').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));ax=+b.dataset.a;});
 const nums=id=>($('#'+id).value||'').replace(/,/g,'.').replace(/−/g,'-').split(/\s*[;\s]\s*/).filter(Boolean).map(Number);
 $('#cpLin').onclick=()=>{const n=Math.max(2,Math.min(50,Math.round(+$('#cpN').value||3))),d=nums('cpS');if(d.some(isNaN)||!d.length){toast('Escribe la separación, por ejemplo 60;0;0');return;}const out=[...L];
  for(let i=1;i<n;i++){const g=L.some(o=>o.g)?Date.now()%1e9+i:0;L.forEach(o=>out.push(cloneObj(o,[(d[0]||0)*i,(d[1]||0)*i,(d[2]||0)*i],g)));}setSelection(out);commit();arrayDone=true;lessonCheck();toast((n-1)*L.length+' copias creadas');};
 $('#cpPol').onclick=()=>{const n=Math.max(2,Math.min(72,Math.round(+$('#cpPN').value||6))),c=nums('cpPC'),A=+$('#cpPA').value||360,cx=c[0]||0,cy=c[1]||0,step=Math.abs(A-360)<.01?A/n:A/(n-1),out=[...L];
  for(let i=1;i<n;i++){const a=step*i*D2R,g=L.some(o=>o.g)?Date.now()%1e9+i:0;L.forEach(o=>{const x=o.pos[0]-cx,y=o.pos[1]-cy,nw=cloneObj(o,[0,0,0],g);nw.pos=[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a),o.pos[2]].map(r1);nw.rot=[o.rot[0],o.rot[1],r1(o.rot[2]+step*i)];build(nw);out.push(nw);});}
  setSelection(out);commit();arrayDone=true;lessonCheck();toast((n-1)*L.length+' copias en círculo');};
 $('#cpMir').onclick=()=>{const v=$('#cpMP').value.trim().replace(',','.');const B=selBox(L);const pos=v===''?B.max.getComponent(ax):+v;if(isNaN(pos)){toast('Escribe la posición del plano');return;}mirrorCopy(L,ax,pos);};}
function mirrorCopy(L,ax,pos){if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}const out=[];
 try{L.forEach(o=>{const m=toMF(o).getMesh(),np=m.numProp,vp=m.vertProperties,tv=m.triVerts,v=[];for(let i=0;i<vp.length;i+=np){const p=[vp[i],vp[i+1],vp[i+2]];p[ax]=2*pos-p[ax];v.push(...p);}
  const t=[];for(let i=0;i<tv.length;i+=3)t.push(tv[i],tv[i+2],tv[i+1]);const mesh=new MF.Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(t)});const r=new MF.Manifold(mesh);
  const tmpO={c:o.c};const n=meshFromMF(r,'mir',o.c);if(n){if(n.pos[2]<0){n.pos[2]=0;build(n);}out.push(n);}});setSelection([...L,...out]);commit();mirrorDone=true;lessonCheck();toast('Copia simétrica creada');}
 catch(err){toast(String(err.message).includes('abierta')?'Las piezas abiertas no se pueden reflejar':'No se ha podido crear la copia simétrica');}}
function meshFromMF(r,op,col){const mesh=r.getMesh(),np=mesh.numProp,vp=mesh.vertProperties,tv=mesh.triVerts;if(!tv.length)return null;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<vp.length;i+=np)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],vp[i+k]);mx[k]=Math.max(mx[k],vp[i+k]);}
 const c=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,mn[2]],v=[];for(let i=0;i<vp.length;i+=np)v.push(+(vp[i]-c[0]).toFixed(3),+(vp[i+1]-c[1]).toFixed(3),+(vp[i+2]-c[2]).toFixed(3));
 const o=add('mesh',c.map(r1),{v,t:Array.from(tv),op});o.c=col;build(o);return o;}

/* ---------- redondear y achaflanar aristas ---------- */
function edgeFaces(o,a,b){const T=triData(o),M=o.mesh.matrixWorld,u=b.clone().sub(a).normalize(),out=[];
 for(let t=0;t<T.N.length;t++){const n=T.N[t];if(!n)continue;const W=[0,1,2].map(k=>T.P[t*3+k].clone().applyMatrix4(M)),on=W.map(w=>segDist3(w,a,b)<.02);if(on.filter(Boolean).length<2)continue;
  const third=W[on.indexOf(false)];if(!third)continue;const nW=n.clone().transformDirection(M);if(out.some(f=>f.n.dot(nW)>.999))continue;
  const d=third.clone().sub(a);d.addScaledVector(u,-d.dot(u));if(d.lengthSq()<1e-8)continue;out.push({n:nW,t:d.normalize()});}
 return out;}
function edgeCut(s,kind,r){const o=s.o||ownerOf(s.a);if(!o){toast('Esa arista no pertenece a ninguna pieza');return;}if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 const a=s.a.clone(),b=s.b.clone(),u=b.clone().sub(a).normalize(),L=a.distanceTo(b),F=edgeFaces(o,a,b);
 if(F.length!==2){toast('Esta arista no está entre dos caras planas. Prueba con otra.');return;}
 const [f1,f2]=F;if(f1.t.dot(f2.n)>0||f2.t.dot(f1.n)>0){toast('Solo se pueden redondear o achaflanar aristas salientes');return;}
 const t1=f1.t,t2=f2.t,phi=Math.acos(Math.max(-1,Math.min(1,t1.dot(t2))));if(phi<.05||phi>Math.PI-.05){toast('Las caras de esta arista son casi paralelas');return;}
 const yv=t2.clone().addScaledVector(t1,-t2.dot(t1)).normalize(),to2=p=>[p.dot(t1),p.dot(yv)],bis=t1.clone().add(t2).normalize(),Eo=bis.clone().multiplyScalar(-Math.max(r,1)*2);
 let poly;if(kind==='ch'){poly=[to2(Eo),to2(t1.clone().multiplyScalar(r)),to2(t2.clone().multiplyScalar(r))];}
 else{const k=r/Math.tan(phi/2),T1=t1.clone().multiplyScalar(k),T2=t2.clone().multiplyScalar(k),C=bis.clone().multiplyScalar(r/Math.sin(phi/2)),c2=to2(C),a1=Math.atan2(to2(T1)[1]-c2[1],to2(T1)[0]-c2[0]),a2=Math.atan2(to2(T2)[1]-c2[1],to2(T2)[0]-c2[0]);
  let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;poly=[to2(Eo),to2(T1)];for(let i=1;i<24;i++){const an=a1+da*i/24;poly.push([c2[0]+r*Math.cos(an),c2[1]+r*Math.sin(an)]);}poly.push(to2(T2));}
 try{const z=t1.clone().cross(yv),start=z.dot(u)>0?a.clone().addScaledVector(u,-.5):b.clone().addScaledVector(u,.5),M4=new THREE.Matrix4().makeBasis(t1,yv,z).setPosition(start);
  const cut=MF.Manifold.extrude(ccw(poly),L+1).transform(Array.from(M4.elements)),res=toMF(o).subtract(cut);if(replaceWithMesh(o,res,'sub')){edgeDone=true;lessonCheck();toast(kind==='ch'?'Arista achaflanada '+fmt(r)+' mm':'Arista redondeada con radio '+fmt(r));}}
 catch(err){toast(String(err.message).includes('abierta')?'Las piezas abiertas no se pueden redondear':'No se ha podido modificar esta arista');}}

/* ---------- corte por un plano ---------- */
renderer.localClippingEnabled=true;let secOn=false,secAx=0,secPos=0,secFlip=false;const clipPl=new THREE.Plane(V3(-1,0,0),0);
function clipApply(m){const P=secOn?[clipPl]:[];m.material.clippingPlanes=P;m.material.clipShadows=true;m.material.needsUpdate=true;m.children.forEach(c=>{if(c.material){c.material.clippingPlanes=P;c.material.needsUpdate=true;}});if(m.children[1])m.children[1].visible=secOn;}
function secUpdate(){const n=V3();n.setComponent(secAx,secFlip?1:-1);clipPl.set(n,secFlip?-secPos:secPos);solids().forEach(o=>clipApply(o.mesh));const b=bounds(),sl=$('#secP');if(sl){sl.min=Math.floor(b.min.getComponent(secAx))-1;sl.max=Math.ceil(b.max.getComponent(secAx))+1;sl.value=secPos;$('#oSec').textContent=fmt(secPos);}$('#bSec')&&$('#bSec').classList.toggle('on',secOn);}
function secSet(on){secOn=on;$('#cSec').checked=on;if(on){const b=bounds();secPos=r1((b.min.getComponent(secAx)+b.max.getComponent(secAx))/2);sectionDone=true;lessonCheck();}secUpdate();}
$('#cSec').onchange=e=>secSet(e.target.checked);
$$('#secA button').forEach(b=>b.onclick=()=>{$$('#secA button').forEach(x=>x.classList.toggle('on',x===b));secAx=+b.dataset.a;const bb=bounds();secPos=r1((bb.min.getComponent(secAx)+bb.max.getComponent(secAx))/2);secUpdate();});
$('#secP').oninput=e=>{secPos=+e.target.value;secUpdate();};$('#cSecF').onchange=e=>{secFlip=e.target.checked;secUpdate();};
$('#bSec').onclick=()=>{secSet(!secOn);tab('luz');};

/* ---------- importar STL ---------- */
$('#bImp').onclick=()=>$('#stlIn').click();
$('#stlIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;f.arrayBuffer().then(buf=>{try{let g=new STLLoader().parse(buf);const q=new THREE.BufferGeometry();q.setAttribute('position',g.attributes.position);g=mergeVertices(q,1e-4);
  const nt=g.index.count/3;if(nt>150000){toast('Ese STL es demasiado pesado ('+nt+' triángulos). Prueba con uno de menos de 150 000.');return;}g.computeBoundingBox();const bb=g.boundingBox,sz=bb.getSize(V3());let k=1;if(Math.max(sz.x,sz.y,sz.z)>3000)k=1000/Math.max(sz.x,sz.y,sz.z);
  const c=[(bb.min.x+bb.max.x)/2,(bb.min.y+bb.max.y)/2,bb.min.z],pa=g.attributes.position,v=[];for(let i=0;i<pa.count;i++)v.push(+((pa.getX(i)-c[0])*k).toFixed(3),+((pa.getY(i)-c[1])*k).toFixed(3),+((pa.getZ(i)-c[2])*k).toFixed(3));
  const o=add('mesh',[0,0,0],{v,t:Array.from(g.index.array),op:'stl'});o.c=COLORS[1];build(o);select(o);commit();goView(cam.position.clone().sub(orbit.target));toast('STL importado'+(k<1?' y reducido para que quepa en la escena':'')+'. '+nt+' triángulos.');}
 catch(err){toast('No se ha podido leer ese archivo STL');}});};

/* ---------- selección de caras, aristas y vértices ---------- */
let selMode='obj',subSel=null,faceArm=null,faceDrag=null,freeD=false;
const hov=new THREE.Group(),subG=new THREE.Group();scene.add(hov,subG);
const SMH={obj:'Haz clic en una pieza para elegirla · arrastra para girar la vista · botón derecho o central para desplazar · rueda para acercar',face:'Pasa el ratón por las piezas y haz clic en una cara plana para elegirla',edge:'Acerca el ratón a una arista y haz clic para elegirla · después arrastra las flechas para moverla y deformar la pieza',vert:'Acerca el ratón a un vértice y haz clic para elegirlo · después arrastra las flechas para moverlo y deformar la pieza'};
function setSelMode(m){selMode=m;$$('#selModes button').forEach(b=>b.classList.toggle('on',b.dataset.sm===m));if(tool!=='select')setTool('select');clearSub();if(m!=='obj')select(null);$('#hTxt').textContent=SMH[m];$('#hTool').textContent={obj:'Seleccionar piezas',face:'Seleccionar caras',edge:'Seleccionar aristas',vert:'Seleccionar vértices'}[m];panel();}
$$('#selModes button').forEach(b=>b.onclick=()=>setSelMode(b.dataset.sm));
function triData(o){const g0=o.mesh.geometry;if(o._td&&o._td.v===g0.uuid)return o._td;const g=g0.index?g0.toNonIndexed():g0,pa=g.attributes.position,P=[];
 for(let i=0;i<pa.count;i++)P.push(V3().fromBufferAttribute(pa,i));const N=[];
 for(let t=0;t<P.length;t+=3){const n=P[t+1].clone().sub(P[t]).cross(P[t+2].clone().sub(P[t]));N.push(n.lengthSq()>1e-12?n.normalize():null);}
 const key=v=>Math.round(v.x*100)+','+Math.round(v.y*100)+','+Math.round(v.z*100),VT=new Map();P.forEach((v,i)=>{const k=key(v);if(!VT.has(k))VT.set(k,[]);VT.get(k).push(i/3|0);});
 o._td={v:g0.uuid,P,N,VT,key};return o._td;}
function faceRegion(o,fi){if(fi==null)return null;const T=triData(o),n0=T.N[fi];if(!n0)return null;const d0=n0.dot(T.P[fi*3]),seen=new Set([fi]),q=[fi];
 while(q.length){const t=q.pop();for(let k=0;k<3;k++)(T.VT.get(T.key(T.P[t*3+k]))||[]).forEach(u=>{if(seen.has(u))return;const n=T.N[u];if(n&&n.dot(n0)>.9995&&Math.abs(n0.dot(T.P[u*3])-d0)<.02){seen.add(u);q.push(u);}});}
 const tris=[...seen];let A=0;tris.forEach(t=>{A+=T.P[t*3+1].clone().sub(T.P[t*3]).cross(T.P[t*3+2].clone().sub(T.P[t*3])).length()/2;});return {o,tris,n:n0.clone(),area:A};}
function faceWorld(R){const M=R.o.mesh.matrixWorld,T=triData(R.o);return {n:R.n.clone().transformDirection(M),p:T.P[R.tris[0]*3].clone().applyMatrix4(M)};}
const ovMat=(c,top)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:top?.32:.4,depthTest:!top,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide});
function regionMesh(R,c){const T=triData(R.o),v=[];R.tris.forEach(t=>{for(let k=0;k<3;k++){const p=T.P[t*3+k];v.push(p.x,p.y,p.z);}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const m=new THREE.Mesh(g,ovMat(c));m.matrixAutoUpdate=false;m.matrix.copy(R.o.mesh.matrixWorld);m.renderOrder=50;return m;}
function prismData(R,s0,s1){const T=triData(R.o),idx=new Map(),base=[],vi=p=>{const k=T.key(p);if(!idx.has(k)){idx.set(k,base.length);base.push(p.clone());}return idx.get(k);};
 const tri=R.tris.map(t=>[vi(T.P[t*3]),vi(T.P[t*3+1]),vi(T.P[t*3+2])]),nv=base.length,out=[],tv=[],cnt=new Map(),ek=(x,y)=>x<y?x+'_'+y:y+'_'+x;
 base.forEach(p=>{const q=p.clone().addScaledVector(R.n,s0);out.push(q.x,q.y,q.z);});base.forEach(p=>{const q=p.clone().addScaledVector(R.n,s1);out.push(q.x,q.y,q.z);});
 tri.forEach(([a,b,c])=>[[a,b],[b,c],[c,a]].forEach(([x,y])=>cnt.set(ek(x,y),(cnt.get(ek(x,y))||0)+1)));
 tri.forEach(([a,b,c])=>{tv.push(a+nv,b+nv,c+nv,c,b,a);[[a,b],[b,c],[c,a]].forEach(([x,y])=>{if(cnt.get(ek(x,y))===1)tv.push(x,y,y+nv,x,y+nv,x+nv);});});return {out,tv};}
function prismMF(R,s0,s1){const d=prismData(R,s0,s1),mesh=new MF.Mesh({numProp:3,vertProperties:new Float32Array(d.out),triVerts:new Uint32Array(d.tv)});mesh.merge();return new MF.Manifold(mesh).transform(Array.from(R.o.mesh.matrixWorld.elements));}
function facePreview(R,t){if(Math.abs(t)<.5){tmpShow(null);return;}const d=t>0?prismData(R,0,t):prismData(R,t,0),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.out,3));g.setIndex(d.tv);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:t>0?0x4F6F65:0xB5584A,transparent:true,opacity:.4,depthTest:false,side:THREE.DoubleSide}));m.matrixAutoUpdate=false;m.matrix.copy(R.o.mesh.matrixWorld);m.renderOrder=70;tmpShow(m);}
function faceExtrude(R,d){tmpShow(null);if(!d||Math.abs(d)<.1)return;
 if(R.o.type==='ext'&&R.o.p.h>.01&&!R.o.p.circ&&Math.abs(R.n.z)<.01){const P=R.o.p.pts,T=triData(R.o),d0=R.n.dot(T.P[R.tris[0]*3]),nx=R.n.x,ny=R.n.y;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(Math.abs(nx*a[0]+ny*a[1]-d0)<.05&&Math.abs(nx*b[0]+ny*b[1]-d0)<.05){[a,b].forEach(p=>{p[0]=+(p[0]+nx*d).toFixed(3);p[1]=+(p[1]+ny*d).toFixed(3);});
   build(R.o);select(R.o);commit();faceDone=true;lessonCheck();toast((d>0?'Cara empujada ':'Cara hundida ')+fmt(Math.abs(d))+' mm. La pieza sigue siendo editable');return;}}}
 if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 try{const host=toMF(R.o),pr=d>0?prismMF(R,-.02,d):prismMF(R,d,.02),r=d>0?host.add(pr):host.subtract(pr);if(replaceWithMesh(R.o,r,d>0?'add':'sub')){faceDone=true;lessonCheck();}toast(d>0?'Cara extruida '+fmt(d)+' mm':'Cara hundida '+fmt(-d)+' mm');}
 catch(err){toast('No se ha podido extruir esta cara');}}
function pocketPreview(o,d){const g=new THREE.ExtrudeGeometry(shapeOf(o.p.pts),{depth:d,bevelEnabled:false,curveSegments:1});g.translate(0,0,-d);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xB5584A,transparent:true,opacity:.4,depthTest:false,side:THREE.DoubleSide}));m.matrixAutoUpdate=false;o.mesh.updateMatrixWorld(true);m.matrix.copy(o.mesh.matrixWorld);m.renderOrder=70;tmpShow(m);}
const onHost=o=>o&&o.type==='ext'&&o.p.h<=.01&&o.p.host&&objs.some(x=>x.id===o.p.host);
function removeFace(o){const host=objs.find(x=>x.id===o.p.host);if(!host){toast('Esta forma no está sobre ninguna pieza');return;}if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 try{if(!toMeshInPlace(host))return;host.mesh.updateMatrixWorld(true);o.mesh.updateMatrixWorld(true);const HM=host.mesh.matrixWorld,HI=HM.clone().invert(),SM=o.mesh.matrixWorld,SI=SM.clone().invert(),nS=V3(0,0,1).transformDirection(SM),oS=V3().applyMatrix4(SM);
  const v=host.p.v,t=host.p.t,W=i=>V3(v[i*3],v[i*3+1],v[i*3+2]).applyMatrix4(HM),keep=[],polys=[];
  for(let k=0;k<t.length;k+=3){const a=W(t[k]),b=W(t[k+1]),c=W(t[k+2]),n=b.clone().sub(a).cross(c.clone().sub(a));
   if(n.lengthSq()>1e-12&&n.normalize().dot(nS)>.9995&&Math.abs(nS.dot(a.clone().sub(oS)))<.05){polys.push(ccw([a,b,c].map(p=>{const q=p.clone().applyMatrix4(SI);return [q.x,q.y];})));}else keep.push(t[k],t[k+1],t[k+2]);}
  if(!polys.length){toast('No encuentro la cara de la pieza debajo del dibujo');return;}
  const region=new MF.CrossSection(polys,'NonZero'),diff=region.subtract(new MF.CrossSection([ccw(o.p.pts)],'Positive')),res=diff.toPolygons(),flatV=res.flat();
  const tris=flatV.length?MF.triangulate(res):[];const base=v.length/3,nv=[...v];
  flatV.forEach(([x,y])=>{const q=V3(x,y,0).applyMatrix4(SM).applyMatrix4(HI);nv.push(+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3));});
  tris.forEach(([a,b,c])=>keep.push(base+a,base+b,base+c));host.p.v=nv;host.p.t=keep;host.p.open=true;host.p.op='edit';remove(o);build(host);clearSub();select(host);commit();faceRemoved=true;lessonCheck();
  toast('Cara eliminada. Ahora se ve el interior de la pieza por el hueco.');}catch(err){toast('No se ha podido eliminar la cara');}}
function cutFromHost(o,depth){tmpShow(null);const host=objs.find(x=>x.id===o.p.host);if(!host){toast('Esta forma no está sobre ninguna pieza');return;}if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return;}
 try{const dd=depth==null?new THREE.Box3().setFromObject(host.mesh).getSize(V3()).length()+20:depth;o.mesh.updateMatrixWorld(true);
  const cut=MF.Manifold.extrude(ccw(o.p.pts),dd+.04).translate([0,0,-dd-.02]).transform(Array.from(o.mesh.matrixWorld.elements));const r=toMF(host).subtract(cut);
  remove(o);if(replaceWithMesh(host,r,'sub')){cutDone=true;if(depth==null)holeDone=true;else pocketDone=true;lessonCheck();}toast(depth==null?'Agujero abierto':'Vaciado de '+fmt(depth)+' mm');}catch(err){toast('No se ha podido hacer el vaciado');}}
function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function nearestEdge(){let best=null,bd=9;solids().forEach(o=>{const e=o.mesh.children[0].geometry.attributes.position,M=o.mesh.matrixWorld;for(let i=0;i<e.count;i+=2){const a=V3().fromBufferAttribute(e,i).applyMatrix4(M),b=V3().fromBufferAttribute(e,i+1).applyMatrix4(M),sa=toScreen(a),sb=toScreen(b);if(sa.z>1||sb.z>1)continue;const d=segDist(mouse,sa,sb);if(d<bd){bd=d;best={o,a,b};}}});
 if(best){const pts=[best.a,best.b];const o=best.o,e=o.mesh.children[0].geometry.attributes.position,M=o.mesh.matrixWorld,dir=best.b.clone().sub(best.a).normalize();// une los tramos alineados de una misma arista
  let grew=true;while(grew){grew=false;for(let i=0;i<e.count;i+=2){const a=V3().fromBufferAttribute(e,i).applyMatrix4(M),b=V3().fromBufferAttribute(e,i+1).applyMatrix4(M);const d2=b.clone().sub(a).normalize();if(Math.abs(d2.dot(dir))<.9999)continue;
   [[a,b],[b,a]].forEach(([p,q])=>{if(p.distanceTo(pts[1])<.01&&q.clone().sub(pts[1]).dot(dir)>.01){pts[1]=q;grew=true;}if(p.distanceTo(pts[0])<.01&&q.clone().sub(pts[0]).dot(dir)<-.01){pts[0]=q;grew=true;}});}}best.a=pts[0];best.b=pts[1];}
 return best;}
function nearestVert(){let best=null,bd=11;snapPts().forEach(c=>{if(c.k!=='end')return;const s=toScreen(c.p);if(s.z>1)return;const d=Math.hypot(s.x-mouse.x,s.y-mouse.y);if(d<bd){bd=d;best=c.p;}});return best;}
const lineObj=(a,b,c)=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),new THREE.LineBasicMaterial({color:c,depthTest:false}));l.renderOrder=60;return l;};
const dotObj=(p,c)=>{const s=new THREE.Points(new THREE.BufferGeometry().setFromPoints([p]),new THREE.PointsMaterial({color:c,size:11,sizeAttenuation:false,depthTest:false}));s.renderOrder=61;return s;};
function clearG(g){g.children.slice().forEach(c=>{g.remove(c);c.geometry&&c.geometry.dispose();});}
function subHover(){clearG(hov);if(tool!=='select'||selMode==='obj')return;
 if(selMode==='face'){const h=pick();if(h){const R=faceRegion(h.object.userData.o,h.faceIndex);if(R)hov.add(regionMesh(R,0x8FA6C4));}}
 else if(selMode==='edge'){const e=nearestEdge();if(e)hov.add(lineObj(e.a,e.b,0xD8B04A),dotObj(e.a,0xD8B04A),dotObj(e.b,0xD8B04A));}
 else{const v=nearestVert();if(v)hov.add(dotObj(v,0xD8B04A));}}
function subPick(){clearG(subG);subSel=null;
 if(selMode==='face'){const h=pick();if(h){const R=faceRegion(h.object.userData.o,h.faceIndex);if(R){subSel={kind:'face',o:R.o,R};subG.add(regionMesh(R,0x4E6E9E));}}}
 else if(selMode==='edge'){const e=nearestEdge();if(e){subSel={kind:'edge',...e};subG.add(lineObj(e.a,e.b,0x4E6E9E),dotObj(e.a,0x4E6E9E),dotObj(e.b,0x4E6E9E));}}
 else{const v=nearestVert();if(v){subSel={kind:'vert',p:v,o:ownerOf(v)};subG.add(dotObj(v,0x4E6E9E));}}
 if(sel){const p=sel;sel=null;mark(p);}if(subSel&&subSel.kind!=='face')attachSubHandle();else if(tc.object===subHandle)tc.detach();panel();}
function clearSub(){subSel=null;subMove=null;if(tc.object===subHandle)tc.detach();clearG(subG);clearG(hov);}
const subHandle=new THREE.Object3D();scene.add(subHandle);let subMove=null;
function attachSubHandle(){if(!subSel||subSel.kind==='face'){return;}const p=subSel.kind==='vert'?subSel.p:subSel.a.clone().add(subSel.b).multiplyScalar(.5);subHandle.position.copy(p);subHandle.updateMatrixWorld();tc.setMode('translate');tc.attach(subHandle);}
function toMeshInPlace(o){if(o.type==='mesh')return true;if(!MF){toast('Cargando las operaciones, prueba otra vez en un segundo');return false;}
 try{const m=toMF(o).getMesh(),np=m.numProp,vp=m.vertProperties,inv=o.mesh.matrixWorld.clone().invert(),v=[];for(let i=0;i<vp.length;i+=np){const q=V3(vp[i],vp[i+1],vp[i+2]).applyMatrix4(inv);v.push(+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3));}
  o.type='mesh';o.p={v,t:Array.from(m.triVerts),op:'edit'};build(o);return true;}catch(e){toast('Esta pieza no se puede deformar');return false;}}
function subDragStart(){const s=subSel;if(!s)return;const o=s.o||ownerOf(s.p);if(!o){toast('Ese vértice no pertenece a ninguna pieza');return;}if(!toMeshInPlace(o))return;
 const M=o.mesh.matrixWorld,v=o.p.v,idx=[],init=[];for(let i=0;i<v.length;i+=3){const w=V3(v[i],v[i+1],v[i+2]).applyMatrix4(M);
  const hitV=s.kind==='vert'?w.distanceTo(s.p)<.06:segDist3(w,s.a,s.b)<.06;if(hitV){idx.push(i);init.push(w);}}
 subMove={o,idx,init,start:subHandle.position.clone(),inv:M.clone().invert(),a:s.a&&s.a.clone(),b:s.b&&s.b.clone(),p:s.p&&s.p.clone()};}
function subDragMove(){const m=subMove;if(!m)return;const d=subHandle.position.clone().sub(m.start);moveSubBy(m,d,false);}
function moveSubBy(m,d,final){const v=m.o.p.v;m.idx.forEach((i,k)=>{const q=m.init[k].clone().add(d).applyMatrix4(m.inv);v[i]=+q.x.toFixed(3);v[i+1]=+q.y.toFixed(3);v[i+2]=+q.z.toFixed(3);});build(m.o);mark(m.o);
 clearG(subG);const s=subSel;if(s.kind==='vert'){s.p=m.p.clone().add(d);subG.add(dotObj(s.p,0x4E6E9E));}else{s.a=m.a.clone().add(d);s.b=m.b.clone().add(d);subG.add(lineObj(s.a,s.b,0x4E6E9E),dotObj(s.a,0x4E6E9E),dotObj(s.b,0x4E6E9E));}
 s.o=m.o;measHint(d.toArray().map(fmt).join(' ; '));if(final){commit();panel();}}
function subDragEnd(){if(!subMove)return;moveSubBy(subMove,subHandle.position.clone().sub(subMove.start),true);subMove=null;attachSubHandle();measHint();}
function ownerOf(p){let best=null,bd=.06;solids().forEach(o=>{const e=o.mesh.children[0].geometry.attributes.position,M=o.mesh.matrixWorld;for(let i=0;i<e.count;i++){const d=V3().fromBufferAttribute(e,i).applyMatrix4(M).distanceTo(p);if(d<bd){bd=d;best=o;}}});return best;}
function segDist3(p,a,b){const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(ab)/Math.max(1e-9,ab.lengthSq())));return p.distanceTo(a.clone().addScaledVector(ab,t));}
function subMoveTyped(d){const s=subSel;if(!s)return;subHandle.position.copy(s.kind==='vert'?s.p:s.a.clone().add(s.b).multiplyScalar(.5));subDragStart();if(!subMove)return;moveSubBy(subMove,d,true);subMove=null;attachSubHandle();}
function panelSub(P){const s=subSel;
 if(s.kind==='face'&&onHost(s.o)){const o=s.o;P.innerHTML=`<h3>Cara dibujada sobre otra pieza</h3><p class="muted">Puedes quitar solo esta cara para ver el interior, atravesar la pieza, hundirla o sacarla hacia fuera.</p><div class="btns"><button class="btn p" id="sDel">Eliminar solo la cara</button><button class="btn" id="sHole">Agujero pasante</button></div><h3>Vaciar o extruir</h3><div class="row"><label>Profundidad o altura</label><input type="number" id="sD" value="10" step="1"> <span class="muted">mm</span></div><div class="btns"><button class="btn" id="sPocket">Vaciar hacia dentro</button><button class="btn" id="sExt">Extruir hacia fuera</button></div><p class="muted">Eliminar solo la cara deja la pieza abierta por ahí, como una caja sin tapa. Agujero pasante quita el material de arriba abajo. Atajo, tecla Supr para eliminar solo la cara.</p>`;
  $('#sDel').onclick=()=>removeFace(o);$('#sHole').onclick=()=>cutFromHost(o,null);$('#sPocket').onclick=()=>cutFromHost(o,Math.max(.5,Math.abs(+$('#sD').value||10)));$('#sExt').onclick=()=>{o.p.h=Math.max(.5,Math.abs(+$('#sD').value||10));build(o);clearSub();select(o);commit();};return;}
 if(s.kind==='face'){const fw=faceWorld(s.R),n=fw.n,ori=n.z>.98?'horizontal, mirando hacia arriba':n.z<-.98?'horizontal, mirando hacia abajo':Math.abs(n.z)<.02?'vertical':'inclinada';
  P.innerHTML=`<h3>Cara</h3><p class="muted">Cara plana ${ori} de la pieza «${TYPES[s.o.type].n.toLowerCase()}».</p><div class="row"><label>Área</label><b>${fmt(s.R.area)} mm²</b></div>
  <h3>Extruir la cara</h3><div class="row"><label>Distancia</label><input type="number" id="fD" value="10" step="1"> <span class="muted">mm</span></div><div class="btns"><button class="btn p" id="fGo">Extruir</button><button class="btn" id="fDrag">Con el ratón</button></div>
  <p class="muted">Con un número positivo la cara sale hacia fuera y la pieza crece. Con uno negativo la cara se hunde y hace un hueco.</p>
  <h3>Más</h3><div class="btns"><button class="btn" id="fLook">Mirar de frente</button><button class="btn" id="fDraw">Dibujar en esta cara</button></div>`;
  $('#fGo').onclick=()=>faceExtrude(s.R,+$('#fD').value);$('#fDrag').onclick=()=>{faceArm={R:s.R,fw,t:0};measHint('distancia');toast('Mueve el ratón para extruir la cara y haz clic. Hacia dentro se hunde.');};
  $('#fLook').onclick=()=>goView(fw.n,true);$('#fDraw').onclick=()=>{setTool('rect');toast('Haz clic en la cara para empezar el rectángulo');};return;}
 if(s.kind==='edge'){const L=s.a.distanceTo(s.b),u=s.b.clone().sub(s.a).normalize(),ang=Math.abs(u.z)>.999?'vertical':Math.abs(u.z)<.001?'horizontal':'inclinada '+fmt(Math.asin(Math.abs(u.z))/D2R)+'°';
  P.innerHTML=`<h3>Arista</h3><p class="muted">Arista ${ang}.</p><div class="row"><label>Longitud</label><b>${fmt(L)} mm</b></div>
  <div class="row"><label>Desde</label><span class="muted">${s.a.toArray().map(fmt).join(' ; ')}</span></div><div class="row"><label>Hasta</label><span class="muted">${s.b.toArray().map(fmt).join(' ; ')}</span></div>
  <h3>Mover la arista</h3><p class="muted">Arrastra las flechas para mover la arista y deformar la pieza, o escribe el desplazamiento.</p><div class="row"><label>Desplazar X;Y;Z</label><input id="mvD" placeholder="0;0;10" style="width:110px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:600 13px Inter;text-align:right"></div><div class="btns"><button class="btn" id="mvGo">Mover</button><button class="btn p" id="eDim">Acotar esta arista</button></div><h3>Redondear o achaflanar</h3><div class="row"><label>Radio o distancia</label><input type="number" id="eR" value="5" min="0.5" step="1"> <span class="muted">mm</span></div><div class="btns"><button class="btn" id="eFil">Redondear</button><button class="btn" id="eCh">Achaflanar</button></div><p class="muted">Funciona en aristas salientes entre dos caras planas, como las de un prisma.</p>`;
  $('#eFil').onclick=()=>edgeCut(s,'fil',Math.max(.5,+$('#eR').value||5));$('#eCh').onclick=()=>edgeCut(s,'ch',Math.max(.5,+$('#eR').value||5));
  bindMove();
  $('#eDim').onclick=()=>{const c=bounds().getCenter(V3()),m=s.a.clone().add(s.b).multiplyScalar(.5);let q=Math.abs(u.z)<.9?V3(0,0,1).cross(u).normalize():V3(1,0,0);if(q.dot(m.clone().sub(c))<0)q.negate();add('dim',[0,0,0],{a:s.a.toArray().map(r1),b:s.b.toArray().map(r1),o:q.multiplyScalar(14).toArray().map(r1)});commit();toast('Cota añadida');};return;}
 P.innerHTML=`<h3>Vértice</h3>${['X','Y','Z'].map((a,i)=>`<div class="row"><label>${a}</label><b>${fmt(s.p.getComponent(i))} mm</b></div>`).join('')}<h3>Mover el vértice</h3><p class="muted">Arrastra las flechas para mover el vértice y deformar la pieza, o escribe el desplazamiento.</p><div class="row"><label>Desplazar X;Y;Z</label><input id="mvD" placeholder="0;0;10" style="width:110px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:600 13px Inter;text-align:right"></div><div class="btns"><button class="btn" id="mvGo">Mover</button></div><div class="btns"><button class="btn p" id="vDim">Empezar una cota aquí</button><button class="btn" id="vTape">Medir desde aquí</button></div>`;
 bindMove();
 $('#vDim').onclick=()=>{const p=s.p.clone();setTool('dim');dimS={a:p};toast('Haz clic en el segundo punto de la cota');};$('#vTape').onclick=()=>{const p=s.p.clone();setTool('tape');tapeS={a:p};toast('Haz clic en el segundo punto');};}
function bindMove(){const go=()=>{const v=($('#mvD').value||'').replace(/,/g,'.').replace(/−/g,'-').split(/\s*[;\s]\s*/).filter(Boolean).map(Number);if(!v.length||v.some(isNaN)){toast('Escribe el desplazamiento, por ejemplo 0;0;10');return;}subMoveTyped(V3(v[0]||0,v[1]||0,v[2]||0));};$('#mvGo').onclick=go;$('#mvD').onkeydown=e=>{if(e.key==='Enter')go();};}
function rdp(pts,eps){if(pts.length<3)return pts;const d=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/l;};
 let mx=0,ix=0;for(let i=1;i<pts.length-1;i++){const v=d(pts[i],pts[0],pts[pts.length-1]);if(v>mx){mx=v;ix=i;}}
 if(mx>eps){const a=rdp(pts.slice(0,ix+1),eps),b=rdp(pts.slice(ix),eps);return a.slice(0,-1).concat(b);}return [pts[0],pts[pts.length-1]];}
function rdpC(pts,eps){if(pts.length<4)return pts;let k=0,mx=0;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-pts[0][0],p[1]-pts[0][1]);if(d>mx){mx=d;k=i;}});const a=rdp(pts.slice(0,k+1),eps),b=rdp(pts.slice(k).concat([pts[0]]),eps);return a.slice(0,-1).concat(b.slice(0,-1));}
function coordShow(){const h=pick();const P=h?h.point:rayPlane(V3(),V3(0,0,1));const c=$('#coord');if(c&&P)c.textContent=`X ${fmt(P.x)}   Y ${fmt(P.y)}   Z ${fmt(Math.max(0,P.z))}`;}

/* ---------- inicio ---------- */
let start=null;try{start=localStorage.getItem('cp3d');}catch(e){}
if(start){try{load(start);}catch(e){start=null;}}
if(!start||!objs.length){const a=add('box',[-40,0,0],{w:80,d:60,h:50});a.c='#F2F4F7';build(a);const b=add('cyl',[70,10,0]);b.c='#B5584A';build(b);const c=add('pyr',[0,-90,0]);c.c='#D8B04A';build(c);}
commit();sunUpdate();setTool('select');resize();goView(V3(-1,-1.45,.55));
renderer.setAnimationLoop(t=>{if(spin){spin(t);renderer.render(scene,cam);return;}if(anim)anim(t);orbit.update();renderer.render(scene,cam);});
addEventListener('keydown',e=>{if(tool==='bez'&&D&&D.A&&e.key==='Enter'&&!(document.activeElement&&document.activeElement.tagName==='INPUT')){e.preventDefault();bezFinish();}});
renderer.domElement.addEventListener('dblclick',()=>{if(tool==='bez'&&D&&D.A)bezFinish();});
window.CP3D={serFull,loadFull,exportGroup,thumb,solids,toast,bbSize,mergeVertices,renderer,scene,vs:()=>VS,ent:(x,png)=>{ENT_PNG=png;entOpen(Object.assign({what:'vistas'},x));},st:()=>({D:D&&{pts:D.pts,cur:D.cur,first:D.first},tool}),objs:()=>objs,add,select,setTool,doBool,toRev,makePlan,meshFromMF,THREE,mf:()=>MF,cam:()=>cam,build,commit};

(function waitMF(){if(!MF){setTimeout(waitMF,200);return;}retoFromHash();})();addEventListener('hashchange',()=>{if(MF)retoFromHash();});
window.CP3D.acts=ACTS;window.CP3D.pick=i=>select(objs[i]||null);window.CP3D.pickId=id=>select(objs.find(o=>o.id===id)||null);window.CP3D.pkGo=id=>{if(PK){const f=PK.fn;PK=null;view.style.cursor='';f(objs.find(o=>o.id===id));}};window.CP3D.list=()=>objs.map(o=>[o.id,o.type,o.name||'',o.type==='mesh'?o.p.t.length/3:0]);
