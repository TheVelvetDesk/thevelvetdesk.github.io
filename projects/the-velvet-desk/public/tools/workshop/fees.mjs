import {$,init,card,grid,field,metric,cents,number,money,requireThat} from './ui.mjs';
import {report,excel} from './files.mjs';
const pct=n=>n.toFixed(3)+'%';
init({
 notes:'<p>Use one monthly statement. Effective rate is all processing fees divided by gross card sales. The comparison assumes a blended offer on the same volume and transaction count. Include any recurring charges. Interchange-plus quotes need the underlying costs too.</p>',
 setup(d){
  const v=d?[50000,800,1580,1250,170,65,2.49,.15,35]:['','','',0,0,0,'',0,0];
  const f=(i,label)=>field('v'+i,label,v[i]);
  $('fields').innerHTML=card('Your statement',grid(f(0,'Card sales ($)'),f(1,'Transactions'),f(2,'Total fees ($)')))+card('Break down the fees','<p>Enter components already included in total fees. Leave unknowns at zero.</p>'+grid(f(3,'Interchange & network ($)'),f(4,'Processor markup ($)'),f(5,'Monthly & equipment ($)')))+card('Compare a quote',grid(f(6,'All-in rate (%)'),f(7,'Per transaction ($)'),f(8,'Monthly charges ($)')));
 },
 calculate(){
  const sales=cents('v0','card sales',.01),n=number('v1','transaction count',1,10000000,0),fees=cents('v2','fees');
  const parts=[3,4,5].map(i=>cents('v'+i,'fee components')),left=fees-parts.reduce((a,b)=>a+b,0);
  requireThat(left>=0,'Components exceed the fee total by '+money(-left)+'. Remove overlapping fees.');
  const effective=pct(100*fees/sales);
  const rows=[['Gross card sales',money(sales)],['Transactions',String(n)],['Fees paid',money(fees)],['Effective rate',effective],['Interchange and network',money(parts[0])],['Processor markup',money(parts[1])],['Monthly and equipment',money(parts[2])],['Unclassified fees',money(left)]];
  if(!$('v6').value)return {html:metric(effective,'Effective rate',rows.slice(4),'Add a competing quote to compare costs. Unclassified fees need review.')};
  const rate=number('v6','rate',0,100,4),per=number('v7','transaction fee',0,1000,4),flat=cents('v8','monthly charge');
  const quote=Math.round(sales*rate/100+n*per*100)+flat,delta=fees-quote;
  const detail=[['Percentage charge',pct(rate)],['Per transaction','$'+per.toFixed(4)],['Fixed charges',money(flat)],['Quoted monthly cost',money(quote)],['Monthly difference',money(delta)],['12 months at this volume',money(delta*12)]];
  const tip='Positive difference means the quote costs less. Check unclassified fees with your processor.';
  // The free preview teases the comparison. The quote's cost and the difference are in the paid report; the fictional example shows everything.
  const sample=$('stage').classList.contains('sample');
  const html=sample?metric(effective,'Effective rate',[['Current fees',money(fees)],['Unclassified',money(left)],['New monthly cost',money(quote)],[delta>=0?'Potential savings':'Additional cost',money(Math.abs(delta))]],tip)
   :metric(effective,'Effective rate',[['Current fees',money(fees)],['Unclassified',money(left)],['New monthly cost','In report'],['Savings or extra cost','In report']],'Your quote is compared. The $19 report shows its monthly cost, the monthly and 12-month difference, and a workbook at 80%, 100% and 120% of this activity.');
  return {html,
  files:async()=>[await report('fee-review','Card processing review',[['Current statement',rows],['Alternative offer',detail],['Check before switching',[tip,'Compare refund, chargeback, equipment and termination terms. Annual figures assume the same monthly activity.']]]),
   excel('offer-comparison',[['Scenario','Sales USD','Transactions','Current fees USD','Quote USD','Difference USD'],...[.8,1,1.2].map(m=>{const a=Math.round(sales*m),b=Math.round(n*m),q=Math.round(a*rate/100+b*per*100)+flat,c=Math.round((fees-parts[2])*m)+parts[2];return [m*100+'% activity',a/100,b,c/100,q/100,(c-q)/100]}),['Assumption','Identified fixed fees stay flat. Other current fees scale with sales.']],[1,3,4,5])]};
 }
});
