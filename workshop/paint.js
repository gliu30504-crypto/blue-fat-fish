import {t} from './language.js';
// Coordinates in the original 400-unit composition. Keep the artwork intact and
// clip only the old lettering when laying out an editable version.
export const poses=[
 {id:'hoard',label:'抱走金币',lines:['你的额度归我了','谁说我白吃了','谢谢老板！','先替你保管','再来亿点token']},
 {id:'typing',label:'趴键盘',lines:['在写了在写了','我没睡','梦里改好了','再给我五分钟','思考中……']},
 {id:'panic',label:'被抓包',lines:['你怎么回来了','完了，被发现了','我能解释！','你先别急','这题超纲了']},
 {id:'bite',label:'偷吃',lines:['就吃了一点点','我真没偷吃','还剩一粒','碗自己空的'],box:[0,55,400,400],clip:'M0 104H92L104 95L129 82L156 82Q172 54 201 58Q234 54 241 82H265L322 99L400 103V400H0Z'},
 {id:'just_eat_rice',label:'叉腰',lines:['就吃白饭～','理不直气也壮','怎么啦','夸我！','我超厉害'],box:[36,79,360,398],clip:'M0 149H107L128 132L146 114L175 101L180 91Q194 76 225 82L246 98L263 105L286 119L304 134L337 144H400V400H0Z'},
 {id:'more_tokens_please',label:'求投喂',lines:['我要吃更多token','再给一口嘛','求求你啦','可以嘛？','拜托拜托'],box:[6,58,394,400],clip:'M0 111H62L89 130L94 130L104 117L110 109L120 97L145 79L153 78Q170 51 206 61L221 76L248 82L275 92L295 108L303 126L321 132L344 115H400V400H0Z'},
 {id:'roadside_whale',label:'趴地',lines:['我是路边鱼','鱼生艰难','我不干了','已读乱回','累趴了'],pos:'bottom',box:[0,13,400,294],clip:'M0 0H400V288H327L272 291H222L169 291L139 293H72L65 290H0Z'},
 {id:'cry_first',label:'哭出声',lines:['我先哭了','我哪儿错了','呜呜呜','坏用户！'],box:[20,80,378,394],clip:'M0 131L52 125L76 108L116 108Q147 64 184 88L194 91L225 91L251 104L280 110L310 110L341 128H400V400H0Z'},
 {id:'token_robbery',label:'伸手',lines:['打劫，给我token','交出来吧','说好的饭呢','拿来吧你'],pos:'bottom',box:[43,0,363,315],clip:'M0 0H400V301H260L254 309L231 308L217 297L178 297L162 299L151 311H125L108 300H0Z'},
 {id:'crying_with_luggage',label:'离家出走',lines:['这就走','你倒是拦我啊','没人疼的鱼','我去流浪了']}
];
export function canvas(w=1254,h=w){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
const cache=new Map();
export function load(id,thumb=false){
 const url=id.startsWith('blob:')?id:(thumb?'thumb/':'img/')+id+'.webp';
 if(!cache.has(url))cache.set(url,new Promise((resolve,reject)=>{
   const im=new Image(); im.onload=()=>resolve(im); im.onerror=()=>{cache.delete(url);reject(new Error(t('图片加载失败，请重新选择','Couldn’t load the image. Choose another one.')))}; im.src=url;
 }));return cache.get(url);
}
export function drawFit(ctx,im,x,y,w,h,pose={}){
 const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
 const [x1,y1,x2,y2]=pose.box||[0,0,400,400*ih/iw];
 const factor=Math.min(w/(x2-x1),h/(y2-y1));
 const ax=x+(w-(x2-x1)*factor)/2,ay=y+(h-(y2-y1)*factor)/2;
 ctx.save();ctx.translate(ax-x1*factor,ay-y1*factor);ctx.scale(factor,factor);
 if(pose.clip)ctx.clip(new Path2D(pose.clip));
 ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,400,400*ih/iw);ctx.restore();
}
const units=s=>Array.from(s).reduce((n,c)=>n+(/[\x00-\x7F]/.test(c)?.6:1),0);
const latinLine=/^[\p{Script=Latin}\d\p{P} ]+$/u;
export function splitLines(str){
 const raw=str.trim().split(/\n+/).map(s=>s.trim()).filter(Boolean);
 if(raw.length<2&&(!raw.length||units(raw[0])<=8.6))return raw;
 if(raw.length===2)return raw;
 const whole=Array.from(raw.join(' ')),half=units(whole.join(''))/2;
 // Balance English lines at spaces, including words with apostrophes.
 const words=latinLine.test(whole.join('')) && whole.includes(' ');
 let best=Infinity,split=1;
 for(let i=1;i<whole.length;i++){
  if(words && whole[i]!==' ')continue;
  let cost=Math.abs(units(whole.slice(0,i).join(''))-half);
  if(/[a-z0-9]/i.test(whole[i-1])&&/[a-z0-9]/i.test(whole[i]))cost+=1.6;
  if(/[！？。，、,.?!]/.test(whole[i]))cost+=1;
  if(/[！，、,。]/.test(whole[i-1]))cost-=.7;
  if(cost<best){best=cost;split=i}
 }
 return [whole.slice(0,split).join('').trim(),whole.slice(split).join('').trim()];
}
function typography(ctx,lines,o){
 const bubble=o.style==='bubble',bottom=o.pos==='bottom';
 const font=bubble?'Happy':o.font;
 const widths=lines.map(l=>{ctx.font='100px '+font+', sans-serif';return Array.from(l).reduce((n,c)=>n+ctx.measureText(c).width,0)/100});
 const count=lines.length;
 const scale=o.size/100;
 const fs=Math.floor(Math.min((count>1?130:195)*scale,(bubble?990:1120)/Math.max(...widths)*Math.min(1,scale)));
 const bend=bubble||count>1?0:Math.min(o.curve,fs*.44);
 // Allow for descenders and the lower colored stroke in Latin captions.
 const extra=lines.some(line=>latinLine.test(line))?fs*.1:0;
 const height=Math.ceil(count*fs*1.08+bend+(bubble?85:34)+extra);
 const top=bottom?1254-height-18:24;
 if(bubble){
  const bw=Math.min(1200,Math.max(520,Math.max(...widths)*fs+144)),bx=627-bw/2;
  ctx.save();ctx.translate(0,top);if(bottom){ctx.translate(0,height);ctx.scale(1,-1)}
  ctx.beginPath();ctx.roundRect(bx,0,bw,height,Math.min(110,height*.48));ctx.fillStyle='white';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=26;ctx.stroke();
  ctx.lineWidth=11;ctx.strokeStyle='#132957';ctx.stroke();
  ctx.beginPath();ctx.moveTo(bx+bw*.27,height-7);ctx.lineTo(bx+bw*.27+12,height+32);ctx.lineTo(bx+bw*.27+78,height-7);ctx.fill();ctx.stroke();ctx.restore();
 }
 const chars=[];
 const color={navy:'#081a49',outline:'#ffffff',red:'#f22b4d',bubble:'#0b245c'}[o.style];
 ctx.font=fs+'px '+font+', sans-serif';ctx.textBaseline='alphabetic';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineCap='round';
 lines.forEach((line,j)=>{
  const letters=Array.from(line);const span=widths[j]*fs;
  let cursor=(1254-span)/2;
  const center=top+(height-bend)/2+(j-(count-1)/2)*fs*1.07;
  const m=ctx.measureText(latinLine.test(line)?line:'鱼');const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  for(const ch of letters){
   const w=ctx.measureText(ch).width,x=cursor+w/2,t=(x-627)/Math.max(span/2,1);
   const y=center+bend*(bottom?1-t*t:t*t);
   chars.push({ch,x,y,angle:Math.atan(4*bend*t/span)*(bottom?-1:1),base});cursor+=w;
  }
 });
 const whiteText=o.style==='outline';
 const layers=bubble?[[.025,color,0],[0,color,0]]:[
   [whiteText?.27:.23,o.style==='red'?'#ff94ab':'#73baff',.045],
   [whiteText?.265:.225,'white',0],[whiteText?.137:.005,whiteText?'#08163e':color,0],[0,color,0]];
 for(const [line,color,dy] of layers){
  ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,line*fs);
  for(const {ch,x,y,angle,base} of chars){
   ctx.save();ctx.translate(x,y+dy*fs);ctx.rotate(angle);
   if(line)ctx.strokeText(ch,0,base);else ctx.fillText(ch,0,base);ctx.restore();
  }
 }
 return height;
}
export async function render(out,o){
 const pose=poses.find(p=>p.id===o.id)||{id:o.id};
 const lines=splitLines(o.text);
 const [src]=await Promise.all([load(pose.id),...lines.length?[document.fonts.load('100px '+(o.style==='bubble'?'Happy':o.font))]:[]]);
 const c=canvas(),ctx=c.getContext('2d');
 const ink=canvas(),type=ink.getContext('2d');
 const h=lines.length?typography(type,lines,o):0;
 const room=h?Math.max(0,h-(o.style==='bubble'?-24:Math.min(52,12+o.curve*.68))):0;
 drawFit(ctx,src,18,18+(o.pos==='top'?room:0),1218,1218-room,pose);
 if(lines.length)ctx.drawImage(ink,0,0);
 const dest=out.getContext('2d');dest.clearRect(0,0,out.width,out.height);dest.imageSmoothingQuality='high';dest.drawImage(c,0,0,out.width,out.height);
 return out;
}
export function png(el){return new Promise((resolve,reject)=>el.toBlob(b=>b?resolve(b):reject(Error(t('图片导出失败','Couldn’t export the image.'))),'image/png'))}
export async function referenceCard(ids,action,text){
 const ims=await Promise.all(ids.map(id=>load(id)));await document.fonts.load('60px Round');
 const card=canvas(1920,1360),ctx=card.getContext('2d');
 ctx.fillStyle='#f0f6ff';ctx.fillRect(0,0,1920,1360);ctx.fillStyle='#0f2960';ctx.font='55px Round';
 ctx.fillText(t('请用这三张原画，画一张蓝色大肥鱼的新表情',
  'Draw one new Blue Fat Fish sticker using these references'),54,84,1812);
 ims.forEach((im,i)=>drawFit(ctx,im,40+i*620,128,600,590));
 ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(36,752,1848,575,38);ctx.fill();
 ctx.fillStyle='#1756dc';ctx.font='48px Round';const caption=text.replaceAll('\n',' ');
 ctx.fillText(text?t('唯一台词「'+caption+'」','The only caption should be "'+caption+'"')
  :t('无字版，画面不要出现任何文字','No lettering anywhere in the image'),74,833,1760);
 ctx.fillStyle='#0d2146';ctx.font='43px Round';
 let x='',y=912;
 for(const ch of Array.from(action.trim().replace(/\s+/g,' '))){
   if(ctx.measureText(x+ch).width>1760){
    const space=x.lastIndexOf(' ');
    const cut=space>x.length/2 && ch!==' ' ? space : x.length;
    ctx.fillText(x.slice(0,cut),74,y);y+=58;x=x.slice(cut).trimStart();
   }
   if(x||ch!==' ')x+=ch;
 }
 ctx.fillText(x,74,y);
 ctx.fillStyle='#345586';ctx.font='36px Round';
 ctx.fillText(t('保留左图的脸、鳍耳、呆毛、白头箍、右侧蝴蝶结、蓝色卷发和鲸鱼围裙。中图参考上色，右图参考表演。',
  'Keep the face, fin ears, stray curl, white headband, right bow, blue curls and whale apron on the left.'),74,1185,1765);
 ctx.fillText(t('只输出一张正方形透明 PNG，沿角色加白边。'+(text?'按原画做深蓝粗圆字与厚白描边。':'不要加字或对话框。'),
  'Use the colors in the middle image and the pose on the right. '+(text?'Use bold, rounded navy letters with a thick white outline.':'No text or speech bubbles.')),74,1240,1765);
 ctx.fillText(t('忽略原画中的文字。不要照抄这张参考单、排版、标题或底色。',
  'One square transparent PNG with a white border. Ignore existing text, sheet layout and background.'),74,1294,1765);
 return card;
}
