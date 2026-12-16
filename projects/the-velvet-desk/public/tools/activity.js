(()=>{
 if(location.hostname!=='thevelvetdesk.org'||navigator.webdriver||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||location.search||location.hash.startsWith('#receipt=')||location.hash.startsWith('#paid='))return;
 const tool=location.pathname.split('/')[2],sent=new Set();
 function count(action){
  if(sent.has(action))return;sent.add(action);
  fetch('https://market-this-morning-checkout.vercel.app/api/tool-activity',{method:'POST',body:tool+'/'+action,credentials:'omit',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{});
 }
 count('view');
 addEventListener('input',e=>{if(e.isTrusted){count('use');}},true);
 addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const el=e.target.closest?.('a,button');if(!el)return;
  if(el.hostname==='buy.stripe.com'||['once','monthly'].includes(el.id)&&tool==='invoice-auditor')count('checkout');
  if(['example','demo','sample'].includes(el.id))count('example');
  if(el.hasAttribute('download')||['save','print','pdf','csv'].includes(el.id)||/^Download /i.test(el.textContent))count('download');
 },true);
 addEventListener('play',e=>{if(e.target.matches('video'))count('tour')},true);
 addEventListener('error',()=>count('error'));addEventListener('unhandledrejection',()=>count('error'));
 document.addEventListener('tool-read',()=>count('inputFile'));
 document.addEventListener('tool-result',()=>count('result'));
})();
