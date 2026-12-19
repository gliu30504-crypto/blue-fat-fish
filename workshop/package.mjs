// Run after the legacy audit so old downloads remain available under explicit names.
import {readFileSync,writeFileSync,renameSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pack, tree} from '../scripts/files.ts';
import './build.mjs';
const out='dist/packages/';
const site=tree('dist/workshop');
for (const name of ['site','skill']) {
 const file='blue-fat-fish-'+name+'.zip';
 renameSync(out+file,out+'legacy-'+file);
 writeFileSync(out+file,name==='site'?pack(site):site[file]);
}
const checks=readdirSync(out).filter(name=>name!=='SHA256SUMS.txt').sort().map(
 name=>createHash('sha256').update(readFileSync(out+name)).digest('hex')+'  '+name);
writeFileSync(out+'SHA256SUMS.txt',checks.join('\n')+'\n');
