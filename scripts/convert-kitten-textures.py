"""Convert EXT_texture_webp to ordinary embedded PNG for Blender."""
import json, struct, io, sys
from PIL import Image
src,dest=sys.argv[1:]
with open(src,'rb') as f:
 f.read(12);n,t=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));sz,t=struct.unpack('<II',f.read(8));binary=f.read(sz)
buf=bytearray(); image_views={im['bufferView'] for im in j['images']}
for i,v in enumerate(j['bufferViews']):
 data=binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 if i in image_views:
  im=Image.open(io.BytesIO(data));o=io.BytesIO();im.save(o,format='PNG');data=o.getvalue()
 v['byteOffset']=len(buf);v['byteLength']=len(data);buf+=data;buf+=b'\0'*((-len(buf))%4)
for im in j['images']:im['mimeType']='image/png'
for tex in j['textures']:
 if 'EXT_texture_webp' in tex.get('extensions',{}):tex['source']=tex['extensions'].pop('EXT_texture_webp')['source'];tex.pop('extensions',None)
for key in ('extensionsUsed','extensionsRequired'):
 if 'EXT_texture_webp' in j.get(key,[]):j[key].remove('EXT_texture_webp')
j['buffers']=[{'byteLength':len(buf)}];data=json.dumps(j,separators=(',',':')).encode();data+=b' '*((-len(data))%4)
with open(dest,'wb') as f:f.write(struct.pack('<4sII',b'glTF',2,12+8+len(data)+8+len(buf))+struct.pack('<II',len(data),0x4e4f534a)+data+struct.pack('<II',len(buf),0x004e4942)+buf)
