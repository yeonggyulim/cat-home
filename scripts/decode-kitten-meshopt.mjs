import fs from 'node:fs';
import {MeshoptDecoder} from '../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
const input=fs.readFileSync(process.argv[2]);const jlen=input.readUInt32LE(12),j=JSON.parse(input.subarray(20,20+jlen)),bin=input.subarray(20+jlen+8);
const chunks=[];let offset=0;
for(const v of j.bufferViews){
 let buf;
 const ext=v.extensions?.EXT_meshopt_compression;
 if(ext){buf=Buffer.alloc(v.byteLength);MeshoptDecoder.decodeGltfBuffer(buf,ext.count,ext.byteStride,bin.subarray(ext.byteOffset,ext.byteOffset+ext.byteLength),ext.mode,ext.filter||'NONE');delete v.extensions.EXT_meshopt_compression;if(!Object.keys(v.extensions).length)delete v.extensions}
 else buf=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
 v.buffer=0;v.byteOffset=offset;chunks.push(buf);offset+=buf.length;let pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}
}
j.buffers=[{byteLength:offset}];j.extensionsUsed=j.extensionsUsed.filter(x=>x!=='EXT_meshopt_compression');j.extensionsRequired=j.extensionsRequired.filter(x=>x!=='EXT_meshopt_compression');
const json=Buffer.from(JSON.stringify(j));const jp=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),b=Buffer.concat(chunks),hdr=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
hdr.write('glTF');hdr.writeUInt32LE(2,4);hdr.writeUInt32LE(12+8+jp.length+8+b.length,8);jh.writeUInt32LE(jp.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(b.length);bh.writeUInt32LE(0x004e4942,4);fs.writeFileSync(process.argv[3],Buffer.concat([hdr,jh,jp,bh,b]));
