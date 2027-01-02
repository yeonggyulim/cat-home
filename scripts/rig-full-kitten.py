import bpy,math,sys,json,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from math import sin,cos,pi
ARGS=sys.argv[sys.argv.index('--')+1:]
INPUT,OUTPUT=ARGS[:2]
GAIT=json.loads((Path(__file__).resolve().parents[1]/"src/gait-profile.json").read_text())
S=GAIT["sourceUnit"]
def T(p):return Vector((-p[0]*S,-p[1]*S,p[2]*S))
def P(p):return Vector((-p[0]/S,-p[1]/S,p[2]/S))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=INPUT)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
body=max(objs,key=lambda o:len(o.data.vertices)); eyes=[o for o in objs if o!=body]
body.name='Kitten continuous coat'
bpy.context.scene.render.fps=30
# Bake the source model into metric rest-pose geometry, preserving UVs and coherent mesh.
for o in objs:
 mat=o.matrix_world.copy()
 for v in o.data.vertices:v.co=T(mat@v.co)
 o.matrix_world=Matrix.Identity(4);o.data.update()
 for m in o.data.materials:
  if m and m.use_nodes:
   for n in m.node_tree.nodes:
    if n.type=='BSDF_PRINCIPLED':
     for sock,val in [('Metallic',0),('Roughness',.85)]:
      for l in list(n.inputs[sock].links):m.node_tree.links.remove(l)
      n.inputs[sock].default_value=val
rigdat=bpy.data.armatures.new('Kitten skeleton'); rig=bpy.data.objects.new('Kitten rig',rigdat);bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
raw={}
def add(n,h,t,parent=None,deform=True):
 h,t=Vector(h),Vector(t);raw[n]=(h,t,parent)
 b=rigdat.edit_bones.new(n);b.head=T(h);b.tail=T(t);b.use_deform=deform
 if parent:b.parent=rigdat.edit_bones[parent]
 return b
add('Root',(0,0,0),(0,0,1),None,False)
add('Hips',(0,-3.8,5.6),(0,-2.0,5.75),'Root')
add('Spine',(0,-2.0,5.75),(0,-.3,5.85),'Hips')
add('Chest',(0,-.3,5.85),(0,1.7,6.1),'Spine')
add('Neck1',(0,1.7,6.1),(0,2.7,6.85),'Chest')
add('Neck2',(0,2.7,6.85),(0,3.35,7.65),'Neck1')
add('Head',(0,3.35,7.65),(0,5.25,7.6),'Neck2')
for side,sg in [('L',1),('R',-1)]:add('Ear_'+side,(1.44*sg,3.65,9.08),(2.05*sg,4.13,10.30),'Head')
for s,sg in [('L',1),('R',-1)]:
 x=sg
 add('Front_Upper_'+s,(1.65*x,1.5,5.45),(1.78*x,1.18,3.3),'Chest')
 add('Front_Lower_'+s,(1.78*x,1.18,3.3),(1.83*x,1.48,.85),'Front_Upper_'+s)
 add('Front_Paw_'+s,(1.83*x,1.48,.85),(1.83*x,2.02,.36),'Front_Lower_'+s)
 add('Hind_Upper_'+s,(1.6*x,-3.8,5.32),(1.75*x,-3.43,3.55),'Hips')
 add('Hind_Lower_'+s,(1.75*x,-3.43,3.55),(1.82*x,-4.79,1.75),'Hind_Upper_'+s)
 add('Hind_Pastern_'+s,(1.82*x,-4.79,1.75),(1.83*x,-4.62,.8),'Hind_Lower_'+s)
 add('Hind_Paw_'+s,(1.83*x,-4.62,.8),(1.83*x,-4.05,.36),'Hind_Pastern_'+s)
