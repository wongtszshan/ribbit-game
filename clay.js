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
const clay=mat(0xf5ede2)
buildMeadowFace(skull,head)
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
