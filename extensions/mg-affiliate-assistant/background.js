import {importUrl,catalogSource} from "./core.js";
const BASE="https://mg-commerce.pages.dev/gestao/", PREFIX="mgImportJob:";
const MAX_AGE=10*60*1000;
function panelSender(sender){try{const u=new URL(sender.url);return sender.id===chrome.runtime.id&&Number.isInteger(sender.tab?.id)&&sender.frameId===0&&u.origin==="https://mg-commerce.pages.dev"&&u.pathname==="/gestao/";}catch{return false;}}
const claims=new Set();
async function handle(m,sender){
 if(sender.id!==chrome.runtime.id)return {ok:false,error:"Origem inválida."};
 if(m?.type==="MG_SEND_QUEUE"){
  if(sender.url!==chrome.runtime.getURL("popup.html"))return {ok:false,error:"Origem inválida."};
  const url=new URL(importUrl(m.rows)), lines=new URLSearchParams(url.hash.split("?")[1]).get("import");
  const tab=await chrome.tabs.create({url:"about:blank",active:true});
  const key=PREFIX+tab.id;
  try{await chrome.storage.session.set({[key]:{lines,refs:m.rows.map(r=>({id:r.id,url:r.url,source:catalogSource(r.sourceUrl,r.id)})).filter(r=>r.source),createdAt:Date.now()}});await chrome.tabs.update(tab.id,{url:BASE+"#afiliados"});}
  catch(e){await chrome.storage.session.remove(key);throw e;}
  return {ok:true};
 }
 if(!panelSender(sender))return {ok:false,error:"Origem inválida."};
 const key=PREFIX+sender.tab.id;
 if(m?.type==="MG_JOB_PEEK"||m?.type==="MG_JOB_CLAIM"){
  if(claims.has(key))return {ok:true,pending:false};
  if(m.type==="MG_JOB_CLAIM")claims.add(key);
  try{
   const job=(await chrome.storage.session.get(key))[key];
   if(!job||Date.now()-job.createdAt>MAX_AGE){if(job)await chrome.storage.session.remove(key);return {ok:true,pending:false};}
   if(m.type==="MG_JOB_PEEK")return {ok:true,pending:!job.claimed,expiresAt:job.createdAt+MAX_AGE};
   if(job.claimed)return {ok:true,pending:false};
   await chrome.storage.session.set({[key]:{...job,claimed:true}});
   return {ok:true,pending:true,lines:job.lines};
  }finally{if(m.type==="MG_JOB_CLAIM")claims.delete(key);}
 }
 if(m?.type==="MG_ENRICH_CATALOG"){
  if(claims.has(key))return {ok:false,error:"Já em processamento."};
  claims.add(key);
  try{
   const job=(await chrome.storage.session.get(key))[key];
   if(!job?.claimed||Date.now()-job.createdAt>MAX_AGE)return {ok:false,error:"Envio expirado."};
   await chrome.storage.session.remove(key);
   if(!job.refs?.length)return {ok:true,saved:0,skipped:0,failed:0};
   const results=await chrome.scripting.executeScript({target:{tabId:sender.tab.id},world:"MAIN",args:[job.refs],func:async refs=>{
    if(location.origin!=="https://mg-commerce.pages.dev"||location.pathname!=="/gestao/"||typeof adminUser==="undefined"||!adminUser||typeof call!=="function"||typeof db==="undefined")return {ok:false,error:"Painel ou sessão indisponível."};
    const rev=adminSeq;let saved=0,skipped=0,failed=0;
    for(const r of refs){
     if(!adminUser||rev!==adminSeq){failed+=refs.length-saved-skipped-failed;break;}
     try{
      const {data,error}=await db.from("mg_affiliate_items").select("item_id,affiliate_url,catalog_reference").eq("item_id",r.id).maybeSingle();
      if(error)throw Error("Consulta indisponível");
      if(!data||data.affiliate_url!==r.url||data.catalog_reference){skipped++;continue;}
      if(!adminUser||rev!==adminSeq)throw Error("Sessão alterada");
      await call("catalog_attach",{item_id:r.id,catalog_id:r.source.catalogId,source_url:r.source.sourceUrl});
      saved++;
     }catch{failed++;}
    }
    if(adminUser&&rev===adminSeq&&typeof loadAffiliateRows==="function")await loadAffiliateRows();
    return {ok:true,saved,skipped,failed};
   }});
   return results[0]?.result||{ok:false,error:"Resultado do catálogo indisponível."};
  }finally{claims.delete(key);}
 }
 return {ok:false,error:"Ação inválida."};
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{handle(m,sender).then(reply,e=>reply({ok:false,error:e.message||"Falha na integração."}));return true;});
chrome.tabs.onRemoved.addListener(id=>{chrome.storage.session.remove(PREFIX+id).catch(()=>{});});