tail=[(0,-4.75,6.6),(0,-5.25,7.55),(0,-5.65,8.5),(0,-5.63,9.4),(0,-5.37,10.22),(0,-4.91,10.71)]
for i in range(len(tail)-1):add('Tail'+str(i+1),tail[i],tail[i+1],'Hips' if i==0 else 'Tail'+str(i))
bpy.ops.object.mode_set(mode='OBJECT')
# Anatomically gated distance weights on the single body, with rigid face and smoothly blended joints.
bpy.ops.object.select_all(action='DESELECT');body.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
body.parent=rig; mod=body.modifiers.new('Kitten skeleton','ARMATURE');mod.object=rig
names={g.index:g.name for g in body.vertex_groups};print('INITIAL WEIGHTS',len(names),sum(not v.groups for v in body.data.vertices),flush=True)
# Manual anatomically gated fallback for any unweighted or heat-failed vertex.
def clamp(x):return max(0,min(1,x))
def smooth(a,b,x):
 t=clamp((x-a)/(b-a));return t*t*(3-2*t)
def distance(p,a,b):
 v=b-a;t=clamp((p-a).dot(v)/v.length_squared);return (p-a-t*v).length
for n in raw:
 if n!='Root' and not body.vertex_groups.get(n):body.vertex_groups.new(name=n)
names={g.index:g.name for g in body.vertex_groups}
for v in body.data.vertices:
 p=P(v.co);x,y,z=p
 old={names[g.group]:g.weight for g in v.groups if g.weight>1e-5 and names[g.group]!='Root'}
 if not old:
  score={}
  for n,(a,b,_) in raw.items():
   if n=='Root' or n.startswith('Ear_'):continue
   d=distance(p,a,b);score[n]=math.exp(-d*d/.85)
  old=score
 # L/R isolation on lower legs: cannot stretch through another paw.
 if z<3.0:
  side='L' if x>0 else 'R';group='Front_' if y>-.7 else 'Hind_'
  for n in list(old):
   if not(n.startswith(group) and n.endswith('_'+side)):old[n]=0
  if max(old.values(),default=0)<.001:
   for n,(a,b,_) in raw.items():
    if n.startswith(group) and n.endswith('_'+side):old[n]=math.exp(-distance(p,a,b)**2/.9)
 # Head weighted rigidly above neck, including ears, eyes, cheeks, and muzzle.
 head=smooth(2.1,3.35,y)*smooth(5.2,6.6,z)
 if head>0:
  old={n:w*(1-head) for n,w in old.items()};old['Head']=old.get('Head',0)+head
 # Ears are part of the original continuous coat. Reweight only the pinna tips.
 ear=smooth(8.92,9.78,z)*smooth(1.10,1.88,abs(x))*smooth(2.0,3.25,y)
 if ear>0:
  old={n:w*(1-ear) for n,w in old.items()};n='Ear_'+('L' if x>0 else 'R');old[n]=old.get(n,0)+ear
 # Keep tail tip away from hips, do a clean segment-distance blend.
 tailmask=smooth(4.35,5.3,-y)*smooth(6.45,8,z)
 if tailmask>0:
  scores={n:math.exp(-distance(p,a,b)**2/.26) for n,(a,b,_) in raw.items() if n.startswith('Tail')};tot=sum(scores.values())
  if tot>1e-9:
   old={n:w*(1-tailmask) for n,w in old.items()}
   for n,w in scores.items():old[n]=old.get(n,0)+tailmask*w/tot
 kept=sorted(((n,w) for n,w in old.items() if n in raw and w>1e-6),key=lambda q:-q[1])[:4];tot=sum(w for n,w in kept)
 if not kept:kept=[('Spine',1)];tot=1
 for g in list(v.groups):body.vertex_groups[g.group].remove([v.index])
 for n,w in kept:body.vertex_groups[n].add([v.index],w/tot,'REPLACE')
for o in eyes:
 o.name='Kitten eyes';o.parent=rig
 g=o.vertex_groups.new(name='Head');g.add(list(range(len(o.data.vertices))),1,'REPLACE')
 mod=o.modifiers.new('Kitten skeleton','ARMATURE');mod.object=rig
