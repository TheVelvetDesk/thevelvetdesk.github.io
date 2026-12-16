import {$,init,card,grid,field,metric,cents,number,money,requireThat,repeat,value,round} from './ui.mjs';
import {report,excel} from './files.mjs';
let rooms;
init({
 notes:'<p>Room area = perimeter × height, less openings. Use measured area for ceilings and irregular walls. Coverage and labor productivity apply per coat. Markup is added to direct cost. The client PDF excludes your cost breakdown.</p>',
 setup(d){
  const t=(k,l,v)=>field(k,l,d?v:'','text');
  $('fields').innerHTML=card('Project',grid(t('biz','Business','Cedar Painting'),t('client','Customer','Alex Rivera'),t('job','Job address','42 Orchard Lane'),field('date','Quote date',new Date().toISOString().slice(0,10),'date'),field('scope','Scope & terms',d?'Prepare walls and apply two coats of interior paint. Trim excluded. Valid for 30 days.':'','area','wide')))+card('Surfaces','<div id="rooms"></div>')+card('Rates & supplies',grid(...['Coats','Coverage (ft² / gal)','Paint ($ / gal)','Waste (%)','Labor (ft² / hour)','Labor ($ / hour)','Prep hours','Other costs ($)','Markup (%)','Tax on full price (%)'].map((l,i)=>field('r'+i,l,[2,350,45,10,125,40,2,55,25,0][i]))));
  rooms=repeat('rooms','Surface',d?[['Living room',18,14,9,40],['Bedroom',12,10,9,20]]:[[]],(u,[name='',l='',w='',h=8,skip=0])=>grid(field(u+'name','Room or area',name,'text'),field(u+'area','Measured ft² (overrides room)',''),field(u+'l','Length (ft)',l),field(u+'w','Width (ft)',w),field(u+'h','Height (ft)',h),field(u+'skip','Subtract openings (ft²)',skip)),25);
 },
 calculate(){
  const areas=rooms().map((u,i)=>{
   const measured=value(u+'area')?number(u+'area','measured area'):2*(number(u+'l','length',.01,10000)+number(u+'w','width',.01,10000))*number(u+'h','height',.01,1000);
   const net=round(measured-number(u+'skip','openings'));requireThat(net>0&&net<=1000000,'Check the area and openings for surface '+(i+1));return [value(u+'name')||'Area '+(i+1),net];
  });
  requireThat(areas.length,'Add a room or measured area.');
  const area=round(areas.reduce((s,a)=>s+a[1],0)),coats=number('r0','coats',1,10,0),coverage=number('r1','coverage',1),can=cents('r2','paint'),loss=number('r3','waste',0,100),speed=number('r4','labor productivity',1),wage=cents('r5','wage'),prep=number('r6','prep hours'),extra=cents('r7','other costs'),markup=number('r8','markup',0,1000),tax=number('r9','tax',0,100);
  const gallons=Math.ceil(area*coats*(100+loss)/(100*coverage)-1e-10),hours=Math.ceil((area*coats/speed+prep)*100-1e-8)/100,labor=Math.round(hours*wage),cost=gallons*can+labor+extra,base=cost+Math.round(cost*markup/100),taxes=Math.round(base*tax/100),total=base+taxes;
  requireThat(total>0&&total<1e11,'Check job cost and rates.');
  const scope=areas.map(([k,v])=>[k,v+' sq ft']),summary=[['Coats',coats],['Price before tax',money(base)],['Tax ('+tax+'%)',money(taxes)],['Total estimate',money(total)]];
  const ready=['biz','client','date','scope'].every(value);
  return {html:metric(money(total),'Client estimate',[['Net area',area+' ft²'],['Paint',gallons+' gal'],['Labor',hours+' hr'],['Direct costs',money(cost)],['Markup amount',money(base-cost)]],ready?'Client proposal + private costing workbook.':'Add business, client, date and scope to prepare a proposal.'),
  files:ready?async()=>[await report('client-proposal','Painting proposal',[[value('date'),[['Prepared by',value('biz')],['For',value('client')],['Location',value('job')||'As agreed']]],['Surfaces',scope],['Work and terms',[value('scope')]],['Quote',summary],['Acceptance',['Signature ____________________________      Date ______________']]],'Estimate in USD'),
  excel('private-job-costs',[['Private worksheet','Quantity','Rate USD','Cost USD'],['Paint (gal)',gallons,can/100,gallons*can/100],['Labor (hr)',hours,wage/100,labor/100],['Other costs',1,extra/100,extra/100],['Direct costs','','',cost/100],['Markup','','',(base-cost)/100],['Tax','','',taxes/100],['Quote','','',total/100],...areas],[2,3])]:null};
 }
});
