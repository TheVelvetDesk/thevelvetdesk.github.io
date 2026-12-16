import {$,init,card,grid,field,metric,requireThat,money,table,esc,edited,error,value,num} from './ui.mjs';
import {report,excel,csv,save,file} from './files.mjs';
const cols=['Vendor','Invoice','Payment ID','Date','Amount','Status','Type'],demo=[cols,['North Supply','INV-0042','P101','2026-04-01','820.00','Paid','Bill'],['North Supply','INV 0042','P106','2026-04-07','820.00','Settled','Bill'],['Lakeside','25','P108','2026-04-06','125','Paid','Bill'],['Lakeside','25','P108','2026-04-06','125','Paid','Bill'],['Elm','A1','P111','2026-04-08','500','Paid','Installment']];
const fold=s=>s.trim().replace(/\s+/g,' ').toUpperCase();
let data=[];
function importRows(rows){
 requireThat(rows.length>=2&&rows.length<=2001,'Choose a file with headers and 1–2,000 payment rows.');
 const aliases=[['vendor','supplier','vendor name'],['invoice','invoice number','invoice #','invoice no'],['payment id','payment reference','transaction id','check number'],['date','payment date','paid on'],['amount','amount paid','payment amount'],['status','payment status'],['type','payment type']];
 data=rows;
 $('map').innerHTML=grid(...cols.map((c,i)=>{
  const idx=rows[0].findIndex(s=>aliases[i].includes(String(s).trim().toLowerCase()));
  return '<label>'+c+(i>=5?' (optional)':'')+'<select id="m'+i+'"><option value="">Choose column</option>'+rows[0].map((s,j)=>'<option value="'+j+'" '+(idx===j?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>';
 }));
}
init({
 notes:'<p>Use one row per complete USD payment with a distinct payment ID. We match vendor, normalized invoice number and exact amount. Repeated IDs are counted once. Credits suppress that invoice for manual review. Exclude partial payments, recurring invoices and reversals before upload. Results are leads, not confirmed overpayments.</p>',
 setup(d){
  data=[];$('fields').innerHTML=card('Paid bills','<p>CSV, TSV or XLSX · one full payment per row · USD only</p><input type="file" id="upload" accept=".csv,.tsv,.xlsx"><div class="row" id="templates"></div><div id="map"></div><div id="issues"></div><label><input id="review" type="checkbox"> I excluded installments, recurring bills and voids.</label>');
  $('templates').innerHTML='<button id="template">Download sample CSV</button>';
  $('template').onclick=()=>save(file('payment-example.csv',csv(demo)));
  $('fields').addEventListener('input',resetReview,true);
  $('upload').onchange=async()=>{
   data=[];$('map').replaceChildren();edited();
   try{
    const f=$('upload').files[0];if(!f)return;requireThat(f.size<12000000,'Choose a smaller export.');
    let rows;
    if(/\.xlsx$/i.test(f.name)){
     const sheets=await readAuditWorkbook(await f.arrayBuffer());requireThat(sheets.length===1,'Save the payments sheet as its own workbook.');rows=sheets[0].rows;
    }else rows=AuditImport.parse(await f.text());
    if(f!==$('upload').files[0])return;importRows(rows);document.dispatchEvent(new Event('tool-read'));edited();
   }catch(e){error(e)}
  };
  if(d){importRows(demo);$('review').checked=true}
 },
 calculate(){
  $('issues').replaceChildren();requireThat(data.length,'Upload a payment export to check for duplicate payments.');
  const map=cols.map((_,i)=>value('m'+i)),used=map.filter(Boolean);
  requireThat(map.slice(0,5).every(Boolean)&&new Set(used).size===used.length,'Map each required field to a separate column.');
  const groups=new Map(),ids=new Map(),skip=new Set();let excluded=0;
  for(const [i,r] of data.slice(1).entries()){
   const [vendor,invoice,id,date,amount,status,type]=map.map(k=>k===''?'':String(r[+k]??'').trim());
   const inv=fold(invoice).replace(/[\s#./_-]/g,''),key=JSON.stringify([fold(vendor),inv]);
   const n=i+2;
   requireThat(vendor&&inv&&vendor.length<160&&invoice.length<160,'Check vendor and invoice on row '+n+'.');
   const raw=amount.replace(/^\((.*)\)$/,'-$1').replace(/^(-?)\$/,'$1');
   requireThat(/^-?(?:\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(raw),'Invalid USD amount on row '+n);
   const cents=Math.round(num(raw.replaceAll(',',''),'amount on row '+n,-1e8,1e8)*100);
   if(cents<0||/credit|refund|revers|partial|installment|recurr/i.test(type+' '+status)){skip.add(key);excluded++;continue}
   if(cents===0||map[5]!==''&&!/^(paid|settled|complete|completed|cleared|posted)$/i.test(status)){excluded++;continue}
   requireThat(id&&date&&id.length<=120&&date.length<=40,'Enter payment ID and date for row '+n);
   const signature=JSON.stringify([key,cents,date]);
   if(ids.has(fold(id))){requireThat(ids.get(fold(id))===signature,'Conflicting payment ID at row '+n+'. Use one line per complete payment.');excluded++;continue}
   ids.set(fold(id),signature);
   const k=key+cents;if(!groups.has(k))groups.set(k,{key,cents,items:[]});
   groups.get(k).items.push([n,vendor,invoice,id,date,cents/100]);
  }
  const pairs=[...groups.values()].filter(g=>g.items.length>1&&!skip.has(g.key));
  const total=pairs.reduce((a,g)=>a+(g.items.length-1)*g.cents,0);
  if(pairs.length)$('issues').innerHTML='<h3>First candidate group</h3>'+table(['Row','Vendor','Invoice','Payment ID','Date','USD'],pairs[0].items);
  const stats=[['Candidate groups',pairs.length],['Distinct paid IDs',ids.size],['Skipped rows',excluded],['Invoices set aside',skip.size]];
  const ok=$('review').checked&&pairs.length>0;
  return {html:metric(money(total),'Potential excess to review',stats,!pairs.length?'No qualifying matches. No payment needed.':!ok?'Confirm the exclusions before exporting.':'Check credits and bank settlement before asking for a refund.'),
   free:total<=1900,files:ok?async()=>[excel('payment-evidence',[['Group','Row','Vendor','Invoice','Payment ID','Date','Paid USD'],...pairs.flatMap((g,i)=>g.items.map(r=>[i+1,...r]))],[6]),
     await report('payment-review','Duplicate payment review',[['Review summary',[['Possible excess',money(total)],...stats]],['Groups to verify',pairs.map((g,i)=>['#'+(i+1)+' '+g.items[0][1]+' / '+g.items[0][2],g.items.length+' payments · '+money((g.items.length-1)*g.cents)+' possible excess'])],['Next steps',['Reconcile each ID with bank settlement and check the vendor ledger for unapplied credits. Review skipped invoices separately.']]],'Review only. Amounts are not confirmed recoveries.')]:null};
 }
});
function resetReview(e){if(e.target.id!=='review')$('review').checked=false}