# Natural kitten eyes: a subtle radial hazel-green iris on the actual curved eye geometry.
# Eye UVs are projected from their front surface, not on a billboard.
N=384
yy,xx=np.mgrid[0:N,0:N];xx=(xx+.5-N/2)/(N/2);yy=(yy+.5-N/2)/(N/2)
r=np.sqrt(xx*xx+yy*yy);ang=np.arctan2(yy,xx);noise=.55+.19*np.sin(87*ang+18*r)+.12*np.sin(43*ang-43*r)+.11*np.sin(141*ang+31*r)
iris=np.empty((N,N,3),dtype=np.float32)
for k,c in enumerate([.37,.34,.22]):iris[:,:,k]=c*(.65+.65*noise)*(1-.28*np.clip((r-.75)/.25,0,1))
# Large but not fully black pupils, and a dark limbal ring.
pupil=np.clip((np.sqrt((xx/.56)**2+(yy/.69)**2)-.94)/.08,0,1)
iris=iris*pupil[:,:,None]+np.array([.013,.012,.010])*(1-pupil[:,:,None]);ring=np.clip((r-.86)/.13,0,1)
iris=iris*(1-.71*ring[:,:,None])
rgba=np.ones((N,N,4),dtype=np.float32);rgba[:,:,:3]=np.clip(iris,0,1)
im=bpy.data.images.new('Kitten iris - procedural',width=N,height=N,alpha=False)
im.pixels.foreach_set(rgba.ravel());im.pack()
mat=bpy.data.materials.new('Kitten natural eyes');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.24;bs.inputs['Metallic'].default_value=0;bs.inputs['Coat Weight'].default_value=.13
tx=nt.nodes.new('ShaderNodeTexImage');tx.image=im;nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
for o in eyes:
 o.data.materials.clear();o.data.materials.append(mat)
 uv=o.data.uv_layers.active or o.data.uv_layers.new()
 for lp in o.data.loops:
  v=P(o.data.vertices[lp.vertex_index].co);x,y,z=v;cx=.736 if x>0 else -.736
  uv.data[lp.index].uv=(.5+(x-cx)/.70,.5+(z-7.587)/.70)
# Closing lids: deform the actual eyelid rim and convex iris geometry together.
# The source has a regular ring of vertices around both eye sockets. The
# deformation is restricted to the front facial surface and fades before the cheeks.
for o in [body]+eyes:
 o.shape_key_add(name='Basis')
 blink=o.shape_key_add(name='Blink')
 for v in o.data.vertices:
  x,y,z=P(v.co);cx=.736 if x>0 else -.736;cz=7.587
  dx,dz=x-cx,z-cz
  if o==body:
   r=math.sqrt((dx/.99)**2+(dz/.92)**2)
   strength=(1-smooth(.36,.79,r))*smooth(4.35,4.82,y)
   # Upper lid comes down farther than the lower lid.
   closeZ=cz-.075
   newZ=z+(closeZ-z)*strength*.96
   blink.data[v.index].co=T((x,y,newZ))
  else:
   # As the fur-lined lids meet, the iris narrows to a dark seam.
   blink.data[v.index].co=T((x,y-.045,cz-.075+dz*.065))
 blink.value=0
# Fine real whisker tubes grown from the source's muzzle, tapered and bound
# to the Head joint. At typical phone viewing distance these remain subtle.
verts=[];faces=[]
for sg in (-1,1):
 for i in range(6):
  a=Vector((sg*(.64+i*.061),5.53-i*.043,6.74+i*.064))
  b=Vector((sg*(2.39+i*.075),4.92-i*.065,6.47+i*.175))
  start=len(verts);segments=9;ring=4
  for j in range(segments+1):
   t=j/segments;p=a.lerp(b,t);p.y+=.17*sin(pi*t);p.z+=.12*sin(pi*t)
   direction=(b-a).normalized();u=direction.cross(Vector((0,0,1))).normalized();v=direction.cross(u).normalized()
   rad=.019*(1-t*.92)
   for k in range(ring):
    angle=(2*pi*k)/ring;verts.append(T(p+(u*cos(angle)+v*sin(angle))*rad))
  for j in range(segments):
   for k in range(ring):
    a0=start+j*ring+k;b0=start+j*ring+(k+1)%ring;c0=b0+ring;d0=a0+ring
    faces.append((a0,b0,c0,d0))
