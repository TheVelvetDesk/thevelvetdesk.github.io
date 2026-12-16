export const rate=48000;
function envelope(a,step,start=0,end=a.length){
 const out=new Float32Array(Math.max(0,Math.floor((end-start)/step)));
 for(let i=0;i<out.length;i++){
  let s=0;
  for(let k=start+i*step,j=k+step;k<j;k++)s+=a[k]*a[k];
  out[i]=Math.sqrt(Math.sqrt(s/step));
 }
 return out;
}
function score(a,b,i,j,len){
 let x=0,y=0,xx=0,yy=0,xy=0;
 for(let n=0;n<len;n++){
  const u=a[i+n],v=b[j+n];x+=u;y+=v;xx+=u*u;yy+=v*v;xy+=u*v;
 }
 const d=(len*xx-x*x)*(len*yy-y*y);
 return d>1e-6?(len*xy-x*y)/Math.sqrt(d):0;
}
function peak(a,b,i,len,lo,hi){
 const vals=[];let best=-1,lag=0,other=-1;
 for(let k=Math.max(lo,-i);k<=Math.min(hi,b.length-i-len);k++){
  const v=score(a,b,i,i+k,len);vals.push([k,v]);if(v>best){best=v;lag=k}
 }
 for(const [k,v] of vals)if(Math.abs(k-lag)>12)other=Math.max(other,v);
 return {lag,best,gap:best-other};
}
export function align(A,B){
 const a=envelope(A,480),b=envelope(B,480);
 const len=Math.min(600,Math.floor(Math.min(a.length,b.length)/4)),points=[];
 const fail=()=>{throw Error('No reliable shared timing at both ends. Use two unedited recordings with the same audible conversation and starts within 60 seconds. No payment needed.')};
 if(len<300)fail();
 for(let c=0;c<11;c++){
  const i=Math.floor((a.length-len)*c/10),p=peak(a,b,i,len,-6000,6000);
  if(p.best<.63||p.gap<.065)continue;
  const s=i*480,t=(i+p.lag)*480;
  const aa=envelope(A,48,s,s+len*480),start=Math.max(0,t-960);
  const bb=envelope(B,48,start,Math.min(B.length,t+len*480+960));
  const q=peak(aa,bb,0,aa.length,0,40);
  let precise=false,x=(i+len/2)/100,y=p.lag/100+(q.lag-(t-start)/48)/1000;
  // Fine alignment uses a short high-energy waveform only if its peak is distinct.
  let at=150;
  for(let m=151;m<aa.length-150;m++)if(aa[m]>aa[at])at=m;
  const from=s+at*48-480,guess=Math.round(y*rate);
  const diff=(arr,k,n)=>Float32Array.from({length:n},(_,j)=>arr[k+j+1]-arr[k+j]);
  if(from+guess>=720&&from+guess+1681<B.length){
   const fine=peak(diff(A,from,960),diff(B,from+guess-720,2400),0,960,0,1440);
   if(fine.best>.55&&fine.gap>.045){precise=true;x=(from+480)/rate;y=(guess-720+fine.lag)/rate}
  }

  points.push({x,y,precise,score:p.best});
 }
 points.sort((l,r)=>l.x-r.x);
 if(points.length<4)fail();
 const fit=ps=>{
  const avg=f=>ps.reduce((sum,p)=>sum+f(p),0)/ps.length;
  const x=avg(p=>p.x),y=avg(p=>p.y);
  const slope=avg(p=>(p.x-x)*(p.y-y))/avg(p=>(p.x-x)**2);
  return {slope,offset:y-x*slope};
 };
 let good=[];
 for(const p of points)for(const q of points){
  if(q.x<=p.x)continue;
  const {slope,offset}=fit([p,q]);if(Math.abs(slope)>.002)continue;
  const selected=points.filter(t=>Math.abs(t.y-offset-t.x*slope)<.012);
  if(selected.length>good.length)good=selected;
 }
 if(new Set(good.map(p=>p.x)).size<4||good.length<points.length*.8)fail();
 const exact=good.filter(p=>p.precise);
 const {slope,offset}=fit(exact.length>=4&&exact.at(-1).x-exact[0].x>.6*(good.at(-1).x-good[0].x)?exact:good),start=Math.max(0,-offset/(1+slope)),end=Math.min(A.length/rate,(B.length/rate-offset)/(1+slope));
 const span=end-start;
 if(span<10||good[0].x>start+span*.28||good.at(-1).x<end-span*.28||Math.abs(slope)>.002)fail();
 const drift=slope*span;
 return {offset,slope,start,end,drift,checks:good.length,points:good};
}
// A common timeline pads the earlier and later edges, preserving both recordings.
export function wav(A,B,r,channel,preview=false){
 const begin=preview?r.points[Math.floor(r.checks/2)].x-Math.min(4,(r.end-r.start)/4):Math.min(0,-r.offset/(1+r.slope));
 const finish=preview?Math.min(r.end,begin+10):Math.max(A.length/rate,(B.length/rate-r.offset)/(1+r.slope));
 const N=Math.ceil((finish-begin)*rate),channels=channel==='pair'?2:1;
 const buf=new ArrayBuffer(44+2*N*channels),v=new DataView(buf);
 const tag=(k,s)=>[...s].forEach((c,j)=>v.setUint8(k+j,c.charCodeAt(0)));
 tag(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);tag(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2*channels,true);
 v.setUint16(32,channels*2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,buf.byteLength-44,true);
 const write=(i,value)=>v.setInt16(44+i*2,Math.round(Math.min(1,Math.max(-1,value))*32767),true);
 for(let i=0;i<N;i++){
  const x=begin*rate+i,y=x*(1+r.slope)+r.offset*rate,j=Math.floor(y),frac=y-j;
  const left=A[Math.round(x)]||0,right=(B[j]||0)*(1-frac)+(B[j+1]||0)*frac;
  if(channels===2){write(i*2,left);write(i*2+1,right)}else write(i,channel==='A'?left:right);
 }
 return new Blob([buf],{type:'audio/wav'});
}
export function sample(seed=97,delay=.825,drift=.00055,duration=32){
 const a=new Float32Array(rate*duration),b=new Float32Array(Math.round((duration*(1+drift)+delay)*rate));
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let start=0;start<a.length;){
  const hz=[220,262,330,392,440,523][Math.floor(random()*6)],len=Math.floor((.13+random()*.45)*rate),gain=.18+random()*.42;
  for(let i=0;i<len&&start+i<a.length;i++)a[start+i]=gain*(Math.sin(2*Math.PI*hz*i/rate)+.29*(random()-.5))*Math.sin(Math.PI*i/len)**2;
  start+=len+Math.floor(rate*random()*.38);
 }
 for(let j=0;j<b.length;j++)b[j]=(a[Math.round((j-delay*rate)/(1+drift))]||0)*.74+.0003*(random()-.5);
 return [a,b];
}
