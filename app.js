import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { roomRoofOptions, frontRoofOptions, makeRoomRoof, makeCanopyRoof } from './roof-designs.js';

// Plan axes match the owner's sketch: left = main house wall, top = door end.
// Nominal units are proportions only. No measured dimensions have been supplied.
const layout={width:6,depth:8.8,wallHeight:3.05,roomEnd:1.2,roomStart:-4.4,slabX:-.85,slabWidth:1.45};
const definitions={
 A:['Existing beam & columns','The peach-toned crosswise frame at the bottom edge of the proposed room. The proposed front wall sits below it.'],
 B:['Existing adjoining walls','Two perpendicular full-height existing walls, following your latest perspective sketch. The door is on the main wall near their corner.'],
 C:['Entry door','Opening through the long main wall, near the top-left of your sketch. Door swing and exact location await measurements.'],
 D:['Existing small slab','The short-width concrete slab with the hanging light, visible in the older terrace photos. It runs from the rear wall to the crosswise beam, with open space on both sides. Its footprint is approximate.'],
 E:['Existing outer boundary','Low parapets around the open terrace, including the outward step on the right. Heights are estimated from the photographs.'],
 F:['Existing right terrace','The open terrace and its stepped floor are part of the existing home. The proposed room and terracotta roof appear above it in the addition view.'],
 G:['Framed exterior drywalls','Off-white board-clad framed walls with real window and door openings. The drawn 125 mm overall wall is an illustrative assembly: board thickness alone is not the complete wall thickness. Exterior boards, weather barrier, stud design and internal lining must be specified as a system.'],
 H:['Room roof','The selected terracotta profile covers the enclosed room behind the existing beam.'],
 V:['Separate porch roof','The selected terracotta canopy continues across the two front bays.'],
 T:['Existing main roof context','Schematic outline of the adjoining flat roof and its railing.'],
 R:['Continuous room ceiling','A level suspended ceiling spans the room below the partial slab D and beam/column line. It conceals the mixed overhead structure, with a schematic insulation zone above it. Toggle Flat room ceiling to compare with the taller interior. Heights and support details are provisional.'],
 S:['Upper wall closures','Board-clad infill closes the front, rear and side gaps up to the inner roof lining around the ROOM. F remains an open-sided covered terrace. These are non-load-bearing visual enclosure panels, not a roof support design.'],
 P:['Inner drywall roof lining','A continuous inner pitched panel beneath the tiled roof, spanning across D and the open bays on either side. Shown as a suspended lining, not an additional concrete slab. Its support system and board specification remain to be designed.'],
 Q:['Insulation cavity','Insulation is shown between the outer roof/deck and inner drywall lining. The yellow layer and cavity depth are schematic; material, thickness, ventilation and moisture control are not specified.'],
 L:['New windows','Two front windows flank the entrance, with two more in the right wall. Dark frames, blue glazing and sills. Locations, sizes and opening type are provisional.'],
 M:['Upper fascia and roof edges','The projecting upper edge follows the sketch in plan, with a deep dark fascia, a stepped trim band and a timber-look soffit. Side gutters and downpipes are shown schematically.'],
 K:['New front double door','Centered entrance in the new front wall BELOW the existing beam, between its columns. A timber double door with frame, panels, handles and threshold; size, finish and inward swing are provisional. Use Open front door to inspect the opening.'],
 J:['Cement roof parapets','Solid cement parapets above the existing roof edge on BOTH adjoining walls, as clarified in your perspective sketch. Heights and coping dimensions remain approximate.'],
 I:['Illustrative roof frame','Straight rafters and side beams show the roof form. Dashed posts indicate possible new support positions on F, not approved structural members or connections.']
};
const viewport=document.getElementById('viewport');
const scene=new THREE.Scene();scene.background=new THREE.Color('#e8eeed');
const perspectiveCamera=new THREE.PerspectiveCamera(40,1,.05,150);
const planCamera=new THREE.OrthographicCamera(-5,5,5,-5,.05,150);
let camera=perspectiveCamera; let currentView="perspective";
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});}catch(e){const loading=document.getElementById('loading');loading.dataset.failed='true';loading.textContent='This browser could not show the 3D model. Open the page in a browser with 3D graphics support.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#e8eeed');viewport.appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label','Interactive model of the existing home, with independently selectable room roofs and terrace canopies.');
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=!matchMedia('(prefers-reduced-motion: reduce)').matches;controls.minDistance=1.1;controls.maxDistance=35;controls.maxPolarAngle=Math.PI*.49;controls.target.set(0,1,0);
scene.add(new THREE.HemisphereLight(0xffffff,0xa0aab0,2.1));
const sun=new THREE.DirectionalLight(0xffffff,3.3);sun.position.set(-5,12,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:40});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;scene.add(sun);
const materials={wall:new THREE.MeshStandardMaterial({color:'#e5e5df',roughness:.95}),frame:new THREE.MeshStandardMaterial({color:'#c3b8a5',roughness:.9}),floor:new THREE.MeshStandardMaterial({color:'#a0abad',roughness:1}),newWall:new THREE.MeshStandardMaterial({color:'#e3e4da',roughness:.95}),roof:new THREE.MeshStandardMaterial({color:'#f47a28',transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide}),slab:new THREE.MeshStandardMaterial({color:'#f9f9f3',roughness:.95}),timber:new THREE.MeshStandardMaterial({color:'#865239',roughness:.72}),timberPanel:new THREE.MeshStandardMaterial({color:'#a36e4d',roughness:.8}),doorFrame:new THREE.MeshStandardMaterial({color:'#4b3329',roughness:.7}),glass:new THREE.MeshStandardMaterial({color:'#8db5be',roughness:.13,metalness:.12,transparent:true,opacity:.48,side:THREE.DoubleSide}),windowFrame:new THREE.MeshStandardMaterial({color:'#32474c',roughness:.5,metalness:.3}),hardware:new THREE.MeshStandardMaterial({color:'#b6a079',metalness:.8,roughness:.35}),metal:new THREE.MeshStandardMaterial({color:'#869294',metalness:.35,roughness:.55}),opening:new THREE.MeshStandardMaterial({color:'#52686b',roughness:.9})};
const groups={},meshes=[],edges=[];let selected=null;const overhead=new THREE.Group(),rails=new THREE.Group();scene.add(overhead,rails);
for(const key of Object.keys(definitions)){groups[key]=new THREE.Group();groups[key].name=key;scene.add(groups[key]);}
function box(key,w,h,d,x,y,z,kind='wall',parent=groups[key]){
 const geometry=new THREE.BoxGeometry(w,h,d),mesh=new THREE.Mesh(geometry,materials[kind].clone());mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={key,base:mesh.material.color.clone()};parent.add(mesh);meshes.push(mesh);
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:0x667477,transparent:true,opacity:.36}));mesh.add(edge);edges.push(edge);return mesh;
}
// Stepped footprint traced from the owner's sketch (not a rectangular floor).
const outline=[[-3,-4.4],[3,-4.4],[3,.2],[4.2,.2],[4.2,4.4],[-3.4,4.4],[-3.4,1.2],[-3,1.2]];
const shape=new THREE.Shape();outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
const floorGeometry=new THREE.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:false});floorGeometry.rotateX(-Math.PI/2);floorGeometry.translate(0,-.22,0);
const floor=new THREE.Mesh(floorGeometry,materials.floor);floor.receiveShadow=true;floor.userData={key:'F',base:materials.floor.color.clone()};groups.F.add(floor);meshes.push(floor);
// Wood-look rectangular terrace tiles visible across the older terrace photographs.
const tileCanvas=document.createElement('canvas');
tileCanvas.width=512;tileCanvas.height=256;
const tilePaint=tileCanvas.getContext('2d');
for(const [row,color] of ['#967b65','#9e826a','#917660','#a0856e'].entries()){
 const y=row*64;
 tilePaint.fillStyle=color;tilePaint.fillRect(0,y,512,64);
 for(let grain=0;grain<23;grain++){
  const grainY=y+3+(grain*37+row*13)%58;
  tilePaint.fillStyle=grain%3===0?'#49362924':'#e2c6a929';
  tilePaint.fillRect((grain*47+row*31)%150,grainY,362,grain%5===0?2:1);
 }
 tilePaint.fillStyle='#716052';tilePaint.fillRect(0,y,512,2);
 tilePaint.fillRect(row%2===0?0:255,y,2,64);
}
const terraceTexture=new THREE.CanvasTexture(tileCanvas);
terraceTexture.colorSpace=THREE.SRGBColorSpace;
terraceTexture.wrapS=terraceTexture.wrapT=THREE.RepeatWrapping;
terraceTexture.repeat.set(.90,1.20);
terraceTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const terraceSurfaceGeometry=new THREE.ShapeGeometry(shape);
terraceSurfaceGeometry.rotateX(-Math.PI/2);
const terraceSurface=new THREE.Mesh(terraceSurfaceGeometry,new THREE.MeshStandardMaterial({map:terraceTexture,roughness:.96}));
terraceSurface.position.y=.002;terraceSurface.receiveShadow=true;groups.F.add(terraceSurface);
const H=layout.wallHeight;
// Main wall LEFT, with entry near the TOP. No rear-wall entry.
box('B',.22,H,.36,-3,H/2,-4.22);
box('B',.22,H,4.24,-3,H/2,-.92);
const doorHead=box('C',.22,.83,1.0,-3,2.635,-3.54); // lintel above the real opening
box('C',.28,.04,1.0,-3,.02,-3.54,'opening');
// Door jambs and a plan symbol make the opening readable from directly above.
for(const z of [-4.04,-3.04])box('C',.27,2.22,.045,-3,1.11,z,'opening');
const doorLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.97,.05,-4.02),new THREE.Vector3(-2.08,.05,-4.02)]),new THREE.LineBasicMaterial({color:0x3c6469}));groups.C.add(doorLine);
const arc=[];for(let i=0;i<=24;i++){let t=i/24*Math.PI/2;arc.push(new THREE.Vector3(-2.97+.9*Math.cos(t),.05,-4.02+.9*Math.sin(t)));}groups.C.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arc),new THREE.LineBasicMaterial({color:0x3c6469})));
// Latest owner sketch: the adjoining end wall is FULL HEIGHT, not a low boundary.
box('B',6.22,H,.22,0,H/2,-4.4);
// Thin roof-edge fascia and solid cement parapets on BOTH walls.
// Narrow roof-edge bands show the parapet seat without inventing a full roof slab.
box('J',.48,.18,5.82,-3.08,3.14,-1.6,'slab');
box('J',6.30,.18,.48,0,3.14,-4.48,'slab');
box('J',.18,.78,5.82,-3.16,3.62,-1.6);
box('J',6.30,.78,.18,0,3.62,-4.56);
box('J',.26,.07,5.9,-3.16,4.045,-1.6,'slab');
box('J',6.40,.07,.26,0,4.045,-4.56,'slab');
// Right edge parapet continues behind the proposed wall, then steps outward.
box('E',.18,.82,4.6,3,.41,-2.1);box('E',1.2,.82,.18,3.6,.41,.2);
box('E',.18,.82,4.2,4.2,.41,2.3);box('E',7.6,.82,.18,.4,.41,4.4);
box('E',.18,.82,3.2,-3.4,.41,2.8);box('E',.4,.82,.18,-3.2,.41,1.2);
for(const x of [-3.25,-1.5,.4,2.3,4.05])box('E',.038,.25,.038,x,.945,4.4,'metal');
box('E',7.40,.042,.055,.4,1.06,4.4,'metal');
// Existing concrete strip and pendant seen when looking up from the right terrace.
const smallSlab={y:3.002,thickness:.23,frontZ:.99,rearZ:layout.roomStart};
box('D',layout.slabWidth,smallSlab.thickness,smallSlab.frontZ-smallSlab.rearZ,layout.slabX,smallSlab.y,
 (smallSlab.frontZ+smallSlab.rearZ)/2,'slab',overhead);
