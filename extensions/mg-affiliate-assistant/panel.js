(()=>{
 if(window.top!==window||location.origin!=="https://mg-commerce.pages.dev"||location.pathname!=="/gestao/")return;
 const $=id=>document.getElementById(id), sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function notice(text){
  let n=$("mg-extension-import-result");
  if(!n){n=document.createElement("div");n.id="mg-extension-import-result";n.setAttribute("role","status");n.style.cssText="padding:12px;margin:12px 0;border:1px solid #b8d1e1;border-radius:8px;background:#eaf4fa;color:#173854;font:14px system-ui";const root=$("admin");if(root)root.prepend(n);else document.body.prepend(n);}
  n.textContent=text;
 }
 function authenticated(){return document.body.classList.contains("mg-authenticated")&&$("dashboard")&&!$("dashboard").hidden;}
 function prepare(){const form=$("affiliateImport"),field=$("affiliateInput"),button=$("affiliateSave");return form&&field&&button&&form.contains(field)&&form.contains(button)&&!button.disabled?{form,field,button}:null;}
 async function start(){
  const peek=await chrome.runtime.sendMessage({type:"MG_JOB_PEEK"});
  if(!peek?.ok||!peek.pending)return;
  notice("MG Commerce: aguardando sua sessão administrativa para importar os links automaticamente.");
  while(Date.now()<peek.expiresAt){
   if(authenticated()&&prepare())break;
   await sleep(400);
  }
  if(Date.now()>=peek.expiresAt||!authenticated()){notice("MG Commerce: tempo de login encerrado. Reenvie os links pela extensão.");return;}
  const tab=document.querySelector('[data-mg-tab="affiliates"]');
  if(document.querySelector('[data-mg-panel="affiliates"]')?.hidden)tab?.click();
  document.querySelector('[data-aff-go="import"]')?.click();
  const ready=prepare();
  if(!ready||!authenticated()){notice("MG Commerce: formulário indisponível. Reenvie a fila.");return;}
  if(ready.field.value.trim()){notice("MG Commerce: há links no formulário. Conclua ou limpe o rascunho e reenvie a fila; nada foi substituído.");return;}
  const job=await chrome.runtime.sendMessage({type:"MG_JOB_CLAIM"});
  if(!job?.ok||!job.pending)return;
  const current=prepare();
  if(!authenticated()||!current||current.field.value.trim()){notice("MG Commerce: formulário alterado. Reenvie a fila; nada foi substituído.");return;}
  const lines=String(job.lines||"").split("\n");
  if(!lines.length||lines.length>60||lines.some(line=>!/^MLB[0-9]{5,20} https:\/\/meli\.la\/[A-Za-z0-9_-]{1,160}$/.test(line))){notice("MG Commerce: fila inválida. Reenvie pela extensão.");return;}
  const details=current.field.closest("details");if(details)details.open=true;
  current.field.value=lines.join("\n");
  current.field.dispatchEvent(new Event("input",{bubbles:true}));
  notice("MG Commerce: enviando "+lines.length+" link(s). Confira o resultado exibido pelo formulário abaixo.");
  current.form.requestSubmit(current.button);
  const stop=Date.now()+45000;
  while(Date.now()<stop&&authenticated()){
   if(!current.button.disabled){
    const result=$("affiliateNotice")?.textContent?.trim();
    if(result&&current.field.value===""){notice("MG Commerce: "+result+" Consultando catálogo oficial…");const enrichment=await chrome.runtime.sendMessage({type:"MG_ENRICH_CATALOG"});notice("MG Commerce: "+result+(enrichment?.ok?" Fichas técnicas: "+enrichment.saved+" vinculada(s), "+enrichment.skipped+" preservada(s), "+enrichment.failed+" pendente(s).":" Ficha técnica ainda pendente."));return;}if(result){notice("MG Commerce: "+result);return;}
   }
   await sleep(400);
  }
  notice("MG Commerce: resultado ainda não confirmado. Confira o painel antes de reenviar.");
 }
 start().catch(()=>notice("MG Commerce: não foi possível concluir a importação automática. A fila continua salva na extensão."));
})();
