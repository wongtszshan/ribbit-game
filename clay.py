# blender -b -t 3 -P sculpt-head.py
import bpy, math, os
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
# In model space +Y is up, +Z is forward. Convert to Blender axes.
verts=[]; faces=[]
# 420 reference pixels per unit. Side silhouette controls front/back depth separately.
rows=[(.002,.04,.04),(.016,.38,.35),(.06,.602,.512),(.145,.774,.633),(.26,.887,.701),(.38,.921,.743),(.493,.882,.755),(.624,.816,.745),(.82,.751,.712),(.985,.632,.612),(1.12,.467,.482),(1.217,.249,.278),(1.25,.044,.054)]
N=112
def ga(x):return math.exp(-x*x)
for i,(y,w,d) in enumerate(rows):
 for j in range(N):
  a=j*2*pi/N;x=w*sin(a);z=d*cos(a)
  if z<0:z*=1.105
  if z>0:
   z+=cos(a)*(.072*ga((y-.38)/.195)*ga(x/.33)+.054*ga((abs(x)-.52)/.224)*ga((y-.40)/.15)-.036*ga((abs(x)-.37)/.175)*ga((y-.65)/.19))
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
 for x,y,z,w,h,d,a in [(.818,.564,.055,.166,.059,.104,.495),(.844,.425,.114,.166,.079,.12,.804),(.791,.321,.15,.166,.07,.092,1.178)]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(side*x,-z,y))
  b=bpy.context.object;b.scale=(w,d,h);b.rotation_euler.y=side*a
bpy.ops.object.select_all(action='SELECT');activate();bpy.ops.object.join()
o.data.remesh_voxel_size=.012
bpy.ops.object.voxel_remesh()
apply('SMOOTH',factor=.83,iterations=9)
apply('DECIMATE',ratio=min(1,6400/len(o.data.polygons)))
# Sculpt the muzzle, bridge and eye openings directly on the unified skin.
for v in o.data.vertices:
 x,ny,y=v.co
 if ny>=-.2:continue
 a=abs(x)
 eye=((a-.37)/.171)**2+((y-.642-.07*(.37-a))/.178)**2
 nose=(x/(.149+.028*math.tanh((y-.50)*19)))**2+((y-.575)/.165)**2
 relief=.075*math.exp(-eye*1.04)-.014*ga((eye-1.13)/.37)
 relief+=.056*math.exp(-nose*1.27)+.036*ga(x/.122)*ga((y-.49)/.086)
 relief+=.046*ga(x/.22)*ga((y-.316)/.136)+.022*ga((a-.17)/.15)*ga((y-.384)/.087)
 v.co.y-=relief
bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('clay-head.glb'),export_format='GLB',export_normals=False,export_yup=True)