const pendantZ=-.39;
box('D',.013,.28,.013,layout.slabX,smallSlab.y-smallSlab.thickness/2-.14,pendantZ,'hardware',overhead);
const globe=new THREE.Mesh(new THREE.SphereGeometry(.103,20,12),new THREE.MeshStandardMaterial({
 color:'#e9ac58',emissive:'#e0a348',emissiveIntensity:.38,roughness:.65
}));
globe.position.set(layout.slabX,2.54,pendantZ);
globe.castShadow=true;
overhead.add(globe);
// Existing crosswise beam and the end support columns.
for(const x of [-2.85,2.85]){
 const column=box('A',.32,3.02,.34,x,1.51,1.0,'frame');
 column.userData.base.set('#ca9767');column.material.color.copy(column.userData.base);
}
const existingBeam=box('A',6.02,.36,.34,0,2.94,1.0,'frame');
existingBeam.userData.base.set('#ca9767');existingBeam.material.color.copy(existingBeam.userData.base);
// Framed exterior wall concept. 125 mm is a visual overall thickness, not a system specification.
const wallThickness=.125,frontZ=1.065,openingHalf=.86,openingHeight=2.43;
const windowSill=.94,windowHead=2.36;
function frontPanel(a,b,bottom=0,top=3.02){if(b>a&&top>bottom)box('G',b-a,top-bottom,wallThickness,(a+b)/2,(bottom+top)/2,frontZ,'newWall');}
function sidePanel(a,b,bottom=0,top=3.02){if(b>a&&top>bottom)box('G',wallThickness,top-bottom,b-a,2.98,(bottom+top)/2,(a+b)/2,'newWall');}
// Window openings are cut through the wall instead of glazing placed on a solid wall.
const frontWindows=[[-2.48,-1.15],[1.15,2.48]];
let edge=-3.07;for(const [a,b]of frontWindows){if(b<0){frontPanel(edge,a);frontPanel(a,b,0,windowSill);frontPanel(a,b,windowHead);edge=b;}}frontPanel(edge,-openingHalf);
frontPanel(-openingHalf,openingHalf,openingHeight);
edge=openingHalf;for(const [a,b]of frontWindows){if(a>0){frontPanel(edge,a);frontPanel(a,b,0,windowSill);frontPanel(a,b,windowHead);edge=b;}}frontPanel(edge,3.07);
const sideWindows=[[-3.8,-2.35],[-1.55,-.1]];
edge=-4.4;for(const [a,b]of sideWindows){sidePanel(edge,a);sidePanel(a,b,0,windowSill);sidePanel(a,b,windowHead);edge=b;}sidePanel(edge,1.2);
function windowUnit(a,b,side=false){
 const center=(a+b)/2,width=b-a,height=windowHead-windowSill,y=(windowHead+windowSill)/2;
 function part(w,h,d,u,yy,offset,kind){return side?box('L',d,h,w,2.98+offset,yy,u,kind):box('L',w,h,d,u,yy,frontZ+offset,kind);}
 for(const u of [a+.025,b-.025])part(.05,height,.15,u,y,0,'windowFrame');
 for(const yy of [windowSill+.025,windowHead-.025])part(width,.05,.15,center,yy,0,'windowFrame');
 part(.035,height-.1,.11,center,y,.012,'windowFrame');
 part(width-.10,height-.10,.015,center,y,0,'glass');
 part(width+.12,.055,.25,center,windowSill-.03,.055,'slab');
 for(const u of [center-.065,center+.065])part(.022,.16,.025,u,y,.085,'hardware');
}
frontWindows.forEach(([a,b])=>windowUnit(a,b));sideWindows.forEach(([a,b])=>windowUnit(a,b,true));
// A small exposed sample identifies the frame/board construction at the right front corner.
const wallSample=new THREE.Group();scene.add(wallSample);wallSample.visible=false;
box('G',.015,2.6,.55,3.22,1.3,.25,'newWall',wallSample);box('G',.015,2.6,.55,3.33,1.3,.25,'newWall',wallSample);
for(const z of [0,.5])box('G',.075,2.6,.04,3.275,1.3,z,'metal',wallSample);
// New entrance under the existing beam: frame, threshold and two inward-opening leaves.
for(const x of [-.81,.81])box('K',.10,2.36,.23,x,1.18,frontZ,'doorFrame');
box('K',1.72,.10,.23,0,2.38,frontZ,'doorFrame');
box('K',1.70,.045,.32,0,.0225,frontZ,'slab');
const doorLeaves=[];
for(const side of [-1,1]){
 const hinge=new THREE.Group();hinge.position.set(side*.755,0,frontZ);groups.K.add(hinge);doorLeaves.push({hinge,side});
 const center=-side*.374;
 box('K',.742,2.28,.065,center,1.17,0,'timber',hinge);
 // Recessed panel fields, expressed on both faces of each leaf.
 for(const face of [-1,1])for(const [y,height] of [[.55,.76],[1.65,1.18]]){
  box('K',.565,height,.012,center,y,face*.037,'doorFrame',hinge);
  box('K',.50,height-.065,.015,center,y,face*.047,'timberPanel',hinge);
 }
 for(const face of [-1,1]){
  box('K',.042,.24,.035,-side*.655,1.12,face*.062,'hardware',hinge);
  box('K',.12,.025,.035,-side*.62,1.18,face*.086,'hardware',hinge);
 }
 for(const y of [.38,1.17,2.02])box('K',.032,.09,.09,-side*.015,y,0,'hardware',hinge);
}
function setDoorOpen(open){for(const leaf of doorLeaves)leaf.hinge.rotation.y=-leaf.side*(open?Math.PI*.44:0);}

// Gable roof: pitched across X, continuous along Z over the room and F.
// All frame sizes and tile shapes are visual only; no structural sizing is implied.
const proposedRoof=new THREE.Group(),porchRoof=groups.V,roofFrame=new THREE.Group(),roofFinish=new THREE.Group(),upperGable=new THREE.Group(),roofLining=new THREE.Group(),roofInsulation=new THREE.Group();
const roomAddition=new THREE.Group();
roomAddition.name='Proposed room and canopy';
const canopyFrame=new THREE.Group(),canopyTrim=new THREE.Group();
const roomBody=new THREE.Group();
roomBody.add(proposedRoof,roofFrame,roofFinish,upperGable,roofLining,roofInsulation,wallSample,
 groups.G,groups.K,groups.L,groups.R,groups.S);
roomAddition.add(roomBody,porchRoof);
scene.add(roomAddition);
const earlierRoofDesigns={
 'side-slope':{room:'gable',porch:'side-slope',fullWidth:true,description:'A room gable above one continuous side slope across both front bays.'},
 'hip-lean-to':{room:'hip',porch:'lean-to',fullWidth:true,description:'A four-sided hip caps the room. The full-width porch slopes forward to a straight front edge.'},
 'shed-cross-gable':{room:'shed',porch:'cross-gable',fullWidth:true,description:'The room roof slopes to the right. A lower ridge runs across the full-width porch, with one slope in front and one behind.'},
 'lean-to':{room:'gable',porch:'lean-to',description:'The earlier front lean-to covers the right terrace.'},
 gable:{room:'gable',porch:'gable',description:'The earlier lower gable covers the right terrace.'},
 continuous:{room:'gable',porch:null,description:'The earlier full-length gable with a curved upper fascia.'}
};
const roofState={room:'offset-gable',front:'prow',study:'both',earlier:null,extension:.75,peakFactor:2,upperProjection:3.35,frontFasciaDepth:.24,rightExtension:1.05};
function selectedRoofDesign(){
 if(roofState.earlier)return earlierRoofDesigns[roofState.earlier];
 const room=roomRoofOptions[roofState.room],front=frontRoofOptions[roofState.front];
 return {room:roofState.room,roomOption:room,porch:'lean-to',fullWidth:true,finish:front,frontProfile:roofState.front,
  description:roofState.study==='room'?room.description:front.description};
}
const roomLength=layout.roomEnd-layout.roomStart;
const roofMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,side:THREE.DoubleSide});
const frameMaterial=new THREE.MeshStandardMaterial({color:'#52646a',metalness:.35,roughness:.65});
let roofParts=[];
function clearRoof(group){
 for(const child of [...group.children]){
  child.traverse(object=>{
   object.geometry?.dispose();
   if(object.material&&object.material!==frameMaterial)object.material.dispose();
   if(object.isLineSegments){
    const edgeIndex=edges.indexOf(object);
    if(edgeIndex>=0)edges.splice(edgeIndex,1);
   }
  });
  group.remove(child);
 }
}
function buildUpperFascia({rx,rightSpan,zEnd,frontEdgeZ,roofPoint,pushQuad}){
 function finish(data,color){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
  geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.87});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData={key:'M',base:material.color.clone()};
  roofFinish.add(mesh);meshes.push(mesh);roofParts.push(mesh);
 }
 const board=[],cap=[],trim=[],soffitColors=['#785644','#865f48','#90674d','#805843'];
 const soffit=soffitColors.map(()=>[]);
 const fasciaDepth=roofState.frontFasciaDepth;
 const edgePoint=(x,offset,inset=0)=>roofPoint(x,frontEdgeZ(x)-inset,offset);
 const soffitEnd=x=>roofPoint(x,Math.max(zEnd,frontEdgeZ(x)-.036),-.197);
 function band(data,a,b,top,bottom,inset){
  pushQuad(data,edgePoint(a,top,inset),edgePoint(b,top,inset),edgePoint(b,bottom,inset),edgePoint(a,bottom,inset));
 }
 for(const [left,right] of [[-rx,0],[0,rightSpan]]){
  const bays=Math.ceil((right-left)/.164);
  const width=(right-left)/bays;
  for(let i=0;i<bays;i++){
   const a=left+i*width,b=left+(i+1)*width;
   band(board,a,b,.035,-fasciaDepth,0);
   band(board,a,b,.035,-fasciaDepth,.060);
   band(cap,a,b,.048,.014,-.016);
   band(trim,a,b,-.153,-.180,-.009);
   band(trim,a+.19*width,a+.72*width,-.180,-.217,-.009);
   for(const height of [.035,-fasciaDepth]){
    pushQuad(board,edgePoint(a,height),edgePoint(b,height),edgePoint(b,height,.060),edgePoint(a,height,.060));
   }
   const boardA=a+.002,boardB=b-.002;
   pushQuad(soffit[i%soffit.length],roofPoint(boardA,zEnd,-.197),roofPoint(boardB,zEnd,-.197),soffitEnd(boardB),soffitEnd(boardA));
  }
  const rafterCount=Math.ceil((right-left)/.86);
  for(let i=0;i<=rafterCount;i++){
   if(i===0&&left===0)continue;
   const x=left+i*(right-left)/rafterCount,end=frontEdgeZ(x)-.075,length=end-zEnd;
   if(length<.16)continue;
   const center=roofPoint(x,(zEnd+end)/2,-.223);
   const rafter=box('I',.075,.090,length,center.x,center.y,center.z,'doorFrame',roofFrame);
   roofParts.push(rafter);
  }
 }
 finish(board,'#373032');finish(cap,'#564441');finish(trim,'#272327');
 soffit.forEach((data,i)=>finish(data,soffitColors[i]));
}
function createClayTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const paint=canvas.getContext('2d');
 paint.fillStyle='#86452e';paint.fillRect(0,0,256,256);
 for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
  const x=col*64+(row%2)*32,y=row*64;
  const shade=(row*7+col*5+9)%8;
  const tile=paint.createLinearGradient(x,0,x+64,0);
  tile.addColorStop(0,'#8d492f');tile.addColorStop(.46,`hsl(18, 49%, ${48+shade/2}%)`);
  tile.addColorStop(.73,'#b56943');tile.addColorStop(1,'#8a462e');
  paint.fillStyle=tile;paint.fillRect(x+1,y+1,62,62);
  paint.fillStyle='#6d34283c';paint.fillRect(x+1,y+2,62,4);
  paint.fillStyle='#e2a27c55';paint.fillRect(x+4,y+58,56,2);
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 return texture;
}
const clayTexture=createClayTexture();

