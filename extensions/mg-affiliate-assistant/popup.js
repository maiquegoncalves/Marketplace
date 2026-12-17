import {itemId,officialLink,importUrl,catalogSource} from "./core.js";
const $=id=>document.getElementById(id);
const KEY="mgAffiliateQueueV1", DRAFT="mgAffiliateItemV1", SOURCE="mgAffiliateSourceV1";
let source=null;
let queue=[],busy=false;
const message=s=>{$("status").textContent=s;};
function render(){
 $("count").textContent="("+queue.length+")";$("send").disabled=busy||!queue.length;
 $("add").disabled=busy||queue.length>=60;
 $("capture").disabled=busy;$("generator").disabled=busy;
 $("queue").replaceChildren();
 for(const row of queue){const li=document.createElement("li"),txt=document.createElement("span"),btn=document.createElement("button");txt.textContent=row.id+" · "+row.url+(catalogSource(row.sourceUrl,row.id)?" · Catálogo identificado":"");btn.type="button";btn.textContent="Remover";btn.disabled=busy;btn.addEventListener("click",()=>run(async()=>{await save(queue.filter(x=>x.id!==row.id));message("Link removido da fila local.");}));li.append(txt,btn);$("queue").append(li);}
}
async function save(next){await chrome.storage.local.set({[KEY]:next});queue=next;render();}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){message(e.message||"Não foi possível concluir.");}finally{busy=false;render();}}
$("capture").addEventListener("click",()=>run(async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const id=itemId(tab?.url);if(!id)throw Error("Não foi possível identificar um anúncio individual nesta aba. Informe o código MLB do anúncio, não o código de catálogo.");$("item").value=id;$("confirm").checked=false;source=catalogSource(tab.url,id);await chrome.storage.local.set({[DRAFT]:id,[SOURCE]:source?.sourceUrl||""});message(source?"Anúncio e catálogo identificados. Ficha técnica será consultada automaticamente.":"Anúncio identificado. Catálogo exato indisponível nesta URL.");}));
$("item").addEventListener("input",()=>{$("confirm").checked=false;source=catalogSource($("item").value,itemId($("item").value))||(source&&itemId(source.sourceUrl)===itemId($("item").value)?source:null);chrome.storage.local.set({[DRAFT]:itemId($("item").value)||"",[SOURCE]:source?.sourceUrl||""}).catch(()=>message("Não foi possível salvar o rascunho."));});
$("generator").addEventListener("click",()=>run(async()=>{const id=itemId($("item").value);if(id)await chrome.storage.local.set({[DRAFT]:id});await chrome.tabs.create({url:"https://www.mercadolivre.com.br/afiliados/linkbuilder#hub"});}));
$("link").addEventListener("input",()=>{$("confirm").checked=false;});
$("add").addEventListener("click",()=>run(async()=>{const id=itemId($("item").value),url=officialLink($("link").value);if(!id||!url)throw Error("Informe o MLB do anúncio e um link oficial https://meli.la/...");if(!$("confirm").checked)throw Error("Confirme que o link é da sua conta e do mesmo anúncio.");if(queue.some(x=>x.id===id||x.url===url))throw Error("O anúncio ou link já está na fila.");if(queue.length>=60)throw Error("Limite de 60 links. Importe a fila atual.");const exact=catalogSource($("item").value,id)||catalogSource(source?.sourceUrl,id);await save([...queue,{id,url,sourceUrl:exact?.sourceUrl||null}]);await chrome.storage.local.remove([DRAFT,SOURCE]);source=null;$("item").value="";$("link").value="";$("confirm").checked=false;message("Link adicionado. Envie a fila ao painel para concluir.");}));
$("send").addEventListener("click",()=>run(async()=>{importUrl(queue);const result=await chrome.runtime.sendMessage({type:"MG_SEND_QUEUE",rows:queue});if(!result?.ok)throw Error(result?.error||"Não foi possível iniciar o envio.");message("Importação iniciada. Acompanhe o resultado no painel.");}));
run(async()=>{const d=await chrome.storage.local.get([KEY,DRAFT,SOURCE]);const raw=Array.isArray(d[KEY])?d[KEY]:[];const ids=new Set(),urls=new Set();queue=raw.filter(x=>x&&itemId(x.id)===x.id&&officialLink(x.url)===x.url&&!ids.has(x.id)&&!urls.has(x.url)&&ids.add(x.id)&&urls.add(x.url)).slice(0,60);$("item").value=itemId(d[DRAFT])||"";source=catalogSource(d[SOURCE],itemId(d[DRAFT]));render();});
