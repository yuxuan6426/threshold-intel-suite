"use strict";
const navText={zh:{switch:"EN",theme:"深色",light:"浅色"},en:{switch:"中文",theme:"Dark",light:"Light"}};
const c=window.COURSE, all=window.ENTRIES;
const $=id=>document.getElementById(id);
const loc=new URL(location.href);
let en=loc.searchParams.get("lang")==="en", dark=loc.searchParams.has("theme")?loc.searchParams.get("theme")==="dark":matchMedia("(prefers-color-scheme:dark)").matches;
const t=(zh,eng)=>en?eng:zh, pair=a=>a[Number(en)];
const msg=(id,text)=>$(id).textContent=text;
const add=(parent,tag,text,cls)=>{
 const el=document.createElement(tag);
 el.textContent=text;
 if(cls)el.className=cls;
 parent.appendChild(el);
 return el;
};
const toggle=(button,yes)=>button.setAttribute("aria-pressed",String(yes));
const norm=s=>s.normalize("NFKC").toLowerCase().replace(/[\s·–—-]/gu,"");
let selected=all.find(x=>x.id===loc.searchParams.get("id"))||all.find(x=>x.id===c.first)||all[0],mode="question";
function sync(){
 loc.searchParams.set("lang",en?"en":"zh");
 loc.searchParams.set("theme",dark?"dark":"light");
 if(selected)loc.searchParams.set("id",selected.id);
 else loc.searchParams.delete("id");
 loc.hash=location.hash;
 if(location.protocol!=="file:")history.replaceState(null,"",loc);
}
function link(el,url,label){
 el.href=url;el.textContent=label;
}
function prompt(item,cmd){
 const intent=c.drill?(mode==="question"?
 t("只返回题面、题图路径、题号和题源。保留原条件，等我作答后再给提示或解答。","Return only the problem, figure paths, ID and source. Preserve the given conditions. Wait for my attempt before giving hints or solutions."):
 t("只解释选定的"+pair(c.views[mode])+"，标明题源及 answer.origin。","Explain only the requested view ("+pair(c.views[mode])+"). Cite the source and answer.origin.")):
 pair(item.request);
 return t("使用 "+c.repo+" 的本地副本。先读 AGENTS.md，保留已有改动。在仓库根目录运行 "+cmd+"。"+intent+"附上实测命令和出处。"+c.guard[0]+" 执行失败就报告原因。",
 "Use a local checkout of "+c.repo+". Read AGENTS.md and preserve existing changes. From the root run "+cmd+". "+intent+" Cite the command and sources. "+c.guard[1]+" Report any failure.");
}
function pick(){
 msg("confirmation","");
 const panel=$("selection"), methods=$("methods");
 panel.replaceChildren();methods.replaceChildren();
 const none=!selected;
 for(const id of ["copy","prompt-copy"])$(id).disabled=none;
 $("visit").hidden=none;
 if(none){
  add(panel,"b",t("没有找到匹配内容","No matching results"));
  msg("note",t("试试更短的关键词，或清除搜索框。","Shorten or clear the search term."));
  msg("example","—");msg("prompt","—");return;
 }
 const x=selected;
 add(panel,"span",x.id,"tag");
 add(panel,"b",t(x.title,x.en));
 add(panel,"p",c.drill?x.source.section+" · "+x.source.page:pair(x.evidence));
 if(c.drill){
  for(const view of ["question",...x.methods]){
   const b=add(methods,"button",pair(c.views[view]));
   toggle(b,view===mode);
   b.onclick=()=>{mode=view;pick();methods.querySelector('[aria-pressed="true"]').focus({preventScroll:true})};
  }
 }
 const cmd=c.drill?"node cli.mjs show "+x.id+(mode==="question"?"":" "+mode):x.command;
 const note=c.drill?(mode==="question"?t("先独立作答。此命令只取题面和出处。","Try it first. This command retrieves the prompt and source only."):t("这条命令包含所选解答。","This command includes the selected answer.")):pair(x.expected);
 msg("note",note);
 link($("visit"),c.drill?"../?q="+encodeURIComponent(x.id):x.url,c.drill?t("打开练习题 ↗","Open exercise ↗"):t("查看源文件 ↗","Inspect source ↗"));
 msg("example",cmd);msg("prompt",prompt(x,cmd));
}
function find(reset){
 const terms=$("lookup").value.trim().split(/\s+/u).map(norm).filter(Boolean);
 const matches=all.filter(x=>{
  const text=norm([x.id,x.title,x.en,...(x.tags||[]),x.chapter,x.source?.section,x.path].join("|"));
  return terms.every(k=>text.includes(k));
 });
 const exact=matches.find(x=>x.id.toLowerCase()===$("lookup").value.trim().toLowerCase());
 if(exact)selected=exact;
 else if(reset||!matches.includes(selected))selected=matches[0];
 if(reset)mode="question";
 msg("hits",matches.length+" / "+all.length);
 const block=$("items");
 block.replaceChildren();
 for(const x of matches){
  const b=add(block,"button","");
  add(b,"span",x.id,"tag");add(b,"span",t(x.title,x.en));
  toggle(b,x===selected);
  b.onclick=()=>{
   selected=x;mode="question";
   for(const other of block.children)toggle(other,other===b);
   pick();sync();
  };
 }
 const chosen=block.querySelector('[aria-pressed="true"]');
 if(chosen)block.scrollTop=Math.max(0,chosen.offsetTop-block.firstElementChild.offsetTop-50);
 pick();
}
// One calculation core for the lab, downloads and scripts/evidence.mjs.
const engine = window.ThresholdEvidence;
const {makeScenario, scenarios, analyzeEvidenceCase, serializeAnalysis, renderEvidenceBrief} = engine;
const periods = scenarios.slice(0,4);
const orders = [scenarios[0], ...scenarios.slice(4)];
const query = id => loc.searchParams.get(id);
const known = (options, key) => options.some(row => row[0] === key) ? key : "harbor";
let comparison = known(periods, query("case"));
let coverage = known(orders, query("coverage") || query("case"));
let ticket = 0, latest = null, mine = null, fileTicket = 0;
const fmt = value => new Intl.NumberFormat(en?"en-US":"zh-CN",{maximumFractionDigits:2}).format(value);
const signed = value => (value>0?"+":"")+fmt(value);
const langCode = () => en ? "en" : "zh-CN";
const renderBrief = result => renderEvidenceBrief(result, {language:langCode()});
const currency = value => fmt(value)+t(" 百万元"," million yuan");
const pretty = obj => JSON.stringify(obj,null,2)+"\n";
function saveFile(file, value) {
 const item = document.createElement("a");
 const json = file.endsWith(".json");
 const url = URL.createObjectURL(new Blob([json ? pretty(value) : value],{type:(json ? "application/json" : "text/markdown")+";charset=utf-8"}));
 item.href = url;
 item.download = file;
 document.body.append(item);
 item.click();
 item.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2500);
}
async function signedCase(result) {
 const data = new TextEncoder().encode(serializeAnalysis(result));
 const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
 const revision = Array.from(bytes, item => item.toString(16).padStart(2,"0")).join("");
 return {revision, ...result};
}
function setChoice(parent, options, selectedKey, choose) {
 const group = $(parent);
 if (!group.children.length) for (const [key] of options) {
   const button = add(group,"button","");
   button.dataset.case = key;
   button.onclick = () => { choose(key); product(); };
 }
 for (let i=0;i<options.length;i++) {
   const [key,zh,eng] = options[i], button = group.children[i];
   button.textContent = parent==="scope-set" && key==="harbor" ? t("两市都有资料","Both cities") : t(zh,eng);
   toggle(button, key===selectedKey);
 }
}
function setPeriod(key, initial=false) {
 comparison = key;
 const [a,b] = makeScenario(engine.sample,key).baseline;
 for (const [id,field,value,fixed] of [["baseRead","before",a.value,key==="zero"],["nowRead","after",b?.value,!b]]) {
   const el = $(id);
   el.disabled = fixed;
   el.placeholder = "—";
   const param = initial && !fixed ? query(field) : null;
   el.value = param && /^\d{1,5}(?:\.\d{1,2})?$/u.test(param) && +param<=99999 ? param : value??"";
 }
}
function setPolicy(key,initial=false) {
 coverage=key;
 const total = initial ? Number(query("total")) : 100;
 $("total").value = Number.isInteger(total)&&total>=14&&total<=280 ? total : 100;
}
function currentInput() {
 const before=$("baseRead"), after=$("nowRead");
 let valid=true;
 for (const field of [before,after]) {
   const good = field.disabled || (!!field.value && Number.isFinite(field.valueAsNumber) && field.validity.valid);
   field.setAttribute("aria-invalid",String(!good));
   valid = valid && good;
 }
 const read = field=>field.disabled ? undefined : field.valueAsNumber;
 const totalAllowed = coverage==="harbor";
 $("total").disabled=!totalAllowed;
 $("denominator").hidden=!totalAllowed;
 if(!valid) return null;
 const data = makeScenario(engine.sample, comparison, {before:read(before), after:read(after)});
 const policy = makeScenario(engine.sample,coverage,totalAllowed ? {total:Number($("total").value)} : {});
 data.policies = policy.policies;
 return data;
}
function syncLab(data) {
 const url = loc.searchParams;
 const [a,b] = data.baseline;
 for(const key of ["case","coverage","before","after","total"])url.delete(key);
 const policyOnly = comparison==="harbor" && coverage!=="harbor";
 url.set("case",policyOnly ? coverage : comparison);
 if(!policyOnly && coverage!=="harbor") url.set("coverage",coverage);
 if(a.value!==120 && comparison!=="zero") url.set("before",String(a.value));
 if(b && b.value!==150) url.set("after",String(b.value));
 if(coverage==="harbor" && $("total").value!=="100") url.set("total",$("total").value);
 sync();
}
function outputsPending(pending) {
 for (const key of ["saveBrief","saveInput","saveResult","copyReport"]) $(key).disabled=pending;
}
function refreshMeters(a,b) {
 for (const [id,value] of [["baseMeter",a],["nowMeter",b]]) {
   $(id).max=Math.max(a||0,b||0,1);
   $(id).value = value ?? 0;
   $(id).hidden = value==null;
 }
}
function showPeriod(result) {
 const {before,after,change,growth,growthPointChange,status}=result.baseline[0];
 const edited = comparison==="harbor" && growthPointChange==null;
 const scope=t("全部市场","All markets");
 msg("baseScope",scope);
 msg("nowScope",!after ? t("缺失","Missing") : status==="scope-review" ? t("仅直销市场","Direct sales") : scope);
 refreshMeters(before.value,after?.value);
 msg("baseHelp",t("两条的满刻度取较大金额，起点为零。","Both bars start at zero and scale to the larger amount."));
 const target=$("difference");target.replaceChildren();
 const metric=(label,value)=>{
    const box = add(target,"div","");
    add(box,"dt",label);add(box,"dd",value??"—");
 };
 metric(t("差额（百万元）","Change (mn yuan)"),change==null ? null : signed(change));
 metric(t("货值增幅","Growth"),growth==null ? null : signed(growth)+"%");
 metric(t("增速差（百分点）","Rate change (pp)"),growthPointChange==null ? null : signed(growthPointChange));
 let headline,detail,body,step,missing;
 if (status==="missing-period") {
   headline=t("缺少青岬本期金额","Qingjia needs a current value");
   detail=t("2025 年上半年有 "+currency(before.value)+"。2026 年同期仍空缺，无法求差。","H1 2025 has "+currency(before.value)+". Obtain the H1 2026 amount before calculating a change.");
   body=detail;
   step=t("找到青岬 2026 年上半年的原始记录。","Find Qingjia’s H1 2026 reading.");
   missing=t("青岬缺 2026-H1。","Qingjia lacks 2026-H1. ");
 } else if (status==="scope-review") {
   headline=t("先把市场范围对齐","Reconcile market coverage");
   detail=t("去年统计全部市场，今年只看直销。两行覆盖的订单不同，先按同一市场重取。","The earlier figure covers all markets and the later one covers direct sales. Obtain a matching pair.");
   body=detail;step=t("两期是否都能取得直销或全市场读数？","Can both periods use the same market?");
   missing=t("青岬需补同口径资料。","Qingjia needs matching coverage. ");
 } else if (before.value===0) {
   headline=t("基期为零，保留差额","Zero base. Keep the difference.");
   detail=t("差额为 "+currency(change)+"。以零作分母，无法定义相对增长率。","The amount changed by "+currency(change)+". Relative growth is undefined when the base is zero.");
   body=detail;step=t("先区分真实的零与漏填。","Confirm that the zero is an observed value.");
 } else {
   const delta=(growth===0&&change!==0 ? t("约 ","about ") : "")+fmt(Math.abs(growth))+"%";
   headline=change===0 ? t("青岬两期货值持平","Qingjia’s cargo value was flat")
     : change>0 ? t("青岬货值增长 "+delta,"Qingjia’s cargo value rose "+delta)
     : t("青岬货值下降 "+delta,"Qingjia’s cargo value fell "+delta);
   const equation="("+fmt(after.value)+" − "+fmt(before.value)+") ÷ "+fmt(before.value)+" × 100% "+(Math.abs((after.value/before.value-1)*100-growth)<1e-9?"=":"≈")+" "+fmt(growth)+"%";
   const rates=edited ? t("已换成试算值，缺少相应的公布增速。","Edited amounts have no corresponding pair of reported growth rates.")
    : t("公布同比从 4% 到 25%，相差 21 个百分点。","Reported growth rose from 4% to 25%, a rise of 21 percentage points.");
   detail=equation+t("。",". ")+rates;
   body=t("2025 和 2026 年上半年，青岬全部市场零部件货值依次为 "+fmt(before.value)+" 和 "+currency(after.value)+"。",
      "Qingjia recorded "+fmt(before.value)+" and "+currency(after.value)+" in all-market parts shipments in H1 2025 and H1 2026. ")+rates;
   step=edited?t("需要比较增速时，补齐两期公布同比。","Obtain both published rates to compare growth.")
      :t("增幅用上期货值作分母，增速差用百分点。","Use the earlier value as the base and compare rates in percentage points.");
 }
 msg("decision",headline);msg("baseCopy",detail);
 msg("caption",headline);msg("bullet1",body);
 msg("gap",(missing||"")+t("蓝湾缺 2025 和 2026 年上半年的全部市场货值。","Lanwan needs all-market amounts for both first halves."));
 return step;
}
function showPolicy(result) {
 const group = result.selected?.groups[0];
 const rows = group?.rows || [];
 const labels = {
  "two-cities":t("两市订单","Two cities"), city:t("只有青岬","Qingjia only"), province:t("南帆省","Nanfan Province"),
  checklist:t("待取订单","Orders needed"), inactive:t("到期条款","Expired policy")
 };
 const level = result.selected?.level ?? "inactive";
 msg("coverage",labels[level]);
 msg("totalLabel",fmt(Number($("total").value)));
 $("shares").replaceChildren();
 $("locations").replaceChildren();
 const region = row => en?({"青岬":"Qingjia","蓝湾":"Lanwan","南帆省":"Nanfan"})[row.region]:row.region;
 add($("locations"),"p",t("条款依据为模拟政策文本的附件 A。金额与分母来自同一份模拟港口统计。","Fictional Annex A defines the covered products. Amounts and totals come from the same port statistics fixture."));
 for (const row of rows) {
   const parent=add($("shares"),"div","","coverRow"), line=add(parent,"div","");
   add(line,"strong",region(row));
   add(line,"span",fmt(row.value)+(row.share==null?" / —":" / "+fmt(row.denominator)));
   add(line,"b",row.share==null?t("待补","Pending"):fmt(row.share)+"%");
   if(row.share!=null) {
     const bar=add(parent,"meter","");
     bar.max=100; bar.value=row.share;bar.setAttribute("aria-hidden","true");
   }
   add($("locations"),"p",region(row)+" · "+t("附件 A 覆盖额 ","Annex A amount ")+currency(row.value)
       +" · "+(row.denominatorLocator||t("同口径分母缺失","Total unavailable")));
 }
 const linkButton = add($("locations"),"button",t("定位本情景的来源行","Find the source line"),"textlink");
 linkButton.onclick=()=>chooseTask(coverage==="harbor"?"orders":coverage);
 const bay = rows.find(r=>r.region==="蓝湾");
 msg("orderQuestion", coverage==="harbor" ? t("蓝湾的 "+fmt(bay.share)+"% 从哪来？","Where does Lanwan’s "+fmt(bay.share)+"% come from?") : t("这份资料能说明什么？","What do the records support?"));
 const texts = {
    "harbor":[t("蓝湾的订单占比为 ","Lanwan’s covered share is ")+fmt(bay?.share??0)+"%",
      t("覆盖额 14 除以同一市场总额 "+bay?.denominator+"。拖动总额可看到，覆盖额相同，占比也会变。",
        "Divide 14 by "+bay?.denominator+" for the same market. Move the total to see how the share changes while covered orders stay fixed."),
      t("核实订单总额和分子覆盖同一市场。","Match the total to the same market as the numerator.")],
    "no-denominator":[t("保留 14 百万元，暂缓写占比","Keep 14 million yuan. Leave the share blank."),
      t("蓝湾有覆盖额，缺少同范围的订单总额和出处。不能借用青岬的总额。","Lanwan needs its own same-market total and citation. Qingjia’s total covers a different city."),
      t("补蓝湾的分母与原始行名。","Find Lanwan’s total and cite its row.")],
    "one-city":[t("只有青岬可以计算占比","Report only Qingjia’s share"),
      t("青岬 10 ÷ 100 = 10%。蓝湾的订单仅有部分记录，需先补齐明细。","Qingjia has 10 out of 100, or 10%. Complete Lanwan’s partial records before comparing cities."),
      t("补全蓝湾的订单明细。","Complete Lanwan’s order records.")],
    "province":[t("南帆省覆盖订单占 11%","Covered orders make up 11% in Nanfan"),
      t("省级覆盖额 33 百万元，总额 300 百万元。该记录独立给出，只能说明全省情况。","The province reports 33 million out of 300 million yuan. This separate record applies only at province level."),
      t("保留省级口径，逐市另查明细。","Keep the provincial scope. Request separate city rows.")],
    "checklist":[t("列出要查的订单","Prepare an order checklist"),
      t("先核对附件 A 的产品类型和买方市场，再查同一期间与地区的订单。","Check products and buyer markets under Annex A, then request orders for the same region and period."),
      t("补同一产品、市场、期间、地区的联合记录。","Match product, market, period and region together.")],
    "inactive":[t("复核当天条款已失效","The policy has expired"),
      t("本例把 2026 年 12 月 10 日设为结束日，当天起停止适用。要重做分析，先找有效版本。","This example excludes the end date, 10 December 2026. Find an applicable version before repeating the analysis."),
      t("重新核对有效期和版本。","Recheck effective dates and version.")]
 };
 const [note,reason,step]=texts[coverage];
 msg("coverageNote",note); msg("scopeNext",reason);
 const noteLine=rows.map(row=>region(row)+" "+(row.share==null?currency(row.value)+t("（分母待补）"," (total missing)"):fmt(row.value)+" / "+fmt(row.denominator)+" = "+fmt(row.share)+"%")).join(t("，",", "));
 if (!rows.length) add($("shares"),"p",t("本情景没有可以列示的订单金额。","No reportable amounts for this scenario."));
 msg("bullet2",noteLine ? t("2026 年上半年，模拟市场的附件 A 覆盖订单按百万元计，","H1 2026 orders covered by Annex A in the fictional market, in millions of yuan. ")+noteLine+t("。",".") : reason);
 return step;
}
function draw() {
 const key=++ticket;
 latest=null;outputsPending(true);
 document.body.dataset.computed="pending";
 msg("rawBrief","");msg("resultID","…");
 const input=currentInput();
 $("warn").hidden=!!input;
 if(!input) {
   msg("warn",t("请填写 0 到 99999 之间的金额，最多两位小数。","Enter an amount between 0 and 99999 with up to two decimal places."));
   msg("decision",t("补齐金额再算","Enter both required values"));
   $("difference").replaceChildren();
   refreshMeters(null,null);
   for(const id of ["baseCopy","bullet1","bullet2","gap","downloadLabel","resultID"])msg(id,"");
   msg("caption",$("warn").textContent);
   $("checklist").replaceChildren();
   showPolicy(analyzeEvidenceCase(makeScenario(engine.sample,coverage,coverage==="harbor"?{total:Number($("total").value)}:{})));
   document.body.dataset.computed="invalid";return;
 }
 syncLab(input);
 const result=analyzeEvidenceCase(input);
 const a=showPeriod(result), b=showPolicy(result);
 $("checklist").replaceChildren();
 for(const check of [a,b,t("蓝湾的全部市场读数是否已经补齐？","Are both all-market figures for Lanwan available?")])add($("checklist"),"li",check);
 msg("downloadLabel",t("输入包含当前选择和修改过的数字。页面刷新后可从网址恢复这次模拟试算。","Your file includes the current choices and edits. Reload the URL to restore this fictional trial."));
 signedCase(result).then(value=>{
   if(ticket!==key)return;
   latest={input,value,brief:renderBrief(value)};
   msg("rawBrief",latest.brief);
   msg("resultID",value.revision.slice(0,16));
   outputsPending(false);
   document.body.dataset.computed="ready";
 }).catch(()=>{
   if(ticket!==key)return;
   $("warn").hidden=false;
   msg("warn",t("请在 HTTPS 或本机预览环境中重新打开，以便计算文件指纹。","Use HTTPS or a local preview to compute the fingerprint."));
   document.body.dataset.computed="failed";
 });
}
function refreshOwn() {
 $("ownJson").disabled=$("ownMarkdown").disabled=!mine;
 if(mine) {
   msg("personalStatus",t("已核算 ","Computed ")+mine.baseline.length+t(" 组比较。核算版本 "," comparisons. Result ID ")+mine.revision.slice(0,16));
 } else if (personal==="working")msg("personalStatus",t("正在本地读取…","Reading locally…"));
 else if(personal==="error")msg("personalStatus",t("请检查 JSON、版本、日期、来源编号、两期读数和分母出处。本地文件不会替换示例。","Check the JSON, schema, dates, source IDs, periods and totals. The sample is unchanged."));
 else if(personal==="size")msg("personalStatus",t("文件应大于零且不超过 1 MiB。","Choose a nonempty file up to 1 MiB."));
 else msg("personalStatus",t("尚未选择本地资料。","No local case selected."));
}
let personal="";
if(loc.hash==="#own") $("own").open=true;
$("jumpOwn").onclick=()=>{$("own").open=true};
$("ownClear").onclick=()=>{
 ++fileTicket;mine=null;personal="";$("ownInput").value="";refreshOwn();
};
$("ownInput").onchange=async()=>{
 const id=++fileTicket;
 const file=$("ownInput").files[0];
 mine=null;
 if(!file){personal="";refreshOwn();return}
 if(!file.size||file.size>1024*1024){personal="size";refreshOwn();return}
 personal="working";refreshOwn();
 try {
   const data=JSON.parse(await file.text());
   const result=await signedCase(analyzeEvidenceCase(data));
   renderBrief(result);
   if(id!==fileTicket)return;
   mine=result;personal="ready";
 }catch{
   if(id!==fileTicket)return;
   personal="error";mine=null;
 }
 refreshOwn();
};
$("ownMarkdown").onclick=()=>{if(mine)saveFile("decision-brief.md",renderBrief(mine))};
$("ownJson").onclick=()=>{if(mine)saveFile("evidence.json",mine)};
for(const id of ["baseRead","nowRead","total"])$(id).oninput=draw;
$("traceBaseline").onclick=()=>chooseTask(comparison);
$("saveInput").onclick=()=>{if(latest)saveFile("case.json",latest.input)};
$("saveResult").onclick=()=>{if(latest)saveFile("evidence.json",latest.value)};
$("saveBrief").onclick=()=>{if(latest)saveFile("decision-brief.md",latest.brief)};
$("copyReport").onclick=()=>{if(latest)take(latest.brief)};
$("copyRun").onclick=()=>take($("cliRun").textContent);
$("reset").onclick=()=>{setPeriod("harbor");setPolicy("harbor");product()};
setPeriod(comparison,true);setPolicy(coverage,true);
function product(){
 document.querySelector(".mast .brand span").textContent=t("阈值 · 核数台","Threshold");
 setChoice("period-set",periods,comparison,key=>setPeriod(key));
 setChoice("scope-set",orders,coverage,key=>setPolicy(key));
 $("formatLink").href=c.repo+"/blob/main/references/"+langCode()+"/evidence.md";
 link($("editSample"),"samples/primary-"+langCode()+".html",t("固定示例 · 编辑简报 ↗","Sample editorial brief ↗"));
 link($("handoffSample"),"samples/secondary-"+langCode()+".html",t("固定示例 · 复核清单 ↗","Sample review checklist ↗"));
 $("paperLink").href="https://yuxuan6426.github.io/threshold-cockpit/guide/"+(en?"?lang=en":"");
 msg("cliRun","node scripts/evidence.mjs --case case.json --out-dir out/port-a"+(en?" --lang en":"")+"\nnode scripts/evidence.mjs --verify out/port-a");
 refreshOwn();draw();
}