wd=bpy.data.meshes.new('Whisker strands');wd.from_pydata(verts,[],faces);wd.update()
whisk=bpy.data.objects.new('Kitten whiskers',wd);bpy.context.collection.objects.link(whisk);whisk.parent=rig
wm=bpy.data.materials.new('Natural ivory whiskers');wm.diffuse_color=(.68,.64,.55,1);wm.use_nodes=True
bs=wm.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.68,.64,.55,1);bs.inputs['Roughness'].default_value=.72
wd.materials.append(wm);g=whisk.vertex_groups.new(name='Head');g.add(list(range(len(verts))),1,'REPLACE')
mod=whisk.modifiers.new('Kitten skeleton','ARMATURE');mod.object=rig;objs.append(whisk)
# Animate the rig. Each clip preserves the same single continuous coat + eye skin.
rest={b.name:b.matrix_local.copy() for b in rigdat.bones}
def restpose():return {n:m.copy() for n,m in rest.items()}
def target(n,h,t):
 a,b,_=raw[n];dh,dt=T(h),T(t);dr=T(b)-T(a)
 q=dr.rotation_difference(dt-dh)
 M=q.to_matrix().to_4x4()@rest[n].to_3x3().to_4x4();M.translation=dh;return M
def pose_point(n,p,targetpose):return P(targetpose[n]@rest[n].inverted()@T(p))
def rotate_about(p,origin,angle):
 y,z=p[1]-origin[1],p[2]-origin[2]
 return Vector((p[0],origin[1]+y*cos(angle)-z*sin(angle),origin[2]+y*sin(angle)+z*cos(angle)))
# Cache complete body coordinates and normalized skin weights. For the
# low chest-down rest pose, measure its supporting surface after skinning, not
# a bounding box of the upright kitten.
sleep_vertices=np.array([[*v.co,1.] for v in body.data.vertices],dtype=np.float64)
sleep_weights={}
for v in body.data.vertices:
 for group in v.groups:
  n=body.vertex_groups[group.group].name
  if n in raw and group.weight>1e-6:
   if n not in sleep_weights:sleep_weights[n]=[]
   sleep_weights[n].append((v.index,group.weight))
sleep_weights={n:(np.array([i for i,w in vals]),np.array([w for i,w in vals])) for n,vals in sleep_weights.items()}
def ground_sleep(p):
 transformed=np.zeros((len(sleep_vertices),4))
 for n,(indices,w) in sleep_weights.items():
  m=np.array(p[n]@rest[n].inverted())
  transformed[indices]+=(sleep_vertices[indices]@m.T)*w[:,None]
 # A tiny floor clearance avoids clipping the soft sleeping pad.
 correction=.0035-float(np.min(transformed[:,2]))
 move=Matrix.Translation(Vector((0,0,correction)))
 return {n:move@m for n,m in p.items()}