function drawRoomSurfaces({roof,gables},{tileEnd,zEnd,cutaway}){
 const seams=new Map();
 function addFace(points,parent,key,color,offset,depthLimit,map=null){
  const clipped=[];
  for(const [index,a] of points.entries()){
   const b=points[(index+1)%points.length];
   if(a[2]<=depthLimit)clipped.push(a);
   if((a[2]<=depthLimit)!==(b[2]<=depthLimit)){
    const t=(depthLimit-a[2])/(b[2]-a[2]);
    clipped.push([THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t),depthLimit]);
   }
  }
  if(clipped.length<3)return;
  const origin=new THREE.Vector3(...points[0]);
  const a=new THREE.Vector3(...points[1]).sub(origin);
  const b=new THREE.Vector3(...points[2]).sub(origin);
  const normal=a.cross(b).normalize();
  const along=new THREE.Vector3(normal.z,0,-normal.x);
  if(along.lengthSq()<1e-8)along.set(1,0,0);
  along.normalize();
  const uphill=new THREE.Vector3().crossVectors(normal,along).normalize();
  const vertices=[],uvs=[];
  for(let i=1;i<clipped.length-1;i++)for(const [x,y,z] of [clipped[0],clipped[i],clipped[i+1]]){
   const position=new THREE.Vector3(x,y,z);
   vertices.push(x,y+offset,z);
   uvs.push(along.dot(position)/1.16,uphill.dot(position)/1.42);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color,map,roughness:.92,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData={key,base:material.color.clone()};
  mesh.castShadow=true;mesh.receiveShadow=true;
  parent.add(mesh);meshes.push(mesh);roofParts.push(mesh);
 }
 function trimEdge(a,b,radius,color){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
  const direction=end.clone().sub(start);
  if(direction.lengthSq()<1e-8)return;
  const material=new THREE.MeshStandardMaterial({color,roughness:.92});
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),6),material);
  mesh.position.copy(start.add(end).multiplyScalar(.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  mesh.userData={key:'M',base:material.color.clone()};
  mesh.castShadow=true;mesh.receiveShadow=true;
  roofFinish.add(mesh);meshes.push(mesh);roofParts.push(mesh);
 }
 for(const face of roof){
  addFace(face,proposedRoof,'H','#ffffff',.036,tileEnd,clayTexture);
  addFace(face,roofInsulation,'Q','#d4b459',-.12,cutaway?zEnd-.85:zEnd);
  addFace(face,roofLining,'P','#e7e2d9',-.23,zEnd);
  const [a,b,c]=face.map(point=>new THREE.Vector3(...point));
  const normal=b.sub(a).cross(c.sub(a)).normalize();
  if(normal.y<0)normal.negate();
  for(const [i,start] of face.entries()){
   const end=face[(i+1)%face.length];
   const key=[start.join(','),end.join(',')].sort().join('|');
   if(seams.has(key))seams.get(key).normals.push(normal);
   else seams.set(key,{start,end,normals:[normal]});
  }
 }
 for(const face of gables)addFace(face,upperGable,'G','#e3e4da',0,zEnd);
 for(const {start,end,normals} of seams.values()){
  if(start[2]>tileEnd||end[2]>tileEnd)continue;
  const [first,second]=normals;
  if(second&&first.dot(second)>.9995)continue;
  if(second){
   const raise=([x,y,z])=>[x,y+.045,z];
   trimEdge(raise(start),raise(end),.058,'#a75b3f');
  }else{
   const lower=([x,y,z])=>[x,y-.045,z];
   trimEdge(lower(start),lower(end),.074,'#56443b');
  }
 }
}
function buildPorchRoof({porch,fullWidth,finish,frontProfile},front){
 const earlierLeftEave=-3.42;
 const left=finish?leftEdge:fullWidth?leftEdge-.20:earlierLeftEave;
 const right=finish?rightEdge:4.46,back=1.26,ridge=.28;
 const crossRidge=(back+front)/2;
 const exposed=Boolean(finish?.trim);
 const fasciaDepth=finish?.depth??(finish?.trim==='step'?.21:.15);
 const wingStart=-2.28;
 const modern=finish&&makeCanopyRoof(frontProfile,{left,right,back,front,wingStart});
 const profiles={
  'lean-to':(_x,z)=>THREE.MathUtils.mapLinear(z,back,front,4.25,3.12),
  gable:x=>4.70-.88*Math.abs(x-ridge)/(x<ridge?ridge-left:right-ridge),
  'side-slope':x=>THREE.MathUtils.mapLinear(x,earlierLeftEave,right,4.53,2.62),
  'cross-gable':(_x,z)=>z<=crossRidge
   ?THREE.MathUtils.mapLinear(z,back,crossRidge,4.24,4.96)
   :THREE.MathUtils.mapLinear(z,crossRidge,front,4.96,3.82)
 };
 const height=modern?.height??profiles[porch];
 const vertex=(x,z,lift=0)=>{
  return [x,height(x,z)+lift+(modern?.beakLift(x,z)??0),modern?.projectZ(x,z)??z];
 };
 porchRoof.add(canopyFrame,canopyTrim);
 const tiles=[],tileColors=[],tileBase=[],soffit=[],woodColors=[],fascia=[],trim=[],cap=[],flashing=[];
 const timber=['#8b5a40','#986747','#a16f50','#8f6048'].map(color=>new THREE.Color(color));
 function quad(data,a,b,c,d){data.push(...a,...b,...d,...b,...c,...d);}
 // Split patches at the actual hip and valley lines before drawing the tiles.
 const facets=(modern?.facets??[]).map(face=>{
  const area=face.reduce((sum,[x,z],i)=>{
   const [nextX,nextZ]=face[(i+1)%face.length];
   return sum+x*nextZ-nextX*z;
  },0);
  return area>0?face:[...face].reverse();
 });
 function patch(data,x0,x1,z0,z1,y0,y1=y0){
  if(!facets.length){
   quad(data,vertex(x0,z0,y0),vertex(x1,z0,y0),vertex(x1,z1,y1),vertex(x0,z1,y1));
   return 6;
  }
  let count=0;
  const at=([x,z])=>vertex(x,z,THREE.MathUtils.mapLinear(z,z0,z1,y0,y1));
  for(const face of facets){
   let polygon=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
   for(const [i,[ax,az]] of face.entries()){
    const [bx,bz]=face[(i+1)%face.length];
    const side=([x,z])=>(bx-ax)*(z-az)-(bz-az)*(x-ax);
    const input=polygon;
    polygon=[];
    for(const [j,a] of input.entries()){
     const b=input[(j+1)%input.length],u=side(a),v=side(b);
     if(u>=0)polygon.push(a);
     if((u>=0)!==(v>=0)){
      const t=u/(u-v);
      polygon.push([THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)]);
     }
    }
   }
   for(let i=1;i<polygon.length-1;i++){
    const a=polygon[0],b=polygon[i],c=polygon[i+1];
    const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(area)<1e-10)continue;
    data.push(...at(a),...at(b),...at(c));
    count+=3;
   }
  }
  return count;
 }
 function addMesh(data,material,parent,colors){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
  if(colors)geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData={key:'V',base:material.color.clone()};
  parent.add(mesh);meshes.push(mesh);roofParts.push(mesh);
 }
 function panelMaterial(color){return new THREE.MeshStandardMaterial({color,roughness:.91,side:THREE.DoubleSide});}
 function cuts(boundaries,spacing){
  const positions=[boundaries[0]];
  for(let i=1;i<boundaries.length;i++){
   const start=boundaries[i-1],end=boundaries[i],count=Math.ceil((end-start)/spacing);
   for(let j=1;j<=count;j++)positions.push(THREE.MathUtils.lerp(start,end,j/count));
  }
  return positions;
 }
 const xBreaks=[left];
 if(porch==='gable')xBreaks.push(ridge);
 xBreaks.push(right);
 const zBreaks=[back,front];
 if(porch==='cross-gable')zBreaks.push(crossRidge);
 if(modern){
  xBreaks.push(...modern.xCuts);
  zBreaks.push(...modern.zCuts);
  if(modern.beak)zBreaks.push(modern.beakStart);
 }
 const xs=cuts([...new Set(xBreaks)].sort((a,b)=>a-b),.23);
 const zs=cuts([...new Set(zBreaks)].sort((a,b)=>a-b),.29);
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];
  const joint=finish?.004:0;
  const soffitCount=patch(soffit,a,b,c+joint,d-joint,-.09);
  if(finish){
   const wood=timber[(j+(i%7===0?1:0))%timber.length];
   for(let n=0;n<soffitCount;n++)woodColors.push(wood.r,wood.g,wood.b);
  }
  if(finish?.surface==='metal'){
   const color=new THREE.Color().setHSL(.045,.31,.36+(i%4)*.016);
   quad(tiles,vertex(a,c,.028),vertex(b,c,.028),vertex(b,d,.028),vertex(a,d,.028));
   for(let n=0;n<6;n++)tileColors.push(color.r,color.g,color.b);
   quad(flashing,vertex(a,c,.038),vertex(a+.014,c,.038),vertex(a+.014,d,.038),vertex(a,d,.038));
  }else{
   if(modern)patch(tileBase,a,b,c,d,.013);
   const color=new THREE.Color().setHSL(.045+((i*11+j*7)%7)*.002,.55,.37+((i*17+j*13)%9)*.008);
   for(let k=0;k<4;k++){
    const u=k/4,v=(k+1)/4;
    const z0=THREE.MathUtils.lerp(c+.004,d-.004,u),z1=THREE.MathUtils.lerp(c+.004,d-.004,v);
    const lift0=.027+.023*Math.sin(Math.PI*u),lift1=.027+.023*Math.sin(Math.PI*v);
    const tileCount=patch(tiles,a+.004,b-.004,z0,z1,lift0,lift1);
    for(let n=0;n<tileCount;n++)tileColors.push(color.r,color.g,color.b);
   }
  }
 }
 function board(x0,z0,x1,z1,outX=0,outZ=0){
  const p=(x,z,h)=>modern?.levelFascia?[x,modern.levelFascia+h,z]:vertex(x,z,h);
  quad(fascia,p(x0,z0,.025),p(x1,z1,.025),p(x1,z1,-fasciaDepth),p(x0,z0,-fasciaDepth));
  if(!finish?.trim)return;
  const length=Math.hypot(x1-x0,z1-z0);
  const at=(distance,lift)=>{
   const x=THREE.MathUtils.lerp(x0,x1,distance/length),z=THREE.MathUtils.lerp(z0,z1,distance/length);
   const [px,py,pz]=p(x,z,lift);
   return [px+outX*.012,py,pz+outZ*.012];
  };
  function stripe(start,end,top,bottom){
   quad(trim,at(start,top),at(end,top),at(end,bottom),at(start,bottom));
  }
  switch(finish.trim){
   case 'layer': stripe(0,length,-.064,-.094);stripe(0,length,-.156,-.198);return;
   case 'box': stripe(0,length,-.101,-.137);return;
  }
  const repeats=Math.max(1,Math.round(length/.29));
  for(let i=0;i<repeats;i++){
   const step=length/repeats,begin=i*step;
   stripe(begin+.06*step,begin+.44*step,-.088,-.113);
   stripe(begin+.36*step,begin+.44*step,-.113,-.159);
   stripe(begin+.36*step,begin+.91*step,-.144,-.169);
  }
 }
 if(finish){
  for(let i=1;i<xs.length;i++)board(xs[i-1],front,xs[i],front,0,1);
  for(const [x,side] of [[left,-1],[right,1]]){
   for(let i=1;i<zs.length;i++)board(x,zs[i-1],x,zs[i],side,0);
  }
 }else{
  if(porch==='gable'){board(left,front,ridge,front,0,1);board(ridge,front,right,front,0,1);}
  else board(left,front,right,front,0,1);
  if(porch==='cross-gable'){board(right,back,right,crossRidge,1,0);board(right,crossRidge,right,front,1,0);}
  else board(right,back,right,front,1,0);
  if(porch==='cross-gable'){board(left,back,left,crossRidge,-1,0);board(left,crossRidge,left,front,-1,0);}
  else board(left,back,left,front,-1,0);
 }
 for(const {path:[[ax,az],[bx,bz]],valley} of modern?.seams??[]){
  const angle=Math.atan2(bz-az,bx-ax);
  const target=valley?flashing:cap;
  const lift=valley?.067:.075;
  for(const side of [-1,1]){
   const dx=-Math.sin(angle)*side*.071,dz=Math.cos(angle)*side*.071;
   const edge=(x,z)=>vertex(THREE.MathUtils.clamp(x+dx,left,right),THREE.MathUtils.clamp(z+dz,back,front),valley?.060:.042);
   quad(target,vertex(ax,az,lift),edge(ax,az),edge(bx,bz),vertex(bx,bz,lift));
  }
 }
 if(porch==='gable')for(const x of [ridge-.10,ridge+.10]){
  quad(cap,vertex(ridge,back,.096),vertex(x,back,.056),vertex(x,front,.056),vertex(ridge,front,.096));
 }
 if(porch==='cross-gable')for(const z of [crossRidge-.10,crossRidge+.10]){
  quad(cap,vertex(left,crossRidge,.096),vertex(left,z,.056),vertex(right,z,.056),vertex(right,crossRidge,.096));
 }
 addMesh(tiles,roofMaterial.clone(),porchRoof,tileColors);
 if(tileBase.length)addMesh(tileBase,panelMaterial('#914c37'),porchRoof);
 const woodMaterial=panelMaterial(finish?'#ffffff':'#785849');
 woodMaterial.vertexColors=Boolean(finish);
 addMesh(soffit,woodMaterial,porchRoof,finish?woodColors:undefined);
 addMesh(fascia,panelMaterial(exposed?'#51372c':'#46352c'),canopyTrim);
 if(trim.length)addMesh(trim,panelMaterial('#2c1e19'),canopyTrim);
 if(cap.length)addMesh(cap,panelMaterial('#9b5031'),porchRoof);
 if(flashing.length)addMesh(flashing,panelMaterial('#704d42'),porchRoof);
 const join=-3.15;
 const posts=[[join,4.12],[right-.36,4.12]];
 if(fullWidth)posts.unshift([leftEdge+.21,3.27]);
 if(finish)posts.splice(1,1,[join,3.27],[join,4.12]);
 function timberMember(a,b,width,depth){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),direction=end.clone().sub(start);
  const midpoint=start.add(end).multiplyScalar(.5);
  const beam=box('I',width,depth,direction.length(),midpoint.x,midpoint.y,midpoint.z,'doorFrame',canopyFrame);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.normalize());
  roofParts.push(beam);
 }
 if(exposed){
  for(let x=left+.20;x<right-.10;x+=.54){
   const tail=front-.07;
   const rafter=z=>vertex(x,z,-.15);
   const foldDepths=(modern?.seams??[]).flatMap(({path:[[ax,az],[bx,bz]]})=>{
    if(ax===bx||x<Math.min(ax,bx)||x>Math.max(ax,bx))return [];
    return [THREE.MathUtils.mapLinear(x,ax,bx,az,bz)];
   });
   const breaks=[back,...modern.zCuts,...foldDepths,tail].filter(z=>z>=back&&z<=tail).sort((a,b)=>a-b);
   for(let i=1;i<breaks.length;i++){
    const start=breaks[i-1],end=breaks[i];
    if(end-start>.04)timberMember(rafter(start),rafter(end),.072,.106);
   }
  }
 }
 if(modern?.beak){
  for(let z=back+.23;z<front;z+=.66){
   const [left,peak,right]=modern.beakSpan(z);
   if(right-left<.15)continue;
   for(const side of [left,right]){
    timberMember([side,height(side,z)-.19,z],[peak,height(peak,z)-.19,z],.12,.16);
   }
  }
  const edgeZ=front-.025;
  const [left,peak,right]=modern.beakSpan(edgeZ);
  for(const side of [left,right])timberMember(vertex(side,edgeZ,-.16),vertex(peak,edgeZ,-.16),.105,.152);
 }
 const postTop=(x,z)=>height(x,z)-.19;
 for(const [x,z] of posts){
  const head=postTop(x,z);
  const width=exposed?.125:.102;
  roofParts.push(box('I',width,head,width,x,head/2,z,'doorFrame',canopyFrame));
  if(finish?.braces){
   const tail=z+.32;
   timberMember([x,head-.39,z],[x,postTop(x,tail)+.026,tail],.092,.095);
  }
 }
 if(finish)for(let i=1;i<posts.length;i++){
  const [ax,az]=posts[i-1],[bx,bz]=posts[i];
  const foldHeights=modern.xCuts.filter(x=>x>ax&&x<bx).map(x=>height(x,az));
  const beamY=Math.min(height(ax,az),height(bx,bz),...foldHeights)-.15;
  timberMember([ax,beamY,az],[bx,beamY,bz],.10,.14);
 }
 labels.V.position.set(1.35,height(1.35,front-.60)+.16,front-.60);
 return modern?.beak;
}
function buildRoof(){
 for(const m of roofParts){const index=meshes.indexOf(m);if(index>=0)meshes.splice(index,1);}roofParts=[];
 clearRoof(proposedRoof);canopyFrame.removeFromParent();canopyTrim.removeFromParent();clearRoof(canopyFrame);clearRoof(canopyTrim);clearRoof(porchRoof);clearRoof(roofFrame);clearRoof(roofFinish);clearRoof(upperGable);clearRoof(roofLining);clearRoof(roofInsulation);clearRoof(groups.R);clearRoof(groups.S);clearRoof(groups.T);
 const design=selectedRoofDesign(),separate=Boolean(design.porch);
 const porchOverhang=roofState.extension*.42;
 const porchEdge=design.finish?4.4:4.4+porchOverhang;
 const porchBeak=separate?buildPorchRoof(design,porchEdge):null;
 const modern=Boolean(design.roomOption);
 const roofExtra=design.roomOption?.eaves??0;
 const rx=(modern?3.31:3.42)+roofExtra,rightSpan=separate?rx:rx+roofState.rightExtension,eave=modern?3.90:4.25;
 const rise=(H*roofState.peakFactor-4.25)*(modern?.72*(design.roomOption.rise??1):1),peak=eave+rise;
 const zStart=layout.roomStart-(modern?.22:.18)-roofExtra,zEnd=separate?frontZ+(modern?.24:.16)+roofExtra:layout.roomEnd+roomLength*roofState.extension;
 const cutaway=document.getElementById('roof-cutaway').checked;
 const tileEnd=cutaway?zEnd-1.8:zEnd;
 const showProjection=!separate&&!cutaway&&document.getElementById('upper-projection').checked;
 const spanAt=x=>x<0?rx:rightSpan;
 const xAtTheta=theta=>(theta<0?rx:rightSpan)*theta/(Math.PI/2);
 const hipRun=(zEnd-zStart)*.36;
 const crossHeight=x=>eave+rise*(1-Math.abs(x/spanAt(x)));
 const hipEndHeight=z=>eave+rise*Math.max(0,Math.min(z-zStart,zEnd-z)/hipRun);
 const roofProfiles={
  gable:crossHeight,
  hip:(x,z)=>Math.min(crossHeight(x),hipEndHeight(z)),
  shed:x=>THREE.MathUtils.mapLinear(x,-rx,rightSpan,peak,eave)
 };
 const roomGeometry=modern?makeRoomRoof(design.room,{left:-rx,right:rightSpan,back:zStart,front:zEnd,eave,rise}):null;
 const roofY=roomGeometry?.height??roofProfiles[design.room];
 const roofPoint=(x,z,lift=0)=>new THREE.Vector3(x,roofY(x,z)+lift,z);
 const point=(theta,z,lift=0)=>roofPoint(xAtTheta(theta),z,lift);
 // The outline bends in plan; the two roof planes keep their original pitch.
 const frontEdgeZ=x=>{
  if(!showProjection)return tileEnd;
  const distance=Math.abs(x/spanAt(x));
  const curve=x<0?2.15:1.50;
  return zEnd+roofState.upperProjection*(1-.24*distance-.76*distance**curve);
 };
 const hipBreaks=design.room==='hip'?[zStart+hipRun,zEnd-hipRun]:[];
 const zBreaks=end=>[...new Set([zStart,end,...Array.from({length:Math.ceil((end-zStart)/.14)+1},(_,i)=>Math.min(end,zStart+i*.14)),...hipBreaks].filter(z=>z>=zStart&&z<=end))].sort((a,b)=>a-b);
 function pushQuad(data,a,b,c,d){for(const v of [a,b,d,b,c,d])data.push(v.x,v.y,v.z);}
 if(modern)drawRoomSurfaces(roomGeometry,{tileEnd,zEnd,cutaway});
 function layerPoint(theta,z,offset){const x=xAtTheta(theta);return new THREE.Vector3(x,roofLayerY(x,z,offset),z);}
 function roofLayerY(x,z,offset){
  if(modern)return roofY(x,z)-offset;
  let run=spanAt(x);
  if(design.room==='shed')run=rx+rightSpan;
  if(design.room==='hip'&&hipEndHeight(z)<crossHeight(x))run=hipRun;
  return roofY(x,z)-offset*Math.sqrt(1+(rise/run)**2);
 }
 if(!modern){
 const vertices=[],colors=[],rows=38;
 const tileSpacing=(zEnd-zStart)/Math.ceil((zEnd-zStart)/.34);
 const cols=Math.ceil((frontEdgeZ(0)-zStart)/tileSpacing-1e-8);
 function tri(a,b,c,color){for(const v of [a,b,c]){vertices.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);}}
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const t0=-Math.PI/2+row*Math.PI/rows+.002,t1=-Math.PI/2+(row+1)*Math.PI/rows-.002;
  const z0=zStart+col*tileSpacing+.008,z1=zStart+(col+1)*tileSpacing-.008;
  const tileLimit=Math.min(z1,Math.max(frontEdgeZ(xAtTheta(t0)),frontEdgeZ(xAtTheta(t1))));
  if(z0>=tileLimit)continue;
  const color=new THREE.Color().setHSL(.045+((row*13+col*7)%9)*.0015,.55,.34+((row*17+col*11)%11)*.008);
  function tilePoint(i,j){
   const u=i/3,x=xAtTheta(t0+(t1-t0)*u);
   const z=Math.min(z0+(tileLimit-z0)*j/4,frontEdgeZ(x));
   const profile=THREE.MathUtils.clamp((z-z0)/(z1-z0),0,1);
   return roofPoint(x,z,.04+.035*Math.sin(Math.PI*profile)+.012*u**5);
  }
  for(let u=0;u<3;u++)for(let v=0;v<4;v++){
   const a=tilePoint(u,v),b=tilePoint(u+1,v),c=tilePoint(u+1,v+1),d=tilePoint(u,v+1);
   tri(a,b,d,color);tri(b,c,d,color);
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const tiles=new THREE.Mesh(geometry,roofMaterial.clone());tiles.castShadow=true;tiles.receiveShadow=true;tiles.userData={key:'H',base:new THREE.Color('#ffffff')};proposedRoof.add(tiles);meshes.push(tiles);roofParts.push(tiles);
 // Terracotta caps follow the ridge and the diagonal edges on the hip roof.
 const ridgeData=[];
 function ridgeQuad(a,b,c,d){for(const v of [a,b,d,b,c,d])ridgeData.push(v.x,v.y,v.z);}
 if(design.room==='gable')for(const side of [-1,1]){
  ridgeQuad(new THREE.Vector3(0,peak+.12,zStart),new THREE.Vector3(side*.13,peak+.025,zStart),new THREE.Vector3(side*.13,peak+.025,frontEdgeZ(side*.13)),new THREE.Vector3(0,peak+.12,frontEdgeZ(0)));
 }
 if(design.room==='hip'){
  function capEdge(ax,az,bx,bz){
   const across=new THREE.Vector2(bz-az,ax-bx).setLength(.105);
   for(const side of [-1,1]){
    const edge=(x,z)=>roofPoint(THREE.MathUtils.clamp(x+side*across.x,-rx,rightSpan),
     THREE.MathUtils.clamp(z+side*across.y,zStart,tileEnd),.06);
    ridgeQuad(roofPoint(ax,az,.11),edge(ax,az),edge(bx,bz),roofPoint(bx,bz,.11));
   }
  }
  const [rearHip,frontHip]=hipBreaks;
  const capEnd=Math.min(frontHip,tileEnd);
  if(capEnd>rearHip)capEdge(0,rearHip,0,capEnd);
  for(const x of [-rx,rightSpan]){
   capEdge(x,zStart,0,rearHip);
   if(tileEnd>frontHip)capEdge(0,frontHip,x*(tileEnd-frontHip)/hipRun,tileEnd);
  }
 }
 if(ridgeData.length){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(ridgeData,3));geometry.computeVertexNormals();
  const ridgeCap=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#9b5031',roughness:.92,side:THREE.DoubleSide}));
  ridgeCap.userData={key:'H',base:ridgeCap.material.color.clone()};ridgeCap.castShadow=true;
  proposedRoof.add(ridgeCap);meshes.push(ridgeCap);roofParts.push(ridgeCap);
 }
 // Continuous deck follows the roof outline.
 const undersidePoints=[];
 const thetaCuts=Array.from({length:115},(_,i)=>-Math.PI/2+i*Math.PI/114);
 const deckZ=zBreaks(tileEnd);

 for(let i=0;i<thetaCuts.length-1;i++)for(let j=0;j<deckZ.length-1;j++){
  const a=thetaCuts[i],b=thetaCuts[i+1],u=deckZ[j],v=deckZ[j+1];
  pushQuad(undersidePoints,point(a,u,-.025),point(b,u,-.025),point(b,v,-.025),point(a,v,-.025));
 }
 if(showProjection)for(let i=0;i<thetaCuts.length-1;i++){
  const a=thetaCuts[i],b=thetaCuts[i+1];
  pushQuad(undersidePoints,point(a,zEnd,-.025),point(b,zEnd,-.025),point(b,frontEdgeZ(xAtTheta(b)),-.025),point(a,frontEdgeZ(xAtTheta(a)),-.025));
 }
 const deckGeometry=new THREE.BufferGeometry();deckGeometry.setAttribute('position',new THREE.Float32BufferAttribute(undersidePoints,3));deckGeometry.computeVertexNormals();
 const deck=new THREE.Mesh(deckGeometry,new THREE.MeshStandardMaterial({color:'#7d5040',roughness:1,side:THREE.DoubleSide}));proposedRoof.add(deck);
 function layerShell(key,parent,outerOffset,innerOffset,end,color){
  const data=[];
  const triangle=(a,b,c)=>data.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  const quad=(a,b,c,d)=>{triangle(a,b,d);triangle(b,c,d);};
  const cuts=Array.from({length:81},(_,i)=>-Math.PI/2+i*Math.PI/80);
  const zCuts=zBreaks(end);
  for(let i=0;i<cuts.length-1;i++){
   const a=cuts[i],b=cuts[i+1];
   for(let j=0;j<zCuts.length-1;j++){
    const u=zCuts[j],v=zCuts[j+1];
    for(const off of [outerOffset,innerOffset])quad(layerPoint(a,u,off),layerPoint(b,u,off),layerPoint(b,v,off),layerPoint(a,v,off));
   }
   for(const z of [zStart,end])quad(layerPoint(a,z,outerOffset),layerPoint(b,z,outerOffset),layerPoint(b,z,innerOffset),layerPoint(a,z,innerOffset));
  }
  for(const theta of [-Math.PI/2,Math.PI/2])for(let j=0;j<zCuts.length-1;j++){const u=zCuts[j],v=zCuts[j+1];quad(layerPoint(theta,u,outerOffset),layerPoint(theta,v,outerOffset),layerPoint(theta,v,innerOffset),layerPoint(theta,u,innerOffset));}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide}));mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={key,base:mesh.material.color.clone()};parent.add(mesh);meshes.push(mesh);roofParts.push(mesh);
 }
 layerShell('Q',roofInsulation,.055,.195,cutaway?zEnd-.85:zEnd,'#d4b459');
 layerShell('P',roofLining,.215,.230,zEnd,'#edece4');
 // Visible board joints on the lining underside make its panel construction readable.
 for(let z=zStart+1.2;z<zEnd;z+=1.2){const points=[];for(let t=0;t<=60;t++)points.push(layerPoint(-Math.PI/2+t*Math.PI/60,z,.232));const joint=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xb5b6ad,transparent:true,opacity:.5}));roofLining.add(joint);}
 function tube(points,radius=.045){const curve=new THREE.CurvePath();for(let i=0;i<points.length-1;i++)curve.add(new THREE.LineCurve3(points[i],points[i+1]));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,points.length>2?48:1,radius,6,false),frameMaterial);m.userData={key:'I',base:frameMaterial.color.clone()};roofFrame.add(m);meshes.push(m);roofParts.push(m);return m;}
 const ribCount=Math.ceil((zEnd-zStart)/1.5);
 for(let i=0;i<=ribCount;i++){
  const z=zStart+(zEnd-zStart)*i/ribCount;
  tube(Array.from({length:81},(_,j)=>point(-Math.PI/2+j*Math.PI/80,z,-.11)),.05);
 }
 for(const theta of [-Math.PI/2,-.8,0,.8,Math.PI/2]){
  tube(zBreaks(zEnd).map(z=>point(theta,z,-.13)),.04);
 }
 // Dashed new posts are support-location studies, not a claim of cantilever capacity.
 const postZ=Math.min(zEnd-.25,4.15);
 if(!separate)for(const x of [-3.12,3.12]){const pts=[new THREE.Vector3(x,.05,postZ),new THREE.Vector3(x,eave,postZ)];const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:0x657a80,dashSize:.16,gapSize:.10}));line.computeLineDistances();roofFrame.add(line);}
 // Finishing concept: angular fascia at each end, side gutters and two front downpipes.
 function finishTube(points,radius=.06){const curve=new THREE.CurvePath();for(let i=0;i<points.length-1;i++)curve.add(new THREE.LineCurve3(points[i],points[i+1]));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,points.length>2?64:1,radius,8,false),frameMaterial);m.userData={key:'M',base:frameMaterial.color.clone()};roofFinish.add(m);meshes.push(m);roofParts.push(m);}
 const squaredEnds=showProjection?[zStart]:[zStart,zEnd];
 for(const z of squaredEnds){const edgeZ=z===zStart?z-.015:z+.015;const curve=[];for(let j=0;j<=60;j++)curve.push(point(-Math.PI/2+j*Math.PI/60,edgeZ,.025));finishTube(curve,.065);}
 for(const side of [-1,1]){
  const sideX=side<0?-rx:rightSpan,gx=sideX+side*.055,gy=roofY(sideX,zStart)-.08;
  // Open-top half-cylinder gutter, aligned along the roof length.
  const gutterGeometry=new THREE.CylinderGeometry(.10,.10,zEnd-zStart,14,1,true,0,Math.PI);
  gutterGeometry.rotateZ(Math.PI/2);gutterGeometry.rotateY(Math.PI/2);
  const gutter=new THREE.Mesh(gutterGeometry,frameMaterial);
  gutter.position.set(gx,gy,(zStart+zEnd)/2);roofFinish.add(gutter);
  const pipeZ=Math.min(zEnd-.3,4.15);finishTube([new THREE.Vector3(gx,gy-.02,pipeZ),new THREE.Vector3(gx,.16,pipeZ)],.045);
 }
 // Front and rear are open gable ends at the overhang, with raking fascia following the two pitches.
 for(const end of squaredEnds)for(const side of [-1,1]){
  const z=end===zStart?end-.025:end+.025;
  const sideX=side<0?-rx:rightSpan,a=roofPoint(sideX,z,-.09),b=roofPoint(0,z,-.09),delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
  const fascia=box('M',delta.length(),.20,.13,mid.x,mid.y,mid.z,'windowFrame',roofFinish);fascia.rotation.z=Math.atan2(delta.y,delta.x);roofParts.push(fascia);
 }
 if(showProjection){
  buildUpperFascia({rx,rightSpan,zEnd,frontEdgeZ,roofPoint,pushQuad});
 }
 }
 // Enclosure meets the INNER roof lining, closing the previous open upper wall gaps.
 const innerRoofY=(x,z)=>roofLayerY(x,z,.230);
 function wallMesh(data,parent,key){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,materials.newWall.clone());mesh.material.side=THREE.DoubleSide;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={key,base:mesh.material.color.clone()};parent.add(mesh);meshes.push(mesh);roofParts.push(mesh);return mesh;}
 function endClosure(z,bottom,parent,key){const data=[];for(let i=0;i<90;i++){const x0=-3.045+i*6.09/90,x1=-3.045+(i+1)*6.09/90,y0=Math.max(bottom,innerRoofY(x0,z)),y1=Math.max(bottom,innerRoofY(x1,z));for(const zz of [z-.0625,z+.0625])pushQuad(data,new THREE.Vector3(x0,bottom,zz),new THREE.Vector3(x1,bottom,zz),new THREE.Vector3(x1,y1,zz),new THREE.Vector3(x0,y0,zz));}wallMesh(data,parent,key);}
 endClosure(frontZ,3.02,upperGable,'G');
 endClosure(-4.4,4.075,groups.S,'S');
 function enclosureBox(key,w,h,d,x,y,z,kind='newWall',parent=groups[key]){const mesh=box(key,w,h,d,x,y,z,kind,parent);roofParts.push(mesh);return mesh;}
 // Side closures meet the rear and front arch infills with matching board finish.
 for(const [x,bottom]of [[2.98,3.02],[-3,4.075]]){const data=[];const cuts=Array.from({length:51},(_,i)=>-4.4+i*5.6/50);for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1];for(const xx of [x-.0625,x+.0625])pushQuad(data,new THREE.Vector3(xx,bottom,a),new THREE.Vector3(xx,bottom,b),new THREE.Vector3(xx,Math.max(bottom,innerRoofY(x,b)),b),new THREE.Vector3(xx,Math.max(bottom,innerRoofY(x,a)),a));}wallMesh(data,groups.S,'S');}
 // Room ceiling runs below the slab and beam, preserving the roof void above.
 const ceilingBottom=2.69,ceilingTop=2.715;
 enclosureBox('R',5.83,ceilingTop-ceilingBottom,5.49,0,(ceilingBottom+ceilingTop)/2,-1.62,'slab');
 const ceilingInsulation=enclosureBox('R',5.77,.10,5.08,0,2.765,-1.825,'slab');ceilingInsulation.material.color.set('#d4b459');ceilingInsulation.userData.base.copy(ceilingInsulation.material.color);
 // Board joints are subtle; no visible structure breaks through the new ceiling finish.
 for(let x=-2.0;x<2.8;x+=1.2){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,ceilingBottom-.002,-4.35),new THREE.Vector3(x,ceilingBottom-.002,1.1)]),new THREE.LineBasicMaterial({color:0xc9cbc3}));groups.R.add(line);}
 // Thin inner linings cover the existing wall faces while retaining the entry opening.
 for(const [a,b]of [[-4.35,-4.04],[-3.04,1.1]])enclosureBox('R',.018,ceilingBottom,b-a,-2.875,ceilingBottom/2,(a+b)/2);
 enclosureBox('R',.018,ceilingBottom-2.22,1.0,-2.875,(ceilingBottom+2.22)/2,-3.54);
 enclosureBox('R',5.80,ceilingBottom,.018,0,ceilingBottom/2,-4.275);
 // Column finish casing and a continuous beam fascia use the same room finish.
 for(const x of [-2.85,2.85]){enclosureBox('R',.365,2.69,.018,x,1.345,.805);}
 enclosureBox('R',5.97,.40,.018,0,2.88,.805);
 upperGable.visible=groups.G.visible&&document.getElementById('upper-closure').checked;
 groups.S.visible=groups.G.visible&&document.getElementById('upper-closure').checked;
 groups.R.visible=document.getElementById('room-ceiling').checked;
 const contextLevel=3.23;
 const contextSlab=enclosureBox('T',1.20,.18,6.95,-4.12,contextLevel-.09,-.925,'slab');
 contextSlab.material.color.set('#759da9');
 contextSlab.userData.base.copy(contextSlab.material.color);
 for(const z of [-4.3,-2,0,2.45]){
  enclosureBox('T',.035,.85,.035,-4.68,contextLevel+.425,z,'metal');
 }
 for(const height of [.35,.60,.85]){
  enclosureBox('T',.035,.035,6.75,-4.68,contextLevel+height,-.925,'metal');
 }
 updateSchematicRoof();
 document.getElementById('upper-projection').disabled=separate;
 document.getElementById('roof-variant-description').textContent=design.description;
 document.getElementById('extension-label').textContent=modern?'Canopy edge':separate?'Porch overhang':'Forward extension';
 document.getElementById('extension-control').hidden=modern;
 document.getElementById('extension').hidden=modern;
 document.getElementById('extension').disabled=modern;
 const beaked=Boolean(porchBeak);
 document.getElementById('extension-value').textContent=beaked?'Boundary eaves with a projecting gable peak':modern?'At the upper terrace boundary':separate?'Approx. '+Math.round(porchOverhang*100)+' cm':Math.round(roofState.extension*100)+'% of room length';
 document.getElementById('height-value').textContent=(peak/H).toFixed(2)+'x existing wall height';
 document.getElementById('projection-note').textContent=beaked?'The gable peak projects forward. The outer eaves remain on the terrace boundary.':modern?'The front edge follows the upper terrace boundary. Heights and post positions are illustrative.':separate?'Room and porch roof heights are approximate. Post positions are illustrative.':(showProjection?frontEdgeZ(0):zEnd)>4.4?'The roof extends past the front roof edge. Check the extension and supports on site.':'The extension ends within the drawn terrace footprint.';
 labels.M.position.copy(showProjection?roofPoint(.8,frontEdgeZ(.8)+.15,-.07):roofPoint(.75,zEnd+.08,.06));
 const labelX=design.room==='shed'?-1.9:.25,labelZ=separate?-.9:1.7;
 labels.H.position.copy(roofPoint(labelX,labelZ,.30));
 labels.I.position.set(separate?4.10:3.12,2.4,separate?4.12:Math.min(zEnd-.25,4.15));
 applyRoofStyle();
}
function activeRoofStudy(){return roofState.earlier?'both':roofState.study;}
function updateStudyVisibility(){
 const study=activeRoofStudy();
 roomBody.visible=study!=='front';
 document.getElementById('model-state').textContent=!roomAddition.visible?'Existing home':
  study==='room'?'With proposed room addition':study==='front'?'With proposed front canopy':'With room and front canopy';
}
function applyRoofStyle(){
 const transparent=document.getElementById('transparent-roof').checked;
 for(const roof of [proposedRoof,porchRoof])for(const object of roof.children){
  if(!object.isMesh)continue;
  object.material.transparent=transparent;object.material.opacity=transparent?.22:1;object.material.depthWrite=!transparent;
 }
 const roofVisible=document.getElementById('roof').checked;
 const showFrame=document.getElementById('frame').checked;
 proposedRoof.visible=roofVisible;
 porchRoof.visible=roofVisible&&Boolean(selectedRoofDesign().porch)&&activeRoofStudy()!=='room';
 roofFrame.visible=roofVisible&&showFrame;
 canopyFrame.visible=showFrame;
 roofFinish.visible=roofVisible;
 roofLining.visible=roofVisible&&document.getElementById('roof-lining').checked;
 roofInsulation.visible=roofVisible&&document.getElementById('roof-insulation').checked;
 updateStudyVisibility();
 updateLeftAwningVisibility();
}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.08}));ground.rotation.x=-Math.PI/2;ground.position.y=-.245;ground.receiveShadow=true;scene.add(ground);
// Street elevations use photo proportions and share the model's front axis.
const houseContext=new THREE.Group();
scene.add(houseContext);
const houseMaterials=Object.fromEntries(Object.entries({
 plaster:'#d4c9ae',peach:'#cb9058',cream:'#e7e0cd',gate:'#dddccd',
 gateInset:'#9a9a87',glazing:'#394b50',steel:'#8e9795',door:'#5f4435',
 canopy:'#b2a089',pavement:'#b3a48e'
}).map(([name,color])=>[name,new THREE.MeshStandardMaterial({color,roughness:.90})]));
function houseBox(kind,w,h,d,x,y,z,parent=houseContext){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),houseMaterials[kind]);
 mesh.position.set(x,y,z);
 mesh.castShadow=kind!=='pavement';mesh.receiveShadow=true;
 parent.add(mesh);
 return mesh;
}
const grade=-3.34,porchZ=4.43,gateZ=5.34;
const leftEdge=-7.75,leftBayRight=-3.0,rightEdge=4.38;
houseBox('pavement',65,.18,55,-1.6,grade-.10,3);
houseBox('plaster',8.15,3.10,6.60,-3.675,grade+1.57,-1.18);
houseBox('plaster',3.98,3.10,4.10,2.39,grade+1.57,-2.25);
houseBox('cream',rightEdge-leftEdge,.18,2.49,(leftEdge+rightEdge)/2,grade+.07,3.28);
// Recessed front wall openings are represented by frames and inset panels.
for(const [kind,x,w,h,y,z] of [['glazing',-5.42,1.70,1.12,-1.94,2.13],['door',-1.47,1.04,2.10,-2.19,2.13],['glazing',2.91,2.12,1.46,-1.87,-.20]]){
 houseBox('door',w+.09,h+.09,.08,x,y,z+.02);
 houseBox(kind,w,h,.085,x,y,z+.07);
 if(kind==='glazing'){
  for(let dy=-h*.36;dy<h*.46;dy+=.16)houseBox('cream',w,.019,.028,x,y+dy,z+.124);
  houseBox('cream',.024,h,.028,x,y,z+.124);
 }
}
// The peach street fascia sits over a cream beam and square porch columns.
houseBox('plaster',7.55,.20,2.56,.605,-.20,3.29);
houseBox('peach',7.55,.83,.10,.605,.275,porchZ+.12);
houseBox('cream',7.62,.12,.35,.605,-.22,porchZ);
houseBox('cream',7.56,.23,.28,.605,-.39,porchZ);
for(const x of [-3.03,.40,4.21])houseBox('cream',.32,2.91,.35,x,grade+1.49,porchZ-.08);

