import {align,sample,wav,rate} from './sync.mjs';
const $=id=>document.getElementById(id),receipt=location.hash.startsWith('#paid=')?location.hash.slice(6):'';
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('podcast-return'):null;
const checkout='https://buy.stripe.com/bJe28laPD5NR7ZPcdX1ZS06',api='https://market-this-morning-checkout.vercel.app/api/podcast-sync';
let episode,url,token=receipt;
const ms=n=>(n*1000).toFixed(1)+' ms';
const hash=async buf=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('');
function clear(){
 episode=null;$('status').textContent='';$('results').hidden=true;$('actions').replaceChildren();$('ok').checked=false;
 $('player').pause();$('player').removeAttribute('src');$('player').load();if(url)URL.revokeObjectURL(url);
}
for(const k of ['a','b'])$(k).onchange=clear;
$('clear').onclick=()=>{clear();$('a').value=$('b').value=''};
async function read(file){
 if(!file||file.size>180*1024*1024)throw Error('Choose two recordings up to 180 MB each.');
 const raw=await file.arrayBuffer(),id=await hash(raw);
 const buf=await new OfflineAudioContext(1,1,rate).decodeAudioData(raw);
 if(buf.duration<12||buf.duration>1800)throw Error('Use recordings between 12 seconds and 30 minutes.');
 const mixed=new Float32Array(buf.length);
 for(let c=0;c<buf.numberOfChannels;c++){
  const data=buf.getChannelData(c);for(let i=0;i<data.length;i++)mixed[i]+=data[i]/buf.numberOfChannels;
 }
 return [mixed,id];
}
function button(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('actions').append(b);
}
function download(data,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}
function options(){
 const e=episode;if(!e)return;
 const box=$('actions'),note=$('note');box.replaceChildren();
 if(e.demo||e.paid){
  note.textContent=e.demo?'Synthetic sample · Download both example tracks free.':'Verified. Save the WAVs one at a time and keep your private return link.';
  for(const k of ['A','B'])button('Track '+k+' WAV',()=>download(wav(e.A,e.B,e.r,k),'podcast-'+k+'.wav'));
  button('Timing report',()=>download(new Blob(['Podcast Sync — The Velvet Desk\nOffset of B at A time zero: '+ms(e.r.offset)+'\nDrift over overlap: '+ms(e.r.drift)+'\nTiming ratio B/A: '+(1+e.r.slope).toFixed(8)+'\nImport at time zero. 48 kHz PCM mono.\n\nReference seconds, B minus A seconds, envelope correlation\n'+e.r.points.map(p=>[p.x,p.y.toFixed(4),p.score.toFixed(4)].join(', ')).join('\n')],{type:'text/plain'}),'timing.txt'));
 }else if(token){
  note.textContent='Check the original files and order. Keep your private return link and retry verification. Do not pay again.';
  button('Verify access',()=>verify(token));
 }else if(!$('ok').checked)note.textContent='Check the preview before unlocking two aligned mono WAVs and the timing report for $9.';
 else{
  note.textContent='Keep this tab open during payment. Save the private return link and both original files.';
  const a=document.createElement('a');a.className='btn';a.target='_blank';a.rel='noopener noreferrer';a.href=checkout+'?client_reference_id='+e.key;a.textContent='Unlock episode · $9 once ↗';
  a.onclick=()=>setTimeout(()=>{if(episode!==e||e.paid)return;a.remove();note.textContent='After payment return here, or reopen the private link with your original recordings. Do not pay twice.';button('Reopen unpaid checkout',options)},100);
  box.append(a);
 }
}
async function verify(session,other=false){
 const e=episode;if(!e||e.demo)return;
 try{
  const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session,fingerprint:e.key}),signal:AbortSignal.timeout(20000)});
  if(!res.ok||!(await res.json()).paid)throw Error();
  if(e!==episode)return;
  token=session;e.paid=true;history.replaceState(null,'','#paid='+session);$('confirm').hidden=true;$('receipt').hidden=false;
  $('message').textContent='Verified. Save this private link and keep the exact original files.';
  if(other)channel?.postMessage({verified:session});options();
 }catch{if(e===episode&&!other)options()}
}
async function run(demo){
 clear();const controls=['a','b','clear','demo','run'];controls.forEach(k=>$(k).disabled=true);
 try{
  $('status').textContent='Checking shared audio and drift…';await new Promise(r=>setTimeout(r,40));
  let A,B,key;
  if(demo){[A,B]=sample();$('a').value=$('b').value=''}
  else{
   const [a,h]=await read($('a').files[0]),[b,j]=await read($('b').files[0]);
   if(h===j)throw Error('These files are identical. No alignment needed.');
   document.dispatchEvent(new Event('tool-read'));A=a;B=b;key=await hash(new TextEncoder().encode(h+j));
  }
  const r=align(A,B);
  if(Math.abs(r.offset)<.002&&Math.abs(r.drift)<.002)throw Error('Already aligned within 2 ms. No purchase needed.');
  url=URL.createObjectURL(wav(A,B,r,'pair',true));$('player').src=url;
  episode={A,B,r,key,demo};if(!demo)document.dispatchEvent(new Event('tool-result'));$('kind').textContent=demo?'Sample · synthetic tones':'Free alignment preview';
  $('delay').textContent=ms(r.offset);$('drift').textContent=ms(r.drift);
  $('detail').textContent=r.checks+' matching sections. Shared sound appears '+ms(Math.abs(r.offset))+(r.offset>0?' later':' earlier')+' in B at the start. '+(r.drift>0?'B falls further behind by ':'B shifts earlier by ')+ms(Math.abs(r.drift))+'.';
  $('confirm').hidden=demo||!!token;$('results').hidden=false;$('status').textContent='';options();$('results').scrollIntoView();
  if(!demo&&token)await verify(token);
 }catch(e){$('status').textContent=e.name==='Error'?e.message:'Unable to decode audio. Try smaller WAV or MP3 recordings.';$('status').scrollIntoView({block:'center'})}
 finally{controls.forEach(k=>$(k).disabled=false)}
}
$('ok').onchange=options;$('demo').onclick=()=>run(true);$('run').onclick=()=>run(false);
if(channel)channel.onmessage=({data})=>{
 if(data?.paid&&!token)verify(data.paid,true);
 if(receipt&&data?.verified===receipt)$('message').textContent='Your downloads are ready in the original tab. Save this private link for repeat access.';
};
if(receipt){$('receipt').hidden=false;channel?.postMessage({paid:receipt})}
else if(location.search==='?sample')run(true);