function render(){
 document.documentElement.lang=en?"en":"zh-CN";
 document.documentElement.dataset.theme=dark?"dark":"light";
 document.title=c.name+" · "+pair(c.title);
 const nav=navText[en?"en":"zh"];
 msg("language",nav.switch);msg("theme",dark?nav.light:nav.theme);
 toggle($("theme"),dark);
 msg("runtime",c.runtime);
 msg("heading",pair(c.heading)); msg("introSearch",pair(c.search));
 $("lookup").placeholder=pair(c.placeholder);
 msg("source-title",pair(c.sourceTitle));msg("source",pair(c.source));
 msg("limits",pair(c.limits));msg("rights",pair(c.rights));
 link($("docs"),c.docs[Number(en)],t("使用手册 ↗","User guide ↗"));
 link($("maintain"),c.maintain,t("维护说明 ↗","Maintenance ↗"));
 $("assets").replaceChildren();
 for(const [name,url] of c.assets)link(add($("assets"),"a",name),url,name);
 for(const el of document.querySelectorAll("[data-label]")){
   el.setAttribute("aria-label",pair(el.dataset.label.split("|")));
 }
 if(typeof product==="function")product();
 find(false);
 document.body.dataset.ready="true";
}
let notification;
async function take(text){
 try{
   await navigator.clipboard.writeText(text);
   msg("notice",t("已复制","Copied"));
   $("notice").hidden=false;
   clearTimeout(notification);
   notification=setTimeout(()=>$("notice").hidden=true,2400);
 }catch{
   const manual=add(document.body,"dialog","","manual");
   const field=add(manual,"textarea",text);
   field.value=text;
   const done=add(manual,"button",t("完成","Done"));
   done.onclick=()=>manual.close();
   manual.onclose=()=>manual.remove();
   manual.showModal();field.focus();field.select();
 }
}
function chooseTask(id,scroll=true){
 $("lookup").value=id;find(true);sync();
 if(scroll)$("find").scrollIntoView();
}
for(const button of document.querySelectorAll("[data-task]"))button.onclick=()=>chooseTask(button.dataset.task);
for(const button of document.querySelectorAll("[data-prompt]"))button.onclick=()=>{
 const x=all.find(a=>a.id===button.dataset.prompt);
 if(!x)return;
 const command=c.drill?"node cli.mjs show "+x.id:x.command;
 const prev=mode;mode="question";
 const text=prompt(x,command);mode=prev;
 take(text);
};
$("lookup").oninput=()=>{find(true);sync()};
$("copy").onclick=()=>take($("example").textContent);
$("prompt-copy").onclick=()=>take($("prompt").textContent);
$("language").onclick=()=>{en=!en;render();sync()};
$("theme").onclick=()=>{dark=!dark;render();sync()};
render();