// Existing left upper bay and flat roof are independent of the terrace proposal.
const leftBayWidth=leftBayRight-leftEdge,leftBayCenter=(leftEdge+leftBayRight)/2;
const highRoof={right:-2.08,front:1.345,returnBack:-.85,rear:-4.48,top:3.52};
// The opening follows the marked gap beside the slab that carries the pendant.
const oldRoofOpening={left:-2.68,right:layout.slabX-layout.slabWidth/2,front:.76};
const highRoofWidth=highRoof.right-leftEdge,highRoofCenter=(leftEdge+highRoof.right)/2;
houseBox('cream',leftBayWidth,.20,7.77,leftBayCenter,-.10,-.29);
houseBox('plaster',leftBayWidth-.17,3.0,4.45,leftBayCenter,1.50,-2.12);
houseBox('cream',leftBayWidth,.35,.26,leftBayCenter,.08,3.56);
houseBox('cream',leftBayWidth,.20,highRoof.front-highRoof.rear,leftBayCenter,highRoof.top-.10,(highRoof.front+highRoof.rear)/2);
// The high roof projects past the peach jamb where it meets the lower front beam.
const fasciaDepth=.75,fasciaThickness=.39,fasciaY=highRoof.top-fasciaDepth/2;
for(const [edge,back,front] of [
 [oldRoofOpening.left,highRoof.returnBack,oldRoofOpening.front],
 [highRoof.right,oldRoofOpening.front,highRoof.front]
]){
 houseBox('cream',edge-leftBayRight,.20,front-back,(edge+leftBayRight)/2,highRoof.top-.10,(front+back)/2);
}
houseBox('peach',highRoofWidth,fasciaDepth,fasciaThickness,highRoofCenter,fasciaY,highRoof.front-fasciaThickness/2);
const frontFasciaBack=highRoof.front-fasciaThickness;
houseBox('peach',.17,fasciaDepth,frontFasciaBack-oldRoofOpening.front,highRoof.right-.085,fasciaY,(frontFasciaBack+oldRoofOpening.front)/2);
houseBox('peach',.17,fasciaDepth,oldRoofOpening.front-highRoof.returnBack,oldRoofOpening.left-.085,fasciaY,(oldRoofOpening.front+highRoof.returnBack)/2);
houseBox('peach',highRoof.right-oldRoofOpening.left,.20,.08,(highRoof.right+oldRoofOpening.left)/2,highRoof.top-.10,oldRoofOpening.front+.04);
for(const x of [leftEdge+.16,leftBayRight-.20])houseBox('peach',.34,2.91,.44,x,1.46,1.12);
houseBox('door',2.62,1.55,.13,leftBayCenter,1.24,.17);
for(const x of [leftBayCenter-.63,leftBayCenter+.63])houseBox('glazing',1.20,1.40,.06,x,1.24,.26);
houseBox('steel',.047,1.47,.08,leftBayCenter,1.24,.30);
for(const x of [leftEdge+.14,leftBayCenter,leftBayRight-.14])houseBox('steel',.036,.42,.036,x,.46,3.52);
for(const y of [.36,.62])houseBox('steel',leftBayWidth-.23,.031,.035,leftBayCenter,y,3.52);
const guardHeight=.61,guardFront=highRoof.front-.075,guardBack=highRoof.returnBack+.07;
const guardLeft=leftEdge+.13,guardRight=highRoof.right-.13;
const guardStepX=oldRoofOpening.left-.095,guardStepZ=oldRoofOpening.front+.095;
const guardPath=[
 [guardLeft,guardBack],[guardLeft,guardFront],[leftBayCenter,guardFront],
 [leftBayRight-.14,guardFront],[guardRight,guardFront],[guardRight,guardStepZ],
 [guardStepX,guardStepZ],[guardStepX,guardBack]
];
for(const [x,z] of guardPath){
 houseBox('steel',.037,guardHeight,.037,x,highRoof.top+guardHeight/2,z);
}
for(const y of [.13,.28,.44,guardHeight]){
 for(let i=1;i<guardPath.length;i++){
  const [x0,z0]=guardPath[i-1],[x1,z1]=guardPath[i];
  houseBox('steel',Math.abs(x1-x0)+.034,.035,Math.abs(z1-z0)+.034,(x0+x1)/2,highRoof.top+y,(z0+z1)/2);
 }
}

