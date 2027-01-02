"""Finish the existing licensed kitten's UV coat and iris, retaining its exact skinned geometry.
Run after rig-full-kitten.py. No new model or image is downloaded.
"""
import io,json,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import distance_transform_edt

source,dest=map(Path,sys.argv[1:3]); raw=source.read_bytes(); n=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+n]); binary=raw[28+n:]; old_views=[dict(v) for v in g['bufferViews']]
def view(i):
 v=old_views[i];o=v.get('byteOffset',0);return binary[o:o+v['byteLength']]
def accessor(i):
 a=g['accessors'][i]; typ={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]; count={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.frombuffer(view(a['bufferView']),dtype=typ,offset=a.get('byteOffset',0),count=a['count']*count).reshape(-1,count)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def embedded(texture):
 img=g['images'][g['textures'][texture]['source']];return img['bufferView'],Image.open(io.BytesIO(view(img['bufferView']))).convert('RGB')
def encode(a):
 out=io.BytesIO();Image.fromarray(np.uint8(np.clip(a,0,255))).save(out,format='JPEG',quality=93,subsampling=0,optimize=True);return out.getvalue()
body=next(m for m in g['materials'] if m['name']=='body');coat_i,coat=embedded(body['pbrMetallicRoughness']['baseColorTexture']['index']);w,h=coat.size
primitive=g['meshes'][0]['primitives'][0];pos=accessor(primitive['attributes']['POSITION'])/.031;uv=accessor(primitive['attributes']['TEXCOORD_0'])*[w,h]-.5;tri=accessor(primitive['indices']).reshape(-1,3)
# Rasterize UV surface coordinates exactly once, then use physical coat regions,
# not image-space painting or arbitrary UV rectangle guesses. Marking boundaries
# feather at anatomical coordinates across every UV seam.
xyz=np.zeros((h,w,3),dtype=np.float32);covered=np.zeros((h,w),bool)
for idx in tri:
 t=uv[idx];a,b,c=t;delta=np.array([b-a,c-a]).T;den=np.linalg.det(delta)
 if abs(den)<1e-7:continue
 lo=np.maximum(np.floor(t.min(axis=0)).astype(int),0);hi=np.minimum(np.ceil(t.max(axis=0)).astype(int),[w-1,h-1]);
 if np.any(hi<lo):continue
 yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];P=np.stack((xx-a[0],yy-a[1]),axis=-1)@np.linalg.inv(delta).T;q,r=P[...,0],P[...,1];sel=(q>=-0.002)&(r>=-0.002)&(q+r<=1.002)
 if not np.any(sel):continue
 loc=(yy[sel],xx[sel]);xyz[loc]=pos[idx[0]]+q[sel,None]*(pos[idx[1]]-pos[idx[0]])+r[sel,None]*(pos[idx[2]]-pos[idx[0]]);covered[loc]=True
near=distance_transform_edt(~covered,return_distances=False,return_indices=True);xyz=xyz[near[0],near[1]]
x,z,y=np.moveaxis(xyz,-1,0);ax=np.abs(x)
# Soft natural cream socks, chest and lower muzzle. Asymmetric fuzzy boundaries
# follow existing fur grain; protect nasal leather/eye rims/paw pads.
a=np.asarray(coat,dtype=np.float32);lum=a@np.array([.2126,.7152,.0722]);soft=np.asarray(coat.convert('L').filter(ImageFilter.GaussianBlur(9)),float);grain=lum-soft
# Correct the dark baked lighting without erasing fine coat strands or tabby markings.
v=np.clip(soft+.88*grain,0,255)
anchors=[0,42,82,120,155,195,255]
ramp=np.stack([np.interp(v,anchors,c) for c in ([45,105,148,190,218,240,252],[30,67,100,143,174,202,242],[23,46,69,100,128,163,223])],axis=-1)
cream=np.stack([np.interp(v,anchors,c) for c in ([55,132,177,209,231,243,254],[43,115,161,191,216,232,251],[34,94,138,168,193,213,239])],axis=-1)
# Height in original feline rest pose; front is +y. Small transition noise from
# the source texture keeps markings feathery rather than sharp painted bands.
fuzz=np.clip(grain/42,-.3,.3)
socks=(1-smooth(.97+fuzz,1.82+fuzz,z))
bib=smooth(1.6,2.9,y)*(1-smooth(1.08,1.86,ax))*(1-smooth(6.5,7.45,z))*smooth(2.0,3.8,z)
muzzle=smooth(4.35,5.0,y)*(1-smooth(7.15+fuzz,7.63+fuzz,z))*smooth(6.2,6.7,z)*(1-smooth(1.08,1.87,ax))
white=np.maximum.reduce([socks,bib,muzzle]); white=np.clip(white,0,1)
out=ramp*(1-white[...,None])+cream*white[...,None]
# Retain the original cool pink nose and dark eye rim instead of recoloring
# anatomical details orange. Only a localized, darkness-gated mask is used.
nose=(1-smooth(.28,.46,ax))*smooth(5.08,5.36,y)*smooth(6.70,6.94,z)*(1-smooth(7.34,7.56,z))
# Preserve the source's darkest texture features and nose/pad hue.
protect=np.maximum(nose,(1-smooth(31,70,lum))*.66);pad=(1-smooth(.08,.36,z))*(1-smooth(75,110,lum));protect=np.maximum(protect,pad*.78)
original=np.clip(a*1.10+5,0,255);out=out*(1-protect[...,None])+original*protect[...,None]
# Subtle variance remains from the original diffuse: no artificial cartoon fill.
out=np.clip(out+.18*(a-lum[...,None]),0,255)
eye=next(m for m in g['materials'] if m['name']=='Kitten natural eyes');eye_i,iris=embedded(eye['pbrMetallicRoughness']['baseColorTexture']['index']);e=np.asarray(iris,float);el=e@np.array([.2126,.7152,.0722]);iris_mask=smooth(20,47,el);bright=np.clip(e*1.37+[9,12,10],0,255);e=e*(1-iris_mask[...,None])+bright*iris_mask[...,None]
# Keep the existing fine fur normal vectors but reduce over-sharpened appearance.
body['normalTexture']['scale']=.62;body['pbrMetallicRoughness']['roughnessFactor']=.79
eye['pbrMetallicRoughness']['roughnessFactor']=.21
patch={coat_i:encode(out),eye_i:encode(e)}
buf=bytearray()
for i,v in enumerate(g['bufferViews']):
 data=patch.get(i,view(i));v['byteOffset']=len(buf);v['byteLength']=len(data);buf+=data;buf+=b'\0'*((-len(buf))%4)
g['buffers'][0]['byteLength']=len(buf);js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
dest.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf)
print('UV coverage:',round(covered.mean()*100,1),'%; cream marking:',round(white[covered].mean()*100,1),'%; source/finished mean RGB:',a[covered].mean(axis=0).round(1),out[covered].mean(axis=0).round(1))
# Validate the untouched rig data after writing the repacked GLB.
result=dest.read_bytes();size=struct.unpack_from('<I',result,12)[0];out_g=json.loads(result[20:20+size]);out_b=result[28+size:]
for i,v in enumerate(out_g['bufferViews']):
 if i not in patch:
  start=v.get('byteOffset',0);assert out_b[start:start+v['byteLength']]==view(i),f'Unexpected change to non-color buffer {i}'
