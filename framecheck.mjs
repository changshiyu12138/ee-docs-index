const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const targets=[
  "https://www.ti.com/lit/an/slyt499/slyt499.pdf",
  "https://www.analog.com/media/en/training-seminars/tutorials/MT-101.pdf",
  "https://assets.nexperia.com/documents/application-note/AN90001.pdf"
];
for(const u of targets){
  try{
    const r=await fetch(u,{headers:{"User-Agent":UA,"Range":"bytes=0-1023"},redirect:"follow",signal:AbortSignal.timeout(20000)});
    const h={};
    for(const k of ["x-frame-options","content-security-policy","access-control-allow-origin","cross-origin-resource-policy"]){
      if(r.headers.get(k)) h[k]=r.headers.get(k).slice(0,120);
    }
    console.log(r.status, u.replace("https://","").slice(0,52), JSON.stringify(h));
  }catch(e){console.log("ERR",u,e.name)}
}
