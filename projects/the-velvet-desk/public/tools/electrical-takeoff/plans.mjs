import {getDocument,GlobalWorkerOptions} from '../blueprint-compare/lib/pdf.min.mjs';
import {pending} from './count.mjs';
GlobalWorkerOptions.workerSrc='../blueprint-compare/lib/pdf.worker.min.mjs';
const dir=new URL('../blueprint-compare/lib/',location.href).href;
export const openPdf=data=>getDocument({data,isEvalSupported:false,stopAtErrors:true,maxImageSize:64000000,wasmUrl:dir+'wasm/',cMapUrl:dir+'cmaps/',cMapPacked:true,standardFontDataUrl:dir+'standard_fonts/'}).promise;
export async function sheet(doc,n){
 const p=await doc.getPage(n),v=p.getViewport({scale:1}),viewport=p.getViewport({scale:2400/Math.max(v.width,v.height)});
 const c=document.createElement('canvas');c.width=Math.round(viewport.width);c.height=Math.round(viewport.height);
 await p.render({canvasContext:c.getContext('2d'),viewport,background:'white'}).promise;p.cleanup();return c;
}
export async function example(){
 const doc=await PDFLib.PDFDocument.create(),black=PDFLib.rgb(.06,.12,.16);
 for(let n=1;n<=2;n++){
  const p=doc.addPage([1200,800]);
  function line(x,y,u,v,thickness=2){p.drawLine({start:{x,y},end:{x:u,y:v},thickness,color:black})}
  function box(x,y,width,height,borderWidth=4){p.drawRectangle({x,y,width,height,borderWidth,borderColor:black})}
  function label(text,x,y,size=16){p.drawText(text,{x,y,size,color:black})}
  label('HARBOR HOUSE      /      LIGHTING & POWER',68,742,24);label('E-10'+n,1055,742,24);
  box(70,100,1060,600,6);line(600,700,600,450,5);line(600,380,600,100,5);line(70,400,375,400,5);line(450,400,600,400,5);
  label('OFFICE',100,550);label('STUDY',100,250);label('STUDIO',650,550);
  label('SAMPLE    /    LEVEL '+n+'    /    FOR QUANTITY REVIEW ONLY',70,45,14);
  for(const [x,y] of [[200,650],[500,650],[200,150],[500,150],[800,650],[1050,650],[1050,150],[800,150]].slice(0,n===1?8:6)){
   p.drawCircle({x,y,size:13,borderWidth:2,borderColor:black});line(x-4,y-17,x-4,y+17);line(x+4,y-17,x+4,y+17);
  }
  for(const [x,y] of [[340,540],[340,250],[865,510],[865,290]].slice(0,n===1?4:3)){
   box(x-15,y-15,30,30,2);line(x-15,y-15,x+15,y+15);line(x-15,y+15,x+15,y-15);
  }
  for(const [x,y] of [[350,440],[490,360],[655,360]]){
   label('S',x-9,y-9,26);line(x,y-16,x,y+16,1.5);
  }
 }
 return doc.save();
}
export const colors=['#00776b','#b13e31','#315bb5','#814094','#9d5700','#235963','#84234a','#474e23'];
export function annotate(c,groups,n,review=false){
 const ctx=c.getContext('2d');
 groups.forEach((g,i)=>g.marks.filter(m=>m.page===n).forEach(m=>{
  ctx.strokeStyle=ctx.fillStyle=review&&pending(m)?'#e68700':colors[i];
  const r=m.radius;
  ctx.lineWidth=4;ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);ctx.stroke();
  const x=Math.min(c.width-32,Math.max(0,m.x+r-9)),y=Math.max(0,m.y-r-14);
  ctx.fillRect(x,y,30,28);ctx.fillStyle='white';ctx.font='bold 21px Arial';ctx.fillText(String(i+1),x+8,y+22);
 }));
}
export async function marked(doc,groups,pages){
 const out=await PDFLib.PDFDocument.create();
 for(const n of pages){
  const c=await sheet(doc,n);annotate(c,groups,n);
  const image=await out.embedJpg(c.toDataURL('image/jpeg',.95));
  const p=out.addPage([1200,930]),scale=Math.min(1140/c.width,730/c.height);
  p.drawText('Electrical Takeoff     /     PDF page '+n,{x:30,y:883,size:23});
  p.drawImage(image,{x:(1200-c.width*scale)/2,y:130,width:c.width*scale,height:c.height*scale});
  groups.forEach((g,i)=>p.drawText((i+1)+'   '+g.name.replace(/[^ -~]/g,'?')+'    x '+g.marks.filter(m=>m.page===n).length,{x:30+(i%2)*580,y:108-21*Math.floor(i/2),size:14}));
  p.drawText('Review against original plans. Quantities only. Drawing rescaled for markup.',{x:30,y:15,size:11});c.width=1;
 }
 return new Blob([await out.save()],{type:'application/pdf'});
}
