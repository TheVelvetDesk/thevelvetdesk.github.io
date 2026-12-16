import {$,init,card,grid,field,metric,cents,number,money,requireThat,repeat,value,round,table} from './ui.mjs';
import {report,excel} from './files.mjs';
const units={g:['mass',1],kg:['mass',1000],oz:['mass',28.349523125],lb:['mass',453.59237],ml:['volume',1],liter:['volume',1000],'fl oz':['volume',29.5735295625],'US cup':['volume',236.5882365],tbsp:['volume',14.78676478125],tsp:['volume',4.92892159375],each:['count',1]};
let ingredients;
init({
 notes:'<p>Pack price covers the entire purchased pack. Enter usable quantity in the recipe and yield after trimming. Use weight with weight, volume with volume, or count with count. Cups and spoons use US measures. Target food cost = ingredient cost ÷ selling price. Labor, overhead and tax are separate.</p>',
 setup(d){
  $('fields').innerHTML=card('Your dish',grid(field('dish','Recipe',d?'Lemon ricotta toast':'','text','wide'),field('serves','Portions',d?8:1),field('target','Target food cost (%)',30),field('extra','Batch extras ($)',0),field('sell','Current menu price ($)',d?8:'')))+card('Ingredients','<p>Enter the pack you buy and the amount used for the whole batch.</p><div id="ing"></div><div id="costs"></div>');
  ingredients=repeat('ing','Ingredient',d?[['Bread',6,12,'each',8,'each'],['Ricotta',12,1,'kg',480,'g'],['Lemons',4,10,'each',2,'each',80],['Olive oil',14,1,'liter',40,'ml']]:[[]],(u,[name='',price='',size='',unit='g',amount='',used='g',yieldPct=100])=>grid(field(u+'n','Ingredient',name,'text'),field(u+'p','Pack price ($)',price),field(u+'s','Pack quantity',size),field(u+'u','Pack unit',unit,Object.keys(units)),field(u+'a','Recipe quantity',amount),field(u+'v','Recipe unit',used,Object.keys(units)),field(u+'y','Usable yield (%)',yieldPct)));
 },
 calculate(){
  $('costs').replaceChildren();
  const rows=ingredients().map((u,i)=>{
   const name=value(u+'n')||'Item '+(i+1),a=value(u+'u'),b=value(u+'v');
   requireThat(units[a][0]===units[b][0],'Use matching unit types for '+name+'.');
   const price=cents(u+'p','pack price'),size=number(u+'s','pack quantity',.0001,1e6,4),qty=number(u+'a','recipe quantity',.0001,1e6,4),yieldPct=number(u+'y','yield',.01,100);
   const fraction=qty*units[b][1]/(size*units[a][1]*yieldPct/100),cost=Math.round(price*fraction+1e-8);
   requireThat(cost<1e10,'Check units and quantities for '+name+'.');
   return [name,price/100,size,a,qty,b,yieldPct,cost/100,units[b][1]/units[a][1]];
  });
  requireThat(rows.length,'Add an ingredient.');
  const dish=value('dish')||'Recipe',serves=number('serves','portions',1,1e6,0),target=number('target','target',.01,100),extras=cents('extra','extras'),batch=rows.reduce((s,r)=>s+Math.round(r[7]*100),extras),each=batch/serves,price=Math.ceil(each*100/target-1e-8);
  requireThat(batch>0,'Enter ingredient prices for this recipe.');
  const list=rows.map(r=>[r[0],r[4]+' '+r[5]+' · '+money(r[7]*100)]);
  $('costs').innerHTML=table(['Ingredient','Used · cost'],list);
  const stats=[['Batch cost',money(batch)],['Cost per plate',money(each)],['Target food cost',target+'%']];
  if(value('sell'))stats.push(['Current food cost',round(each/cents('sell','selling price',.01)*100)+'%']);
  const end=rows.length+1;
  const data=[['Ingredient','Pack price USD','Pack qty','Pack unit','Used qty','Used unit','Yield %','Cost USD','Unit conversion'],...rows.map((r,i)=>[...r.slice(0,7),['ROUND(B'+(i+2)+'*E'+(i+2)+'*I'+(i+2)+'/C'+(i+2)+'*100/G'+(i+2)+',2)',r[7]],r[8]]),
   ['Batch extras','','','','','','',extras/100],['Batch cost','','','','','','',['SUM(H2:H'+(end+1)+')',batch/100]],['Portions',serves],['Target %',target],['Per plate','','','','','','',['H'+(end+2)+'/B'+(end+3),each/100]],['Suggested price','','','','','','',['ROUNDUP(ROUND(H'+(end+5)+'*100/B'+(end+4)+',8),2)',price/100]],['Edit prices, yields and quantities only. Change units in the calculator.']];
  return {html:metric(money(price),'Suggested menu price',stats,'Rounded up to meet the target. Ingredient costs round to cents.'),
  files:async()=>[await report('recipe-card','Recipe cost card',[['Recipe',[[dish,serves+' portions']]],['Batch ingredients',[...list,['Extras',money(extras)]]],['Menu pricing',[...stats,['Suggested price',money(price)]]]],'Food cost only. Excludes labor, overhead and tax.'),excel('recipe-costs',data,[7])]};
 }
});
