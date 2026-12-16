# blender -b -t 3 -P sculpt-head.py
import bpy, math, os
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
# In model space +Y is up, +Z is forward. Convert to Blender axes.
verts=[]; faces=[]
rows=[(.004,.04,.04),(.015,.36,.34),(.06,.61,.50),(.143,.775,.608),(.26,.87,.674),(.4,.901,.705),(.53,.864,.712),(.69,.799,.704),(.86,.731,.653),(1.028,.605,.554),(1.153,.412,.405),(1.214,.228,.235),(1.232,.06,.06)]
N=64
def ga(x):return math.exp(-x*x)
for i,(y,w,d) in enumerate(rows):
 for j in range(N):
  a=j*2*pi/N;x=w*sin(a);z=d*cos(a)
  if z>0:
   z+=cos(a)*(.079*ga((y-.382)/.192)*ga(x/.31)+.058*ga((abs(x)-.55)/.225)*ga((y-.39)/.177)-.047*ga((abs(x)-.347)/.166)*ga((y-.62)/.177))
  verts.append((x,-z,y))
  if i:
   k=i*N+j;q=i*N+(j+1)%N;faces.append((k-N,q-N,q,k))
faces.extend([tuple(reversed(range(N))),tuple(range(len(verts)-N,len(verts)))])
mesh=bpy.data.meshes.new('Cheek profile');mesh.from_pydata(verts,[],faces)
o=bpy.data.objects.new('Mossbrook',mesh);bpy.context.collection.objects.link(o)
def activate():
 bpy.context.view_layer.objects.active=o;o.select_set(True)
def apply(kind,**kw):
 m=o.modifiers.new(kind,kind)
 for k,v in kw.items():setattr(m,k,v)
 bpy.ops.object.modifier_apply(modifier=m.name)
activate();apply('SUBSURF',levels=2)
for side in [-1,1]:
 for x,y,z,w,h,d,a in [(.853,.503,.01,.135,.056,.106,.34),(.858,.383,.044,.145,.067,.103,.76),(.806,.277,.085,.127,.061,.095,1.07)]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(side*x,-z,y))
  b=bpy.context.object;b.scale=(w,d,h);b.rotation_euler.y=side*a
bpy.ops.object.select_all(action='SELECT');activate();bpy.ops.object.join()
o.data.remesh_voxel_size=.012
bpy.ops.object.voxel_remesh()
apply('SMOOTH',factor=.83,iterations=9)
apply('DECIMATE',ratio=min(1,3600/len(o.data.polygons)))
bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('moss-head.glb'),export_format='GLB',export_normals=False,export_yup=True)
