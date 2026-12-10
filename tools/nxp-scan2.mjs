import fs from "node:fs";
import { probePdf } from "./pdfinfo.mjs";
const nums=[];
for(let i=10300;i<=10560;i++)nums.push("AN"+i);
const out=[];
for(let i=0;i<nums.length;i+=10){
  const rs=await Promise.all(nums.slice(i,i+10).map(id=>probePdf("https://assets.nexperia.com/documents/application-note/"+id+".pdf").then(r=>({...r,id}))));
  out.push(...rs);
}
const good=out.filter(r=>r.status===200);
fs.writeFileSync("nxp-titles2.json",JSON.stringify(out,null,2));
console.log("存在",good.length,"/",nums.length);
for(const r of good) console.log(r.id+"\t"+(r.title||"(无标题)"));
