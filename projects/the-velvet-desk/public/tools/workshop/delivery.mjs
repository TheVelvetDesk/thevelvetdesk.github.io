// Append only fixed campaign labels. Do not forward incoming URLs, search terms or form data.
const templateTag = ({'#from-food':'food','#from-paint':'paint','#from-trade':'trade','#from-guide':'guide','#from-compare':'compare'})[location.hash];
const campaign = templateTag ? '&utm_source=velvetdesk&utm_medium=referral&utm_campaign=template_'+templateTag : '';
import {check,save} from './files.mjs';
const offers={"fees":{"price":19,"info":"One fee report and side-by-side comparison workbook.","url":"https://buy.stripe.com/00wfZb6zndgjfsh4Lv1ZS0a","once":false},"paint":{"price":29,"info":"One-time access to client proposals and private job cost sheets.","url":"https://buy.stripe.com/9B6eV75vj5NRgwl4Lv1ZS0b","once":true},"food":{"price":19,"info":"One-time access to printable recipe cards and editable food cost workbooks.","url":"https://buy.stripe.com/4gMeV75vjb8b93T3Hr1ZS0c","once":true},"dup":{"price":19,"info":"One duplicate payment review with an evidence spreadsheet and PDF.","url":"https://buy.stripe.com/6oUbIV0aZgsva7Xem51ZS0d","once":false},"floor":{"price":29,"info":"One plan PDF with annotated room outlines and a flooring order workbook.","url":"https://buy.stripe.com/28EfZbf5Ta47bc1gud1ZS0e","once":false}};
const ledger='https://velvet-vision.bob-haddad-33.workers.dev/ledger';
offers.bank={price:9,url:'https://buy.stripe.com/cNi00d7Dr903eodfq91ZS0h',info:'One statement for $9 or 30 per billing month for $29. Renews monthly until canceled via support. Changing exported rows counts as a new statement. Save your private return link for future statements.'};
let member=false;
const $=id=>document.getElementById(id),tool=document.body.dataset.tool,offer=offers[tool];
let verified='',receipt=location.hash.startsWith('#receipt=')?location.hash.slice(9):'';
const te=new TextEncoder(),bytes=s=>Uint8Array.from(s.match(/../g),h=>parseInt(h,16)),hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
const cacheKey=k=>crypto.subtle.digest('SHA-256',bytes(k)).then(hex);
async function cache(id,blob){
 const db=await new Promise((ok,no)=>{
  const q=indexedDB.open('prepared-tool-exports',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('exports');
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(Error('Storage unavailable'));
 });
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction('exports',blob?'readwrite':'readonly'),store=tx.objectStore('exports');
  const op=blob?store.put(blob,id):store.get(id);
  tx.oncomplete=()=>ok(op.result);tx.onabort=()=>no(Error('Storage full'));
 })}finally{db.close()}
}
const aes=(key)=>crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['encrypt','decrypt']);
async function pack(files,key){
 const header=te.encode(JSON.stringify(files.map(f=>[f.name,f.blob.type,f.blob.size])));
 const all=await new Blob([new Uint32Array([header.length]),header,...files.map(f=>f.blob)]).arrayBuffer();
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return new Blob([iv,await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(tool)},await aes(key),all)]);
}
async function unpack(blob,key){
 const b=await blob.arrayBuffer(),data=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:te.encode(tool)},await aes(key),b.slice(12));
 const n=new DataView(data).getUint32(0,true),items=JSON.parse(new TextDecoder().decode(data.slice(4,n+4)));
 let pos=4+n;
 return items.map(([name,type,length])=>{const file={name,blob:new Blob([data.slice(pos,pos+length)],{type})};pos+=length;return file});
}
export function button(parent,label,fn,primary=false){
 const el=document.createElement('button');el.textContent=label;if(primary)el.className='primary';parent.append(el);
 el.onclick=async()=>{el.disabled=true;$('error').textContent='';try{await fn(el)}catch(e){$('error').textContent=e.message;el.disabled=false}finally{el.disabled=false}};return el;
}
function say(box,msg){const p=document.createElement('p');p.textContent=msg;box.append(p)}
function downloads(box,files){
 for(const f of files)button(box,'Download '+f.name,()=>save(f),true);
}
export async function deliver(box,files,free){
 await check(files);if(!box.isConnected)return;if(!free||document.getElementById("stage")?.textContent==="Your preview")document.dispatchEvent(new Event('tool-result'));
 box.replaceChildren();say(box,'Ready · '+files.map(f=>f.name).join(' + '));
 if(free||!offer||(offer.once&&verified))return downloads(box,files);
 if(receipt&&!verified){say(box,'Verify your existing purchase above before continuing.');return}
 let fingerprint='';
 if(tool==='bank'&&receipt&&!verified){say(box,'Verify your existing payment above before continuing.');return}
 if(tool==='bank'){
  fingerprint=hex(await crypto.subtle.digest('SHA-256',await files[1].blob.arrayBuffer()));
  if(member){
   button(box,'Export with monthly plan',async()=>{
    const res=await fetch(ledger,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session:receipt,statement:fingerprint}),signal:AbortSignal.timeout(20000)});
    const data=await res.json();
    if(!res.ok||!data.member)throw Error(data.error||'Could not verify membership. Retry from your private link.');
    box.replaceChildren();say(box,data.left+' statements left this billing month.');downloads(box,files);
   },true);
   return;
  }
 }
 const key=hex(crypto.getRandomValues(new Uint8Array(32))),backup=await pack(files,key);
 await unpack(backup,key);
 let cached=false;
 try{const id=await cacheKey(key);await cache(id,backup);await unpack(await cache(id),key);cached=true}catch{}
 if(!box.isConnected)return;
 say(box,offer.info);
 const terms=document.createElement('p');terms.className='fine';terms.append('Payments run through Stripe. Read the ');
 [['refund policy','/refunds/'],['terms','/terms/'],['privacy policy','/privacy/']].forEach(([t,h],i)=>{const a=document.createElement('a');a.href=h;a.textContent=t;terms.append(...(i?[i<2?', ':' and ']:[]),a)});
 terms.append(' before you buy.');box.append(terms);
 say(box,(cached?'An encrypted copy is saved in this browser. ':'Browser storage unavailable. ')+'Save a backup before paying. Keep the private return link to open it.');
 const buy=document.createElement('a');buy.className='cta';buy.href=offer.url+'?client_reference_id='+key+(fingerprint?'_'+fingerprint:'')+campaign;buy.textContent='Continue to Stripe · $'+offer.price;
 const plan=buy.cloneNode(true);
 if(fingerprint){
  plan.href=buy.href.replace(offer.url,'https://buy.stripe.com/9B67sFbTH5NR4ND4Lv1ZS0i');
  plan.textContent='Subscribe · $29/month';
 }
 button(box,'1. Save recovery file',()=>{save({name:tool+'-recovery.vdesk',blob:backup});box.append(buy);if(fingerprint)box.append(plan)},true);
 const note=document.createElement('label');note.textContent='2. Confirm the .vdesk file is in Downloads.';
 const cb=document.createElement('input');cb.type='checkbox';note.prepend(cb);box.append(note);
 buy.hidden=plan.hidden=true;cb.onchange=()=>buy.hidden=plan.hidden=!cb.checked;
}
async function restore(){
 const box=$('access');box.hidden=false;box.textContent='Verifying purchase…';
 try{
  const res=await fetch(tool==='bank'?ledger:'https://market-this-morning-checkout.vercel.app/api/tool-exports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tool,session:receipt}),signal:AbortSignal.timeout(20000)});
  const data=await res.json();if(!res.ok||!data.paid||!/^[a-f0-9]{64}$/.test(data.key))throw Error();
  member=tool==='bank'&&data.member;verified=data.key;box.innerHTML='<h2>Payment verified</h2>';say(box,'Keep this private link for repeat access.'+(offer.once?' Future exports here are included.':''));
  const out=document.createElement('div');out.className='row';box.append(out);
  if(member)say(box,'Monthly plan active · '+data.left+' remaining. Bookmark this private page. Use the form below for your next statement.');
  const show=async blob=>{const files=await unpack(blob,verified);await check(files);out.replaceChildren();downloads(out,files)};
  try{await show(await cache(await cacheKey(verified)))}catch{say(box,'Open your saved .vdesk recovery file to retrieve your downloads.')}
  const input=document.createElement('input');input.type='file';input.accept='.vdesk';
  const label=document.createElement('label');label.textContent='Restore from backup';label.append(input);box.append(label);
  input.onchange=async()=>{if(!input.files[0])return;try{await show(input.files[0])}catch{say(box,'This backup did not match. Use the recovery file saved for this purchase. Do not pay again.')}};
 }catch{box.textContent='Unable to verify payment. Keep this link and your backup. Do not pay again. ';button(box,'Retry',restore)}
}
if(offer&&receipt)restore();
export function price(isSample){return isSample?'Download example':tool==='bank'?'Prepare checked exports':!offer||verified&&offer.once?'Build downloads':'Prepare files · $'+offer.price}