const leftAwning=new THREE.Group();
leftAwning.name='Existing left awning';
houseContext.add(leftAwning);
const porchAwning=houseBox('canopy',4.82,.09,1.88,leftBayCenter,-.39,3.35,leftAwning);
porchAwning.rotation.x=.10;
for(const x of [-7.70,-6.10,-4.54,-3.06])houseBox('steel',.038,.05,1.88,x,-.45,3.35,leftAwning).rotation.x=.10;
houseBox('steel',.047,2.90,.047,-7.71,-1.86,4.19,leftAwning);
for(const x of [-2.97,-2,-.7,.6,1.8,3.0,4.22])houseBox('steel',.033,.32,.033,x,.85,porchZ);
houseBox('steel',7.23,.044,.044,.625,1.02,porchZ);

// The grilled window is set into the rear terrace elevation in the older photos.
houseBox('door',1.51,.99,.066,.86,1.53,-4.25);
houseBox('glazing',1.41,.89,.047,.86,1.53,-4.205);
for(let y=1.16;y<1.98;y+=.125)houseBox('cream',1.41,.021,.038,.86,y,-4.169);
for(const x of [.49,.86,1.23])houseBox('cream',.02,.89,.034,x,1.53,-4.168);

// White vehicle gate and low cream street wall with peach diamond insets.
for(const x of [-7.70,-5.07,-2.46,.15,4.31])houseBox('cream',.23,1.18,.28,x,grade+.59,gateZ);
for(const x of [-6.385,-3.765,-1.155]){
 houseBox('plaster',2.46,.67,.20,x,grade+.34,gateZ);
 houseBox('peach',2.46,.05,.035,x,grade+.62,gateZ+.114);
 houseBox('peach',.36,.36,.032,x,grade+.32,gateZ+.114).rotation.z=Math.PI/4;
 for(let i=-8;i<=8;i++)houseBox('gate',.021,.35,.045,x+i*.133,grade+.82,gateZ);
 houseBox('gate',2.43,.046,.062,x,grade+.98,gateZ);
}
for(const x of [1.23,3.24]){
 houseBox('gateInset',1.98,1.36,.07,x,grade+.75,gateZ);
 for(let i=-11;i<=11;i++)houseBox('gate',.045,1.27,.04,x+i*.083,grade+.75,gateZ+.043);
 for(const y of [grade+.10,grade+1.40])houseBox('gate',1.98,.085,.12,x,y,gateZ+.035);
 for(const dx of [-.95,.95])houseBox('gate',.08,1.34,.11,x+dx,grade+.75,gateZ+.035);
}
const contextToggle=document.getElementById('house-context');
const modeButtons=[...document.querySelectorAll('[data-model-mode]')];
function updateLeftAwningVisibility(){
 leftAwning.visible=!(roomAddition.visible&&porchRoof.visible&&selectedRoofDesign().fullWidth);
}
function setAdditionVisible(visible){
 roomAddition.visible=visible;
 updateStudyVisibility();
 updateLeftAwningVisibility();
 for(const button of modeButtons)button.setAttribute('aria-pressed',String((button.dataset.modelMode==='addition')===visible));
}
for(const button of modeButtons)button.onclick=()=>setAdditionVisible(button.dataset.modelMode==='addition');
function updateSchematicRoof(){
 groups.T.visible=!houseContext.visible&&document.getElementById('roof-context').checked;
 groups.J.visible=!houseContext.visible&&document.getElementById('cement-parapets').checked;
}
function showHouseContext(visible){
 houseContext.visible=visible;ground.visible=!visible;contextToggle.checked=visible;
 updateSchematicRoof();
}
contextToggle.onchange=()=>showHouseContext(contextToggle.checked);
showHouseContext(contextToggle.checked);
const labelPositions={A:[1.6,3.35,.92],B:[-3.0,3.4,-.9],C:[-2.6,.1,-3.55],D:[layout.slabX,3.23,pendantZ],E:[4.2,1.05,2.5],F:[.2,.1,3.1],G:[2.98,3.3,-2.4],H:[1.1,6.4,1.7],V:[1.35,3.8,4.0],J:[-3.16,4.3,-1.6],K:[0,1.65,1.55],L:[1.8,1.75,1.55],M:[3.5,4.2,3.8],P:[.5,5.85,5.25],Q:[.5,6.05,4.35],T:[-4.05,3.5,.15],R:[.5,2.68,-.4],S:[2.99,4.1,-1.9],I:[3.12,2.5,4.15]};
const labels={};for(const [key,pos] of Object.entries(labelPositions)){const el=document.createElement('span');el.className='model-label';el.textContent=key;el.setAttribute('aria-hidden','true');viewport.appendChild(el);labels[key]={el,position:new THREE.Vector3(...pos)};const button=document.createElement('button');button.innerHTML=`<span class="part-code">${key}</span>${definitions[key][0]}`;button.setAttribute('aria-pressed','false');button.onclick=()=>select(key);document.getElementById('parts').appendChild(button);button.dataset.key=key;}
function select(key){selected=key;for(const m of meshes){m.material.emissive.set(m.userData.key===key?'#164548':'#000000');m.material.emissiveIntensity=.19;}for(const b of document.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',String(b.dataset.key===key));for(const [k,l]of Object.entries(labels))l.el.classList.toggle('selected',key===k);document.getElementById('detail').replaceChildren();const title=document.createElement('strong'),p=document.createElement('p');title.textContent=`${key}   ${definitions[key][0]}`;p.textContent=definitions[key][1];document.getElementById('detail').append(title,p);}
const raycaster=new THREE.Raycaster();let down;
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hits=raycaster.intersectObjects(meshes,false).filter(h=>{let p=h.object;while(p){if(!p.visible)return false;p=p.parent;}return true});if(hits[0])select(hits[0].object.userData.key);});
document.getElementById('slabs').onchange=e=>{overhead.visible=e.target.checked;rails.visible=e.target.checked&&false;};document.getElementById('walls').onchange=e=>{groups.G.visible=e.target.checked;groups.K.visible=e.target.checked;groups.L.visible=e.target.checked;upperGable.visible=e.target.checked&&document.getElementById('upper-closure').checked;groups.S.visible=e.target.checked&&document.getElementById('upper-closure').checked;};
document.getElementById('door-open').onchange=e=>setDoorOpen(e.target.checked);document.getElementById('roof').onchange=e=>{proposedRoof.visible=e.target.checked;applyRoofStyle();};
document.getElementById('roof-context').onchange=updateSchematicRoof;
let labelsBeforeClean=true;document.getElementById('clean-view').onchange=e=>{if(e.target.checked){labelsBeforeClean=document.getElementById('labels').checked;document.getElementById('labels').checked=false;}else document.getElementById('labels').checked=labelsBeforeClean;document.querySelector('.orientation').hidden=currentView!=='top'||e.target.checked;};
document.getElementById('wall-sample').onchange=e=>wallSample.visible=e.target.checked;
document.getElementById('cement-parapets').onchange=updateSchematicRoof;
document.getElementById('room-ceiling').onchange=e=>groups.R.visible=e.target.checked;document.getElementById('upper-closure').onchange=e=>{groups.S.visible=e.target.checked&&groups.G.visible;upperGable.visible=e.target.checked&&groups.G.visible;};
document.getElementById('roof-lining').onchange=applyRoofStyle;document.getElementById('roof-insulation').onchange=applyRoofStyle;document.getElementById('roof-cutaway').onchange=buildRoof;
document.getElementById('upper-projection').onchange=buildRoof;
document.getElementById('transparent-roof').onchange=applyRoofStyle;document.getElementById('frame').onchange=applyRoofStyle;
document.getElementById('extension').oninput=e=>{roofState.extension=Number(e.target.value)/100;buildRoof();};document.getElementById('roof-height').oninput=e=>{roofState.peakFactor=Number(e.target.value);buildRoof();};
document.getElementById('sketch').onchange=e=>{for(const m of meshes)m.material.color.copy(e.target.checked&&!['G','H'].includes(m.userData.key)?new THREE.Color('#f5f6f4'):m.userData.base);for(const line of edges)line.material.opacity=e.target.checked?.78:.36;terraceSurface.visible=!e.target.checked;sun.castShadow=currentView!=='top'&&!e.target.checked;};
const views={street:{p:[-5.5,-.65,25],t:[-1.55,1.25,2.5]},terrace:{p:[-2.28,1.65,-4.12],t:[-1.63,1.94,.85],fov:46},roofOpening:{p:[-8.5,14,.35],t:[-1.9,2.2,-.12]},roofCompare:{p:[10.7,9.7,17.7],t:[-1.65,.35,1.0]},roofPlan:{p:[-1.6,23,.801],t:[-1.6,0,.8]},layers:{p:[10,9,17],t:[0,3,.9]},entrance:{p:[6.5,4.6,11],t:[0,1.7,.8]},perspective:{p:[12,11,19],t:[0,2.5,1.7]},fascia:{p:[7.7,1,18.3],t:[-1.6,3.45,3.55],fov:42},top:{p:[.05,22,2.301],t:[.05,0,2.3]},walls:{p:[10,7,10],t:[-.4,1.7,-1.6]},front:{p:[-1.685,1.3,21],t:[-1.685,1.3,0]},inside:{p:[-.2,1.65,-2.9],t:[.4,1.65,frontZ]}};
function resize(){const {width,height}=viewport.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height);perspectiveCamera.aspect=width/height;
 const baseFov=views[currentView]?.fov??40;
 const fit=Math.max(1,1.32/perspectiveCamera.aspect);
 perspectiveCamera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*fit));
 perspectiveCamera.updateProjectionMatrix();const halfHeight=Math.max(8.1,5.3*height/width);planCamera.left=-halfHeight*width/height;planCamera.right=halfHeight*width/height;planCamera.top=halfHeight;planCamera.bottom=-halfHeight;planCamera.updateProjectionMatrix();}
