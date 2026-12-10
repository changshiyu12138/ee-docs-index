const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const t1="https://www-ti-com.translate.goog/lit/an/slyt499/slyt499.pdf?_x_tr_sl=en&_x_tr_tl=zh-CN&_x_tr_hl=zh-CN";
try{
  const r=await fetch(t1,{headers:{"User-Agent":UA},redirect:"follow",signal:AbortSignal.timeout(30000)});
  const ct=(r.headers.get("content-type")||"").split(";")[0];
  console.log("translate.goog status",r.status,ct,"final",r.url.slice(0,90));
  if(ct.includes("html")){const t=await r.text();console.log("len",t.length);console.log("中文片段:",(t.match(/[\u4e00-\u9fa5]{6,}/g)||[]).slice(0,5).join(" | "));}
}catch(e){console.log("ERR1",e.name,e.message)}
