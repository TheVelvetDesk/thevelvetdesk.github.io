import {$,init,card,grid,field,metric,cents,money,requireThat,edited,button,value,esc,error} from './ui.mjs';
import {excel,csv,file,openPdf,save} from './files.mjs';
let missed=[],version=0;
const demoLines=['01/02/2026 CARD SALE 350.00 1,350.00','01/04/2026 EQUIPMENT -125.25 1,224.75','01/08/2026 MONTHLY FEE (12.00) 1,212.75'];
export function parse(lines,year,layout){
 const found=[],unread=[];
 for(const line of lines){
  const text=line.replace(/\s+/g,' ').trim();
  const m=text.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\s+(.+)$/);
  if(!m){if(/^(?:\d|[A-Za-z]{3} \d)/.test(text)&&/\d\.\d\d/.test(text))unread.push(text);continue}
  const parts=m[4].replace(/\$ /g,'$').replace(/ (CR|DR)$/i,'$1').split(' ');
  const amount=/^(?:\()?[-+]?\$?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d\d(?:\)|-|CR|DR)?$/i;
  if(layout==='Amount + balance'&&amount.test(parts.at(-1)))parts.pop();
  const raw=parts.pop()||'';
  if(!amount.test(raw)||!parts.length||amount.test(parts.at(-1))){unread.push(text);continue}
  const v=Number(raw.replace(/[^0-9.]/g,''))*(/[-(]|DR/i.test(raw)?-1:1);
  const y=m[3]?(m[3].length===2?'20':'')+m[3]:year;
  found.push([y+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'),parts.join(' '),v.toFixed(2)]);
 }
 return {found,unread};
}
async function extract(f){
 requireThat(f&&f.size<25000000,'Use a text PDF under 25 MB.');
 const doc=await openPdf(new Uint8Array(await f.arrayBuffer()));
 try{
  requireThat(doc.numPages<=35,'Use up to 35 pages.');const lines=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),items=(await page.getTextContent()).items.filter(t=>t.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5]);
   const groups=[];for(const t of items){
    if(!groups.length||Math.abs(groups.at(-1)[0].transform[5]-t.transform[5])>2)groups.push([]);
    groups.at(-1).push(t);
   }
   for(const group of groups)lines.push(group.sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str.trim()).join(' '));
  }
  return lines;
 }finally{doc.destroy()}
}
function add([date='',desc='',amount='']){
 requireThat($('table').rows.length<1500,'Maximum 1,500 transactions.');
 const tr=$('table').insertRow();
 for(const [i,v] of [date,desc,amount].entries()){
  const inp=document.createElement('input');inp.type=['date','text','number'][i];inp.step='any';inp.value=v;inp.setAttribute('aria-label',['Date','Description','Signed amount'][i]);tr.insertCell().append(inp)
 }
 button(tr.insertCell(),'Delete',()=>{tr.remove();$('review').checked=false;edited()});
}
function populate(lines){
 const {found,unread}=parse(lines,value('year'),value('layout'));missed=unread;
 $('table').replaceChildren();$('skips').innerHTML=unread.length?'<details open><summary>'+unread.length+' unparsed lines · check manually</summary>'+unread.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':'';
 requireThat(found.length>0,'No supported rows. Use a digital PDF with dates and signed amounts. Scans need OCR first.');
 requireThat(found.length<=1500,'Maximum 1,500 transactions.');
 found.forEach(add);
}
async function samplePdf(){
 const doc=await PDFLib.PDFDocument.create(),p=doc.addPage([612,792]);
 ['DEMO CHECKING    /    JAN 2026','Opening balance     $1,000.00',...demoLines,'Closing balance     $1,212.75'].forEach((s,i)=>p.drawText(s,{x:40,y:730-i*40,size:13}));
 return file('example-statement.pdf',await doc.save());
}
init({
 notes:'<p>Supports English text PDFs with US dates at the left, a description and one signed USD amount, optionally followed by a balance. No OCR or automatic debit/credit column inference. Check signs, year boundaries and wrapped lines. In QuickBooks Online, map Date, Description and Amount for a bank account. Use MM/DD/YYYY. Check for transactions already imported.</p>',
 async setup(d){
  const id=++version;missed=[];
  $('fields').innerHTML=card('Checking statement','<p>Use a text PDF with US dates and signed amounts. No scanned images or split debit and credit columns.</p><input type="file" id="pdf" accept=".pdf">'+grid(field('year','Year if missing',d?2026:new Date().getFullYear()),field('layout','Last columns',d?'Amount + balance':'Amount only',['Amount only','Amount + balance']))+'<div class="row" id="read"></div>')+
  card('Reconcile balances',grid(field('begin','Opening ($)',d?1000:''),field('end','Closing ($)',d?1212.75:''))+'<p>Deposits positive, withdrawals negative. Check every row against your PDF.</p><div id="skips"></div><div class="scroll"><table><thead><tr><th>Date</th><th>Description</th><th>USD</th><th></th></tr></thead><tbody id="table"></tbody></table></div><div id="plus"></div><p id="duplicates"></p><label><input id="review" type="checkbox"> I checked all transactions, signs and missing lines.</label>');
  button($('read'),'Read PDF',async b=>{
   const f=$('pdf').files[0];if(!f)throw Error('Choose a PDF first.');
   const ticket=++version;$('table').replaceChildren();$('review').checked=false;edited();b.textContent='Reading…';
   try{const lines=await extract(f);if(ticket===version){populate(lines);document.dispatchEvent(new Event('tool-read'));edited()}}finally{b.textContent='Read PDF'}
  },true);
  button($('read'),'Sample PDF',async()=>save(await samplePdf()));
  button($('plus'),'+ Transaction',()=>{add([]);$('review').checked=false;edited()});
  $('fields').onchange=e=>{if(['pdf','layout','year'].includes(e.target.id)){version++;$('table').replaceChildren();$('skips').replaceChildren();$('review').checked=false;edited()}};
  $('fields').oninput=e=>{if(e.target.id!=='review')$('review').checked=false;edited()};
  if(d){const f=await samplePdf();const lines=await extract(f.blob);if(id===version){populate(lines);$('review').checked=true}}
 },
 calculate(){
  const rows=[...$('table').rows];$('duplicates').textContent='';requireThat(rows.length,'Select the column layout and read a PDF, or add transactions.');
  const list=rows.map((r,i)=>{
   const [date,desc,amount]=[...r.querySelectorAll('input')].map(x=>x.value.trim());
   requireThat(date&&desc&&desc.length<=300&&amount&&Number.isFinite(+amount)&&Math.abs(+amount)<=1e8&&/^-?\d+(\.\d{1,2})?$/.test(amount),'Check date, description and cents on row '+(i+1)+'.');
   const [y,m,d]=date.split('-');requireThat(+y>=1900&&+y<=2100,'Check the year on row '+(i+1));
   return [m+'/'+d+'/'+y,desc,Math.round(Number(amount)*100)];
  });
  const same=list.length-new Set(list.map(r=>JSON.stringify(r))).size;
  if(same)$('duplicates').textContent=same+' repeated row(s) retained. Check for duplicates.';
  const start=cents('begin','opening balance',-1e7),end=cents('end','closing balance',-1e7);
  const net=list.reduce((n,r)=>n+r[2],0),gap=end-start-net;
  return {html:metric(money(gap),'Difference to reconcile',[['Transactions',rows.length],['Unparsed lines',missed.length],['Net change',money(net)],['Calculated closing',money(start+net)]],gap?'Correct amounts or missing transactions to unlock downloads.':'Confirm the source rows below the table. A matching balance alone cannot prove completeness.'),
  files:!gap&&$('review').checked?async()=>[excel('bank-transactions',[['Date','Description','Amount'],...list.map(([d,t,a])=>[d,t,a/100])],[2]),file('quickbooks.csv',csv([['Date','Description','Amount'],...list.map(([d,t,a])=>[d,t.replace(/^[=+@-]/,m=>"'"+m).replaceAll(',',' '),(a/100).toFixed(2)])]))]:null};
 }
});
