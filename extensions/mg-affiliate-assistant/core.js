export function itemId(raw){
 const value=String(raw||"").trim();
 if(/^MLB-?[0-9]{5,20}$/i.test(value))return value.toUpperCase().replace("-","");
 let u;try{u=new URL(value);}catch{return null;}
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["www.mercadolivre.com.br","produto.mercadolivre.com.br","mercadolivre.com.br"].includes(u.hostname))return null;
 const values=[u.searchParams.get("item_id"),u.searchParams.get("wid"),u.searchParams.get("pdp_filters"),new URLSearchParams(u.hash.slice(1)).get("wid")];
 const ids=new Set();
 for(const v of values){if(!v)continue;for(const m of v.matchAll(/(?:^|item_id:)(MLB-?[0-9]{5,20})(?=$|[,;|])/gi))ids.add(m[1].toUpperCase().replace("-",""));}
 if(u.hostname==="produto.mercadolivre.com.br"){const m=u.pathname.match(/^\/(MLB-?[0-9]{5,20})(?:-|_|\/|$)/i);if(m)ids.add(m[1].toUpperCase().replace("-",""));}
 return ids.size===1?[...ids][0]:null;
}
export function officialLink(raw){const value=String(raw||"").trim();return /^https:\/\/meli\.la\/[A-Za-z0-9_-]{1,160}$/.test(value)?value:null;}
export function importUrl(rows){if(!Array.isArray(rows)||!rows.length||rows.length>60)throw Error("Selecione de 1 a 60 links.");const ids=new Set(),urls=new Set();const lines=rows.map(row=>{const id=itemId(row.id),url=officialLink(row.url);if(!id||!url||ids.has(id)||urls.has(url))throw Error("Links inválidos ou duplicados.");ids.add(id);urls.add(url);return id+" "+url;}).join("\n");if(lines.length>12000)throw Error("Fila muito grande.");return "https://mg-commerce.pages.dev/gestao/#afiliados?"+new URLSearchParams({import:lines}).toString();}

export function catalogSource(raw, expectedId){
 if(!/^MLB[0-9]{5,20}$/.test(expectedId||"")||itemId(raw)!==expectedId)return null;
 let u;try{u=new URL(raw);}catch{return null;}
 const catalogId=u.pathname.match(/\/p\/(MLB[0-9]{5,20})(?:\/|$)/i)?.[1]?.toUpperCase();
 if(!catalogId||catalogId===expectedId)return null;
 const values=[u.searchParams.get("item_id"),u.searchParams.get("wid"),u.searchParams.get("pdp_filters"),new URLSearchParams(u.hash.slice(1)).get("wid")];
 if(!values.some(v=>v&&new RegExp("(?:^|item_id:)"+expectedId.replace("MLB","MLB-?")+"(?=$|[,;|])","i").test(v)))return null;
 return {catalogId,sourceUrl:"https://www.mercadolivre.com.br/p/"+catalogId+"?item_id="+expectedId};
}
