import {resolveLanguage, preferenceKey, language, setLanguage, t, englishPoses, englishGallery} from './language.js';
import {gallery} from './catalog.js';
import {canvas,poses,load,drawFit,render,png,referenceCard} from './paint.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
// Keep the Chinese markup as the fallback and bind each translation only once.
const translations = [];
for(const attribute of ['textContent','aria-label','placeholder']){
 const data = attribute==='textContent' ? 'data-en' : 'data-en-'+attribute;
 for(const node of $$('['+data+']')){
  const zh = attribute==='textContent' ? node.textContent : node.getAttribute(attribute);
  const en = node.getAttribute(data);
  translations.push(()=>{
   if(attribute==='textContent') node.textContent=t(zh,en);
   else node.setAttribute(attribute,t(zh,en));
   if(attribute==='aria-label' && node.hasAttribute('title')) node.title=t(zh,en);
  });
 }
}
function currentLanguage(){
 let saved;
 try{saved=localStorage.getItem(preferenceKey)}catch{}
 return resolveLanguage(new URL(location.href).searchParams.get('lang'),saved,navigator.languages?.[0]||navigator.language);
}
function languageLinks(){
 for(const link of $$('[data-lang]')){
  const url=new URL(location.href);
  url.searchParams.set('lang',link.dataset.lang);
  link.href=url.href;
  if(link.dataset.lang===language)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 }
}
setLanguage(currentLanguage());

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
function error(e){if(e.name!=='AbortError')notify(e.message||t('请再试一次','Please try again.'))}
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
 modal(title,im,actions(btn(t('保存 PNG','Save PNG'),async()=>download(await png(c),title),'primary'),btn(t('分享','Share'),()=>share(c,title))));
}
async function share(c,name){
 const b=await png(c),file=new File([b],t('大肥鱼.png','Blue Fat Fish.png'),{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);notify(t('已复制图片，可以粘贴进聊天框','Image copied. Paste it into your chat.'))}catch{
  modal(t('长按或保存图片','Press and hold to save'),image(c.toDataURL(),name),actions(btn(t('下载 PNG','Download PNG'),()=>download(b,name),'primary')));
 }
}
const poseCopy=p=>t(p,englishPoses[p.id.startsWith('blob:')?'imported':p.id]);
const itemName=it=>t(it.name,englishGallery[it.id][0]);
let presetIndex=0;
const state={id:'hoard',text:poseCopy(poses[0]).lines[0],style:'navy',pos:'top',curve:46,font:'Round',size:100};
const pose=()=>poseCopy(poses.find(p=>p.id===state.id));
let paint=0,ready=false;
function sync(){
 press('.pose','id',state.id);press('#styles button','style',state.style);press('.switch button','pos',state.pos);
 $('#caption').value=state.text;$('#curve').value=state.curve;$('#size').value=state.size;$('#font').value=state.font;
 $('#caption').style.height='';if(state.text.includes('\n')||$('#caption').scrollHeight>$('#caption').clientHeight+2)$('#caption').style.height='90px';
}
function setPose(id){
 const p=poses.find(x=>x.id===id);if(!p)return;
 state.id=id;presetIndex=0;state.text=pose().lines[0];state.pos=p.pos||'top';sync();draw();
}
let saves=[];
try{saves=JSON.parse(localStorage.getItem('fish.favorites.v2')||'[]');if(!Array.isArray(saves))saves=[]}catch{}
function mark(){
 const active=saves.some(x=>x.key===JSON.stringify(state));
 $('#saveDesign span').textContent=active?t('已收藏','Saved'):t('收藏','Favorite');
 $('#saveDesign svg').style.fill=active?'#ff6588':'none';
 $('#saveDesign svg').style.stroke=active?'#ff6588':'currentColor';
}
function save(next){
 try{localStorage.setItem('fish.favorites.v2',JSON.stringify(next));saves=next;mark();if(location.hash==='#favorites')showSaved();return true}
 catch{notify(t('此浏览器无法保存收藏，请下载 PNG 保留作品','This browser can’t save favorites. Download the PNG to keep it.'));return false}
}
function toggleFav(obj){
 const exists=saves.some(x=>x.key===obj.key);
 if(save(exists?saves.filter(x=>x.key!==obj.key):[obj,...saves]))notify(exists?t('已取消收藏','Removed from favorites'):t('已加入我的收藏','Added to favorites'));
}
$('#saveDesign').onclick=()=>{
 if(state.id.startsWith('blob:')){notify(t('导入的底图只在本页使用，请直接下载成品','Imported images only last until you leave this page. Download the PNG to keep it.'));return}
 toggleFav({key:JSON.stringify(state),opts:{...state}});
};
async function draw(){
 const seq=++paint;ready=false;mark();
 $('#download').disabled=true;
 try{
  const c=await render(canvas(),{...state});if(seq!==paint)return;
  const ctx=$('#art').getContext('2d');ctx.clearRect(0,0,1254,1254);ctx.drawImage(c,0,0);
  $('#art').setAttribute('aria-label',pose().label+' · '+(state.text||t('无字表情','No caption')));ready=true;$('#download').disabled=false;
 }catch(e){if(seq===paint)error(e)}
}
function thumb(p,parent){
 const b=btn('',()=>{setPose(p.id);if(location.hash!=='#make')location.hash='#make'},'pose');
 b.setAttribute('aria-label',poseCopy(p).label);b.title=poseCopy(p).label;b.dataset.id=p.id;
 const c=canvas(205);b.append(c);parent.append(b);
 load(p.id,true).then(im=>drawFit(c.getContext('2d'),im,1,1,203,203,p)).catch(error);
}
function poseButtons(){
 $('#poses').replaceChildren();
 $('#newposes').replaceChildren();
 poses.forEach(p=>thumb(p,$('#poses')));
 poses.slice(0,3).forEach(p=>{
  const {label,lines}=poseCopy(p);
  const b=btn('',()=>{setPose(p.id);location.hash='#make'},'artCard');
  b.append(image('thumb/'+p.id+'.webp',label),el('span','',lines[0]));$('#newposes').append(b);
 });
}
$('#caption').oninput=e=>{
 presetIndex=null;state.text=e.target.value;e.target.style.height='';
 if(state.text.includes('\n')||e.target.scrollHeight>e.target.clientHeight+2)e.target.style.height='90px';draw()
};
$('#clear').onclick=()=>{presetIndex=null;state.text='';sync();draw();$('#caption').focus()};
$('#shuffle').onclick=()=>{const lines=pose().lines;presetIndex=(lines.indexOf(state.text)+1)%lines.length;state.text=lines[presetIndex];sync();draw()};
for(const k of ['style','pos'])$$('button[data-'+k+']').forEach(b=>b.onclick=()=>{state[k]=b.dataset[k];sync();draw()});
for(const k of ['curve','size','font'])$('#'+k).oninput=e=>{state[k]=k==='font'?e.target.value:Number(e.target.value);draw()};
$('#tune').onclick=()=>{$('#advanced').hidden=!$('#advanced').hidden;$('#tune').setAttribute('aria-expanded',String(!$('#advanced').hidden))};
$$('.backdrops button').forEach(b=>b.onclick=()=>{$('#stage').dataset.bg=b.dataset.bg;press('.backdrops button','bg',b.dataset.bg)});
press('.backdrops button','bg','sky');
function previewLabel(){
 const on=$('#stage').classList.contains('small');
 $('#small span').textContent=on?t('恢复大图','Full size'):t('聊天预览','Chat size');
 $('#small').setAttribute('aria-pressed',String(on));
}
$('#small').onclick=()=>{$('#stage').classList.toggle('small');previewLabel()};
const check=()=>{if(!ready)throw Error(t('等图片加载好再试一下','Wait for the image to load and try again.'));const n=Number($('#resolution').value),c=canvas(n),ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage($('#art'),0,0,n,n);return c};
const title=()=>state.text.trim()||pose().label+t('·无字',' (no caption)');
$('#zoom').onclick=()=>{if(ready)exportView($('#art'),title())};
$('#download').onclick=async()=>{try{const img=check(),name=title();const blob=await png(img);download(blob,name);modal(t('保存表情','Save sticker'),image(img.toDataURL(),name),el('p','',t('已生成 '+img.width+' × '+img.height+' PNG。如果下载没有开始，可以长按图片保存。',img.width+' × '+img.height+' PNG ready. If the download didn’t start, press and hold the image to save it.')),actions(btn(t('再次下载','Download again'),()=>download(blob,name),'primary'),btn(t('分享','Share'),()=>share(img,name))))}catch(e){error(e)}};
$('#share').onclick=()=>{if(ready)share(check(),title()).catch(error)};
$('#addArt').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 if(file.size>24*1024*1024||!['image/png','image/webp','image/jpeg'].includes(file.type))return notify(t('请选择 24 MB 以内的 PNG、WebP 或 JPEG','Choose a PNG, WebP or JPEG up to 24 MB.'));
 const id=URL.createObjectURL(file);
 try{
  const im=await load(id);
  if(im.naturalWidth*im.naturalHeight>36000000)throw Error(t('请选用 3600 万像素以内的图片','Choose an image up to 36 megapixels.'));
  const p={id,label:'导入底图',lines:['','在写了','我没偷吃','哎呀！']};poses.push(p);thumb(p,$('#poses'));setPose(id);
 }catch(e){URL.revokeObjectURL(id);error(e)}
};
const byId=id=>gallery.find(i=>i.id===id);
async function viewItem(it){
 const im=await load(it.id),c=canvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);
 const a=actions(btn(t('保存 PNG','Save PNG'),async()=>download(await png(c),itemName(it)),'primary'),btn(t('分享','Share'),()=>share(c,itemName(it))),btn(saves.some(x=>x.key===it.id)?t('取消收藏','Unfavorite'):t('收藏','Favorite'),()=>{toggleFav({key:it.id,id:it.id});close()}));
 const detail=el('div','actions');if(poses.some(p=>p.id===it.id))detail.append(btn(t('改这张的台词','Edit caption'),()=>{setPose(it.id);close();location.hash='#make'}));
 detail.append(btn(t('用作动作参考','Use as pose reference'),()=>{references[2]=it.id;showRefs();close();location.hash='#draw'}));
 const raw=el('a','alt',t('查看原始 PNG','View original PNG'));raw.href='https://github.com/gliu30504-crypto/blue-fat-fish/blob/main/originals/'+it.id+'.png?raw=true';raw.target='_blank';raw.rel='noopener noreferrer';detail.append(raw);modal(itemName(it),image(im.src,itemName(it)),a,detail)
}
function card(it,parent){
 const b=btn('',()=>viewItem(it),'artCard');const im=image('thumb/'+it.id+'.webp',itemName(it));im.loading='lazy';
 b.append(im,el('span','',itemName(it).replace(/（.*?）/g,'')));parent.append(b);
}

