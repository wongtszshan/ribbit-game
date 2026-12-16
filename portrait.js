(async()=>{
const T=THREE, V=T.Vector3, {sin,cos,PI}=Math, canvas=document.querySelector('canvas')
const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,30)
const head=new T.Group(); scene.add(head)
const key=new T.DirectionalLight(0xffe4cf,2.12),rim=new T.DirectionalLight(0xffe5ce,1.72)
key.position.set(-4,5,3);rim.position.set(-2,3,-4)
scene.add(key,rim,new T.HemisphereLight(0xe4e9ff,0xe1bcae,1.31))
const col=c=>new T.Color(c),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.86})
function add(g,m,p=head){const o=new T.Mesh(g,m);p.add(o);return o}
function oval(m,x,y,z,w,h,d,a=0,p=head){
 const o=add(new T.SphereGeometry(1,48,32),m,p);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=a;return o
}
function line(m,w,pts,p=head){return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),32,w,10),m,p)}
// Blender export contains one untransformed triangle primitive with uint16 indices.
const res=await fetch('moss-head.glb?v=3')
if(!res.ok)throw Error(res.status)
const buf=await res.arrayBuffer(),len=new DataView(buf).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len)))
const prim=doc.meshes[0].primitives[0]
function data(id,Type,n){const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];return new Type(buf,28+len+(v.byteOffset||0)+(a.byteOffset||0),n*a.count)}
const skull=new T.BufferGeometry()
skull.setAttribute('position',new T.BufferAttribute(data(prim.attributes.POSITION,Float32Array,3),3))
skull.setIndex(new T.BufferAttribute(data(prim.indices,Uint16Array,1),1));skull.computeVertexNormals()
const milk=col(0xfff4e9),pink=col(0xf49880),orange=col(0xe87551),ga=x=>Math.exp(-x*x)
let seed=398
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const hair=[]
function fleece(g,paint,density,p=head){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
 const obj=add(g,m,p),pos=g.attributes.position,norm=g.attributes.normal,idx=g.index.array,C=[]
 const q=new V(),v=new V(),w=new V(),normal=new V(),dir=new V(),side=new V(),up=new V(0,1,0)
 for(let i=0;i<pos.count;i++)C.push(...paint(...q.fromBufferAttribute(pos,i).toArray()).toArray())
 g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 const verts=[],colors=[],ns=[]
 for(let i=0;i<density;i++){
  const j=3*Math.floor(rand()*idx.length/3),a=idx[j],b=idx[j+1],c=idx[j+2],u=Math.sqrt(rand()),t=rand()
  function sample(attr){return q.fromBufferAttribute(attr,a).multiplyScalar(1-u).addScaledVector(v.fromBufferAttribute(attr,b),u*t).addScaledVector(w.fromBufferAttribute(attr,c),u*(1-t))}
  normal.copy(sample(norm)).normalize();sample(pos)
  const color=paint(q.x,q.y,q.z).multiplyScalar(.73+rand()*.42)
  side.crossVectors(up,normal).normalize()
  dir.crossVectors(side,normal).normalize().addScaledVector(side,.42*sin(18*q.y+7*q.x)+rand()*.76-.38)
  const width=.0014+.0017*rand()
  q.addScaledVector(normal,-.0015)
  for(let k=0;k<3;k++){
    v.copy(q)
    if(k===2)v.addScaledVector(normal,.005+rand()*.009).addScaledVector(dir,.009+rand()*.017)
    else v.addScaledVector(side,k?-width:width)
    verts.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);ns.push(normal.x,normal.y,normal.z)
  }
 }
 const h=new T.BufferGeometry()
 for(const [name,values] of [['position',verts],['color',colors],['normal',ns]])h.setAttribute(name,new T.Float32BufferAttribute(values,3))
 const coat=add(h,new T.MeshStandardMaterial({side:T.FrontSide,vertexColors:true,roughness:1,transparent:true,opacity:.49,depthWrite:false}),obj)
 coat.material.forceSinglePass=true;hair.push(coat)
 return obj
}
const face=fleece(skull,(x,y,z)=>{
 const blush=Math.hypot((Math.abs(x)-.57)/.155,(y-.456)/.108)
 return milk.clone().lerp(pink,z>.25?.91*(1-T.MathUtils.smoothstep(blush,.62,1.19)):0).multiplyScalar(.77+.23*T.MathUtils.smoothstep(y,.01,.27))
},92000)
// Paint blush in object space, so the edge stays smooth at any zoom.
face.material.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 cheek;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncheek=position;')
 s.fragmentShader='varying vec3 cheek;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   float d=length((vec2(abs(cheek.x),cheek.y)-vec2(.568,.46))/vec2(.15,.114));
   float blush=(1.-smoothstep(.62,1.15,d))*smoothstep(.16,.29,cheek.z);
   diffuseColor.rgb=mix(vec3(1.,.905,.815),vec3(.91,.326,.227),blush*.93);
   diffuseColor.rgb*=.74+.26*smoothstep(.01,.27,cheek.y);
 `)
}
const ray=new T.Raycaster()
function depth(x,y){ray.set(new V(x,y,2),new V(0,0,-1));return ray.intersectObject(face,false)[0]?.point.z||.68}
const cocoa=mat(0x3b201b),brow=mat(0x915540),mouth=mat(0x894035)
const eyes=[]
for(const s of [-1,1]){
 const ear=new T.SphereGeometry(1,80,72),p=ear.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,x*(.304+.037*y),y*.635,z*.204-(z>0?.137*ga(x/.5)*(1-y*y):0)-.079*(1-y*y))
 }
 ear.computeVertexNormals()
 const e=fleece(ear,(x,y,z)=>milk.clone().lerp(col(0xf29f87),z>-.065 && y<.38?1-T.MathUtils.smoothstep(Math.hypot(x/.187,y/.544),.88,1):0).lerp(orange,T.MathUtils.smoothstep(y+.015*sin(24*x),.322,.356)),24000)
 e.position.set(s*.511,1.65,-.074);e.rotation.z=-s*.342;e.rotation.y=s*.14
 const x=s*.341,y=.626,z=depth(x,y)
 const eye=new T.Group();head.add(eye);eyes.push(eye);eye.position.set(x,y,z-.014);eye.rotation.y=s*.39
 oval(mat(0xfff9f4),0,0,0,.206,.196,.122,0,eye)
 const iris=new T.SphereGeometry(1,64,36),tones=[]
 for(let i=0;i<iris.attributes.position.count;i++)tones.push(...col(0x251315).lerp(col(0x99512e),Math.max(0,-iris.attributes.position.getY(i))**1.6).toArray())
 iris.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 const irisM=mat(0xffffff);irisM.vertexColors=true;irisM.roughness=.46
 const disc=add(iris,irisM,eye);disc.position.set(-s*.043,-.009,.079);disc.scale.set(.124,.146,.047)
 oval(mat(0x1b0d0b),-s*.046,-.004,.108,.091,.111,.024,0,eye)
 oval(new T.MeshBasicMaterial({color:0xfff9ee}),-s*.043-.045,.069,.134,.019,.018,.007,0,eye)
 const lid=[]
 for(let j=0;j<=20;j++){const a=PI*j/20;lid.push([.198*cos(a),.189*sin(a),.035-.018*cos(a)**2])}
 line(cocoa,.012,lid,eye)
 const arch=[]
 for(let j=0;j<=10;j++){const x=s*(.242+j*.012),y=.945-.032*j/10+.008*sin(j*PI/10);arch.push([x,y,depth(x,y)+.007])}
 line(brow,.019,arch)
 for(const a of [arch[0],arch.at(-1)])oval(brow,...a,.019,.019,.019)
 const smile=[]
 for(let j=0;j<12;j++){let x=s*j*.014,y=.346-.029*sin(j*PI/11)+.007*j/11;smile.push([x,y,depth(x,y)+.005])}
 line(mouth,.0048,smile)
}
line(mouth,.005,[[0,.346,depth(0,.346)+.005],[0,.387,.772],[0,.445,.773]])
const nose=new T.SphereGeometry(1,56,44),np=nose.attributes.position
for(let j=0;j<np.count;j++){
 const y=np.getY(j)
 np.setXYZ(j,np.getX(j)*(.143+.032*y),y*.15,np.getZ(j)*.084-.037*y)
}
nose.computeVertexNormals()
fleece(nose,()=>orange.clone(),6300).position.set(0,.542,.738)
for(const [x,y,a] of [[-.08,1.239,-.46],[.038,1.221,-.98]]){
 const tuft=new T.SphereGeometry(1,28,24);tuft.scale(.055,.128,.064)
 const lock=fleece(tuft,()=>milk.clone(),2100);lock.position.set(x,y,.186);lock.rotation.z=a
}
let yaw=0,pitch=.015,zoom=1,last,english=false
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(w!==r.domElement.width/r.getPixelRatio()||h!==r.domElement.height/r.getPixelRatio()){r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(w,h,false)}
 const half=Math.max(1.27/zoom,1.17*h/w/Math.min(zoom,1.15))
 cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right;cam.updateProjectionMatrix()
 const y=1.13-.45*Math.min(1,(zoom-1)*1.7)
 cam.position.set(6*sin(yaw)*cos(pitch),y+6*sin(pitch),6*cos(yaw)*cos(pitch));cam.lookAt(0,y,0);r.render(scene,cam)
}
function button(id,label,fn,on=false){
 const b=document.createElement('button');b.dataset.label=label;b.ariaPressed=String(on)
 b.onclick=()=>{fn(b);draw()};document.getElementById(id).append(b);return b
}
const views=['正面|Front','斜侧|¾','侧面|Side','背面|Back'].map((label,i)=>button('views',label,b=>{
 yaw=[0,.73,PI/2,PI][i];pitch=0;zoom=1;views.forEach(el=>el.ariaPressed=String(el===b))
},i===0))
button('tools','特写|Detail',()=>zoom=zoom===1?1.65:1)
button('tools','短绒|Fuzz',b=>{hair.forEach(o=>o.visible=!o.visible);b.ariaPressed=String(hair[0].visible)},true)
button('tools','侧光|Light',b=>{key.position.x*=-1;b.ariaPressed=String(key.position.x>0)})
const lang=document.querySelector('#lang')
function translate(){lang.textContent=english?'中':'EN';document.querySelectorAll('[data-label]').forEach(b=>b.textContent=b.dataset.label.split('|')[+english]);document.querySelector('small').textContent=english?'03 / HEAD STUDY':'03 / 头部研究';document.querySelector('a').textContent=english?'Previous':'上一版'}
lang.onclick=()=>{english=!english;translate()};translate()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(!canvas.hasPointerCapture(e.pointerId))return;yaw-=(e.clientX-last[0])*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-last[1])*.008,-.85,.85);last=[e.clientX,e.clientY];views.forEach(b=>b.ariaPressed='false');draw()}
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),1,2.4);draw()}
window.onresize=draw;draw();document.getElementById('msg').remove()
})().catch(e=>{document.getElementById('msg').textContent='加载失败 · '+e.message;console.error(e)})
