'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const usd=n=>n==null?'—':(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
const names={orders:'Purchase orders',bills:'Invoices & credits',receipts:'Receiving records'};
const labels={vendor:'Vendor (optional)',po:'PO number',sku:'Item code',qty:'Quantity',pack:'Units per case (optional)',unit:'Price per unit',doc:'Invoice or credit number',amount:'Line amount'};
const chosen={},storage='ia-prepared-v1';
let batch,session='',mode='',busy=false;
function notice(s=''){$('notice').textContent=s;if(s)$('notice').scrollIntoView({block:'nearest'})}
function download(name,body){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(['\ufeff',body],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function invalidate(){batch=null;$('report').hidden=true;notice();try{sessionStorage.removeItem(storage)}catch{}}
function select(box,title,values,initial,change){
 const label=document.createElement('label'),s=document.createElement('select');
 label.textContent=title;label.append(s);box.append(label);
 values.forEach(([v,t])=>s.add(new Option(t,v)));s.value=initial;
 s.onchange=()=>{invalidate();change(+s.value)};
}
function map(type,sheets,index,offset){
 const box=$(type+'map');box.replaceChildren();
 if(offset==null)offset=Math.max(0,sheets[index].rows.slice(0,50).findIndex(r=>Object.keys(AuditImport.detect(r,type)).length>=2||r.some(h=>/^po *[+] *sku$/i.test(h))));
 const rows=sheets[index].rows.slice(offset),headers=rows[0]||[];
 const composite=headers.findIndex(h=>/^po *[+] *sku$/i.test(h));
 if(composite>=0&&rows.slice(1).every(r=>/^\d+-.+/.test(r[composite]))){
  for(let i=0;i<rows.length;i++){
   const r=rows[i].slice(),id=r[composite];r[composite]=i?id.split('-')[0]:'PO';
   r[headers.length]=i?id.slice(id.indexOf('-')+1):'SKU';r.sourceRow=rows[i].sourceRow;rows[i]=r;
  }
 }
 const mapping=AuditImport.detect(rows[0]||[],type);
 chosen[type]={rows,mapping};
 if(sheets.length>1)select(box,'Worksheet',sheets.map((s,i)=>[i,s.name]),index,i=>map(type,sheets,i));
 select(box,'Header (nonempty row)',sheets[index].rows.slice(0,50).map((r,i)=>[i,(i+1)+' · '+r.join(' / ').slice(0,60)]),offset,i=>map(type,sheets,index,i));
 const cols=[[-1,'Choose or skip'],...(rows[0]||[]).map((h,i)=>[i,(i+1)+' · '+h+' · '+String(rows[1]?.[i]??'').slice(0,30)])];
 for(const key of ['po','sku','qty',...({orders:['unit'],bills:['doc','amount'],receipts:[]})[type],'vendor','pack'])
  select(box,labels[key],cols,mapping[key]??-1,i=>mapping[key]=i);
}
for(const type in names){
 $('files').insertAdjacentHTML('beforeend','<div class="card"><label for="'+type+'"><b>'+names[type]+'</b></label><input type="file" id="'+type+'" accept=".csv,.tsv,.xlsx"><div id="'+type+'map"></div></div>');
 $(type).onchange=async()=>{
  invalidate();delete chosen[type];const f=$(type).files[0];$(type+'map').textContent='';if(!f)return;
  try{
   if(f.size>12000000)throw Error('Use a file under 12 MB.');
   const sheets=/\.xlsx$/i.test(f.name)?await readAuditWorkbook(await f.arrayBuffer()):[{name:type,rows:AuditImport.parse(await f.text())}];
   if(f!==$(type).files[0])return;document.dispatchEvent(new Event('tool-read'));
   map(type,sheets,Math.max(0,sheets.findIndex(s=>({orders:/order|^po/i,bills:/bill|invoic/i,receipts:/rece/i})[type].test(s.name))));
  }catch(e){notice(names[type]+' — '+e.message)}
 };
 const b=document.createElement('button');b.className='light';b.textContent=names[type]+' CSV';b.onclick=()=>download(type+'.csv',AuditImport.sample[type]);$('templates').append(b);
}
$('start').onclick=()=>$('work').scrollIntoView();
$('clear').onclick=()=>{invalidate();for(const t in names){$(t).value='';$(t+'map').replaceChildren();delete chosen[t]}notice('Files cleared.')};
function account(data={}){
 if(!session)return;
 const a=$('account');a.hidden=false;
 a.innerHTML='<b>'+(data.plan?data.remaining+' of 30 remaining · '+(data.ending?'Ends ':'Renews ')+new Date(data.until*1000).toLocaleDateString():mode==='plan'?'Monthly access':'Single report access')+'</b><p>Save this private link now. Anyone with it can use your access. To reopen, select the same files in the same order with the same columns.</p><div class="actions"><button id="copy">Copy private link</button><button class="light" id="forget">Disconnect</button>'+(data.plan&&!data.ending?'<button class="light" id="end">Stop renewal</button>':'')+'</div>';
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('copy').textContent='Copied'}catch{notice('Copy the address from your browser instead.')}};
 $('forget').onclick=()=>{if(confirm('Saved your private link? Disconnect clears the batch and removes access from this page.')){invalidate();location.replace(location.pathname+'?disconnected')}};
 if($('end'))$('end').onclick=()=>{if(confirm('Stop automatic renewal at the end of this paid period?'))request('cancel')};
}
async function request(action='preview'){
 if(busy)return;
 const current=action==='cancel'?null:batch;
 busy=true;notice('Checking…');
 document.querySelectorAll('button,input,select').forEach(e=>e.disabled=true);
 try{
  const response=await fetch('https://market-this-morning-checkout.vercel.app/api/invoice-audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:current?.input,session,action}),signal:AbortSignal.timeout(25000)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Unable to verify. Please retry.');
  notice();account(data);
  if(current){render(data,current.labels,false);document.dispatchEvent(new Event('tool-result'));if(session&&action==='preview')$('account').scrollIntoView()}
  else if(action==='cancel')notice('Renewal stopped. Access continues until the date above.');
 }catch(e){notice((e.name==='Error'?e.message:'Service unavailable. Retry shortly.')+(session?' Keep your private link. Do not pay again.':''))}
 finally{busy=false;document.querySelectorAll('button,input,select').forEach(e=>e.disabled=false)}
}
$('run').onclick=()=>{try{batch=AuditImport.normalize(chosen);request()}catch(e){notice(e.message)}};
$('demo').onclick=async()=>{try{const data=await (await fetch('example.json')).json();if(!busy)render(data,data.labels,true)}catch{notice('Could not load the example. Please retry.')}};
function checkout(hash,plan){
 try{sessionStorage.setItem(storage,JSON.stringify(batch))}catch{return notice('Enable tab storage to keep this batch during checkout.')}
 location.assign(plan?'https://buy.stripe.com/bJe7sF3nb7VZ1Brgud1ZS03':'https://buy.stripe.com/4gM8wJbTHa4793T6TD1ZS02?client_reference_id='+hash);
}
function render(d,local,sample){
 notice();const r=$('report');r.hidden=false;
 const header=['Item','Ordered','Received','Billed','Net bill','Expected','To check','Findings'];
 const records=d.rows.map(x=>({...x,...local[x.key]}));
 r.innerHTML='<small>'+(sample?'Fictional sample · Harbor Supply':d.full?'Full audit':'Free preview · largest difference')+'</small><h2>Invoice review</h2><div class="metrics"><div>Potential overcharges<strong>'+usd(d.total)+'</strong></div><div>Items to review<strong>'+d.exceptions+' of '+d.count+'</strong></div><div>Missing records<strong>'+d.unmatched+'</strong></div></div><p>Verify differences with your supplier. Amounts include credits and exclude unmatched items. Source rows refer to imported data including the header.</p>'+
 '<div class="scroll" tabindex="0"><table><thead><tr>'+header.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+records.map(x=>'<tr><td><b>'+esc(x.sku)+'</b><span>'+esc(x.vendor)+' · PO '+esc(x.po)+'</span>'+esc(x.docs.join(', '))+'</td>'+[x.ordered,x.received,x.billed,usd(x.net),usd(x.expected),usd(x.flag)].map(v=>'<td>'+(v??'—')+'</td>').join('')+'<td>'+esc(x.issues.join(' · ')||'Matched')+'<span>'+esc(x.sources.join(', '))+'</span></td></tr>').join('')+'</tbody></table></div><div id="offer"></div>';
 const o=$('offer');
 if(d.full){
  o.innerHTML=(sample?'Try this with your own files above.':d.total<=900?'Full report included free because $9 or less was flagged.':'Your full report is unlocked.')+'<div class="actions"><button id="csv">Download CSV</button><button class="light" id="print">Print / save PDF</button></div>';
  $('print').onclick=()=>window.print();
  $('csv').onclick=()=>{
   const number=v=>v==null?'':(v/100).toFixed(2);
   const lines=[['Vendor','PO','Item','Documents',...header.slice(1),'Source rows'],...records.map(x=>[x.vendor,x.po,x.sku,x.docs.join(', '),x.ordered,x.received,x.billed,number(x.net),number(x.expected),number(x.flag),x.issues.join(' / ')||'Matched',x.sources.join(', ')])];
   download(sample?'sample.csv':'invoice-audit.csv',lines.map(row=>row.map(v=>'"'+String(v??'').replace(/^\s*[=+@\-]/,m=>"'"+m).replaceAll('"','""')+'"').join(',')).join('\r\n'));
  };
 }else{
  o.innerHTML='<h3>Unlock the complete report</h3><p>Showing 1 of '+d.count+' items. Export all findings and their source rows as CSV or print to PDF. Keep the private return link after checkout.</p><div class="actions" id="buttons"></div>';
  if(d.plan&&d.remaining){
   $('buttons').innerHTML='<button id="redeem">Use 1 of '+d.remaining+' remaining reports</button>';
   $('redeem').onclick=()=>request('redeem');
  }else{
   if(d.plan)o.insertAdjacentHTML('afterbegin','<p>All 30 reports used. Wait until your next billing period or buy a separate report.</p>');
   $('buttons').innerHTML='<button id="once">Buy this report · $9</button>'+(d.plan?'':'<button class="light" id="monthly">Subscribe · $29/month for 30 reports</button>');
   $('once').onclick=()=>checkout(d.hash,false);
   if(!d.plan){
    $('monthly').onclick=()=>checkout(d.hash,true);
    o.insertAdjacentHTML('beforeend','<p class="fine">Renews monthly until cancelled via your private link. After checkout, confirm to use your first report. No rollover or automatic overages.</p>');
   }
   o.insertAdjacentHTML('beforeend','<p class="fine">Payments run through Stripe. Read the <a href="/refunds/">refund policy</a>, <a href="/terms/">terms</a> and <a href="/privacy/">privacy policy</a> before you buy.</p>');
  }
 }
 r.focus({preventScroll:true});r.scrollIntoView();
}
const access=location.hash.match(/^#(paid|plan)=(cs_live_[A-Za-z0-9]{24,140})$/);
if(access){
 [,mode,session]=access;account();
 try{batch=JSON.parse(sessionStorage.getItem(storage))}catch{}
 if(batch||mode==='plan')request();
}else if(location.hash)notice('Check your complete return link or contact support before paying again.');