let tag='全部';
const groups={'全部':null,'得意':/得意|偷笑|坏笑|白饭|嘲讽/,'撒娇':/撒娇|期待|讨要|可怜|饿|呆萌/,'委屈':/委屈|哭泣|崩溃|低落/,'生气':/愤怒|怒了|生气|禁止|训斥|不养|指令/,'心虚':/心虚|惊慌|害怕|慌|瞎编/,'token':/token/i};
const englishTags={'全部':'All','得意':'Smug','撒娇':'Pleading','委屈':'Sad','生气':'Angry','心虚':'Guilty','token':'Tokens'};
function galleryControls(){
 $('#featured').replaceChildren();
 gallery.slice(0,6).forEach(i=>card(i,$('#featured')));
 $('#tags').replaceChildren();
 for(const label of Object.keys(groups)){
  const b=btn(t(label,englishTags[label]),()=>{tag=label;showList()},'');
  b.dataset.tag=label;$('#tags').append(b);
 }
}
function showList(){
 press('.tags button','tag',tag);const val=$('#search').value.trim().toLowerCase();const node=$('#collection');node.replaceChildren();
 gallery.filter(it=>{const str=[it.name,it.text,...it.tags].join(' ').toLowerCase();return (!groups[tag]||groups[tag].test(str))&&[str,...englishGallery[it.id]].join(' ').toLowerCase().includes(val)}).forEach(it=>card(it,node));
 if(!node.children.length)node.append(el('p','empty',t('没找到这张，试试换个关键词或分类。','No matches. Try another keyword or mood.')));
}
$('#search').oninput=showList;
function showSaved(){
 const root=$('#saved');root.replaceChildren();
 if(!saves.length){const box=el('div','empty'),a=el('a','primary',t('去做一张','Make a sticker'));a.href='#make';box.append(image('thumb/crying_with_luggage.webp',''),el('p','',t('还没有收藏，点表情上的爱心就能存到这里。','No favorites yet. Tap the heart on a sticker to save it here.')),a);root.append(box);return}
 for(const s of saves){
  if(s.id){if(byId(s.id))card(byId(s.id),root);continue}
  if(!s.opts||!poses.some(p=>p.id===s.opts.id))continue;
  const c=canvas(320);render(c,s.opts).catch(error);
  const b=btn('',()=>{presetIndex=null;Object.assign(state,s.opts);sync();draw();location.hash='#make'},'artCard');b.append(c,el('span','',s.opts.text||t('无字版','No caption')));root.append(b);
 }
}
function page(){
 languageLinks();
 const target=location.hash.slice(1),section=['gallery','draw','favorites'].includes(target)?target:'make';
 $$('main>section').forEach(s=>s.hidden=s.id!==section);
 $$('nav a,.faves').forEach(a=>{a.classList.toggle('active',a.hash==='#'+section);if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(section==='gallery')showList();if(section==='favorites')showSaved();if(section==='make')sync();
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',page);


const references=['just_eat_rice','more_tokens_please','glm_price_trick'];
const ideas=[
 ['她一手在脸边比出一点点，另一只手扶着四只摞起来的空饭碗。腮帮鼓鼓，嘴角还粘着米粒，眼睛心虚地瞄向旁边。','就吃了一点点','bite'],
 ['她趴在键盘上睡得流口水，只剩一根手指还在努力戳亮黄色按键。','在写了在写了','typing'],
 ['她回头冲镜头露出得逞的小虎牙，两手抱着满袋鲸鱼金币往外溜，掉了两枚都没发现。','你的额度归我了','hoard'],
 ['她扒着笔记本电脑上沿探出头来，瞳孔猛地缩小，呆毛吓得竖起来，额角全是冷汗。','我能解释！','panic']
];
const englishIdeas=[
 ['She pinches two fingers close together while balancing four empty bowls. Her cheeks bulge. A grain of rice sticks to her guilty grin.', 'Just a bite!'],
 ['She\'s fast asleep, drooling on the keyboard. One finger keeps pressing a bright yellow key.', 'Still typing…'],
 ['She sneaks away with a bag of whale coins. She flashes a tiny fang as she looks back, oblivious to the two coins she dropped.', 'Your tokens are mine!'],
 ['She peeks over her laptop. Her pupils shrink, her stray curl stands on end and a bead of sweat rolls down her forehead.', 'I can explain!']
];
let idea=0,customAction=false,customLine=false;
$('#action').oninput=()=>customAction=true;
$('#line').oninput=()=>customLine=true;
function showIdea(){
 const [act,line]=t(ideas[idea],englishIdeas[idea]);
 if(!customAction)$('#action').value=act;
 if(!customLine)$('#line').value=line;
 $('#example').src='img/'+ideas[idea][2]+'.webp';
 $('#example').alt=line;
 $('.drawPreview p').textContent=t('原图生图示例 · ','Example · ')+line;
}
function nextIdea(){
 idea=(idea+1)%ideas.length;
 customAction=customLine=false;
 showIdea();
}
const refLabels=()=>t(['角色','画风','表演'],['Character','Style','Pose']);
function chooseRef(index=2){
 const grid=el('div','refGrid');
 for(const it of gallery){
  const b=btn('',()=>{references[index]=it.id;showRefs();close()},'reference');b.setAttribute('aria-pressed',String(references[index]===it.id));b.title=itemName(it);b.append(image('thumb/'+it.id+'.webp',itemName(it)));grid.append(b)
 }
 const label=refLabels()[index];
 modal(t('选择'+label+'参考','Choose a '+label.toLowerCase()+' reference'),grid);
}
function showRefs(){
 const root=$('#refs');root.replaceChildren();
 references.forEach((id,i)=>{
  const b=btn('',()=>chooseRef(i),'reference');b.append(image('thumb/'+id+'.webp',itemName(byId(id))),el('span','',refLabels()[i]));root.append(b)
 })
}
$('#swapRef').onclick=()=>chooseRef(2);$('#ideas').onclick=nextIdea;
async function makeSheet(){
 const act=$('#action').value.trim(),line=$('#line').value.trim();
 if(!act){$('#action').focus();throw Error(t('先写一句动作描述吧','Describe the pose first.'))}
 return referenceCard([...references],act,line);
}
$('#getSheet').onclick=async()=>{try{download(await png(await makeSheet()),t('大肥鱼·参考单','Blue Fat Fish reference sheet'))}catch(e){error(e)}};
$('#toChat').onclick=async()=>{
 try{
  const act=$('#action').value.trim(),line=$('#line').value.trim();
  const card=await makeSheet(),blob=await png(card);
  const title=t('大肥鱼·新动作','Blue Fat Fish new pose');
  const file=new File([blob],title+'.png',{type:'image/png'});
  const canShare=navigator.canShare?.({files:[file]});
  const tip=el('p','',t('把这张参考单发给 ChatGPT，说“照单画一张”。画好的图片会出现在对话里。','Attach this sheet in ChatGPT and ask “Draw one sticker using this sheet.” The new sticker will appear in your chat.'));
  const sheet=image(card.toDataURL(),t('包含三张原画、动作和台词的参考单','Reference sheet with three images, the pose and caption instructions'));
  const saveButton=btn(t('保存参考单','Save sheet'),()=>download(blob,title),canShare?'alt':'primary');
  const group=actions(saveButton);
  if(canShare)group.prepend(btn(t('分享给 ChatGPT','Share with ChatGPT'),async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')notify(t('请先保存参考单，再附到对话里','Save the sheet first, then attach it to your chat.'))}},'primary'));
  const names=references.map(id=>itemName(byId(id)));
  const txt=t(
   '请用 $blue-fat-fish 的角色原画生成一张大肥鱼新表情。参考角色、画风和表演依次为'+names.join('、')+'。'+act+' '+(line?'唯一中文台词「'+line+'」。':'无字版。')+' 正方形透明 PNG，保留原画脸型、发色、鳍耳、呆毛和鲸鱼女仆装，直接画出成品。',
   'Use $blue-fat-fish to draw one new Blue Fat Fish sticker. Use “'+names[0]+'” for the character, “'+names[1]+'” for the style and “'+names[2]+'” for the pose. '+
   act+' '+(line?'The only caption should be exactly “'+line+'”.':'No text or speech bubbles.')+
   ' Ignore lettering in the references. Keep her round face, blue curls, fin ears, stray curl and whale maid outfit. Return one square transparent PNG with a white sticker border.'
  );
  const copy=btn(t('已装大肥鱼？只复制画图要求','Copy prompt for the Blue Fat Fish Skill'),async()=>{
   try{await navigator.clipboard.writeText(txt);notify(t('已复制，粘贴到装有大肥鱼的对话里即可','Prompt copied. Paste it into a chat with the Skill installed.'))}catch{const field=el('textarea');field.value=txt;field.readOnly=true;$('#content').append(field);field.select()}
  },'link center');
  const link=el('a','link',t('打开 ChatGPT','Open ChatGPT'));link.href='https://chatgpt.com/';link.target='_blank';link.rel='noopener noreferrer';
  modal(t('发给 ChatGPT 画','Send to ChatGPT'),sheet,tip,group,actions(copy,link));
 }catch(e){error(e)}
};
$('#about').onclick=()=>{
 const fonts=el('a','link',t('圆体许可','Round font license'));fonts.href='fonts/Round-OFL.txt';fonts.target='_blank';
 const happy=el('a','link',t('手写体许可','Handwritten font license'));happy.href='fonts/OFL.txt';happy.target='_blank';
 modal(t('关于工坊','About the studio'),el('p','',t('大肥鱼是蓝发鲸鱼女仆。表情库收录 23 张系列原画和 1 张新作。另有 3 张新画的无字底图，可以直接加台词。','Blue Fat Fish is a blue-haired whale maid. The gallery has 23 original stickers and one new sticker. Three more new poses are ready for your captions.')),
 el('p','',t('换字、预览和 PNG 导出都在此浏览器完成。预览底色不会写入透明区域。部分原作本身带有背景。','Captions, previews and PNG exports stay in your browser. The preview color won’t appear in the PNG. Some originals have backgrounds of their own.')),
 el('p','',t('新动作由 ChatGPT 按参考图绘制，需你把参考单发进对话。工坊不会自动上传导入的图片。','To draw a new pose, send your reference sheet to ChatGPT. The studio never uploads imported images automatically.')),
 el('p','',t('插画供个人聊天使用和同角色表情创作。字体单独遵循 SIL OFL 1.1。','The illustrations are for personal chats and making stickers of this same character. The fonts are separately licensed under SIL OFL 1.1.')),actions(fonts,happy));
};

function refreshLanguage(next){
 setLanguage(next);
 document.documentElement.lang=t('zh-CN','en');
 translations.forEach(apply=>apply());
 $('#toast').hidden=true;
 if(presetIndex!==null)state.text=pose().lines[presetIndex];
 poseButtons();galleryControls();previewLabel();showRefs();showIdea();
 page();draw();
}
for(const link of $$('[data-lang]')){
 link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  const next=link.dataset.lang;
  try{localStorage.setItem(preferenceKey,next)}catch{}
  history.replaceState(history.state,'',link.href);
  refreshLanguage(next);
 };
}
window.addEventListener('popstate',()=>{
 const next=currentLanguage();
 if(next!==language)refreshLanguage(next);
});
refreshLanguage(language);