function setView(name){
 currentView=name;
 if(['street','terrace','roofOpening','roofCompare','roofPlan'].includes(name))showHouseContext(true);
 if(name==='top'||name==='walls')showHouseContext(false);
 if(['walls','terrace','roofOpening'].includes(name))setAdditionVisible(false);
 if(['layers','entrance','fascia','inside'].includes(name))setAdditionVisible(true);
 document.querySelector('.orientation').hidden=name!=='top'||document.getElementById('clean-view').checked;
 const isPlan=name==='top'||name==='roofPlan';
 controls.maxPolarAngle=isPlan?0:['fascia','street','terrace'].includes(name)?Math.PI*.65:Math.PI*.49;
 if(name==='entrance'){groups.G.visible=true;groups.K.visible=true;groups.L.visible=true;upperGable.visible=document.getElementById('upper-closure').checked;groups.S.visible=document.getElementById('upper-closure').checked;document.getElementById('walls').checked=true;}
 doorHead.visible=name!=='top';
 camera=isPlan?planCamera:perspectiveCamera;
 controls.object=camera;controls.enableRotate=!isPlan;
 const view=views[name];
 perspectiveCamera.fov=view.fov??40;
 camera.position.set(...view.p);controls.target.set(...view.t);camera.lookAt(controls.target);controls.update();
 sun.castShadow=!isPlan&&!document.getElementById('sketch').checked;
 for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===name));
 resize();
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
const earlierRoofButtons=[...document.querySelectorAll('[data-roof-variant]')];
const roofStudyButtons=[...document.querySelectorAll('[data-roof-study]')];
const roofShortlists={
 room:['offset-gable','hip','compact-gable'],
 front:['prow','reference','timber-gable','stepped']
};
const roofChoices=[
 ['room',roomRoofOptions,document.getElementById('room-roof')],
 ['front',frontRoofOptions,document.getElementById('front-roof')]
];
const showAllRoofs=document.getElementById('all-roofs');
const query=new URLSearchParams(location.search);
for(const [kind,options] of roofChoices){
 const requested=query.get(kind);
 if(Object.hasOwn(options,requested))roofState[kind]=requested;
}
const requestedStudy=query.get('parts');
if(['both','room','front'].includes(requestedStudy))roofState.study=requestedStudy;
const requestedLayout=query.get('layout');
if(Object.hasOwn(earlierRoofDesigns,requestedLayout))roofState.earlier=requestedLayout;

