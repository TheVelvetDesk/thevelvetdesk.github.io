import {$,init,card,grid,field,metric,repeat,cents,number,num,money,requireThat,value,table} from './ui.mjs';
import {file} from './files.mjs';
let workers;
const date=d=>[d.getUTCMonth()+1,d.getUTCDate(),d.getUTCFullYear()].join('/');
const fixed=n=>(n/100).toFixed(2);
async function build(h,days,people,demo){
 const res=await fetch('../workshop/wh347.pdf');requireThat(res.ok,'Official form is unavailable. Please retry.');
 const bytes=await res.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 requireThat(digest==='fa28f033a8250dc3c209fe9c8e7f5cfcde70f8f0cb11a6ab2486eaebdd5db557','Form version has changed. Check the Department of Labor website.');
 const doc=await PDFLib.PDFDocument.load(bytes),[a,b]=doc.getPages(),font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
 function write(p,s,x,right,y,cap=9){
  if(s===''||s==null)return;
  const text=String(s),width=(right-x)*.8-1;
  let size;
  try{size=Math.min(cap,width/font.widthOfTextAtSize(text,1))}catch{throw Error('Use Latin characters supported by the form.')}
  requireThat(size>=4,'Entry too long for the form. Shorten “'+text.slice(0,22)+'” or complete the official form manually.');
  p.drawText(text,{x:.8*x+(width-font.widthOfTextAtSize(text,size))/2,y:612-y*.8-size*.33,size,font,color:PDFLib.rgb(.05,.12,.24)});
 }
 for(const [s,x,r,y] of [[h.project,52,243,178],[h.contract,245,426,178],[h.no,428,549,178],[h.company,551,939,178],[h.location,52,243,218],[h.wage,245,426,218],[h.end,428,549,218],[h.address,551,939,218]])write(a,s,x,r,y);
 const xx=h.role==='Prime'?540:720;write(a,'X',xx,xx+11,132,8);
 if(h.final)write(a,'X',51,62,132,8);
 for(const [s,x,r,y] of [[h.project,40,297,67],[h.contract,299,472,67],[h.no,474,590,67],[h.company,592,950,67],[h.location,40,472,107],[h.end,474,590,107],[h.official,592,950,107],[h.remarks,40,950,644],[h.phone,592,696,686],[h.email,698,950,686]])write(b,s,x,r,y);
 if(demo){write(a,'FICTIONAL SAMPLE',358,521,131,8);write(b,'FICTIONAL SAMPLE',47,456,684,8)}
 days.forEach((d,j)=>{
  const x=427+j*15.9;write(a,'SMTWTFS'[d.getUTCDay()],x,x+15.9,286,7);write(a,date(d).split('/').slice(0,2).join('/'),x,x+15.9,304,6);
 });
 const columns=[51,82,145,207,239,276,320,375,427,538,572,588,622,655,689,721,756,789,823,861,891,940];
 people.forEach((w,i)=>{
  const y=370+35.35*i;
  const writeCol=(k,v,dy=0)=>write(a,v,columns[k]+.5,columns[k+1]-.5,y+dy,7.3);
  [i+1,w.last,w.first,w.mi,w.id,'J',w.job].forEach((v,k)=>writeCol(k,v));
  writeCol(9,w.hours);writeCol(11,fixed(w.st),-9);if(w.overtime)writeCol(11,fixed(w.ot),9);
  [0,w.cash,w.gross,w.all,w.tax,w.fica,w.other,w.deduct,w.net].forEach((v,k)=>writeCol(k+12,fixed(v)));
  for(let j=0;j<7;j++){
   const x=427+j*15.9;
   write(a,w.s[j]||'',x,x+15.9,y-9,6.5);write(a,w.o[j]||'',x,x+15.9,y+9,6.5);
  }
 });
 return file('wh347-unsigned.pdf',await doc.save());
}
init({
 notes:'<p>Uses the <a href="https://www.dol.gov/agencies/whd/forms/wh347" target="_blank" rel="noreferrer">DOL January 2025 form and instructions</a>. Supports up to eight journeyworkers, one classification each and cash fringes only. For apprentices, multiple classifications, benefit plans or itemized deductions, use the official form. Verify rates, days, totals and deductions. The certifying official must complete page 2 and sign before submission.</p>',
 setup(d){
  const f=(id,label,v)=>field(id,label,d?v:'','text');
  $('fields').innerHTML=card('Weekly payroll','<p>Unsigned draft for journeyworkers paid cash fringes or no fringes. One classification each. No full SSNs.</p>'+grid(f('project','Project','Library renovation'),f('contract','Contract number','LIB-102'),f('location','Location','Cedar City, UT'),f('wage','Wage determination','UT-EXAMPLE'),f('no','Payroll number','12'),field('end','Week ending',d?'2026-04-12':'','date'),field('role','Contract role','Prime',['Prime','Subcontractor']),f('company','Business','Example Services'),f('address','Business address','100 Sample Street, Cedar City, UT'),f('official','Official name & title','Alex Lee, Manager'),f('phone','Phone','555-0100'),f('email','Email','alex@example.com'))+'<label><input id="final" type="checkbox"> Final payroll for this project</label>')+
  card('Workers','<p id="days">Enter seven daily values, starting six days before week end. Use zero for days off.</p><div id="workers"></div>')+
  card('Check your draft',field('remarks','Other deduction description or remarks','','text')+'<div id="breakdown"></div><label><input type="checkbox" id="review"> I verified the hours, rates, deductions and cash fringe amounts.</label>');
  workers=repeat('workers','Journeyworker',d?[['Rivera','Sam','E101','Painter']]:[[]],(u,[last='',first='',id='',job=''])=>{
   const x=(k,l,v)=>field(u+k,l,id?v:0);
   return grid(field(u+'last','Last name',last,'text'),field(u+'first','First name',first,'text'),field(u+'mi','Middle initial','','text'),field(u+'id','Employee ID (1–6 characters)',id,'text'),field(u+'job','Classification',job,'text'),field(u+'s','Straight hours · 7 days',id?'8 8 8 8 8 0 0':'','text','wide'),field(u+'o','Overtime hours · 7 days',id?'0 0 0 0 0 2 0':'0 0 0 0 0 0 0','text','wide'),x('st','Actual straight rate ($)',30),x('ot','Actual OT rate ($)',45),x('fringe','Cash fringe / hour ($)',5),x('extra','Gross on other jobs ($)',0),x('tax','Taxes withheld ($)',175),x('fica','FICA ($)',114.75),x('other','Other deduction ($)',0));
  },8);
  $('review').checked=d;$('fields').addEventListener('input',uncheck,true);
 }
 ,calculate(){
  $('breakdown').replaceChildren();
  const h=Object.fromEntries(['project','contract','no','company','location','wage','end','address','role','official','remarks','phone','email'].map(k=>[k,value(k)]));
  h.final=$('final').checked;
  requireThat(h.end,'Select the payroll week ending date.');
  const end=new Date(h.end+'T00:00:00Z'),days=Array.from({length:7},(_,i)=>new Date(+end-(6-i)*86400000));h.end=date(end);
  $('days').textContent='Enter seven hours separated by spaces, '+date(days[0])+' through '+h.end+' ('+days.map(d=>'SMTWTFS'[d.getUTCDay()]).join(' ')+').';
  requireThat(['project','contract','no','company','location','wage','address','official'].every(k=>h[k]),'Complete project and contractor information.');
  const seen=new Set();
  const people=workers().map(u=>{
   const s=value(u+'s').split(/[ ,]+/).map(x=>num(x,'straight hours',0,24)),o=value(u+'o').split(/[ ,]+/).map(x=>num(x,'OT hours',0,24));
   requireThat(s.length===7&&o.length===7&&s.every((x,j)=>x+o[j]<=24),'Enter seven valid days with at most 24 hours each.');
   const sum=a=>a.reduce((n,x)=>n+Math.round(x*100),0);
   const first=value(u+'first'),last=value(u+'last'),mi=value(u+'mi'),job=value(u+'job'),id=value(u+'id');
   requireThat(first&&last&&job&&mi.length<=1&&/^[A-Za-z0-9-]{1,6}$/.test(id)&&!seen.has(id.toUpperCase()),'Check names, classification and unique short employee IDs.');seen.add(id.toUpperCase());
   const overtime=sum(o),straight=sum(s),hours=(straight+overtime)/100,st=cents(u+'st','straight rate',.01),ot=cents(u+'ot','OT rate',overtime?.01:0);
   requireThat(hours>0,'Enter hours worked on this project.');
   const cash=Math.round((straight+overtime)*cents(u+'fringe','cash fringe')/100),gross=Math.round(straight*st/100)+Math.round(overtime*ot/100)+cash,all=gross+cents(u+'extra','other earnings');
   const tax=cents(u+'tax','withholding'),fica=cents(u+'fica','FICA'),other=cents(u+'other','other deduction'),deduct=tax+fica+other,net=all-deduct;
   requireThat(net>=0&&(!other||h.remarks),'Check deductions and describe any other deduction under remarks.');
   return {first,last,mi,id,job,s,o,hours,st,ot,overtime,cash,gross,all,tax,fica,other,deduct,net};
  });
  requireThat(people.length,'Add a journeyworker.');
  const total=k=>money(people.reduce((s,w)=>s+w[k],0));
  $('breakdown').innerHTML=table(['Worker','Hours','Gross','Net'],people.map(w=>[w.id,w.hours,money(w.gross),money(w.net)]));
  const demo=$('stage').classList.contains('sample');
  return {html:metric(total('net'),'Net pay · all work',[['Project gross',total('gross')],['All gross',total('all')],['Deductions',total('deduct')]],'Verify figures and sign page 2 separately. No wage or compliance determination.'),
  files:$('review').checked?async()=>[await build(h,days,people,demo)]:null};
 }
});
function uncheck(e){if(e.target.id!=='review')$('review').checked=false}
