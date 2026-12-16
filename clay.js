(async()=>{
const T=THREE, V=T.Vector3, {sin,cos,PI}=Math, canvas=document.querySelector('canvas')
const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,30)
const head=new T.Group(); scene.add(head)
const key=new T.DirectionalLight(0xffe4cf,1.58),rim=new T.DirectionalLight(0xffe5ce,1.02)
key.position.set(-4,5,3);rim.position.set(-2,3,-4)
scene.add(key,rim,new T.HemisphereLight(0xe4e9ff,0xedd9cb,1.52))
const col=c=>new T.Color(c),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.86})
function add(g,m,p=head){const o=new T.Mesh(g,m);p.add(o);return o}
function oval(m,x,y,z,w,h,d,a=0,p=head){
 const o=add(new T.SphereGeometry(1,48,32),m,p);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=a;return o
}
function line(m,w,pts,p=head){return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),32,w,10),m,p)}
// Blender export contains one untransformed triangle primitive with uint16 indices.
const res=await fetch('clay-head.glb?v=4')
if(!res.ok)throw Error(res.status)
const buf=await res.arrayBuffer(),len=new DataView(buf).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len)))
const prim=doc.meshes[0].primitives[0]
function data(id,Type,n){const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];return new Type(buf,28+len+(v.byteOffset||0)+(a.byteOffset||0),n*a.count)}
const skull=new T.BufferGeometry()
skull.setAttribute('position',new T.BufferAttribute(data(prim.attributes.POSITION,Float32Array,3),3))
skull.setIndex(new T.BufferAttribute(data(prim.indices,Uint16Array,1),1));skull.computeVertexNormals()
// Landmarks from the two 2048 front views, in their original pixel frame.
// A single conforming surface keeps the painted lids and nose flush at every angle.
function expression(){
 const c=document.createElement('canvas');c.width=2048;c.height=1536
 const g=c.getContext('2d')
 g.fillStyle='#fff5ec';g.fillRect(0,0,2048,1536)
 function patch(path,color){g.fillStyle=color;g.fill(new Path2D(path))}
 function dot(x,y,a,b,color){g.beginPath();g.ellipse(x,y,a,b,0,0,2*PI);g.fillStyle=color;g.fill()}
 function stroke(path,color,width){g.lineWidth=width;g.lineCap='round';g.strokeStyle=color;g.stroke(new Path2D(path))}
 for(const sign of [1,-1]){
  g.save();if(sign<0){g.translate(2082,0);g.scale(-1,1)}
  const blush=g.createRadialGradient(794,913,30,794,913,62)
  blush.addColorStop(0,'#f59a82');blush.addColorStop(.65,'#f9a284');blush.addColorStop(1,'#f8a58600')
  dot(794,913,65,65,blush)
  patch('M883 703 Q887 683 934 673 Q944 672 944 687 Q914 694 889 706 Z','#83503d')
  const eye=new Path2D('M816 877 C806 831 844 759 893 762 C936 763 963 807 955 866 C951 905 917 917 875 914 Q824 914 816 877')
  const sclera=g.createLinearGradient(899,760,898,907)
  sclera.addColorStop(0,'#d5b6a8');sclera.addColorStop(.3,'#fff7f2');sclera.addColorStop(1,'#f8e9e0')
  g.shadowColor='#78302455';g.shadowBlur=12;g.fillStyle=sclera;g.fill(eye);g.shadowBlur=0
  g.save();g.clip(eye)
  const iris=g.createLinearGradient(905,787,905,915)
  iris.addColorStop(0,'#311a18');iris.addColorStop(.62,'#321918');iris.addColorStop(1,'#8a4124')
  dot(911,850,51,63,iris);dot(917,838,43,46,'#1d1010')
  dot(sign>0?886:933,815,9,8,'#fffaf5')
  g.restore()
  patch('M821 893 C787 810 859 731 916 765 Q940 778 950 807 C909 725 798 793 821 893','#4a231c')
  g.restore()
 }
 const rose=g.createLinearGradient(1030,792,1030,939)
 rose.addColorStop(0,'#ef8869');rose.addColorStop(.78,'#ec8568');rose.addColorStop(1,'#c95e46')
 stroke('M1033 927 L1034 964 Q1001 993 970 962 M1034 964 Q1066 993 1102 962','#834330',4)
 patch('M1033 936 C1016 933 969 906 973 882 Q981 796 1033 795 Q1093 791 1099 881 C1101 904 1055 931 1033 936',rose)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const ivory=mat(0xfff4eb),clay=mat(0xf5ede2)
const uv=[],pos=skull.attributes.position
for(let i=0;i<pos.count;i++)uv.push((1041+420*pos.getX(i))/2048,pos.getZ(i)>0?1-(1110-420*pos.getY(i))/1536:.02)
skull.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
// Keep the back entirely blank across the projection seam.
const faceMat=new T.MeshStandardMaterial({map:expression(),roughness:1})
faceMat.onBeforeCompile=s=>{
 s.vertexShader='varying float front;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfront=position.z;')
 s.fragmentShader='varying float front;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(front<.22)diffuseColor.rgb=vec3(1.,.914,.839);')
}
add(skull,faceMat)
const white=col(0xfff5ec),salmon=col(0xe36b48),pink=col(0xf5a688)
for(const side of [-1,1]){
 const geo=new T.SphereGeometry(1,96,96),p=geo.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const basin=Math.hypot(x/.68,(y+.07)/.85)
   const recessed=z>0?1-T.MathUtils.smoothstep(basin,.73,1.1):0
   p.setXYZ(i,x*(.316+.058*y)+side*.026*(1-y*y),y*.649,z*.217-.086*recessed-.093*(1-y*y)+.039*y)
   const pigment=white.clone().lerp(pink,recessed).lerp(salmon,T.MathUtils.smoothstep(y+.073*side*x+.018*cos(x*8),.479,.537))
   colors.push(...pigment.multiplyScalar(.76+.24*T.MathUtils.smoothstep(y,-.89,-.46)).toArray())
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const ear=add(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}))
 ear.position.set(side*.458,1.665,-.044);ear.rotation.z=-side*.297;ear.rotation.y=side*.43
}
for(const [x,y,a] of [[-.095,1.249,-.49],[.029,1.219,-.99]]){
 oval(ivory,x,y,.192,.059,.131,.069,a)
}
// Use the existing rig as a proportion check without shipping changes to the player.
const rig=dressRabbit(createPlushRabbit())
const pivot=rig.root.getObjectByName('Head')
pivot.visible=false
for(const mesh of rig.root.children)
 if(mesh.isSkinnedMesh && mesh.skeleton.bones[0].name.startsWith('Ear'))mesh.visible=false