function updateRoofMenus(){
 for(const [kind,options,select] of roofChoices){
  const shortlist=roofShortlists[kind];
  const keys=showAllRoofs.checked?Object.keys(options):[...new Set([...shortlist,roofState[kind]])];
  select.replaceChildren(...keys.map(key=>{
   const {code,name}=options[key];
   return new Option(code+'  '+name,key);
  }));
  select.value=roofState[kind];
 }
}
function syncRoofButtons(){
 for(const button of earlierRoofButtons){
  button.setAttribute('aria-pressed',String(button.dataset.roofVariant===roofState.earlier));
 }
 for(const button of roofStudyButtons){
  button.setAttribute('aria-pressed',String(!roofState.earlier&&button.dataset.roofStudy===roofState.study));
 }
}
function showRoofSelection(){
 const needsView=!roomAddition.visible;
 document.getElementById('roof').checked=true;
 syncRoofButtons();
 buildRoof();
 if(needsView){
  setAdditionVisible(true);
  setView('roofCompare');
 }
}
for(const [kind,,select] of roofChoices){
 select.onchange=()=>{
  roofState[kind]=select.value;
  roofState.earlier=null;
  if(roofState.study!=='both'&&roofState.study!==kind)roofState.study='both';
  showRoofSelection();
 };
}
showAllRoofs.onchange=updateRoofMenus;
for(const button of earlierRoofButtons)button.onclick=()=>{
 roofState.earlier=button.dataset.roofVariant;
 showRoofSelection();
};
for(const button of roofStudyButtons)button.onclick=()=>{
 roofState.earlier=null;
 roofState.study=button.dataset.roofStudy;
 showRoofSelection();
};
updateRoofMenus();
syncRoofButtons();
buildRoof();
const requestedView=query.get('view');
setView(Object.hasOwn(views,requestedView)?requestedView:'roofCompare');
setAdditionVisible(query.get('show')!=='existing');