def local_clip_pose(kind,t):
 # Build all world-space anatomical points in the original coordinate system,
 # and then solve each pair of leg segments with fixed lengths.
 p=restpose();cycle=2*pi*t
 walking=kind in ('Walk','Trot','Run')
 seated=kind in ('Sit','Groom','Pet')
 resting=kind=='Doze'
 eating=kind=='Eat'
 gait=GAIT['gaits'].get(kind)
 turn=kind.startswith('Turn')
 # The root rotates through a shared, eased angle. Each paw remains
 # planted in world space until its own short swing, then plants at
 # the new heading. Inverse root rotation converts that path to rig space.
 delta=(1 if kind.startswith('TurnLeft') else -1)*math.radians(int(kind[-2:])) if turn else 0
 smoothstep=lambda u:clamp(u)**2*(3-2*clamp(u))
 yaw_progress=smoothstep(t)
 def rotate_xy(v,ang):
  return Vector((v.x*cos(ang)-v.y*sin(ang),v.x*sin(ang)+v.y*cos(ang),v.z))
 # Forepaw leads the turn, opposite hind and outer fore follow, then
 # the remaining hind paw catches up. Reverse for the other direction.
 turn_order=['Front_Paw_L','Hind_Paw_R','Front_Paw_R','Hind_Paw_L'] if delta>0 else ['Front_Paw_R','Hind_Paw_L','Front_Paw_L','Hind_Paw_R']

 # Keep paws reachable at contact by slightly lowering the torso; the
 # gallop uses separate fore/hind compression rather than a sped-up walk.
 bodybob=(.065*sin(2*cycle) if kind=='Walk' else .10*sin(2*cycle) if kind=='Trot' else .19*sin(cycle)) if walking else .045*sin(cycle)
 crouch=gait['crouch'] if walking else .38*sin(pi*t) if turn else 0
 hipCompression=.13*sin(cycle) if kind=='Run' else 0
 chestCompression=-.13*sin(cycle) if kind=='Run' else 0
 # torso pitch: hips sit lower while front paws remain grounded
 hipd=Vector((0,0,bodybob-crouch+hipCompression- (3.26 if resting else 2.35 if seated else 0)))
 chestd=Vector((0,0,bodybob-3.02 if resting else bodybob-.56 if eating else bodybob-.25 if seated else bodybob-crouch+chestCompression))
 for n,f in [('Hips',0),('Spine',.45),('Chest',.85)]:
  h,tail,_=raw[n];h=h+hipd.lerp(chestd,f);tail=tail+hipd.lerp(chestd,min(1,f+.45))
  p[n]=target(n,h,tail)
 # Neck and head: flex continuously, not a disconnected head.
 neckbase=pose_point('Chest',raw['Neck1'][0],p)
 rot=(-1.13+.045*sin(cycle*2) if eating else .12 if seated else .06*sin(cycle))
 if kind=='Groom':rot=-.36+.10*sin(cycle*2)
 if kind=='Doze':rot=-.65+.012*sin(cycle)
 if kind=='Meow':rot=.12+.10*sin(cycle)
 if kind=='Pet':rot=.08+.13*sin(cycle)
 prev=neckbase
 yaw=(.27+.06*sin(cycle)) if kind=='Groom' else -.09 if resting else delta*.26*sin(pi*t) if turn else 0
 for n in ('Neck1','Neck2','Head'):
  a,b,_=raw[n];d=b-a;d=rotate_about(d,Vector((0,0,0)),rot*(.85 if n!='Head' else .58))
  if yaw:d=Vector((d.x*cos(yaw)-d.y*sin(yaw),d.x*sin(yaw)+d.y*cos(yaw),d.z))
  tail=prev+d;p[n]=target(n,prev,tail);prev=tail
 # Small independent ear rotations follow the head and signal attention.
 for side,sg in [('L',1),('R',-1)]:
  n='Ear_'+side;a,b,_=raw[n];h=pose_point('Head',a,p);tail=pose_point('Head',b,p);d=tail-h
  flick=(.06*sin(cycle+sg*.7) if kind in ('Idle','Pet','Meow') else .025*sin(cycle+sg))
  if resting:flick=-.025+.010*sin(cycle*2+sg)
  d.x+=sg*flick;d.y+=flick*.45
  p[n]=target(n,h,h+d.normalized()*(b-a).length)
 # Two-link analytic IK. Knees/elbows stay toward anatomically correct bend.
 def ik(a,c,l1,l2,knee_dir):
  d=c-a;dist=d.length
  if dist<.001:d=Vector((0,0,-1));dist=1
  n=d.normalized();dist=min(max(dist,abs(l1-l2)+.01),l1+l2-.01);c=a+n*dist
  along=(l1*l1-l2*l2+dist*dist)/(2*dist);h=math.sqrt(max(0,l1*l1-along*along))
  bend=knee_dir-knee_dir.dot(n)*n
  if bend.length<.001:bend=Vector((0,1,0))
  return a+n*along+bend.normalized()*h,c
 for side,sg in [('L',1),('R',-1)]:
  for front in (True,False):
   prefix='Front' if front else 'Hind';upper=prefix+'_Upper_'+side;lower=prefix+'_Lower_'+side;paw=prefix+'_Paw_'+side
   a0,b0,_=raw[upper];b0,c0,_=raw[lower];pa,pe,_=raw[paw]
   upperHead=pose_point(raw[upper][2],a0,p)
   # Lateral-sequence four-beat walk, diagonal two-beat trot and
   # asymmetrical gallop each have their own touchdown and stance.
   # Stance travels back at constant velocity; swing floats forward.
   dy=lift=0
   if walking:
    ph=(t-gait['contacts'][paw])%1
    stride=gait['stride'];stance=gait['stance']
    if ph<stance:dy=stride*(.5-ph/stance)
    else:
     u=(ph-stance)/(1-stance)
     # Ease the horizontal swing near touch-down and lift-off.
     dy=stride*(-.5+u*u*(3-2*u))
     lift=gait['lift']*sin(pi*u)**1.25
   if seated and not front:dy=1.0
   if resting:
    # Tuck hind limbs under the hips. One forepaw
    # reaches toward the chin; the farther paw rests just behind it.
    dy=(1.18 if side=='L' else 1.03) if front else 1.0
    lift=0
   foot=pa+Vector(((0),dy,lift))
   if turn:
    ix=turn_order.index(paw)
    u=clamp((t-ix*.235)/.295)
    # Turn progress is continuous while all four paws step in sequence.
    # In anatomical rig space the anchored target counter-rotates the root.
    swing=smoothstep(u)
    w=rotate_xy(pa,delta*swing)
    foot=rotate_xy(w,-delta*yaw_progress)
    foot.z+=.9*sin(pi*u)**1.3

   if front:
    goal=foot; l1=(b0-a0).length;l2=(c0-b0).length
   else:
    hockDelta=raw['Hind_Pastern_'+side][1]-raw['Hind_Pastern_'+side][0]
    if seated:hockDelta=Vector((0,.55,-.78))
    if resting:hockDelta=Vector((0,.54,-.79))
    goal=foot-hockDelta
    l1=(b0-a0).length;l2=(c0-b0).length
   knee,end=ik(upperHead,goal,l1,l2,Vector((0,-1 if front else 1,0)))
   p[upper]=target(upper,upperHead,knee);p[lower]=target(lower,knee,end)
   if not front:
    n='Hind_Pastern_'+side;foot=end+hockDelta;p[n]=target(n,end,foot)
   else:foot=end
   pawTail=foot+(rotate_xy(pe-pa,delta*(swing-yaw_progress)) if turn else pe-pa)
   p[paw]=target(paw,foot,pawTail)
 # Tail follows the hips with a soft lateral wave, articulated segment by segment.
 prev=pose_point('Hips',raw['Tail1'][0],p)
 for i in range(1,6):
  n='Tail'+str(i);a,b,_=raw[n];d=b-a;d.x+=.16*sin(cycle+i*.6)*(i/2)
  if resting:
   # Lay the tail beside the tucked hind legs, tracing a gentle arc.
   d=Vector(((.10,.16,.25,.55,.85)[i-1],(-.78,-.72,-.46,-.32,.05)[i-1],(-.64,-.67,-.83,-.64,-.22)[i-1]))
  d=d.normalized()*(b-a).length
  tail=prev+d;p[n]=target(n,prev,tail);prev=tail
 if resting:
  # A subtle asymmetry avoids a perfectly mirrored resting pose.
  # The real weighted surface supports it.
  roll=Matrix.Rotation(math.radians(2),4,'Y')
  p={n:roll@m for n,m in p.items()}
  # Counter-roll the neck slightly so the cheek stays level. Both
  # ear joints follow the same coherent head transform.
  pivot=p['Neck1'].translation.copy()
  soften=Matrix.Translation(pivot)@Matrix.Rotation(math.radians(-2),4,'Y')@Matrix.Translation(-pivot)
  for n in ('Neck1','Neck2','Head','Ear_L','Ear_R'):p[n]=soften@p[n]
  p=ground_sleep(p)
 return p
