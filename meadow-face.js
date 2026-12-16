// Common geometry, projection and expression for the studio and playable rabbit.
function buildMeadowFace(skull,head,animated=false){
const T=THREE,{cos,sin,PI}=Math
const col=c=>new T.Color(c),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.86})
function add(g,m,p=head){const o=new T.Mesh(g,m);p.add(o);return o}
function oval(m,x,y,z,w,h,d,a=0,p=head){
 const o=add(new T.SphereGeometry(1,48,32),m,p);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=a;return o
}
// Landmarks from the two 2048 front views, in their original pixel frame.
// A single conforming surface keeps the painted lids and nose flush at every angle.
function expression(blink=false){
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
  if(blink){
    stroke('M823 861 Q887 904 949 860','#532920',11)
    g.restore()
    continue
  }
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
const ivory=mat(0xfff4eb)
const uv=[],pos=skull.attributes.position
for(let i=0;i<pos.count;i++)uv.push((1041+420*pos.getX(i))/2048,pos.getZ(i)>0?1-(1110-420*pos.getY(i))/1536:.02)
skull.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
// Keep the back entirely blank across the projection seam.
const faceMat=new T.MeshStandardMaterial({map:expression(),roughness:1})
faceMat.onBeforeCompile=s=>{
 s.vertexShader='varying float front;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfront=position.z;')
 s.fragmentShader='varying float front;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(front<.22)diffuseColor.rgb=vec3(1.,.914,.839);')
}
const face=add(skull,faceMat)
face.name='MeadowFace'
const open=faceMat.map, closed=animated?expression(true):null, ears=[]
const white=col(0xfff5ec),salmon=col(0xe36b48),pink=col(0xf5a688)
for(const side of [-1,1]){
 const geo=new T.SphereGeometry(1,animated?48:96,animated?48:96),p=geo.attributes.position,colors=[]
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
 if(animated){
   const base=head.getObjectByName(side<0?'EarL':'EarR')
   // Match the reference in the rest pose. Rotate around the ear root, not its centre.
   const anchor=new T.Group()
   anchor.position.copy(base.position)
   head.add(anchor)
   ear.position.sub(anchor.position)
   anchor.add(ear)
   ears.push({anchor,base,side})
 }
}
for(const [x,y,a] of [[-.095,1.249,-.49],[.029,1.219,-.99]]){
 oval(ivory,x,y,.192,.059,.131,.069,a)
}

head.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
return seconds=>{
 faceMat.map=seconds%3.47>3.34?closed:open
 for(const {anchor,base,side} of ears){
   anchor.rotation.x=base.rotation.x+.08
   anchor.rotation.z=base.rotation.z+side*.265
 }
}
}
