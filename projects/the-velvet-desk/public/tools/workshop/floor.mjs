import {$,init,card,grid,field,metric,cents,number,money,requireThat,edited,button,value,round,esc,table,error} from './ui.mjs';
import {file,excel,openPdf} from './files.mjs';
import {sheet} from '../electrical-takeoff/plans.mjs';
let doc,src,points,mode,maps,n,zoom,epoch=0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),edges=p=>p.map((v,i)=>[v,p[(i+1)%p.length]]);
const area=p=>Math.abs(edges(p).reduce((s,[a,b])=>s+a.x*b.y-a.y*b.x,0)/2);
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function hit(a,b,c,d){
 if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))return false;
 return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
}
function inside(p,v){let yes=false;for(const [a,b] of edges(p))if((a.y>v.y)!==(b.y>v.y)&&v.x<(b.x-a.x)*(v.y-a.y)/(b.y-a.y)+a.x)yes=!yes;return yes}
function validate(p,rooms,subtract){
 requireThat(p.length>=3&&area(p)>4,'Trace at least three corners around an area.');
 const lines=edges(p);
 for(const [i,[a,b]] of lines.entries()){
  requireThat(dist(a,b)>1,'Undo the repeated corner.');
  for(let j=i+2;j<lines.length;j++)if(!(i===0&&j===lines.length-1))requireThat(!hit(a,b,...lines[j]),'Your outline crosses itself. Undo a corner.');
 }
 let parent=false;
 for(const r of rooms){
  const crossing=lines.some(([a,b])=>edges(r.p).some(([c,d])=>hit(a,b,c,d)));
  requireThat(!crossing&&!inside(p,r.p[0]),'Outlines cannot overlap or touch. Trace inside the wall edges.');
  if(inside(r.p,p[0])){
   requireThat(subtract&&!r.subtract,'Use Cutout for space inside a room.');parent=true;
  }
 }
 requireThat(!subtract||parent,'A cutout must be entirely inside a room.');
}
async function demoPlan(){
 const d=await PDFLib.PDFDocument.create(),p=d.addPage([1000,700]);
 const rect=(x,y,w,h)=>p.drawRectangle({x,y,width:w,height:h,borderWidth:4,borderColor:PDFLib.rgb(.2,.29,.34)});
 rect(100,150,400,400);rect(540,150,300,400);rect(200,250,100,100);
 for(const [s,x,y] of [['SHOWROOM',215,460],['OFFICE',645,365],['VOID',227,295],['20 ft',275,590],['FICTIONAL FLOOR PLAN   /   F-01',100,60]])p.drawText(s,{x,y,size:16});
 p.drawLine({start:{x:100,y:580},end:{x:500,y:580},thickness:2});
 return d.save();
}
function draw(c,m,pending=[]){
 const ctx=c.getContext('2d');
 function path(p,col,closed,label){
  if(!p.length)return;
  ctx.beginPath();p.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=col;ctx.lineWidth=5;
  if(closed){ctx.closePath();ctx.fillStyle=col+'33';ctx.fill()}ctx.stroke();
  ctx.fillStyle=col;for(const a of p){ctx.beginPath();ctx.arc(a.x,a.y,7,0,Math.PI*2);ctx.fill()}
  if(label){
   ctx.font='bold 30px Arial';const w=ctx.measureText(label).width+20,x=Math.min(c.width-w,Math.max(0,p[0].x)),y=Math.max(0,p[0].y-45);
   ctx.fillRect(x,y,w,39);ctx.fillStyle='white';ctx.fillText(label,x+8,y+30);
  }
 }
 if(m.line)path(m.line,'#3b4eca',false,m.length+' ft');
 m.rooms.forEach((r,i)=>path(r.p,r.subtract?'#c44535':'#007867',true,(i+1)+' · '+(r.subtract?'-':'')+round(area(r.p)*m.scale*m.scale)+' ft²'));
 path(pending,'#d48b0c',false);
}
function render(){
 const c=$('plan'),m=maps[n];c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);draw(c,m,points);
 c.style.width=zoom*100+'%';
 $('tip').textContent=mode==='scale'?(points.length<2?'Tap the two ends of a known dimension.':'Enter the real distance in feet, then set scale.'):'Tap corners around the '+mode+'. Finish closes the outline. '+points.length+' points.';
 $('finish').textContent=mode==='scale'?'Set scale':'Finish '+mode;
 $('length').parentElement.hidden=mode!=='scale';$('label').parentElement.hidden=mode==='scale';
 $('checked').checked=false;$('error').textContent='';edited();
}
async function select(k){
 const ticket=++epoch;const c=await sheet(doc,k);if(ticket!==epoch)return;
 n=k;src=c;points=[];maps[n]??={rooms:[]};mode=maps[n].scale?'room':'scale';zoom=1;$('page').value=n;$('length').value=maps[n].length||'';render();
}
async function load(bytes,d){
 const ticket=++epoch,source=await openPdf(bytes);if(ticket!==epoch){source.destroy();return}
 doc=source;maps={};requireThat(doc.numPages<=200,'Choose a PDF with 200 pages or fewer.');
 $('page').replaceChildren(...Array.from({length:doc.numPages},(_,i)=>new Option('Page '+(i+1),i+1)));
 await select(1);$('studio').hidden=false;if(!d)document.dispatchEvent(new Event('tool-read'));
 if(d){
  const p=(x,y)=>({x:x*2.4,y:y*2.4}),room=(x,y,w,h)=>[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
  maps[1]={line:[p(100,120),p(500,120)],length:20,scale:20/960,rooms:[{name:'Showroom',p:room(100,150,400,400)},{name:'Office',p:room(540,150,300,400)},{name:'Void',p:room(200,350,100,100),subtract:true}]};mode='room';render();$('checked').checked=true;
 }
}
function finish(){
 const m=maps[n];
 if(mode==='scale'){
  requireThat(points.length===2&&dist(...points)>=50,'Choose two points at least 50 plan pixels apart.');
  const len=number('length','known distance',.01,10000,4);m.line=points;m.length=len;m.scale=len/dist(...points);
 }else{
  requireThat(m.scale,'Calibrate first.');requireThat(m.rooms.length<16,'Use up to 16 outlines per page.');
  const subtract=mode==='cutout';validate(points,m.rooms,subtract);
  m.rooms.push({p:points,subtract,name:value('label')||mode+' '+(m.rooms.length+1)});$('label').value='';
 }
 points=[];mode='room';render();
}
async function marked(pages){
 const out=await PDFLib.PDFDocument.create();
 for(const [k,m] of pages){
  const c=await sheet(doc,+k);draw(c,m);
  const img=await out.embedJpg(c.toDataURL('image/jpeg',.93)),p=out.addPage([1100,850]),s=Math.min(1040/c.width,746/c.height);
  p.drawImage(img,{x:(1100-c.width*s)/2,y:50,width:c.width*s,height:c.height*s});
  p.drawText('Floorline   /   Source page '+k+'     |     '+m.length+' ft reference     |     '+round(m.rooms.reduce((sum,r)=>sum+(r.subtract?-1:1)*area(r.p)*m.scale**2,0))+' net sq ft',{x:32,y:813,size:18});
  p.drawText('Green = room     Red = cutout     Blue = reference      /      Match numbers to workbook. Verify dimensions on site.',{x:32,y:22,size:12});c.width=1;
 }
 return file('floor-plan.pdf',await out.save());
}
init({
 notes:'<p>Use decimal feet. 10 ft 6 in = 10.5 ft. Calibrate each page independently using a long known dimension. Trace inside walls and avoid shared edges. Deduct pillars and voids using Cutout. The order assumes one material across all rooms. Verify on site before ordering.</p>',
 async setup(d){
  epoch++;doc?.destroy();doc=src=null;maps={};points=[];
  $('fields').innerHTML=card('Floor plan','<p>PDF up to 35 MB. Set a known length on each page.</p><input id="upload" type="file" accept=".pdf">')+
   '<div id="studio" hidden>'+card('Trace your rooms','<div class="row"><select id="page" aria-label="Sheet"></select><button id="zoom">Zoom +</button><button id="out">Zoom −</button></div><p class="tip" id="tip"></p><div class="scroll" style="max-height:66vh;border:1px solid #b5c4cc"><canvas style="display:block;cursor:crosshair" id="plan"></canvas></div><div class="row" id="tools"></div>'+grid(field('length','Reference length (ft)',''),field('label','Room label','','text'))+'<div class="row"><button class="primary" id="finish"></button><button id="undo">Undo</button><button id="remove">Remove last outline</button></div><div id="summary"></div>')+'</div>'+
   card('Flooring order',grid(field('waste','Waste (%)',10),field('box','Coverage per box (ft²)',d?24:''),field('cost','Box price ($)',d?48:0))+'<label><input type="checkbox" id="checked"> I checked each scale and room outline.</label>');
  $('upload').onchange=async()=>{try{epoch++;doc?.destroy();doc=src=null;maps={};$('studio').hidden=true;edited();const f=$('upload').files[0];if(!f)return;requireThat(f.size<=35*1024*1024,'Choose a smaller file.');const buf=await f.arrayBuffer();if($('upload').files[0]===f)await load(new Uint8Array(buf),false)}catch(e){error(e)}};
  $('page').onchange=()=>{if(points.length&&!confirm('Discard unfinished outline?')){$('page').value=n;return}select(+$('page').value).catch(error)};
  for(const k of ['scale','room','cutout'])button($('tools'),k==='scale'?'Recalibrate':k==='room'?'Room':'Cutout',()=>{requireThat(k==='scale'||maps[n].scale,'Set a scale first.');mode=k;points=[];render()});
  $('plan').onclick=e=>{
   if(mode==='scale'&&points.length>=2)return;
   const r=e.target.getBoundingClientRect();points.push({x:(e.clientX-r.left)*src.width/r.width,y:(e.clientY-r.top)*src.width/r.width});render();
  };
  $('finish').onclick=()=>{try{finish()}catch(e){error(e)}};
  $('undo').onclick=()=>{points.pop();render()};
  $('remove').onclick=()=>{maps[n].rooms.pop();render()};
  $('zoom').onclick=()=>{zoom=Math.min(8,zoom*1.5);render()};$('out').onclick=()=>{zoom=Math.max(1,zoom/1.5);render()};
  if(d)await load(await demoPlan(),true);
 },
 calculate(){
  const pages=Object.entries(maps).filter(([,m])=>m.rooms.length);
  $('summary').replaceChildren();
  requireThat(pages.length,'Upload a plan, set the scale and finish a room.');requireThat(pages.length<=12,'Use up to 12 traced pages.');
  const rows=pages.flatMap(([k,m])=>m.rooms.map((r,i)=>[+k,i+1,r.name,(r.subtract?-1:1)*area(r.p)*m.scale**2]));
  $('summary').innerHTML=table(['Page','Mark','Area','ft²'],rows.map(r=>[...r.slice(0,3),round(r[3])]));
  const total=rows.reduce((s,r)=>s+r[3],0),waste=number('waste','waste',0,100),box=number('box','box coverage',.01,1e6,4),cost=cents('cost','box price');
  const gross=total*(1+waste/100),boxes=Math.ceil(gross/box-1e-9);
  requireThat(total>0&&boxes<1e7&&Number.isSafeInteger(boxes*cost),'Verify scale and box dimensions.');
  return {html:metric(round(total)+' ft²','Net floor area',[['With waste',round(gross)+' ft²'],['Boxes',boxes],['Materials',cost?money(boxes*cost):'Enter box price']],points.length||mode==='scale'?'Finish the current selection.':'Check the scale and outlines before exporting.'),
  files:!points.length&&mode!=='scale'&&$('checked').checked?async()=>[await marked(pages),excel('floor-order',[['PDF page','Mark','Area','Net sq ft'],...rows,['Total area','','',round(total)],['Waste %',waste],['Area incl. waste',round(gross)],['Sq ft per box',box],['Boxes',boxes],['USD per box',cost/100],['USD order',boxes*cost/100]])]:null};
 }
});
