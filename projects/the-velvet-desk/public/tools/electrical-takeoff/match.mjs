// Compare ink in an example box against same-size patches, with one pixel of tolerance.
export function raster(canvas){
 const {width:w,height:h}=canvas,p=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const ink=new Uint8Array(w*h),near=new Uint8Array(w*h),sum=new Uint32Array((w+1)*(h+1)),points=[];
 for(let y=0;y<h;y++){
  let n=0;
  for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4;
   if(p[j]+p[j+1]+p[j+2]<540){
    ink[i]=1;n++;
    if(x&&y&&x<w-1&&y<h-1){
     points.push(i);
     for(let k=i-w;k<=i+w;k+=w)near[k-1]=near[k]=near[k+1]=1;
    }
   }
   sum[(y+1)*(w+1)+x+1]=n+sum[y*(w+1)+x+1];
  }
 }
 return {w,h,ink,near,sum,points};
}
export function crop(map,x,y,w,h){
 if(w<9||h<9||w>160||h>160||x<0||y<0||x+w>map.w||y+h>map.h)throw Error('Draw a tighter box around one symbol, between 9 and 160 drawing pixels wide and high.');
 const on=[],off=[];
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const n=(j+y)*map.w+x+i;
  if(map.ink[n])on.push([i,j]);else if(!map.near[n])off.push([i,j]);
 }
 if(on.length<16||off.length<6||on.length>w*h*.62)throw Error('Include one clear symbol and a narrow white margin.');
 const sample=(a,n)=>a.filter((_,i)=>i%Math.ceil(a.length/n)===0);
 return {w,h,n:on.length,on:sample(on,120),off:sample(off,90)};
}
export function find(map,t){
 const {w,h,near,ink,sum,points}=map,W=w+1;
 const pos=t.on.map(([x,y])=>x+y*w),neg=t.off.map(([x,y])=>x+y*w),anchor=t.on[Math.floor(pos.length/2)];
 const probes=[0,.25,.5,.75,.99].map(k=>pos[Math.floor(k*pos.length)]);
 const candidates=[];
 for(const q of points){
  const x=q%w-anchor[0],y=Math.floor(q/w)-anchor[1];
  if(x<0||y<0||x+t.w>w||y+t.h>h)continue;
  const i=y*w+x,j=y*W+x,k=j+t.h*W;
  const n=sum[k+t.w]-sum[k]-sum[j+t.w]+sum[j];
  if(n<t.n*.58||n>t.n*1.75+8)continue;
  let hit=0;
  for(const p of probes)hit+=near[i+p];
  if(hit<4)continue;
  let covered=0,exact=0,extra=0;
  for(const p of pos){covered+=near[i+p];exact+=ink[i+p]}
  if(covered<pos.length*.83)continue;
  for(const p of neg)extra+=ink[i+p];
  const score=(covered*.72+exact*.28)/pos.length-.7*extra/neg.length-.12*Math.abs(n-t.n)/t.n;
  if(score>=.755)candidates.push({x:x+Math.floor(t.w/2),y:y+Math.floor(t.h/2),score});
  if(candidates.length>24000)throw Error('Too many similar shapes. Select a more distinctive symbol.');
 }
 const kept=[];
 for(const m of candidates.sort((a,b)=>b.score-a.score)){
  if(!kept.some(a=>Math.abs(a.x-m.x)<t.w*.66&&Math.abs(a.y-m.y)<t.h*.66))kept.push(m);
  if(kept.length>500)throw Error('Over 500 matches on a sheet. Choose a more specific example.');
 }
 return kept;
}
