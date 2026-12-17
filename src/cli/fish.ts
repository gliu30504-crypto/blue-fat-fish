#!/usr/bin/env node
import {parseArgs} from "node:util";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {artPlan} from "../art/plan.ts";
import {recipes,moods,isMood,suggestMood} from "../art/recipes.ts";
import {type Face,type Theme,type Lettering,type Position,settings} from "../art/compose.ts";
import {diagnose} from "../art/pixels.ts";
import {type Kind} from "../art/catalog.ts";
import {decode,readArtwork,render} from "./imaging.ts";
import {ingest,sha256,writeNew} from "./library.ts";
import {endpoint,modelDefault,requestArt} from "./api.ts";

const help=`蓝色大肥鱼 · 本地图像工具 (Node 22.18+)
node src/cli/fish.ts <命令> [选项]

  list                                    查看可选表情
  plan --mood salute --text 收到             输出创作单与无字画面提示词
  render --in art.png --text 收到 --out sticker.png
  check --in sticker.png [--drawing]      检查边距与透明度，失败以非零状态退出
  import --from 原图 --out local/inbox [--kind finished|editable|example|reference]
  generate --mood salute --ref ref.png --out art.png
           [--ref second.png] [--model ID] [--send]

创作选项    --scene "动作或道具"  --custom 以自带角色为准  --text "台词"
排字选项    --size 512  --layout top|bottom  --font round|play
           --style ocean|berry|plum|sun|coral|ink  --lettering bounce|arch|straight
           --type-scale 65..125  --art-scale 65..108  --keep-dust
不会覆盖文件。generate 缺省只打印计划，只有 --send 会向 OpenAI 传图并可能计费。
除帮助外均输出一份 JSON。用 npm run -s fish -- <命令> 可隐藏 npm 日志。`;

const {values:v,positionals}=parseArgs({
  allowPositionals:true,strict:true,
  options:{
    help:{type:"boolean",short:"h"},in:{type:"string"},from:{type:"string"},out:{type:"string"},
    kind:{type:"string"},ref:{type:"string",multiple:true},scene:{type:"string"},custom:{type:"boolean"},
    text:{type:"string"},style:{type:"string"},layout:{type:"string"},font:{type:"string"},
    size:{type:"string"},lettering:{type:"string"},"keep-dust":{type:"boolean"},
    "type-scale":{type:"string"},"art-scale":{type:"string"},mood:{type:"string"},
    model:{type:"string"},send:{type:"boolean"},drawing:{type:"boolean"}
  }
});
const write=(data:unknown)=>console.log(JSON.stringify(data,null,2));
const required=(s:string|undefined,key:string)=>{
  if(!s) throw Error("缺少 --"+key);
  return s;
};
function output(){
  const path=required(v.out,"out");
  if(!/\.png$/i.test(path)) throw Error("输出文件应以 .png 结尾");
  if(existsSync(path)) throw Error("输出已存在，请换一个文件名");
  return path;
}

async function main(){
  const [cmd,...extra]=positionals;
  if(v.help||!cmd){console.log(help);return;}
  if(extra.length) throw Error("请只指定一个命令，多字台词请加引号");
  if(v.send&&cmd!=="generate") throw Error("只有 generate 可以使用 --send");
  if(cmd==="list") return write(moods.map(id=>({id,...recipes[id]})));
  if(cmd==="import"){
    return write(await ingest(required(v.from,"from"),required(v.out,"out"),(v.kind??"finished") as Kind));
  }
  if(cmd==="check"){
    const bytes=readArtwork(required(v.in,"in"));
    const {source}=await decode(bytes);
    const advice=diagnose(source,v.drawing?"drawing":"sticker");
    if(!advice.passed)process.exitCode=2;
    return write({sha256:sha256(bytes),...source,...advice});
  }
  const mood=v.mood??suggestMood(v.text??"")??"salute";
  if(!isMood(mood)) throw Error("表情无效，请运行 list 查看 id");
  if(cmd==="render"){
    const path=output();
    const s=settings({
      caption:v.text??(v.mood?recipes[mood].line:""),style:(v.style??recipes[mood].style) as Theme,
      layout:(v.layout??"bottom") as Position,font:(v.font??"round") as Face,
      lettering:(v.lettering??"bounce") as Lettering,typeScale:Number(v["type-scale"]??100),
      artScale:Number(v["art-scale"]??100),clean:!v["keep-dust"]
    });
    const d=await decode(readArtwork(required(v.in,"in")),s.clean);
    const result=render(d,s,Number(v.size??512));
    const png=result.canvas.toBuffer("image/png");
    if(!result.quality.passed) throw Error(result.quality.errors.join("，"));
    writeNew(path,png);
    return write({output:path,sha256:sha256(png),settings:s,removedPixels:d.removed,
      sourceNotes:diagnose(d.source).notes,layout:result.layout,checks:result.quality});
  }
  if(cmd==="plan"||cmd==="generate"){
    const refs=v.ref??[];
    const plan=artPlan({mood,caption:v.text??recipes[mood].line,scene:v.scene??"",
      portrait:v.custom?"custom":"blue",references:refs.length||1});
    if(cmd==="plan") return write(plan);
    if(!refs.length) throw Error("请传入至少一张参考图 --ref");
    const model=v.model??modelDefault;
    const digests=refs.map(file=>sha256(readArtwork(file)));
    if(new Set(digests).size!==digests.length) throw Error("请移除重复的参考图");
    if(!v.send) return write({dryRun:true,model,endpoint,plan,sha256:digests,
      notice:"本次未联网。确认参考图允许上传且接受费用后，可加 --send 执行一次。"});
    const path=output();
    if(refs.some(f=>resolve(f)===resolve(path))) throw Error("参考图不能作为输出");
    const png=await requestArt({plan,model,references:refs,send:true,token:process.env.OPENAI_API_KEY});
    const drawing=await decode(png);
    writeNew(path,png);
    return write({output:path,model,sha256:sha256(png),plan,stats:drawing.source,notes:diagnose(drawing.source)});
  }
  throw Error("未知命令，请用 --help 查看帮助");
}
main().catch(e=>{
  console.error(JSON.stringify({error:e instanceof Error?e.message:"操作未完成"}));
  process.exitCode=1;
});