const shareButton=document.getElementById('share');
const shareStatus=document.getElementById('share-status');
const shareDialog=document.getElementById('share-dialog');
const shareField=document.getElementById('share-url');
let copyFeedback;
shareButton.disabled=false;
shareButton.onclick=async()=>{
 const url=new URL(location.href);
 url.search=new URLSearchParams({
  room:roofState.room,
  front:roofState.front,
  show:roomAddition.visible?'proposed':'existing',
  parts:roofState.study,
  view:currentView
 }).toString();
 url.hash='';
 if(roofState.earlier)url.searchParams.set('layout',roofState.earlier);
 try{
  await navigator.clipboard.writeText(url.href);
  clearTimeout(copyFeedback);
  shareButton.textContent='Copied';
  shareStatus.textContent='Link copied.';
  copyFeedback=setTimeout(()=>{
   shareButton.textContent='Copy link';
   shareStatus.textContent='';
  },2200);
 }catch{
  shareField.value=url.href;
  shareDialog.showModal();
  shareField.focus();
  shareField.select();
 }
};
function saveCanvas(canvas,filename){
 const link=document.createElement('a');
 link.download=filename;link.href=canvas.toDataURL('image/png');link.click();
}
document.getElementById('save').onclick=()=>{
 renderer.render(scene,camera);
 const roofName=roofState.earlier??`${roofState.room}-${roofState.front}`;
 saveCanvas(renderer.domElement,roomAddition.visible?`roof-${roofName}.png`:'existing-home.png');
};
const roofComparisonDialog=document.getElementById('roof-comparison-dialog');
const roofComparisonImage=document.getElementById('roof-comparison-image');
const roofComparisonDownload=document.getElementById('download-roof-comparison');
let roofComparisonUrl;
const compareButtons=[...document.querySelectorAll('[data-compare-roofs]')];
const compareStatus=document.getElementById('roof-comparison-status');
async function compareRoofOptions(study){
 const title=study==='room'?'Room roofs':'Front terrace canopies';
 const options=Object.entries(study==='room'?roomRoofOptions:frontRoofOptions);
 const w=400,h=270,gap=10,margin=20,header=70,caption=28,columns=4;
 const rows=Math.ceil(options.length/columns);
 compareButtons.forEach(button=>button.disabled=true);
 compareStatus.hidden=false;
 compareStatus.textContent=`Rendering ${options.length} options…`;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 try{
  const sheet=document.createElement('canvas');
  sheet.width=w*columns+gap*(columns-1)+margin*2;
  sheet.height=header+(caption+h)*rows+gap*(rows-1)+margin;
  const context=sheet.getContext('2d');
  context.fillStyle='#edf1f3';context.fillRect(0,0,sheet.width,sheet.height);
  context.fillStyle='#202e35';context.font='600 30px Arial';context.fillText(title,margin,44);
  const exportCamera=new THREE.PerspectiveCamera(36,w/h,.05,150);
  if(study==='room'){
   exportCamera.position.set(9.6,9,15.3);exportCamera.lookAt(-1.65,1.8,.7);
  }else{
   exportCamera.position.set(6.6,4.1,18.0);exportCamera.lookAt(-1.65,2.0,2.45);
  }
  const original={...roofState};
  const originalView={addition:roomAddition.visible,house:houseContext.visible,shadows:sun.castShadow,pixelRatio:renderer.getPixelRatio()};
  const exportOptions=['roof-cutaway','transparent-roof','roof','frame','walls'].map(id=>document.getElementById(id));
  const previousChecks=exportOptions.map(input=>input.checked);
  const originalWalls=groups.G.visible;
  try{
   exportOptions.forEach((input,i)=>{input.checked=i>=2;});
   groups.G.visible=groups.K.visible=groups.L.visible=true;
   roofState.earlier=null;
   roofState.study=study;
   setAdditionVisible(true);showHouseContext(true);sun.castShadow=true;
   renderer.setPixelRatio(1);
   renderer.setSize(w,h,false);
   for(const [i,[key,option]] of options.entries()){
    roofState[study]=key;
    const x=margin+(i%columns)*(w+gap),y=header+Math.floor(i/columns)*(caption+h+gap);
    context.font='600 17px Arial';context.fillText(option.code+'  '+option.name,x,y+18);
    buildRoof();renderer.render(scene,exportCamera);
    context.drawImage(renderer.domElement,x,y+caption,w,h);
   }
  }finally{
   exportOptions.forEach((input,i)=>{input.checked=previousChecks[i];});
   Object.assign(roofState,original);
   groups.G.visible=groups.K.visible=groups.L.visible=originalWalls;
   sun.castShadow=originalView.shadows;
   setAdditionVisible(originalView.addition);showHouseContext(originalView.house);
   renderer.setPixelRatio(originalView.pixelRatio);
   buildRoof();resize();renderer.render(scene,camera);
  }
  const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Comparison image could not be rendered.');
  if(roofComparisonUrl)URL.revokeObjectURL(roofComparisonUrl);
  roofComparisonUrl=URL.createObjectURL(blob);
  document.getElementById('roof-comparison-title').textContent=title;
  roofComparisonImage.width=sheet.width;roofComparisonImage.height=sheet.height;
  roofComparisonImage.alt=`Comparison of ${options.length} ${title.toLowerCase()} on the same house`;
  roofComparisonImage.src=roofComparisonUrl;
  roofComparisonDownload.href=roofComparisonUrl;
  roofComparisonDownload.download=study==='room'?'room-roof-options.png':'front-canopy-options.png';
  roofComparisonDialog.showModal();
  compareStatus.hidden=true;
 }catch(error){
  console.error(error);
  compareStatus.textContent='The comparison could not render. Try again.';
 }finally{
  compareButtons.forEach(button=>button.disabled=false);
 }
}
for(const button of compareButtons)button.onclick=()=>compareRoofOptions(button.dataset.compareRoofs);
new ResizeObserver(resize).observe(viewport);
const labeledParts={...groups,D:overhead,H:proposedRoof,I:roofFrame,M:roofFinish,P:roofLining,Q:roofInsulation};
function isPartVisible(object){for(let node=object;node;node=node.parent){if(!node.visible)return false;}return true;}
let viewportVisible=true;
new IntersectionObserver(([entry])=>{viewportVisible=entry.isIntersecting;}).observe(viewport);
function animate(){
 requestAnimationFrame(animate);
 if(!viewportVisible)return;
 controls.update();renderer.render(scene,camera);
 const showLabels=document.getElementById('labels').checked;
 for(const [key,label]of Object.entries(labels)){
  const point=label.position.clone().project(camera);
  label.el.style.left=`${(point.x*.5+.5)*viewport.clientWidth}px`;
  label.el.style.top=`${(-point.y*.5+.5)*viewport.clientHeight}px`;
  label.el.hidden=!showLabels||!isPartVisible(labeledParts[key])||point.z>1||point.z< -1;
 }
}
document.getElementById('loading').remove();animate();
// Small diagnostic surface for subsequent layout revisions and browser checks.
window.terraceModel={scene,get camera(){return camera},controls,layout,groups,overhead,houseContext,roomAddition,proposedRoof,porchRoof,roofFrame,roofFinish,roofLining,roofInsulation,roofState,doorLeaves,setDoorOpen,select,setView};
