export {openPdf,sheet,colors,annotate} from '../electrical-takeoff/plans.mjs';
import {annotate,sheet} from '../electrical-takeoff/plans.mjs';
export const trade=document.body.dataset.trade;
const configs={
 plumbing:['Plumbing Takeoff','P',['Water closet','Lavatory','Floor drain'],[235,110,46],'SANITARY FIXTURES','https://buy.stripe.com/aFa7sFcXLa47fshdi11ZS07'],
 hvac:['HVAC Takeoff','M',['Supply diffuser','Return grille','Exhaust fan'],[64,45,145],'AIR DISTRIBUTION','https://buy.stripe.com/bJe9ANg9Xa470xn1zj1ZS08'],
 'fire-sprinkler':['Fire Sprinkler Takeoff','FP',['Pendent head','Upright head','Sidewall head'],[18,21,28],'SPRINKLER HEADS','https://buy.stripe.com/4gMaER0aZ1xB0xn7XH1ZS09']
};
export const [title,prefix,names,prices,scope,checkout]=configs[trade];
export async function example(){
 const doc=await PDFLib.PDFDocument.create(),ink=PDFLib.rgb(.08,.14,.2);
 for(let n=1;n<=2;n++){
  const p=doc.addPage([1200,800]);
  function line(x,y,u,v,thickness=2){p.drawLine({start:{x,y},end:{x:u,y:v},thickness,color:ink})}
  function box(x,y,width,height,borderWidth=2){p.drawRectangle({x,y,width,height,borderWidth,borderColor:ink})}
  function circle(x,y,size,fill=false){p.drawCircle({x,y,size,borderWidth:2,borderColor:ink,...(fill?{color:ink}:{})})}
  function label(text,x,y,size=16){p.drawText(text,{x,y,size,color:ink})}
  label('HARBOR COMMONS      /      '+scope,68,742,24);label(prefix+'-10'+n,1040,742,24);
  box(70,100,1060,600,5);line(600,700,600,450,4);line(600,380,600,100,4);line(70,400,375,400,4);line(450,400,600,400,4);
  line(375,400,375,325);line(600,450,670,450);
  label('ROOM 01',95,430,13);label('ROOM 02',95,120,13);label('ROOM 03',640,120,13);
  label('FICTIONAL SAMPLE    /    LEVEL '+n+'    /    FOR COUNTING PRACTICE ONLY',70,45,14);
  const shapes={
   plumbing:[
    (x,y)=>{box(x-13,y+7,26,10);p.drawEllipse({x,y:y-5,xScale:10,yScale:12,borderWidth:2,borderColor:ink});circle(x,y-4,3)},
    (x,y)=>{box(x-16,y-12,32,24);p.drawEllipse({x,y,xScale:11,yScale:7,borderWidth:2,borderColor:ink});line(x,y+12,x,y+4)},
    (x,y)=>{box(x-12,y-12,24,24);line(x-12,y-12,x+12,y+12);line(x-12,y+12,x+12,y-12);circle(x,y,7)}
   ],
   hvac:[
    (x,y)=>{box(x-16,y-16,32,32);box(x-6,y-6,12,12);for(const a of [-1,1])for(const b of [-1,1])line(x+a*6,y+b*6,x+a*16,y+b*16)},
    (x,y)=>{box(x-16,y-11,32,22);for(let j=-7;j<=7;j+=5)line(x-16,y+j,x+16,y+j)},
    (x,y)=>{circle(x,y,15);circle(x,y,3,true);for(const a of [-1,1]){line(x,y,x+14*a,y+5*a,4);line(x,y,x-5*a,y+14*a,4)}}
   ],
   'fire-sprinkler':[
    (x,y)=>{circle(x,y,13);circle(x,y,5,true);line(x-17,y,x+17,y)},
    (x,y)=>{circle(x,y,14);line(x-10,y-10,x+10,y+10);line(x-10,y+10,x+10,y-10)},
    (x,y)=>{line(x-16,y+12,x+16,y+12,3);line(x-16,y+12,x,y-12);line(x+16,y+12,x,y-12);circle(x,y+4,3,true)}
   ]
  };
  const positions=[[[200,650],[500,650],[200,150],[500,150],[800,650],[1050,650],[1050,150],[800,150]],[[350,440],[490,360],[655,360]],[[340,540],[340,250],[865,510],[865,290]]];
  const counts={plumbing:[[4,3,2],[3,2,2]],hvac:[[6,3,3],[5,2,2]],'fire-sprinkler':[[8,3,4],[6,2,3]]}[trade][n-1];
  positions.forEach((list,i)=>list.slice(0,counts[i]).forEach(([x,y])=>shapes[trade][i](x,y)));
 }
 return doc.save();
}
export async function marked(doc,groups,pages){
 const out=await PDFLib.PDFDocument.create();
 for(const n of pages){
  const c=await sheet(doc,n);annotate(c,groups,n);
  const image=await out.embedJpg(c.toDataURL('image/jpeg',.95));
  const p=out.addPage([1200,930]),scale=Math.min(1140/c.width,730/c.height);
  p.drawText(title+'     /     PDF page '+n,{x:30,y:883,size:23});
  p.drawImage(image,{x:(1200-c.width*scale)/2,y:130,width:c.width*scale,height:c.height*scale});
  groups.forEach((g,i)=>p.drawText((i+1)+'   '+g.name.replace(/[^ -~]/g,'?')+'    x '+g.marks.filter(m=>m.page===n).length,{x:30+(i%2)*580,y:108-21*Math.floor(i/2),size:14}));
  p.drawText('Review against original plans. Quantities only. Drawing rescaled for markup.',{x:30,y:15,size:11});c.width=1;
 }
 return new Blob([await out.save()],{type:'application/pdf'});
}
