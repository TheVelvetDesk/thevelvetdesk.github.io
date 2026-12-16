import {compare} from './compare.mjs';
export async function sample(revised){
 const doc=await PDFLib.PDFDocument.create();
 for(let floor=1;floor<=2;floor++){
  const p=doc.addPage([900,630]);
  const line=(x,y,u,v,thickness=4)=>p.drawLine({start:{x,y},end:{x:u,y:v},thickness});
  const rect=(x,y,width,height,borderWidth=1)=>p.drawRectangle({x,y,width,height,borderWidth,borderColor:PDFLib.rgb(.1,.2,.3)});
  const label=(text,x,y,size=14)=>p.drawText(text,{x,y,size});
  rect(24,24,852,582);label('HARBOR STUDIO     /     LEVEL 0'+floor,50,560,19);label('A-10'+floor,765,560,19);
  rect(80,110,730,400,6);line(80,310,220,310);line(275,310,600,310);line(655,310,810,310);
  line(220,310,220,255,2);line(600,310,600,365,2);
  const split=revised&&floor===1?385:340;
  line(split,310,split,510);line(545,110,545,310);
  label('OFFICE',165,400);label('MEETING',555,400);label('STUDIO',260,195);label('LOBBY',645,195);
  for(const x of [115,235,440,620,726])rect(x,490,50,6);
  for(const x of [120,250,380])rect(x,130,83,32);
  if(revised)rect(695,240,55,37,3);
  if(!revised&&floor===2)rect(142,345,90,28,3);
  line(70,75,823,75,1);label('FICTIONAL DRAWING     /     FOR DEMONSTRATION ONLY',80,46,11);
 }
 return doc.save();
}
async function draw(page,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const viewport=page.getViewport({scale:w/page.getViewport({scale:1}).width});
 await page.render({canvasContext:c.getContext('2d'),viewport,background:'white'}).promise;
 page.cleanup();return c;
}
export async function report(docs,pairs,status,names){
 const doc=await PDFLib.PDFDocument.create(),rows=[];
 const blue=PDFLib.rgb(.09,.2,.3),white=PDFLib.rgb(1,1,1);
 let preview=null,total=0;
 const index=doc.addPage([1200,850]);
 const clean=s=>s.replace(/[^ -~]/g,'?').slice(0,100);
 doc.setTitle('Blueprint Compare - Revision report');
 const text=(p,t,x,y,size=12,color=blue)=>p.drawText(t,{x,y,size,color});
 function sheet(title,pair){
  const p=doc.addPage([1200,850]);p.drawRectangle({x:0,y:786,width:1200,height:64,color:blue});
  text(p,title,30,810,20,white);text(p,pair,905,811,14,white);
  text(p,'THE VELVET DESK    /    BLUEPRINT COMPARE          Visual review only. Verify against original drawings before acting.',30,19,11);
  text(p,String(doc.getPageCount()),1150,19);return p;
 }
 async function image(p,c,x,y,w,h){
  const jpg=await doc.embedJpg(c.toDataURL('image/jpeg',.94));
  const s=Math.min(w/c.width,h/c.height);
  p.drawImage(jpg,{x:x+(w-c.width*s)/2,y:y+(h-c.height*s)/2,width:c.width*s,height:c.height*s});
 }
 for(const [i,[a,b]] of pairs.entries()){
  status('Comparing pair '+(i+1)+' of '+pairs.length+'…');
  const tag='Original p. '+a+'    /    Revised p. '+b;
  const pages=await Promise.all([docs[0].getPage(a),docs[1].getPage(b)]);
  const [A,B]=pages.map(p=>p.getViewport({scale:1}));
  if(Math.abs(A.width/B.width-1)>.003||Math.abs(A.height/B.height-1)>.003)
   throw Error(tag+' — Page sizes or orientation differ. Use matching exports.');
  const scale=2000/Math.max(A.width,A.height),w=Math.round(A.width*scale),h=Math.round(A.height*scale);
  if(Math.min(w,h)<250)throw Error('Unsupported sheet proportions.');
  const first=await draw(pages[0],w,h),last=await draw(pages[1],w,h);
  let diff;
  try{diff=compare(first,last)}catch(e){throw Error(tag+' — '+e.message)}
  const {overlay,regions,dx,dy}=diff;
  rows.push(tag+'    /    '+regions.length+' areas');total+=regions.length;
  if(!preview&&regions.length){
   const c=document.createElement('canvas');c.width=Math.round(w*.43);c.height=Math.round(h*.43);
   c.getContext('2d').drawImage(overlay,0,0,c.width,c.height);preview={canvas:c,tag};
  }
  const y=538-34*i;
  text(index,String(a),60,y,15);text(index,String(b),300,y,15);text(index,String(regions.length),560,y,15);text(index,String(doc.getPageCount()+1),850,y,15);
  const p=sheet('Revision overlay    /    '+regions.length+' areas',tag);
  text(p,'TEAL   Added lines',31,755,14,PDFLib.rgb(0,.44,.44));text(p,'RED   Removed lines',225,755,14,PDFLib.rgb(.8,.2,.2));
  text(p,'Gray   Shared lines       |       Revised image shifted by '+(-dx)+', '+(-dy)+' px at '+w+' x '+h,470,755,13);
  await image(p,overlay,30,46,1140,685);
  const s=sheet('Side by side',tag);text(s,'A     ORIGINAL',30,751);text(s,'B     REVISED',614,751);
  await image(s,first,30,50,555,680);await image(s,last,614,50,555,680);
  for(let j=0;j<regions.length;j+=23){
   const l=sheet('Visual change log',tag);
   text(l,'Reference positions are measured from the top left of the overlay. Nearby edits may share a number.',30,750,14);
   text(l,'MARK                    LINE WORK                          CENTER                                                             REGION SIZE IN PIXELS',30,709);
   regions.slice(j,j+23).forEach((r,n)=>{
    const y=675-27*n;text(l,String(j+n+1),30,y);text(l,r.type,150,y);text(l,r.location,340,y);text(l,(r.r-r.x+1)+' x '+(r.b-r.y+1),700,y);
   });
  }
  for(const c of [first,last,overlay])c.width=c.height=1;
 }
 text(index,'THE VELVET DESK     /     DRAWING REVIEW',60,788,13);
 text(index,'Blueprint Compare',60,705,46);
 text(index,total+' visual change areas across '+pairs.length+' page pair(s)',60,657,22);
 text(index,'A    '+clean(names[0]),60,624,14);text(index,'B    '+clean(names[1]),60,600,14);
 text(index,'ORIGINAL PAGE',60,565);text(index,'REVISED PAGE',300,565);text(index,'CHANGE AREAS',560,565);text(index,'REPORT START PAGE',850,565);
 text(index,'Mark numbers restart on each sheet. Areas group nearby line differences. A moved object can produce multiple marks.',60,95,14);
 text(index,'Review the source plans before relying on this report. Tiny details, colors, stamps, scans and text rendering can affect results.',60,65,14);
 return {total,preview,rows,blob:total?new Blob([await doc.save()],{type:'application/pdf'}):null};
}
