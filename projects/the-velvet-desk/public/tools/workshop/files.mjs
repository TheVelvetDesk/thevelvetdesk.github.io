import {xlsx} from './xlsx.mjs';
import {openPdf} from '../electrical-takeoff/plans.mjs';
export {openPdf};
export const file=(name,data)=>({name,blob:data instanceof Blob?data:new Blob([data],{type:name.endsWith('.pdf')?'application/pdf':'text/csv;charset=utf-8'})});
export function excel(name,rows,money=[]){
 for(const row of rows)for(const v of row)if(typeof v==='string'&&(/[\x00-\x08\x0b-\x1f]/.test(v)||v.length>32000))throw Error('Remove control characters or shorten long descriptions.');
 return file(name+'.xlsx',xlsx(rows,money));
}
export function csv(rows){
 return rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
}
export function save({name,blob}){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
export async function check(files){
 if(!files.length)throw Error('No files produced.');
 for(const {name,blob} of files){
  if(blob.size<12)throw Error('Empty export. Review the entries.');
  if(name.endsWith('.pdf')){
   const doc=await openPdf(new Uint8Array(await blob.arrayBuffer()));
   try{
    for(let i=1;i<=doc.numPages;i++){
     const p=await doc.getPage(i),v=p.getViewport({scale:.32}),c=document.createElement('canvas');
     c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);
     const ctx=c.getContext('2d');await p.render({canvasContext:ctx,viewport:v}).promise;
     if(!ctx.getImageData(0,0,c.width,c.height).data.some(x=>x<210))throw Error('Blank PDF page. Please retry.');
     p.cleanup();
    }
   }finally{await doc.destroy()}
  }
  if(name.endsWith('.xlsx')){
   const b=await blob.arrayBuffer(),v=new DataView(b);
   if(v.getUint32(0,true)!==0x04034b50||v.getUint32(b.byteLength-22,true)!==0x06054b50)throw Error('Spreadsheet could not be verified.');
   const text=new TextDecoder().decode(b);
   for(const re of [/<worksheet [\s\S]*?<\/worksheet>/,/<workbook [\s\S]*?<\/workbook>/]){
    const xml=text.match(re)?.[0];
    if(!xml||new DOMParser().parseFromString(xml,'application/xml').querySelector('parsererror'))throw Error('Invalid Excel document.');
   }
  }
 }
}
export async function report(name,title,sections,foot=''){
 const {PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create();
 const reg=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const ink=getComputedStyle(document.body).getPropertyValue('--ink').trim(),color=rgb(...ink.slice(1).match(/../g).map(x=>parseInt(x,16)/255));
 const brand=document.querySelector('header b').lastChild.textContent.trim();
 doc.setTitle(title);let page,y;
 const text=(s,x,y,size=11,font=reg,c=rgb(.12,.15,.2))=>{
  try{page.drawText(String(s),{x,y,size,font,color:c})}catch{throw Error('The PDF font cannot display one of your characters. Use Latin text or remove special symbols.')}
 };
 function start(){
  page=doc.addPage([612,792]);page.drawRectangle({x:0,y:686,width:612,height:106,color});
  const white=rgb(1,1,1);text(brand,40,756,12,bold,white);text(title,40,712,24,bold,white);
  text(foot,40,24,9,reg,color);text(doc.getPageCount(),560,24,10,bold,color);y=649;
 }
 function lines(s,width,font,size){
  let all=[];
  for(const line of String(s).replaceAll('\r','').split('\n')){
   let buf='';
   for(const ch of line){
    let len;try{len=font.widthOfTextAtSize(buf+ch,size)}catch{throw Error('Use Latin text without emoji for PDF output.')}
    if(len>width){let i=buf.lastIndexOf(' ');if(i<1)i=buf.length;all.push(buf.slice(0,i));buf=buf.slice(i).trimStart()}
    buf+=ch;
   }
   all.push(buf);
  }
  return all;
 }
 start();
 for(const [heading,rows] of sections){
  if(y<125)start();
  text(heading,40,y,14,bold,color);y-=24;
  for(const row of rows){
   const pair=Array.isArray(row);
   const l=lines(pair?row[0]:row,pair?295:522,reg,11),r=pair?lines(row[1],211,bold,11):[];
   const n=Math.max(l.length,r.length);
   if(y-n*15<44&&n<37)start();
   for(let i=0;i<n;i++){
    if(y<52)start();
    if(l[i])text(l[i],40,y);if(r[i])text(r[i],570-bold.widthOfTextAtSize(r[i],11),y,11,bold);
    y-=15;
   }
   page.drawLine({start:{x:40,y:y+4},end:{x:572,y:y+4},color:rgb(.85,.87,.89),thickness:.5});y-=10;
  }
  y-=11;
 }
 return file(name+'.pdf',await doc.save());
}
