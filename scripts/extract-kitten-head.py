import bpy,bmesh,math,sys
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=2: raise SystemExit("blender -b -P scripts/extract-kitten-head.py -- input.glb output.glb")
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args[0])
o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=o;o.select_set(True)
bm=bmesh.new();bm.from_mesh(o.data)
# Face of the original CC0 kitten, retain all the sculpted details and UVs.
bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00002,plane_co=(0,0,.157),plane_no=(0,-.35,1),clear_inner=True,clear_outer=False)
bm.to_mesh(o.data);bm.free();o.data.update()
print('cut',len(o.data.vertices),len(o.data.polygons),flush=True)
mod=o.modifiers.new('decimate','DECIMATE');mod.ratio=.24;bpy.ops.object.modifier_apply(modifier=mod.name)
print('decimated',len(o.data.vertices),len(o.data.polygons),flush=True)
# Gltf coordinates x,y,z become Blender x,-z,y.
# Straighten the slight head tilt, center at the original animated head bind position.
angle=.21
for v in o.data.vertices:
 x=v.co.x+.040; y=v.co.z-.194; z=-v.co.y-.067
 v.co.x=(x*math.cos(angle)-y*math.sin(angle))*1.09
 v.co.z=(x*math.sin(angle)+y*math.cos(angle))*1.09+.269
 v.co.y=-(z*1.09+.207)
# Current material comes with metallicRoughness that can make furry sculpt look shiny.
for m in o.data.materials:
 if m and m.use_nodes:
  for n in m.node_tree.nodes:
   if n.type=='BSDF_PRINCIPLED':
    for socket in ['Metallic','Roughness']:
     for l in list(n.inputs[socket].links):m.node_tree.links.remove(l)
    n.inputs['Metallic'].default_value=0;n.inputs['Roughness'].default_value=.84
bpy.ops.export_scene.gltf(filepath=args[1],export_format='GLB',export_materials='EXPORT')
