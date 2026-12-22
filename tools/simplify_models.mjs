// Run after bake_ldraw.py: npm i meshoptimizer@0.22 && node tools/simplify_models.mjs 4 write
// Drops about half of each set model's triangles; 4 = allowed drift in file units (2 per LDU).
import { MeshoptSimplifier as S } from 'meshoptimizer';
import fs from 'fs'; import zlib from 'zlib';
await S.ready;
const dir=new URL('../assets/models/', import.meta.url).pathname, [ , , err='4', write]=process.argv;
const idx=JSON.parse(fs.readFileSync(dir+'index.json'));
for (const [name,m] of Object.entries(idx)) {
  const raw=zlib.gunzipSync(fs.readFileSync(dir+name+'.bin.gz')); const a=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2);
  const out=[]; let before=a.length/9, start=0;
  for (const r of m.ranges) {
    const [, , s, c]=r, map=new Map(), pos=[], ind=new Uint32Array(c);
    for (let i=0;i<c;i++){ const k=(s+i)*3, key=a[k]+','+a[k+1]+','+a[k+2]; let v=map.get(key); if(v===undefined){v=pos.length/3; map.set(key,v); pos.push(a[k],a[k+1],a[k+2]);} ind[i]=v; }
    const [res]=S.simplify(ind,new Float32Array(pos),3,3,+err,['ErrorAbsolute']);
    for (const v of res) out.push(pos[v*3],pos[v*3+1],pos[v*3+2]);
    r[2]=start; r[3]=res.length; start+=res.length;
  }
  console.log(name,before,'->',out.length/9);
  if(write) fs.writeFileSync(dir+name+'.bin.gz', zlib.gzipSync(Buffer.from(Int16Array.from(out).buffer),{level:9}));
}
if(write) fs.writeFileSync(dir+'index.json',JSON.stringify(idx));
