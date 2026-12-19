import {createServer} from 'node:http';
import {createReadStream,realpathSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {execFileSync} from 'node:child_process';
if(process.argv.includes('--review')){
  execFileSync(process.execPath,['scripts/preview.ts',...process.argv.slice(2)],{stdio:'inherit'});
  process.exit(0);
}
const {values}=parseArgs({options:{port:{type:'string',default:'4173'}}});
const base=realpathSync(fileURLToPath(new URL('../dist/workshop',import.meta.url)));
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.zip':'application/zip','.txt':'text/plain; charset=utf-8'};
const port=Number(values.port);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
createServer((req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
    const pathname=new URL(req.url,'http://localhost').pathname;
    const path=realpathSync(resolve(base,pathname==='/'?'index.html':'.'+decodeURIComponent(pathname)));
    if(!path.startsWith(base+sep)||!statSync(path).isFile())throw Error();
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else createReadStream(path).pipe(res);
  } catch{res.writeHead(404).end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
