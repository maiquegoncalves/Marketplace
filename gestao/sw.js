const SHARE_CACHE="mg-share-receipts-v1",TTL=10*60*1000;
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
function sharePath(token){return new URL("/gestao/__share_receipt__/"+token,self.location.origin).href;}
async function receiveShare(req){
 const site=req.headers.get("Sec-Fetch-Site"),user=req.headers.get("Sec-Fetch-User"),origin=req.headers.get("Origin");
 // Only browser/OS-initiated navigation, not an external form, can authorize automatic writes.
 const trusted=site==="none"&&user==="?1"&&(!origin||origin==="null"||origin===self.location.origin);
 const fd=await req.formData(),raw=[fd.get("share_url"),fd.get("share_text")].filter(v=>typeof v==="string"&&v).join("\n").slice(0,10000);
 const dest=new URL("/gestao/",self.location.origin);
 if(!raw){dest.hash="afiliados";return Response.redirect(dest.href,303);}
 if(!trusted){dest.hash="afiliados?"+new URLSearchParams({share:raw});return Response.redirect(dest.href,303);}
 const token=crypto.randomUUID(),cache=await caches.open(SHARE_CACHE);
 for(const key of await cache.keys()){const old=await cache.match(key);if(!old||Date.now()-Number(old.headers.get("X-MG-Created"))>TTL)await cache.delete(key);}
 await cache.put(sharePath(token),new Response(JSON.stringify({raw,trusted:true}),{headers:{"Content-Type":"application/json","X-MG-Created":String(Date.now())}}));
 dest.hash="afiliados?"+new URLSearchParams({receipt:token});return Response.redirect(dest.href,303);
}
const claims=new Set();
self.addEventListener("message",e=>{
 const p=e.ports[0],token=e.data?.token;
 if(e.data?.type!=="MG_SHARE_RECEIPT"||!p||typeof token!=="string"||!/^[a-f0-9-]{36}$/i.test(token))return;
 e.waitUntil((async()=>{try{
  const client=e.source;if(!client?.url)return p.postMessage({error:true});const u=new URL(client.url);
  if(u.origin!==self.location.origin||u.pathname!=="/gestao/"||claims.has(token))return p.postMessage({error:true});
  claims.add(token);try{const cache=await caches.open(SHARE_CACHE),key=sharePath(token),r=await cache.match(key);if(!r)return p.postMessage({error:true});await cache.delete(key);if(Date.now()-Number(r.headers.get("X-MG-Created"))>TTL)return p.postMessage({error:true});p.postMessage(await r.json());}finally{claims.delete(token);}
 }catch{p.postMessage({error:true});}})());
});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=="navigate"||u.origin!==self.location.origin||u.pathname!=="/gestao/")return;
 if(e.request.method==="POST"){e.respondWith(receiveShare(e.request).catch(()=>Response.redirect(new URL("/gestao/#afiliados",u.origin).href,303)));return;}
 if(e.request.method!=="GET")return;
 if(["share_title","share_text","share_url"].some(k=>u.searchParams.has(k))){const raw=[u.searchParams.get("share_url"),u.searchParams.get("share_text")].filter(Boolean).join("\n").slice(0,10000);const dest=new URL("/gestao/",u.origin);dest.hash="afiliados?"+new URLSearchParams({share:raw});e.respondWith(Response.redirect(dest.href,303));return;}
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MG Afiliados</title><p>Conecte-se à internet para acessar a gestão de afiliados.</p><a href="/gestao/#afiliados">Tentar novamente</a>',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}})));
});
