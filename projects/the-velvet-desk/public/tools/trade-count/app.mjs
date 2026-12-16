// Append only fixed campaign labels. Do not forward incoming URLs, search terms or form data.
const templateTag = ({'#from-food':'food','#from-paint':'paint','#from-trade':'trade','#from-guide':'guide','#from-compare':'compare'})[location.hash];
const campaign = templateTag ? '&utm_source=velvetdesk&utm_medium=referral&utm_campaign=template_'+templateTag : '';
import {raster,crop,find} from '../electrical-takeoff/match.mjs';
import {pending,counted,pendingCount,possible} from '../electrical-takeoff/count.mjs';
import {example,openPdf,sheet,annotate,marked,colors,trade,names,prices,checkout} from './plans.mjs';
import {workbook} from '../electrical-takeoff/workbook.mjs';
const $=id=>document.getElementById(id),canvas=$('plan'),ctx=canvas.getContext('2d'),view=$('viewport');
const api='https://market-this-morning-checkout.vercel.app/api/trade-takeoff';
let doc,hash,pages=[],groups=[],index=0,source,page,mode='box',drag,zoom=1,demo=false,paid=false,busy=false,history=[],files,version=0;
const draft=trade+'-draft-v1',channel=typeof BroadcastChannel==='function'?new BroadcastChannel('trade-return'):null;
function share(token){
 for(const a of document.querySelectorAll('[data-counter]'))a.hash='paid='+token;
}
let session=location.hash.startsWith('#paid=')?location.hash.slice(6):'';
const group=(name,price=0)=>({name,price,marks:[]});
const usd=n=>n.toLocaleString('en-US',{currency:'USD',style:'currency'});
const status=s=>{$('status').textContent=s};
const current=()=>groups[index];
function lock(value){
 busy=value;
 document.querySelectorAll('button,input,select').forEach(el=>el.disabled=value);
 $('pages').disabled=$('load').disabled=value||!doc;
 $('actions').inert=value;
}
async function task(fn){
 if(busy)return;
 lock(true);status('');
 try{await fn();status('')}catch(e){status(e.message)}
 finally{lock(false)}
}
function save(){
 if(demo||!groups.length)return;
 try{sessionStorage.setItem(draft,JSON.stringify({hash,pages,groups}))}
 catch{status('Unable to save this draft. Keep the tab open.')}
}
function snapshot(){
 history.push(structuredClone(groups));if(history.length>15)history.shift();
}
function selectMode(m){
 mode=m;drag=null;
 for(const id of ['box','edit','pan'])$(id).classList.toggle('light',m!==id);
 canvas.style.touchAction=m==='pan'?'auto':'none';canvas.style.cursor=m==='pan'?'grab':'crosshair';
 $('hint').textContent=m==='box'?'Drag a box around one example of '+current().name+'. Find similar marks across all selected sheets.':m==='edit'?'Tap an orange mark to count it. Tap any other mark to remove it. Tap empty space to add '+current().name+'.':'Scroll the drawing. Switch back to Box example or Edit marks when ready.';
}
function paint(){
 ctx.drawImage(source,0,0);annotate(canvas,groups,page,true);
}
function resize(){
 canvas.style.width=(zoom*100)+'%';
}
async function show(n){
 const c=await sheet(doc,n);
 page=n;source=c;$('page').value=n;
 canvas.width=c.width;canvas.height=c.height;resize();view.scrollTop=view.scrollLeft=0;paint();
}
function focusItem(i){
 index=i;$('item').value=i;$('name').value=current().name;$('price').value=current().price;selectMode(mode);
}
function cell(row,text,tag='td'){
 const c=document.createElement(tag);c.textContent=text;row.append(c);return c;
}
function refresh(){
 version++;files=null;$('checked').checked=false;$('item').replaceChildren();
 const h=document.createElement('tr');$('head').replaceChildren(h);$('rows').replaceChildren();$('checks').replaceChildren();
 for(const title of ['Item',...pages.map(p=>'p. '+p),'Qty','Each','Amount'])cell(h,title,'th');
 let count=0,total=0,weak=0;
 const kept=counted(groups);
 groups.forEach((g,i)=>{
  const name=(i+1)+' · '+g.name,marks=kept[i].marks;
  $('item').add(new Option(name,i));const row=document.createElement('tr');$('rows').append(row);
  cell(row,name).style.color=colors[i];
  for(const n of pages)cell(row,marks.filter(m=>m.page===n).length);
  const amount=Math.round(g.price*100)*marks.length;
  count+=marks.length;total+=amount;
  cell(row,marks.length);cell(row,usd(g.price));cell(row,usd(amount/100));
  g.marks.forEach(m=>{
   if(!pending(m))return;
   weak++;
   const line=document.createElement('div');line.className='check';
   const b=document.createElement('button');b.className='light';b.textContent='Show '+weak+' · p. '+m.page+' · '+g.name;
   b.onclick=()=>task(async()=>{
    await show(m.page);focusItem(i);selectMode('edit');zoom=4;resize();view.scrollIntoView({block:'center'});
    view.scrollLeft=m.x/canvas.width*canvas.clientWidth-view.clientWidth/2;view.scrollTop=m.y/canvas.height*canvas.clientHeight-view.clientHeight/2;
   });
   const yes=document.createElement('button');yes.textContent='Count it';yes.onclick=()=>{snapshot();m.ok=true;refresh()};
   const no=document.createElement('button');no.className='light';no.textContent='Remove';no.onclick=()=>{snapshot();g.marks.splice(g.marks.indexOf(m),1);refresh()};
   line.append(b,yes,no);$('checks').append(line);
  });
 });
 if(weak){
  const note=document.createElement('p');note.textContent=possible(weak)+' in orange. They stay out of the totals until you count them.';$('checks').prepend(note);
  if(weak>1){
   const all=document.createElement('button');all.className='light';all.textContent='Count all '+weak;
   all.onclick=()=>{snapshot();for(const g of groups)for(const m of g.marks)if(pending(m))m.ok=true;refresh()};note.after(all);
  }
 }
 $('total').textContent=count+' marks · '+usd(total/100)+' materials'+(weak?' · '+possible(weak)+' not counted':'');
 $('item').value=index;paint();save();offer();
}
function reset(){
 drag=null;
 doc?.destroy();doc=null;hash='';groups=[];pages=[];source=null;demo=paid=false;history=[];index=0;files=null;zoom=1;
 $('editor').hidden=true;$('file').value=$('pages').value=$('filename').textContent=$('info').textContent='';canvas.width=1;
}
async function init(bytes,label,sample){
 reset();demo=sample;status('Reading plan…');
 hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 doc=await openPdf(bytes);$('filename').textContent=label;$('info').textContent=doc.numPages+' pages · separate page numbers with commas';
 $('pages').value=Array.from({length:Math.min(12,doc.numPages)},(_,i)=>i+1).join(', ');
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(draft))}catch{}
 if(!demo&&saved?.hash===hash){$('pages').value=saved.pages.join(', ');await start(saved.groups)}
 if(session&&!demo)await verify(session);
}
async function start(saved){
 const ns=$('pages').value.split(',').map(Number);
 if(ns.length>12||ns.some(n=>!Number.isInteger(n)||n<1||n>doc.numPages)||new Set(ns).size!==ns.length)throw Error('Choose 1 to 12 different page numbers in the PDF.');
 if(groups.length&&!saved&&!confirm('Start a fresh count on the selected pages? This replaces your current marks.'))return;
 $('editor').hidden=true;pages=ns;history=[];index=0;
 groups=saved||names.map(name=>group(name));
 $('page').replaceChildren(...pages.map(n=>new Option('PDF page '+n,n)));
 await show(pages[0]);selectMode('box');refresh();focusItem(0);$('editor').hidden=false;
 $('editor').scrollIntoView();
}
async function scan(x,y,w,h){
 const original=raster(source),t=crop(original,x,y,w,h),found=[];
 for(const n of pages){
  status('Checking page '+n+'…');await new Promise(r=>setTimeout(r,10));
  const map=n===page?original:raster(await sheet(doc,n));
  for(const m of find(map,t)){
   const radius=Math.ceil(Math.max(w,h)/2);
   if(groups.some(g=>g.marks.some(a=>a.page===n&&Math.hypot(m.x-a.x,m.y-a.y)<Math.min(radius,a.radius))))continue;
   found.push({...m,page:n,radius});
  }
 }
 if(!found.length)throw Error('No new matches. Try a tighter box or use Edit marks to add one manually.');
 snapshot();current().marks.push(...found);selectMode('edit');refresh();
 const unsure=found.filter(pending).length;
 $('hint').textContent=found.length+' new '+current().name+' marks.'+(unsure?' '+possible(unsure)+' in orange are not counted yet.':'')+' Check all sheets.';
}
function point(e){
 const r=canvas.getBoundingClientRect();
 return [Math.max(0,Math.min(canvas.width-1,Math.round((e.clientX-r.left)*canvas.width/r.width))),Math.max(0,Math.min(canvas.height-1,Math.round((e.clientY-r.top)*canvas.height/r.height)))];
}
canvas.onpointerdown=e=>{
 if(busy||!e.isPrimary)return;
 if(mode==='pan'){
  if(e.pointerType==='mouse'){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,view.scrollLeft,view.scrollTop]}
  return;
 }
 canvas.setPointerCapture(e.pointerId);drag=point(e);status('');
};
canvas.onpointercancel=()=>{drag=null;paint()};
canvas.onpointermove=e=>{
 if(drag&&mode==='pan'){view.scrollLeft=drag[2]+drag[0]-e.clientX;view.scrollTop=drag[3]+drag[1]-e.clientY;return}
 if(!drag||mode!=='box'||!e.isPrimary)return;
 const [x,y]=point(e);paint();ctx.strokeStyle='#682144';ctx.lineWidth=4;ctx.strokeRect(...drag,x-drag[0],y-drag[1]);
};
canvas.onpointerup=e=>{
 if(mode==='pan'){drag=null;return}
 if(!drag||!e.isPrimary||busy)return;
 const [x,y]=point(e),[a,b]=drag;drag=null;paint();
 if(mode==='box')return task(()=>scan(Math.min(a,x),Math.min(b,y),Math.abs(a-x),Math.abs(b-y)));
 let best=Infinity,target;
 for(const g of groups)for(const m of g.marks){
  const d=Math.hypot(x-m.x,y-m.y);
  if(m.page===page&&d<best&&d<=Math.max(15,m.radius)){best=d;target={g,m}}
 }
 snapshot();
 if(target&&pending(target.m))target.m.ok=true;
 else if(target)target.g.marks.splice(target.g.marks.indexOf(target.m),1);
 else current().marks.push({page,x,y,radius:24,score:1});
 refresh();
};
for(const id of ['box','edit','pan'])$(id).onclick=()=>selectMode(id);
$('plus').onclick=()=>{zoom=Math.min(8,zoom*1.5);resize()};
$('minus').onclick=()=>{zoom=Math.max(1,zoom/1.5);resize()};
$('undo').onclick=()=>{if(history.length){groups=history.pop();index=Math.min(groups.length-1,index);refresh();focusItem(index)}};
$('item').onchange=()=>focusItem(+$('item').value);
$('page').onchange=()=>task(()=>show(+$('page').value));
$('name').onchange=()=>{current().name=$('name').value.trim()||'Item '+(index+1);refresh();focusItem(index)};
$('price').onchange=()=>{const p=$('price');if(!p.checkValidity()){p.value=current().price;status('Enter a nonnegative price up to $1,000,000 with at most two decimals.');return}current().price=Number(p.value);refresh()};
$('add').onclick=()=>{
 if(groups.length>=8)return status('Up to eight item types per export.');
 snapshot();groups.push(group('New item'));index=groups.length-1;refresh();focusItem(index);selectMode('box');$('name').select();
};
$('delete').onclick=()=>{
 if(groups.length===1)return status('Keep at least one item type.');
 if(current().marks.length&&!confirm('Remove this item and its marks?'))return;
 snapshot();groups.splice(index,1);index=0;refresh();focusItem(0);
};
$('file').onchange=()=>task(async()=>{
 const file=$('file').files[0];if(!file)return;
 if(!demo&&groups.length&&!confirm('Replace the current plan? Save any needed exports before continuing.'))return;
 if(file.size>40*1024*1024)throw Error('Choose a PDF up to 40 MB.');
 await init(new Uint8Array(await file.arrayBuffer()),file.name,false);document.dispatchEvent(new Event('tool-read'));
});
$('clear').onclick=()=>{if(groups.length&&!confirm('Clear marks and the saved draft from this tab?'))return;reset();try{sessionStorage.removeItem(draft)}catch{}status('');lock(false)};
$('load').onclick=()=>task(()=>start());
$('sample').onclick=()=>task(async()=>{
 if(!demo&&groups.length&&!confirm('Switch to the sample? Reopen your original PDF to restore your saved draft.'))return;
 await init(await example(),'Harbor Commons · fictional plans',true);await start();
 for(const [i,x,y] of [[0,400,300],[1,700,720],[2,680,520]]){
  focusItem(i);current().price=prices[i];await scan(x-40,y-40,80,80);
 }
 history=[];focusItem(0);$('hint').textContent='Sample counts from two sheets. Tap to correct a mark, or choose Box example to find another symbol.';
});
function button(name,fn){
 const b=document.createElement('button');b.textContent=name;b.onclick=fn;$('actions').append(b);
}
function download(blob,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=trade+'-takeoff.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function offer(){
 const box=$('actions'),note=$('offer');box.replaceChildren();
 const left=pendingCount(groups),skip=left?possible(left)+' left out of the files. Count or remove them above. ':'';
 if(!counted(groups).some(g=>g.marks.length)){note.textContent=skip+'Mark at least one symbol to prepare an estimate.';return}
 if(!demo&&!$('checked').checked){note.textContent=skip+'Review the counts above to prepare the Excel workbook and marked PDF. '+(paid?'Access verified.':'$29 once per PDF project.');return}
 if(files){
  if(demo||paid){
   note.textContent=demo?'Fictional sample with example prices. Both downloads are free.':'Payment verified. Save both downloads and keep your private link.';
   button('Download Excel',()=>download(files.xlsx,'xlsx'));button('Download marked PDF',()=>download(files.pdf,'pdf'));return;
  }
  if(session){note.textContent='No verified purchase for this file. Reopen the exact PDF with your private return link or contact support. Do not pay twice.';button('Retry verification',()=>task(()=>verify(session)));return}
  note.textContent='Your files are ready. Keep this tab open while paying and save your private Stripe return link. Your original PDF is required for repeat access.';
  const a=document.createElement('a');a.className='btn';a.textContent='Unlock Excel and PDF · $29 ↗';a.href=checkout+'?client_reference_id='+hash+campaign;a.target='_blank';a.rel='noopener noreferrer';
  a.onclick=()=>{save();setTimeout(()=>{a.remove();button('Check purchase',()=>{if(session)return task(()=>verify(session));note.textContent='Open your Stripe return link and select the same PDF if the download does not appear. Only retry checkout if unpaid.';button('Reopen unpaid checkout',()=>offer())})},100)};
  box.append(a);return;
 }
 note.textContent=skip+(demo?'Download a complete sample free.':paid?'Prepare your updated project files.':'Prepare the files free before checkout. Both downloads are $29 once.');
 button('Prepare Excel and PDF',()=>task(async()=>{
  const rev=version;status('Preparing marked sheets…');
  const kept=counted(groups),pdf=await marked(doc,kept,pages),xlsx=workbook(kept,pages);
  if(version===rev){files={pdf,xlsx};if(!demo)document.dispatchEvent(new Event('tool-result'));offer()}
 }));
}
async function verify(token,fromTab=false){
 const key=hash;
 try{
  const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session:token,fingerprint:key}),signal:AbortSignal.timeout(20000)});
  if(!r.ok||!(await r.json()).paid)throw Error();
  if(key!==hash||demo)return;
  paid=true;session=token;share(token);window.history.replaceState(null,'','#paid='+token);
  $('receipt').hidden=false;$('message').textContent='Export access verified. Save this private link and your original PDF. Reopening in another tab may require recounting.';
  if(fromTab)channel?.postMessage({verified:token});
  if(groups.length)offer();
 }catch{
  if(!fromTab)throw Error('Could not verify this PDF. Check the original file and private link. Do not pay again.');
 }
}
$('checked').onchange=offer;
if(channel)channel.onmessage=({data})=>{
 if(data?.paid&&hash&&!demo&&!paid)verify(data.paid,true);
 if(session&&data?.verified===session)$('message').textContent='Your files are unlocked in the original tab. Save this private link before closing.';
};
if(session){share(session);$('receipt').hidden=false;channel?.postMessage({paid:session})}
status('');lock(false);
document.querySelectorAll('[data-preset]').forEach(el=>el.onclick=()=>{
 const name=el.textContent;
 const exists=groups.findIndex(g=>g.name===name);
 if(exists>=0)focusItem(exists);
 else{
  if(groups.length>=8)return status('Up to eight item types per export.');
  snapshot();groups.push(group(name));index=groups.length-1;refresh();focusItem(index)
 }
 selectMode('box');
});
if(location.search==='?sample'&&!session)$('sample').click();
