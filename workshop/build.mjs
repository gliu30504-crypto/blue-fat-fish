import {readFileSync,writeFileSync,copyFileSync,mkdirSync,renameSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {crc32} from 'node:zlib';

const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
if(process.argv.includes('--review')){
  execFileSync(process.execPath,['scripts/build.ts',...process.argv.slice(2)],{stdio:'inherit'});
  process.exit(0);
}
await import('./verify.mjs');
const dir=resolve('dist/workshop'),temp=dir+'.building-'+process.pid;
const approved=JSON.parse(readFileSync('workshop/approved.json','utf8'));
const prefix='.agents/skills/blue-fat-fish/';
const chosen=['SKILL.md','agents/openai.yaml','assets/README.md',...Object.keys(approved).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))];
// Small, deterministic store-only ZIP for the seven already compressed pictures and instructions.
function makeZip(){
  const local=[],central=[];
  let offset=0;
  for(const file of chosen){
    const name=Buffer.from('blue-fat-fish/'+file),data=readFileSync(prefix+file);
    const h=Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x2821,12);
    h.writeUInt32LE(crc32(data),14);h.writeUInt32LE(data.length,18);
    h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
    const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);
    h.copy(entry,6,4,30);entry.writeUInt32LE(offset,42);
    central.push(entry,name);local.push(h,name,data);offset+=h.length+data.length+name.length;
  }
  const directory=Buffer.concat(central),end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(chosen.length,8);end.writeUInt16LE(chosen.length,10);
  end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}
const inputs=['index.html','studio.css','studio.js','language.js','paint.js','catalog.js','fonts/BffRound.woff2','fonts/OFL.txt','fonts/Round-OFL.txt','fonts/ZCOOLKuaiLe-Regular.ttf','fonts/README.md',...Object.keys(approved).filter(k=>k.startsWith('workshop/')).map(k=>k.slice('workshop/'.length))];
try {
  for(const name of inputs){
    const dest=join(temp,name);mkdirSync(dirname(dest),{recursive:true});
    copyFileSync(join('workshop',name),dest);
  }
  copyFileSync('studio.html',join(temp,'offline.html'));
  writeFileSync(join(temp,'blue-fat-fish-skill.zip'),makeZip());
  writeFileSync(join(temp,'.nojekyll'),'');
  rmSync(dir,{recursive:true,force:true});renameSync(temp,dir);
  console.log('Built dist/workshop');
} finally {rmSync(temp,{recursive:true,force:true})}
