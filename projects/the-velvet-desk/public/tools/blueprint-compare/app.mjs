import {getDocument,GlobalWorkerOptions} from './lib/pdf.min.mjs';
import {report,sample} from './report.mjs';
GlobalWorkerOptions.workerSrc='./lib/pdf.worker.min.mjs';
const $=id=>document.getElementById(id),inputs=[$('old'),$('new')],ranges=[$('from'),$('to')];
const api='https://market-this-morning-checkout.vercel.app/api/blueprint-compare';
const checkout='https://buy.stripe.com/aFacMZcXLccf1Br4Lv1ZS04';
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('blueprint-receipt'):null;
let session=location.hash.slice(6),current=null,working=false,demo=false;
const docs=[null,null],hashes=['',''],generation=[0,0];
const status=s=>{$('status').textContent=s};
function reset(){current=null;$('results').hidden=true;$('options').replaceChildren();$('view').replaceChildren();status('')}
function lock(v){
 working=v;for(const el of [...inputs,...ranges,$('demo'),$('clear')])el.disabled=v;
 $('run').disabled=v||!docs.every(Boolean);
}
async function digest(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
async function load(i,bytes,version){
 const h=await digest(bytes);
 const dir=new URL('lib/',location.href).href;
 const doc=await getDocument({data:bytes,isEvalSupported:false,stopAtErrors:true,maxImageSize:64000000,wasmUrl:dir+'wasm/',cMapUrl:dir+'cmaps/',cMapPacked:true,standardFontDataUrl:dir+'standard_fonts/'}).promise;
 if(version!==generation[i]){doc.destroy();return}
 docs[i]=doc;hashes[i]=h;$(['a','b'][i]).textContent=(demo?'Sample · ':'')+doc.numPages+' pages';
 if(docs.every(Boolean)){
  const list=Array.from({length:Math.min(12,...docs.map(d=>d.numPages))},(_,n)=>n+1).join(', ');
  ranges.forEach(el=>el.value=list);$('pages').hidden=false;
  status('Confirm page pairs below. Only listed pages will be compared.');
 }
}
function remove(i){generation[i]++;docs[i]?.destroy();docs[i]=null;$(['a','b'][i]).textContent='';$('pages').hidden=true;reset()}
function clear(){demo=false;inputs.forEach((input,i)=>{remove(i);input.value=''});lock(false)}
inputs.forEach((input,i)=>input.onchange=async()=>{
 const file=input.files[0];if(demo){remove(1-i);demo=false}remove(i);lock(false);
 if(!file)return;
 const v=generation[i];
 try{
  if(file.size>40*1024*1024)throw Error('Choose a PDF up to 40 MB.');
  await load(i,new Uint8Array(await file.arrayBuffer()),v);document.dispatchEvent(new Event('tool-read'));
 }catch(e){status('Could not open this PDF. Use an unlocked PDF up to 40 MB. '+e.message)}
 lock(working);
});
$('clear').onclick=clear;
ranges.forEach(r=>r.oninput=reset);
function pairs(){
 const [a,b]=ranges.map((el,i)=>{
  const values=el.value.split(',').map(Number);
  if(values.length>12||values.some(n=>!Number.isInteger(n)||n<1||n>docs[i].numPages)||new Set(values).size!==values.length)
   throw Error('List 1 to 12 distinct valid page numbers per file, separated by commas.');
  return values;
 });
 if(a.length!==b.length)throw Error('Choose an equal number of pages in each file.');
 return a.map((n,i)=>[n,b[i]]);
}
function button(title,fn){
 const el=document.createElement('button');el.textContent=title;el.onclick=fn;$('options').append(el);
}
function unlocked(item){
 $('options').replaceChildren();$('note').textContent=demo?'Fictional plans. Download the full example free.':'Verified. Save the PDF now and keep your private return link for repeat access.';
 button(demo?'Download sample PDF':'Download report PDF',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(item.blob);a.download=demo?'sample-plan-comparison.pdf':'blueprint-comparison.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 });
}
async function verify(item,token,broadcast=false){
 try{
  const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session:token,fingerprint:item.hash}),signal:AbortSignal.timeout(18000)});
  if(!response.ok||!(await response.json()).paid)throw Error();
  if(current!==item)return;
  session=token;unlocked(item);
  history.replaceState(null,'','#paid='+session);
  $('return').hidden=false;$('restore').textContent='Verified. Save this private link for repeat access with the same PDFs and page selections.';
  if(broadcast)channel?.postMessage({verified:token});
  $('results').scrollIntoView();
 }catch{
  if(current!==item||broadcast)return;
  $('note').textContent='Could not verify this comparison. Check both PDFs, their order and the exact page selections. Keep the link and retry or contact support. Do not pay again.';
  $('options').replaceChildren();button('Retry verification',()=>verify(item,token));
 }
}
function offer(item){
 if(demo)return unlocked(item);
 if(session){$('note').textContent='Checking payment…';return verify(item,session)}
 $('note').textContent='Includes all overlays, side-by-side views and a numbered log. Keep this tab open. Checkout opens in a new tab. Save the private return link and your page choices.';
 const a=document.createElement('a');a.className='btn';a.textContent='Unlock PDF · $19 once ↗';a.target='_blank';a.rel='noopener noreferrer';a.href=checkout+'?client_reference_id='+item.hash;
 a.onclick=()=>{setTimeout(()=>a.remove(),100);$('note').textContent='After payment, return here. If your download does not appear, open the private return link and reselect the same PDFs and page numbers. Do not pay again.';button('Reopen unpaid checkout',()=>{if(confirm('Only continue if you have not paid. Already paid? Use your Stripe return link instead.')){ $('options').replaceChildren();offer(item)}})};
 $('options').append(a);
}
async function run(){
 reset();lock(true);
 try{
  const selected=pairs(),hash=await digest(new TextEncoder().encode(JSON.stringify([hashes,selected])));
  const item=await report(docs,selected,status,demo?['Harbor Studio original.pdf','Harbor Studio revised.pdf']:inputs.map(e=>e.files[0].name));item.hash=hash;current=item;
  $('kind').textContent=demo?'Fictional sample':'02   /   Free preview';
  $('summary').textContent=item.total+' change '+(item.total===1?'area':'areas')+' across '+selected.length+' '+(selected.length===1?'pair':'pairs');
  $('list').textContent=item.rows.join('\n');
  $('sheet').textContent=item.preview?.tag||'No visible change areas found';
  $('note').textContent='No purchase needed. Verify small details manually.';
  if(item.preview){$('view').append(item.preview.canvas);offer(item)}
  status('');$('results').hidden=false;if(!demo)document.dispatchEvent(new Event('tool-result'));$('results').focus({preventScroll:true});$('results').scrollIntoView();
 }catch(e){status(e.message);$('status').scrollIntoView({block:'center'})}
 finally{lock(false)}
}
$('run').onclick=run;
$('demo').onclick=async()=>{
 clear();demo=true;lock(true);status('Preparing example…');
 try{for(let i=0;i<2;i++)await load(i,await sample(i),generation[i]);await run()}
 catch(e){status(e.message);lock(false)}
};
if(channel)channel.onmessage=({data})=>{
 if(data?.paid&&current?.total&&!demo&&!session)verify(current,data.paid,true);
 if(session&&data?.verified===session)$('restore').textContent='Verified. Your report is ready to download in the original tab. Save this private address for repeat access with the same PDFs and pages.';
};
if(location.hash.startsWith('#paid=')){
 $('return').hidden=false;channel?.postMessage({paid:session});
}else session='';
status('');lock(false);
if(location.search==='?sample'&&!session)$('demo').click();
