import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
// BodyParts3D 4.0 / DBCLS, CC BY 4.0; GLB prepared by OrganUI.
// Exact digest from upstream manifest; no unverified model is bundled.
const url='https://raw.githubusercontent.com/organui/brain-3d/main/public/models/brain.glb';
const digest='1e8d62f8579c195a85cf81790cd74b7d1d158e182f418767668089e209f0c478';
const target='public/models/amcf-brain.glb';
const valid=b=>b.length===5865004&&createHash('sha256').update(b).digest('hex')===digest;
let bytes;try{bytes=await readFile(target);}catch{}
if(!bytes||!valid(bytes)){
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Anatomical asset HTTP '+response.status);
 bytes=Buffer.from(await response.arrayBuffer());
 if(!valid(bytes))throw Error('Anatomical asset checksum mismatch');
}
if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2)throw Error('Invalid GLB');
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
if(doc.extensionsRequired?.length)throw Error('Unexpected required GLB extensions: '+doc.extensionsRequired.join(','));
if(doc.buffers?.some(b=>b.uri)||doc.images?.some(i=>i.uri))throw Error('External asset references forbidden');
const names=(doc.nodes||[]).filter(n=>n.mesh!=null).map(n=>n.name||'');
console.log('AMCF anatomical model verified:',bytes.length,'bytes; meshes:',names.join(', '));
await mkdir('public/models',{recursive:true});
await writeFile(target,bytes);
