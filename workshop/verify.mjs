import assert from 'node:assert/strict';
import {readFileSync, lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveLanguage, englishPoses, englishGallery} from './language.js';
import {gallery} from './catalog.js';
import {poses, splitLines} from './paint.js';

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const prefix='.agents/skills/blue-fat-fish/';
const approved=JSON.parse(read('workshop/approved.json'));
const findAssets=new Set([...gallery,...poses].map(item=>item.id));
const declared=new Set();
assert.equal(gallery.length,24);
assert.equal(new Set(gallery.map(item=>item.id)).size,24);
assert.equal(poses.length,10);
assert.equal(findAssets.size,27);
for(const id of findAssets){
  assert.match(id,/^[a-z][a-z0-9_]*$/);
  for(const f of ['originals/'+id+'.png','workshop/img/'+id+'.webp','workshop/thumb/'+id+'.webp']) declared.add(f);
}
const skill=read(prefix+'SKILL.md').toString();
const names=new Set(Array.from(skill.matchAll(/assets\/([a-z_0-9]+\.webp)/g),m=>m[1]));
assert.equal(names.size,7);
for(const name of names){
  const file=prefix+'assets/'+name;
  declared.add(file);
  assert.ok(read(file).equals(read('workshop/img/'+name)),file);
}
assert.deepEqual([...declared].sort(),Object.keys(approved).sort());
for(const path of declared){
  assert.ok(lstatSync(new URL(path,root)).isFile(),path);
  const data=read(path);
  assert.equal(createHash('sha256').update(data).digest('hex'),approved[path],path);
  if(path.endsWith('.png')){
    assert.equal(data.subarray(1,4).toString(),'PNG');
    assert.ok(data.readUInt32BE(16)>900 && data.readUInt32BE(20)>900);
  }else assert.equal(data.subarray(8,12).toString(),'WEBP');
}
assert.equal(resolveLanguage('en','zh','zh-CN'),'en');
assert.equal(resolveLanguage('zh','en','en-US'),'zh');
assert.equal(resolveLanguage('invalid','zh','en-GB'),'zh');
assert.equal(resolveLanguage(null,'en','zh-TW'),'en');
assert.equal(resolveLanguage(null,'invalid','zh-Hant'),'zh');
assert.equal(resolveLanguage(null,null,'en-GB'),'en');
assert.equal(resolveLanguage(null,null,'fr-FR'),'en');
assert.equal(resolveLanguage(null,null,''),'zh');
assert.deepEqual(Object.keys(englishGallery).sort(),gallery.map(it=>it.id).sort());
for(const [name,keywords] of Object.values(englishGallery)){
  assert.ok(name.trim() && keywords.trim());
}
for(const p of poses){
  const en=englishPoses[p.id];
  assert.ok(en.label);
  assert.equal(en.lines.length,p.lines.length,p.id);
  for(const line of en.lines){
    assert.ok(line.trim() && line.length<=32,line);
    assert.equal(splitLines(line).join(' '),line);
  }
  assert.ok(p.lines.length>=3);
  for(const s of p.lines) assert.equal(splitLines(s).join(''),s);
}
assert.deepEqual(splitLines('在写了\n真的在写了'),['在写了','真的在写了']);
assert.deepEqual(splitLines('  '),[]);
assert.deepEqual(splitLines('Desk duty\nagain!'),['Desk duty','again!']);
assert.equal(splitLines('I really did finish that').join(' '),'I really did finish that');
for(const file of ['index.html','studio.js','language.js','catalog.js','paint.js','studio.css','check.html']){
  const source=read('workshop/'+file).toString();
  assert.doesNotMatch(source,/drive\.google\.com|chatgpt\.site|@gmail\.|OPENAI_API_KEY|\/workspace\/|libfile_|data:application\/zip/i);
}
console.log('Verified 27 original PNGs, 54 web assets, 7 references and 10 poses.');