# Export named NLA clips for Three.js.AnimationMixer.
rig.animation_data_create()
def transition_pose(kind,t):
 # Interpolate in bone-local coordinates; never squash limbs or blend
 # unrelated models. Delay the head tuck slightly until the chest lowers.
 a=local_clip_pose('Idle',0)
 b=local_clip_pose('Doze',0)
 u=t if kind=='LieDown' else 1-t
 out={}
 for n,(_,_,parent) in raw.items():
  f=u
  if n in ('Neck1','Neck2','Head','Ear_L','Ear_R'):
   f=max(0,min(1,(u-.12)/.88))
  f=f*f*(3-2*f)
  ma=a[n] if parent is None else a[parent].inverted()@a[n]
  mb=b[n] if parent is None else b[parent].inverted()@b[n]
  la,qa,sa=ma.decompose();lb,qb,sb=mb.decompose()
  m=Matrix.LocRotScale(la.lerp(lb,f),qa.slerp(qb,f),sa.lerp(sb,f))
  out[n]=m if parent is None else out[parent]@m
 return ground_sleep(out)
def addclip(name,duration,frames=25):
 act=bpy.data.actions.new(name);rig.animation_data.action=act
 prevQ={}
 for step in range(frames):
  t=step/(frames-1);frame=round(t*duration*30)
  mats=transition_pose(name,t) if name in ('LieDown','WakeUp') else local_clip_pose(name,t)
  for n,(a,b,parent) in raw.items():
   local=rest[n] if not parent else rest[parent].inverted()@rest[n]
   desired=mats[n] if not parent else mats[parent].inverted()@mats[n]
   basis=local.inverted()@desired
   b=rig.pose.bones[n];loc,q,scale=basis.decompose()
   if n in prevQ and q.dot(prevQ[n])<0:q.negate()
   prevQ[n]=q.copy();b.rotation_mode='QUATERNION';b.location=loc;b.rotation_quaternion=q;b.scale=scale
   b.keyframe_insert(data_path='location',frame=frame,group=n)
   b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=n)
   b.keyframe_insert(data_path='scale',frame=frame,group=n)
 for fc in act.fcurves:
  for key in fc.keyframe_points:key.interpolation='LINEAR'
 rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=name;strip=track.strips.new(name,0,act);track.mute=True
for n,d in [('Idle',2.4),('Walk',1.05),('Trot',.72),('Run',.58),('Sit',2.4),('Meow',1.4),('Eat',1.5),('Groom',1.9),('Doze',2.6),('Pet',1.8),('LieDown',1.4),('WakeUp',1.1),('TurnLeft15',.6),('TurnRight15',.6),('TurnLeft30',.8),('TurnRight30',.8)]:
 if n in GAIT['gaits']:
  f=GAIT['gaits'][n]['frames'];addclip(n,f/GAIT['fps'],f+1)
 elif n in ('LieDown','WakeUp') or n.startswith('Turn'):addclip(n,d,round(d*30)+1)
 else:addclip(n,d,25)
# Reset bind pose; tracks are intentionally muted until export.
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
for tr in rig.animation_data.nla_tracks:tr.mute=False
bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for o in [rig]+objs:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=OUTPUT,export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_materials='EXPORT',export_image_format='JPEG')
print('EXPORT COMPLETE',OUTPUT,flush=True)
