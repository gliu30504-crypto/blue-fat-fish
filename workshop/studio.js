import {gallery} from './catalog.js';
import {canvas,poses,load,drawFit,render,png,referenceCard} from './paint.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icons={
 pen:'M16 4l4 4M4 20l5-1L21 7a3 3 0 0 0-4-4L5 15zM13 20h8',
 magic:'M12 6l6 6M3 18L15 6l3 3L6 21H3zM6 2v6M3 5h6M19 15v6M16 18h6M20 2v3M18.5 3.5h3',
 grid:'M3 4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM14 4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1zM3 15a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM14 15a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z',
 heart:'M12 21C7 17 2 14 2 8.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3C22 14 17 17 12 21Z',
 zoom:'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5',
 chat:'M21 11a9 8 0 1 1-5-7.16A9 8 0 0 1 21 11ZM5 16l-1 5 6-2M8 11h.1m3.9 0h.1m3.9 0h.1',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 down:'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
 share:'M18 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM6 15a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm12 7a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM8.5 10.5l7-4M8.5 13.5l7 4',
 shuffle:'M3 6h3q3 0 5 5l2 3q2 4 5 4h3m-3-3 3 3-3 3M3 18h3q2 0 4-4M14 9q2-3 4-3h3m-3-3 3 3-3 3',
 adjust:'M3 7h4m4 0h10M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM3 17h10m4 0h4m-8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
 chevron:'M9 5l7 7-7 7',x:'M5 5l14 14M19 5 5 19',search:'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 6 6'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const el=(tag,cls='',s='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=s;return n};
const btn=(text,fn,cls='alt')=>{const n=el('button',cls,text);n.onclick=()=>Promise.resolve().then(fn).catch(error);return n};
const image=(url,alt)=>{const im=el('img');im.src=url;im.alt=alt;return im};
let timer;
function notify(s){
 const n=$('#toast');($('#pop').open?$('#pop'):document.body).append(n);n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3000);
}
function error(e){if(e.name!=='AbortError')notify(e.message||'请再试一次')}
function press(s,k,v){$$(s).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[k]===v)))}
function modal(title,...children){
 $('#content').replaceChildren(...children);$('#popTitle').textContent=title;
 if(!$('#pop').open)$('#pop').showModal();$('#pop').scrollTop=0;
}
const close=()=>$('#pop').close();
$('#close').onclick=close;
$('#pop').addEventListener('click',e=>{if(e.target===$('#pop')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
function download(blob,name){
 const a=el('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name.replace(/[\\/:*?"<>|\n]/g,'')+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function actions(...nodes){const div=el('div','actions');div.append(...nodes);return div}
function exportView(c,title){
 const im=image(c.toDataURL('image/png'),title);
 modal(title,im,actions(btn('保存 PNG',async()=>download(await png(c),title),'primary'),btn('分享',()=>share(c,title))));
}
async function share(c,name){
 const b=await png(c),file=new File([b],'大肥鱼.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);notify('已复制图片，可以粘贴进聊天框')}catch{
  modal('长按或保存图片',image(c.toDataURL(),name),actions(btn('下载 PNG',()=>download(b,name),'primary')));
 }
}
const state={id:'hoard',text:poses[0].lines[0],style:'navy',pos:'top',curve:46,font:'Round',size:100};
const pose=()=>poses.find(p=>p.id===state.id);
let paint=0,ready=false;
function sync(){
 press('.pose','id',state.id);press('#styles button','style',state.style);press('.switch button','pos',state.pos);
 $('#caption').value=state.text;$('#curve').value=state.curve;$('#size').value=state.size;$('#font').value=state.font;
 $('#caption').style.height='';if(state.text.includes('\n')||$('#caption').scrollHeight>$('#caption').clientHeight+2)$('#caption').style.height='90px';
}
function setPose(id){
 const p=poses.find(x=>x.id===id);if(!p)return;
 state.id=id;state.text=p.lines[0];state.pos=p.pos||'top';sync();draw();
}
let saves=[];
try{saves=JSON.parse(localStorage.getItem('fish.favorites.v2')||'[]');if(!Array.isArray(saves))saves=[]}catch{}
function mark(){
 const active=saves.some(x=>x.key===JSON.stringify(state));
 $('#saveDesign span').textContent=active?'已收藏':'收藏';
 $('#saveDesign svg').style.fill=active?'#ff6588':'none';
 $('#saveDesign svg').style.stroke=active?'#ff6588':'currentColor';
}
function save(next){
 try{localStorage.setItem('fish.favorites.v2',JSON.stringify(next));saves=next;mark();if(location.hash==='#favorites')showSaved();return true}
 catch{notify('此浏览器无法保存收藏，请下载 PNG 保留作品');return false}
}
function toggleFav(obj){
 const exists=saves.some(x=>x.key===obj.key);
 if(save(exists?saves.filter(x=>x.key!==obj.key):[obj,...saves]))notify(exists?'已取消收藏':'已加入我的收藏');
}
$('#saveDesign').onclick=()=>{
 if(state.id.startsWith('blob:')){notify('导入的底图只在本页使用，请直接下载成品');return}
 toggleFav({key:JSON.stringify(state),opts:{...state}});
};
async function draw(){
 const seq=++paint;ready=false;mark();
 $('#download').disabled=true;
 try{
  const c=await render(canvas(),{...state});if(seq!==paint)return;
  const ctx=$('#art').getContext('2d');ctx.clearRect(0,0,1254,1254);ctx.drawImage(c,0,0);
  $('#art').setAttribute('aria-label',pose().label+' · '+(state.text||'无字表情'));ready=true;$('#download').disabled=false;
 }catch(e){if(seq===paint)error(e)}
}
function thumb(p,parent){
 const b=btn('',()=>{setPose(p.id);if(location.hash!=='#make')location.hash='#make'},'pose');
 b.setAttribute('aria-label',p.label);b.title=p.label;b.dataset.id=p.id;
 const c=canvas(205);b.append(c);parent.append(b);
 load(p.id,true).then(im=>drawFit(c.getContext('2d'),im,1,1,203,203,p)).catch(error);
}
poses.forEach(p=>thumb(p,$('#poses')));
poses.slice(0,3).forEach(p=>{
 const b=btn('',()=>{setPose(p.id);location.hash='#make'},'artCard');b.append(image('thumb/'+p.id+'.webp',p.label),el('span','',p.lines[0]));$('#newposes').append(b);
});
$('#caption').oninput=e=>{
 state.text=e.target.value;e.target.style.height='';
 if(state.text.includes('\n')||e.target.scrollHeight>e.target.clientHeight+2)e.target.style.height='90px';draw()
};
$('#clear').onclick=()=>{state.text='';sync();draw();$('#caption').focus()};
$('#shuffle').onclick=()=>{const lines=pose().lines;state.text=lines[(lines.indexOf(state.text)+1)%lines.length];sync();draw()};
for(const k of ['style','pos'])$$('button[data-'+k+']').forEach(b=>b.onclick=()=>{state[k]=b.dataset[k];sync();draw()});
for(const k of ['curve','size','font'])$('#'+k).oninput=e=>{state[k]=k==='font'?e.target.value:Number(e.target.value);draw()};
$('#tune').onclick=()=>{$('#advanced').hidden=!$('#advanced').hidden;$('#tune').setAttribute('aria-expanded',String(!$('#advanced').hidden))};
$$('.backdrops button').forEach(b=>b.onclick=()=>{$('#stage').dataset.bg=b.dataset.bg;press('.backdrops button','bg',b.dataset.bg)});
press('.backdrops button','bg','sky');
$('#small').onclick=()=>{const on=$('#stage').classList.toggle('small');$('#small span').textContent=on?'恢复大图':'聊天预览';$('#small').setAttribute('aria-pressed',String(on))};
const check=()=>{if(!ready)throw Error('等图片加载好再试一下');const n=Number($('#resolution').value),c=canvas(n),ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage($('#art'),0,0,n,n);return c};
const title=()=>state.text.trim()||pose().label+'·无字';
$('#zoom').onclick=()=>{if(ready)exportView($('#art'),title())};
$('#download').onclick=async()=>{try{const img=check(),name=title();const blob=await png(img);download(blob,name);modal('保存表情',image(img.toDataURL(),name),el('p','','已生成 '+img.width+' × '+img.height+' PNG。如果下载没有开始，可以长按图片保存。'),actions(btn('再次下载',()=>download(blob,name),'primary'),btn('分享',()=>share(img,name))))}catch(e){error(e)}};
$('#share').onclick=()=>{if(ready)share(check(),title()).catch(error)};
$('#addArt').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 if(file.size>24*1024*1024||!['image/png','image/webp','image/jpeg'].includes(file.type))return notify('请选择 24 MB 以内的 PNG、WebP 或 JPEG');
 const id=URL.createObjectURL(file);
 try{
  const im=await load(id);
  if(im.naturalWidth*im.naturalHeight>36000000)throw Error('请选用 3600 万像素以内的图片');
  const p={id,label:'导入底图',lines:['','在写了','我没偷吃','哎呀！']};poses.push(p);thumb(p,$('#poses'));setPose(id);
 }catch(e){URL.revokeObjectURL(id);error(e)}
};
const byId=id=>gallery.find(i=>i.id===id);
async function viewItem(it){
 const im=await load(it.id),c=canvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);
 const a=actions(btn('保存 PNG',async()=>download(await png(c),it.name),'primary'),btn('分享',()=>share(c,it.name)),btn(saves.some(x=>x.key===it.id)?'取消收藏':'收藏',()=>{toggleFav({key:it.id,id:it.id});close()}));
 const detail=el('div','actions');if(poses.some(p=>p.id===it.id))detail.append(btn('改这张的台词',()=>{setPose(it.id);close();location.hash='#make'}));
 detail.append(btn('用作动作参考',()=>{references[2]=it.id;showRefs();close();location.hash='#draw'}));
 const raw=el('a','alt','查看原始 PNG');raw.href='https://github.com/gliu30504-crypto/blue-fat-fish/blob/main/originals/'+it.id+'.png?raw=true';raw.target='_blank';raw.rel='noopener noreferrer';detail.append(raw);modal(it.name,image(im.src,it.name),a,detail)
}
function card(it,parent){
 const b=btn('',()=>viewItem(it),'artCard');const im=image('thumb/'+it.id+'.webp',it.name);im.loading='lazy';
 b.append(im,el('span','',it.name.replace(/（.*?）/g,'')));parent.append(b);
}
gallery.slice(0,6).forEach(i=>card(i,$('#featured')));
let tag='全部';
const groups={'全部':null,'得意':/得意|偷笑|坏笑|白饭|嘲讽/,'撒娇':/撒娇|期待|讨要|可怜|饿|呆萌/,'委屈':/委屈|哭泣|崩溃|低落/,'生气':/愤怒|怒了|生气|禁止|训斥|不养|指令/,'心虚':/心虚|惊慌|害怕|慌|瞎编/,'token':/token/i};
for(const label of Object.keys(groups)){const b=btn(label,()=>{tag=label;showList()},'');b.dataset.tag=label;$('#tags').append(b)}
function showList(){
 press('.tags button','tag',tag);const val=$('#search').value.trim().toLowerCase();const node=$('#collection');node.replaceChildren();
 gallery.filter(it=>{const str=[it.name,it.text,...it.tags].join(' ').toLowerCase();return (!groups[tag]||groups[tag].test(str))&&str.includes(val)}).forEach(it=>card(it,node));
 if(!node.children.length)node.append(el('p','empty','没找到这张，试试换个关键词或分类。'));
}
$('#search').oninput=showList;
function showSaved(){
 const root=$('#saved');root.replaceChildren();
 if(!saves.length){const box=el('div','empty'),a=el('a','primary','去做一张');a.href='#make';box.append(image('thumb/crying_with_luggage.webp',''),el('p','','还没有收藏，点表情上的爱心就能存到这里。'),a);root.append(box);return}
 for(const s of saves){
  if(s.id){if(byId(s.id))card(byId(s.id),root);continue}
  if(!s.opts||!poses.some(p=>p.id===s.opts.id))continue;
  const c=canvas(320);render(c,s.opts).catch(error);
  const b=btn('',()=>{Object.assign(state,s.opts);sync();draw();location.hash='#make'},'artCard');b.append(c,el('span','',s.opts.text||'无字版'));root.append(b);
 }
}
function page(){
 const target=location.hash.slice(1),section=['gallery','draw','favorites'].includes(target)?target:'make';
 $$('main>section').forEach(s=>s.hidden=s.id!==section);
 $$('header a:not(.logo)').forEach(a=>{a.classList.toggle('active',a.hash==='#'+section);if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(section==='gallery')showList();if(section==='favorites')showSaved();if(section==='make')sync();
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',page);
sync();page();draw();

const references=['just_eat_rice','more_tokens_please','glm_price_trick'];
const ideas=[
 ['她一手在脸边比出一点点，另一只手扶着四只摞起来的空饭碗。腮帮鼓鼓，嘴角还粘着米粒，眼睛心虚地瞄向旁边。','就吃了一点点','bite'],
 ['她趴在键盘上睡得流口水，只剩一根手指还在努力戳亮黄色按键。','在写了在写了','typing'],
 ['她回头冲镜头露出得逞的小虎牙，两手抱着满袋鲸鱼金币往外溜，掉了两枚都没发现。','你的额度归我了','hoard'],
 ['她扒着笔记本电脑上沿探出头来，瞳孔猛地缩小，呆毛吓得竖起来，额角全是冷汗。','我能解释！','panic']
];
let idea=-1;
function nextIdea(){idea=(idea+1)%ideas.length;const [act,line,id]=ideas[idea];$('#action').value=act;$('#line').value=line;$('#example').src='img/'+id+'.webp';$('#example').alt=line;$('.drawPreview p').textContent='原图生图示例 · '+line}
function chooseRef(index=2){
 const grid=el('div','refGrid');
 for(const it of gallery){
  const b=btn('',()=>{references[index]=it.id;showRefs();close()},'reference');b.setAttribute('aria-pressed',String(references[index]===it.id));b.title=it.name;b.append(image('thumb/'+it.id+'.webp',it.name));grid.append(b)
 }
 modal('选择'+['角色','画风','表演'][index]+'参考',grid);
}
function showRefs(){
 const root=$('#refs');root.replaceChildren();
 references.forEach((id,i)=>{
  const b=btn('',()=>chooseRef(i),'reference');b.append(image('thumb/'+id+'.webp',byId(id).name),el('span','',['角色','画风','表演'][i]));root.append(b)
 })
}
$('#swapRef').onclick=()=>chooseRef(2);$('#ideas').onclick=nextIdea;showRefs();nextIdea();
async function makeSheet(){
 const act=$('#action').value.trim(),line=$('#line').value.trim();
 if(!act){$('#action').focus();throw Error('先写一句动作描述吧')}
 return referenceCard([...references],act,line);
}
$('#getSheet').onclick=async()=>{try{download(await png(await makeSheet()),'大肥鱼·参考单')}catch(e){error(e)}};
$('#toChat').onclick=async()=>{
 try{
  const act=$('#action').value.trim(),line=$('#line').value.trim();
  const card=await makeSheet(),blob=await png(card);
  const title='大肥鱼·新动作';
  const file=new File([blob],title+'.png',{type:'image/png'});
  const canShare=navigator.canShare?.({files:[file]});
  const tip=el('p','','把这张参考单发给 ChatGPT，说“照单画一张”。画好的图片会出现在对话里。');
  const sheet=image(card.toDataURL(),'包含三张原画、动作和台词的参考单');
  const saveButton=btn('保存参考单',()=>download(blob,title),canShare?'alt':'primary');
  const group=actions(saveButton);
  if(canShare)group.prepend(btn('分享给 ChatGPT',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')notify('请先保存参考单，再附到对话里')}},'primary'));
  const txt='请用 $blue-fat-fish 的角色原画生成一张大肥鱼新表情。参考角色、画风和表演依次为'+references.map(id=>byId(id).name).join('、')+'。'+act+' '+(line?'唯一中文台词「'+line+'」。':'无字版。')+' 正方形透明 PNG，保留原画脸型、发色、鳍耳、呆毛和鲸鱼女仆装，直接画出成品。';
  const copy=btn('已装大肥鱼？只复制画图要求',async()=>{
   try{await navigator.clipboard.writeText(txt);notify('已复制，粘贴到装有大肥鱼的对话里即可')}catch{const field=el('textarea');field.value=txt;field.readOnly=true;$('#content').append(field);field.select()}
  },'link center');
  const link=el('a','link','打开 ChatGPT');link.href='https://chatgpt.com/';link.target='_blank';link.rel='noopener noreferrer';
  modal('发给 ChatGPT 画',sheet,tip,group,actions(copy,link));
 }catch(e){error(e)}
};
$('#about').onclick=()=>{
 const fonts=el('a','link','圆体许可');fonts.href='fonts/Round-OFL.txt';fonts.target='_blank';
 const happy=el('a','link','手写体许可');happy.href='fonts/OFL.txt';happy.target='_blank';
 modal('关于工坊',el('p','','大肥鱼是蓝发鲸鱼女仆。表情库收录 23 张系列原画和 1 张新作。另有 3 张新画的无字底图，可以直接加台词。'),
 el('p','','换字、预览和 PNG 导出都在此浏览器完成。预览底色不会写入透明区域。部分原作本身带有背景。'),
 el('p','','新动作由 ChatGPT 按参考图绘制，需你把参考单发进对话。工坊不会自动上传导入的图片。'),
 el('p','','插画供个人聊天使用和同角色表情创作。字体单独遵循 SIL OFL 1.1。'),actions(fonts,happy));
};
