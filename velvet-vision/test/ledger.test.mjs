import worker,{LedgerQuota} from '../src/index.js';
import assert from 'node:assert/strict';
const key='a'.repeat(64), first='b'.repeat(64);
let ids;
const q=new LedgerQuota({storage:{get:()=>structuredClone(ids),put:(_,v)=>ids=v}});
const env={LEDGER:{get:()=>({fetch:(...args)=>q.fetch(new Request(...args))}),idFromName:x=>x},STRIPE_SECRET_KEY:'mock'};
const session={created:5,client_reference_id:key+'_'+first,livemode:true,status:'complete',payment_status:'paid',currency:'usd',mode:'payment',payment_link:'plink_1UnpkS85dWAjSsrAMGEfX9cK',amount_total:900};
const sub={status:'active',items:{data:[{price:{id:'price_1UnpkK85dWAjSsrANQl7ptIE'},current_period_start:1,current_period_end:4000000000}]}};
let n=0;
async function run(statement){
 const req=new Request('https://example.org/ledger',{method:'POST',headers:{origin:'https://thevelvetdesk.org','content-type':'application/json','cf-connecting-ip':String(++n)},body:JSON.stringify({session:'cs_live_12345678901234',statement})});
 return worker.fetch(req,env,{}, {fetch:async url=>Response.json(url.includes('subscriptions')?sub:session)});
}
assert.equal((await (await run()).json()).key,key);
session.payment_status='unpaid';assert.equal((await run()).status,403);
Object.assign(session,{payment_status:'paid',mode:'subscription',subscription:'sub_mock',payment_link:'plink_1UnpkV85dWAjSsrALhgQgref',amount_total:2900});
assert.equal((await (await run(first)).json()).left,29);
for(let i=1;i<=29;i++)assert.equal((await (await run(String(i).padStart(64,'0'))).json()).left,29-i);
assert.equal((await run(key)).status,409);
assert.equal((await run(first)).status,200);
sub.status='canceled';assert.equal((await run()).status,403);
