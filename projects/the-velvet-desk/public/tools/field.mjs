import {xlsx} from './workshop/xlsx.mjs';
const $=id=>document.getElementById(id),kit=+document.body.dataset.kit,title=document.querySelector('h1').textContent;
const fields=[
 ['Sheet / revision','Item','Count','Spares','Unit price ($)'],
 ['Room or zone','Fixture','Rooms','Per room'],
 ['Section','Shape','Width or diameter (in)','Height (in, rectangular)','Length (ft)','Runs'],
 ['Sheet','Head type','Marked heads','Specified spares'],
 ['Room','Net area (ft²)'],
 ['Net wall area (ft²)','Coats','ft² per person-hour','Prep person-hours','Crew size','Labor ($ per hour)'],
 ['Project','Change order #','Client','Scope change','Current contract ($)','Labor change ($)','Material change ($)','Other change ($)','Schedule change (days)'],
 ['Project','Invoice #','Vendor','Billed amount ($)']
][kit];
const extras=kit===2?['Allowance (%)']:kit===4?['Waste (%)','ft² per box','Price per box ($)']:[];
const checks=['Vendor and project match the contract','Invoice number and date are unique','Rates match the agreed pricing','Quantities match receipts or completed work','Changes have written approval or do not apply','Prior payments and credits deducted','Tax and retainage checked','Arithmetic and payment terms checked','Payment instructions verified independently'];
const examples=[
 [['E101 B','Duplex outlet',18,2,6.25],['E101 B','Switch',9,1,8]],
 [['Guest','Lavatory',8,1],['Lobby','Lavatory',1,2],['Guest','Toilet',8,1]],
 [['Main','Rectangular',18,12,20,1],['Branch','Round',12,0,10,2]],
 [['FP1','Pendent',32,2],['FP2','Upright',18,1]],
 [['Hall',120],['Studio',280]],
 [[900,2,150,4,2,35]],
 [['Main office','CO-003','Example Co','Add two partitions',25000,800,450,-100,2]],
 [['Main office','INV-014','Example Supply',1200]]
][kit];
const textFields=[2,2,2,2,1,0,4,3][kit],multi=kit<5;
const fmt=n=>Number(n.toFixed(4)),money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'}),round=n=>Math.sign(n)*Math.round(Math.abs(n)*100+1e-7)/100;
const node=(tag,parent,t='')=>{const e=document.createElement(tag);e.textContent=t;parent.append(e);return e};
let result=null,demo=false,dirty=false;
function input(holder,name,v,text=false){
 const wrap=node('label',holder,name),el=node(name==='Shape'?'select':'input',wrap);
 if(name==='Shape'){for(const s of ['Rectangular','Round'])node('option',el,s)}
 else {el.type=text?'text':'number';el.maxLength=96;el.step='any'}
 el.value=v??(name==='Shape'?'Rectangular':'');return el
}
function add(values=[]){
 const holder=$('lines');if(holder.children.length>=50)return;
 const box=node('fieldset',holder);
 if(multi){const bar=node('div',box);bar.className='line';node('b',bar,['Device','Fixture','Section','Group','Room'][kit]);node('button',bar,'Remove').onclick=()=>{box.remove();changed()}}
 const grid=node('div',box);grid.className='grid';
 const els=fields.map((f,i)=>input(grid,f,values[i]??(/spare/i.test(f)?0:undefined),i<textFields));
 if(kit===2){const refresh=()=>{els[3].disabled=els[1].value==='Round';els[3].parentElement.hidden=els[3].disabled};els[1].oninput=refresh;refresh()}
}
function load(sample){
 if(dirty&&!confirm('Replace the current worksheet?'))return;
 demo=sample;dirty=false;$('inputs').replaceChildren();node('div',$('inputs')).id='lines';(demo?examples:[[]]).forEach(add);
 const opts=node('div',$('inputs'));opts.id='options';opts.className='grid';
 extras.forEach((f,i)=>input(opts,f,sample?[10,22,48][i]:i===0?10:''));
 if(kit===7)for(const [i,t] of checks.entries()){const l=node('label',$('inputs'));l.className='check';const c=node('input',l);c.type='checkbox';c.checked=sample&&i<5;l.append(' '+t)}
 $('add').hidden=!multi;update()
}
function read(el){
 if(el.disabled)return 0;
 const v=el.value.trim(),label=el.parentElement.firstChild.textContent;
 if(!v||/[\u0000-\u001f]/.test(v))throw Error('Enter '+label.toLowerCase()+'.');
 if(el.type!=='number')return v;
 const n=Number(v),integer=/^(Count|Spares|Rooms|Per room|Runs|Marked heads|Specified spares|Coats|Crew size|Schedule)/.test(label);
 const min=/change/.test(label)?-1e8:/spare|allowance|waste|prep|price|contract|Marked heads/i.test(label)?0:.0001;
 if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(v)||n<min||n>(label.includes('%')?100:1e8)||integer&&!Number.isInteger(n)||(v.split('.')[1]?.length||0)>(label.includes('$')?2:4))throw Error('Check '+label+' '+(integer?'(whole numbers).':label.includes('%')?'(0–100%).':'and decimal places.'));
 return n
}
function compute(){
 const rows=[...$('lines').children].map(b=>[...b.querySelectorAll('input,select')].map(read));
 if(!rows.length)throw Error('Add a line to begin.');
 const opts=[...$('options').querySelectorAll('input')].map(read);
 const [a,b,c,d,e,f,g,h,i]=rows[0],sum=fn=>rows.reduce((t,r)=>t+fn(r),0);
 let main,stats=[],sheet=[fields,...rows],audit=[];
 if(kit===0){
  const amount=round(sum(r=>round((r[2]+r[3])*r[4])));main=money(amount);stats=[['Order quantity',sum(r=>r[2]+r[3])],['Materials ($)',amount]];
  sheet=[[...fields,'Order qty','Line cost ($)'],...rows.map((r,j)=>{const n=j+2,q=r[2]+r[3];return [...r,['C'+n+'+D'+n,q],['ROUND(F'+n+'*E'+n+',2)',round(q*r[4])]]})];
  sheet.push(['Total','','','','',['SUM(F2:F'+(rows.length+1)+')',stats[0][1]],['SUM(G2:G'+(rows.length+1)+')',amount]])
 }else if(kit===1||kit===3){
  const count=r=>kit===1?r[2]*r[3]:r[2]+r[3],groups=new Map();
  for(const r of rows){const key=r[1].trim().toUpperCase();groups.set(key,(groups.get(key)||0)+count(r))}
  main=sum(count)+(kit===1?' fixtures':' heads');stats=[...groups];if(kit===3)stats.unshift(['Marked only',sum(r=>r[2])],['Spare only',sum(r=>r[3])]);
  sheet=[[...fields,'Quantity'],...rows.map(r=>[...r,count(r)])]
 }else if(kit===2){
  const area=r=>(r[1]==='Round'?Math.PI*r[2]:2*(r[2]+r[3]))/12*r[4]*r[5],net=sum(area);
  main=fmt(net*(1+opts[0]/100))+' ft²';stats=[['Net sheet area (ft²)',fmt(net)],['Allowance (%)',opts[0]],['With allowance (ft²)',fmt(net*(1+opts[0]/100))]];
  sheet=[[...fields,'Net ft²'],...rows.map(r=>[...r,fmt(area(r))])]
 }else if(kit===4){
  const [w,size,price]=opts,net=sum(r=>r[1]),area=net*(1+w/100),boxes=Math.ceil(area/size-1e-10);
  main=boxes+' boxes';stats=[['Net area (ft²)',fmt(net)],['Waste (%)',w],['With waste (ft²)',fmt(area)],['Coverage per box',size],['Box price ($)',price],['Boxes',boxes],['Surplus after waste (ft²)',fmt(boxes*size-area)],['Material cost ($)',round(boxes*price)]]
 }else if(kit===5){
  const hours=a*b/c+d;main=money(round(hours*f));stats=[['Person-hours',fmt(hours)],['Crew duration (hr)',fmt(hours/e)],['Labor ($)',round(hours*f)]]
 }else if(kit===6){
  const delta=round(f+g+h);if(round(e+delta)<0)throw Error('Credits exceed the current contract.');
  main=money(round(e+delta));stats=[['Change ($)',delta],['Revised contract ($)',round(e+delta)],['Schedule change (days)',i],['Contractor signature / date','___________________'],['Client signature / date','___________________']];
  sheet=[['Change order','Details'],...fields.slice(0,8).map((s,j)=>[s,rows[0][j]])]
 }else{
  audit=checks.map((t,j)=>[t,document.querySelectorAll('.check input')[j].checked?'Reviewed':'Open']);main=audit.filter(r=>r[1]==='Open').length+' open checks';stats=audit;
 }
 if([...sheet,...stats].flat(2).some(v=>typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>1e12)))throw Error('Check large quantities and prices.');
 return {main,stats,sheet:kit===0?sheet:[...sheet,[],['Summary','Value'],...stats]};
}
function update(){
 result=null;$('export').hidden=true;$('detail').replaceChildren();$('error').textContent='';$('paper').replaceChildren();
 $('mode').textContent=demo?'FICTIONAL EXAMPLE':'YOUR WORKSHEET';$('add').disabled=$('lines').children.length>=50;
 try{result=compute()}catch(e){$('summary').textContent=e.message;return}
 $('summary').textContent=result.main;
 for(const [k,v] of result.stats){const el=node('div',$('detail'));el.className='line';node('span',el,k);node('b',el,k.includes('($)')?money(v):v)}
 const paper=$('paper');node('h1',paper,title);node('p',paper,(demo?'FICTIONAL EXAMPLE · ':'')+new Date().toLocaleDateString());const table=node('table',paper);
 for(const row of result.sheet){const tr=node('tr',table);for(const v of row)node('td',tr,Array.isArray(v)?v[1]:v)}
 node('p',paper,document.querySelector('article p').textContent);$('export').hidden=false;
 
}
function changed(){demo=false;dirty=true;update()}
$('inputs').oninput=changed;$('add').onclick=()=>{add();changed()};$('sample').onclick=()=>load(true);$('clear').onclick=()=>load(false);
$('print').onclick=()=>{if(result)window.print()};
$('save').onclick=()=>{if(!result)return;try{const blob=xlsx(result.sheet);if(!demo)document.dispatchEvent(new Event('tool-result'));const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(demo?'example-':'')+location.pathname.split('/')[2]+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}catch{$('error').textContent='Could not build Excel. Use Print / PDF.'}};
load(location.search==='?sample')
