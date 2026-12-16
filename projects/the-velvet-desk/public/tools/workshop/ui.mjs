import {deliver,button,price} from './delivery.mjs';
export {button};
export const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'}),round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function requireThat(ok,msg){if(!ok)throw Error(msg)}
export function num(raw,label,min=0,max=10000000,places=2){
 const s=String(raw??'').trim(),v=Number(s);
 requireThat(s,'Enter '+label+' to see your preview.');
 requireThat(/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)&&v>=min&&v<=max&&(s.split('.')[1]?.length||0)<=places,'Check '+label+'. Use a number from '+min.toLocaleString('en-US')+' to '+max.toLocaleString('en-US')+(places?' with up to '+places+' decimal places':' with no decimals')+'.');return v;
}
export const value=id=>$(id).value.trim(),number=(id,...args)=>num(value(id),...args),cents=(id,title,min=0)=>Math.round(number(id,title,min)*100);
export function field(id,label,val='',type='number',extra=''){
 const items=Array.isArray(type);
 return '<label class="'+(extra==='wide'?'wide':'')+'">'+esc(label)+(items?'<select id="'+id+'">'+type.map(v=>'<option '+(v===val?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':type==='area'?'<textarea maxlength="1100" id="'+id+'">'+esc(val)+'</textarea>':'<input id="'+id+'" type="'+type+'" '+(type==='number'?'step="any" inputmode="decimal"':'maxlength="120"')+' value="'+esc(val)+'">')+'</label>';
}
export const grid=(...items)=>'<div class="grid">'+items.join('')+'</div>',card=(title,body)=>'<article><h2>'+title+'</h2>'+body+'</article>';
export const metric=(amount,label,stats=[],tip='')=>'<div class="value">'+esc(amount)+'</div><p>'+esc(label)+'</p>'+stats.map(([k,v])=>'<div class="stat"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+(tip?'<p class="tip">'+esc(tip)+'</p>':'');
export const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
let count=0,definition,demo=false,revision=0;
export function repeat(id,label,initial,render,max=50){
 const holder=$(id);
 function add(data){
  if(holder.children.length>=max)return;
  const uid=id+(++count)+'_',el=document.createElement('fieldset');el.dataset.uid=uid;
  const top=document.createElement('div');top.className='split';top.innerHTML='<b>'+esc(label)+'</b>';
  el.append(top);button(top,'Remove',()=>{el.remove();edited()});el.insertAdjacentHTML('beforeend',render(uid,data));holder.append(el);
 }
 initial.forEach(add);button(holder.parentElement,'+ Add '+label.toLowerCase(),()=>{if(holder.children.length>=max)throw Error('Maximum '+max+' entries.');add([]);edited()});
 return ()=>[...holder.children].map(el=>el.dataset.uid);
}
export function update(){
 const rev=++revision;
 $('stage').textContent=demo?'Fictional example':'Your preview';$('stage').className=demo?'sample':'';
 $('actions').replaceChildren();$('error').textContent='';
 try{
  const r=definition.calculate();
  $('result').innerHTML=r.html;
  if(!r.files)return;
  const box=document.createElement('div');$('actions').append(box);
  const free=demo||r.free;
  button(box,free&&!demo?'Download free report':price(demo),async b=>{
   const title=b.textContent;b.textContent='Building and checking…';
   try{const files=await r.files();if(rev===revision)await deliver(box,files,free)}
   finally{b.textContent=title}
  },true);
 }catch(e){$('result').innerHTML='<p class="tip">'+esc(e.message)+'</p>'}
}
export function error(e){$('error').textContent=e.message||String(e);$('error').scrollIntoView({block:'center'})}
export function init(def){
 definition=def;$('notes').innerHTML=def.notes;
 const jump=button(document.body,'Preview ↓',()=>$('panel').scrollIntoView({block:'start'}),true);jump.id='jump';const place=()=>{jump.hidden=$('workspace').getBoundingClientRect().top>innerHeight*0.65||$('panel').getBoundingClientRect().top<innerHeight*0.88};window.addEventListener('scroll',place,{passive:true});window.addEventListener('resize',place);new ResizeObserver(place).observe($('fields'));place();
 async function load(example){
  demo=example;revision++;$('actions').replaceChildren();$('result').textContent='Preparing…';$('error').textContent='';
  $('example').disabled=$('reset').disabled=true;
  try{await def.setup(example);demo=example;def.dirty=false;update()}catch(e){error(e)}
  finally{$('example').disabled=$('reset').disabled=false}
 }
 $('fields').oninput=()=>{demo=false;update()};
 $('example').onclick=async()=>{if(def.dirty&&!confirm('Replace your current inputs with the example?'))return;await load(true);$('workspace').scrollIntoView()};
 $('fields').addEventListener('input',()=>def.dirty=true);
 $('reset').onclick=()=>{if(!confirm('Clear current inputs?'))return;def.dirty=false;load(false)};
 $('start').onclick=e=>{e.preventDefault();$('workspace').scrollIntoView()};
 load(location.search==='?sample');
}
export function edited(){if($('workers')&&$('review'))$('review').checked=false;demo=false;definition.dirty=true;update()}