scene.add(rig.root)
let whole=false
function stand(bloom){
 rig.pose(0,bloom?'flower':'idle',0)
 rig.root.position.set(0,-1.87,-.035)
 rig.root.updateMatrixWorld(true)
}
stand(false)
let yaw=0,pitch=0,zoom=1,last,english=false
const byId=id=>document.getElementById(id)
const ref=byId('ref'),file=byId('file'),mix=byId('mix'),controls=byId('comparing')
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(w!==r.domElement.width/r.getPixelRatio()||h!==r.domElement.height/r.getPixelRatio()){r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(w,h,false)}
 const half=Math.max((whole?2.29:1.5)/zoom,1.17*h/w/Math.min(zoom,1.15))
 cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right;cam.updateProjectionMatrix()
 const y=(whole?.212:.875)-.24*Math.min(1,(zoom-1)*1.7)
 // Match the chin and the centre of the supplied square front sheets.
 if(!controls.hidden){
   if(yaw!==0||pitch!==0)closeRef()
   else{
     const k=h/(2*half*420)
     ref.style.width=2048*k+'px'
     ref.style.left=(w/2-1041*k)+'px'
     ref.style.top=(h/2+(420*y-1110)*k)+'px'
   }
 }
 cam.position.set(6*sin(yaw)*cos(pitch),y+6*sin(pitch),6*cos(yaw)*cos(pitch));cam.lookAt(0,y,0);r.render(scene,cam)
}
function button(id,label,fn,on=false){
 const b=document.createElement('button');b.dataset.label=label;b.ariaPressed=String(on)
 b.onclick=()=>{fn(b);draw()};document.getElementById(id).append(b);return b
}
const views=['正面|Front','斜侧|¾','侧面|Side','背面|Back'].map((label,i)=>button('views',label,b=>{
 yaw=[0,-.73,-PI/2,PI][i];pitch=0;zoom=1;views.forEach(el=>el.ariaPressed=String(el===b))
},i===0))
button('tools','特写|Detail',()=>{whole=false;zoom=zoom===1?1.65:1})
button('tools','白模|Clay',b=>{scene.overrideMaterial=scene.overrideMaterial?null:clay;b.ariaPressed=String(!!scene.overrideMaterial)})
button('tools','侧光|Light',b=>{key.position.x*=-1;b.ariaPressed=String(key.position.x>0)})
button('tools','全身|Body',()=>{whole=!whole;zoom=1})
button('tools','捧花|Bloom',b=>{const on=b.ariaPressed!=='true';stand(on);whole=true;zoom=1;b.ariaPressed=String(on)})
function closeRef(){
 controls.hidden=ref.hidden=true
 if(ref.src)URL.revokeObjectURL(ref.src)
 ref.removeAttribute('src')
 file.value=''
}
byId('close').onclick=closeRef
mix.oninput=()=>ref.style.opacity=mix.value/100
file.onchange=()=>{
 const image=file.files[0]
 if(!image)return
 closeRef()
 ref.onload=()=>{
   if(Math.abs(ref.naturalWidth/ref.naturalHeight-1)>.01){
     closeRef();alert(english?'Choose a square front view.':'请选择方形正面参考图');return
   }
   views[0].click();mix.oninput();controls.hidden=ref.hidden=false;draw()
 }
 ref.src=URL.createObjectURL(image)
}
button('tools','叠原图|Overlay',()=>file.click())
const lang=document.querySelector('#lang')
function translate(){byId('refLabel').textContent=english?'Reference':'原图';lang.textContent=english?'中':'EN';document.querySelectorAll('[data-label]').forEach(b=>b.textContent=b.dataset.label.split('|')[+english]);document.querySelector('small').textContent=english?'04 / FORM STUDY':'04 / 造型校准';document.querySelector('a').textContent=english?'Previous':'上一版'}
lang.onclick=()=>{english=!english;translate()};translate()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(!canvas.hasPointerCapture(e.pointerId))return;yaw-=(e.clientX-last[0])*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-last[1])*.008,-.85,.85);last=[e.clientX,e.clientY];views.forEach(b=>b.ariaPressed='false');draw()}
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),1,2.4);draw()}
new ResizeObserver(draw).observe(byId("stage"));window.onresize=draw;draw();document.getElementById('msg').remove()
})().catch(e=>{document.getElementById('msg').textContent='加载失败 · '+e.message;console.error(e)})
