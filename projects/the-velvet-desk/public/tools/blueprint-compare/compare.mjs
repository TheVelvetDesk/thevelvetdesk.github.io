// Register black line work using independent horizontal and vertical ink profiles.
function ink(canvas){
 const {width:w,height:h}=canvas;
 const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const a=new Uint8Array(w*h),x=new Float64Array(w),y=new Float64Array(h);
 let count=0;
 for(let i=0;i<a.length;i++){
  const k=4*i;
  if(pixels[k]+pixels[k+1]+pixels[k+2]<615){
   a[i]=1;x[i%w]++;y[Math.floor(i/w)]++;count++;
  }
 }
 return {a,x,y,count};
}
function shift(a,b){
 const max=Math.floor(a.length*.04);
 let best=0,offset=0;
 for(let d=-max;d<=max;d++){
  let score=0;
  for(let i=Math.max(0,-d);i<Math.min(a.length,a.length-d);i++)score+=a[i]*b[i+d];
  if(score>best||score===best&&Math.abs(d)<Math.abs(offset)){best=score;offset=d}
 }
 return offset;
}
function near(a,i,w){
 if(i%w===0||i%w===w-1){const step=i%w===0?1:-1;return a[i]||a[i+step]||a[i-w]||a[i+w]||a[i-w+step]||a[i+w+step]}
 return a[i]||a[i-1]||a[i+1]||a[i-w]||a[i+w]||a[i-w-1]||a[i-w+1]||a[i+w-1]||a[i+w+1];
}
export function compare(first,last){
 const w=first.width,h=first.height,A=ink(first),B=ink(last);
 if(Math.min(A.count,B.count)<120||Math.max(A.count,B.count)>w*h*.45)
  throw Error('Use light-background plans with clear line work. This page is blank, too dark or unreadable.');
 const dx=shift(A.x,B.x),dy=shift(A.y,B.y);
 const overlay=document.createElement('canvas');overlay.width=w;overlay.height=h;
 const ctx=overlay.getContext('2d'),img=ctx.createImageData(w,h),p=img.data;p.fill(255);
 const size=32,cols=Math.ceil(w/size),cells=new Map();
 let added=0,removed=0,matched=0,clipped=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,u=x+dx,v=y+dy,j=v*w+u,k=4*i;
  const a=A.a[i],b=u>=0&&u<w&&v>=0&&v<h?B.a[j]:0;
  if(B.a[i]&&(x-dx<0||x-dx>=w||y-dy<0||y-dy>=h))clipped++;
  if(!a&&!b)continue;
  const plus=b&&!near(A.a,i,w),minus=a&&(!b&&(u<0||u>=w||v<0||v>=h||!near(B.a,j,w)));
  if(!plus&&!minus){p[k]=162;p[k+1]=169;p[k+2]=176;if(a)matched++;continue}
  if(plus){added++;p[k]=0;p[k+1]=113;p[k+2]=112}
  else{removed++;p[k]=207;p[k+1]=53;p[k+2]=49}
  const key=Math.floor(y/size)*cols+Math.floor(x/size);
  if(!cells.has(key))cells.set(key,{x,y,r:x,b:y,add:0,del:0});
  const c=cells.get(key);c.x=Math.min(c.x,x);c.y=Math.min(c.y,y);c.r=Math.max(c.r,x);c.b=Math.max(c.b,y);
  if(plus)c.add++;else c.del++;
 }
 if(matched/Math.max(A.count,B.count)<.52||clipped>20)
  throw Error('Alignment is uncertain. Check the sheet pairing, margins, scale and rotation. Export both pages at the same scale.');
 ctx.putImageData(img,0,0);
 const regions=[];
 for(const [key,start] of cells){
  if(start.used||start.add+start.del<5)continue;
  const todo=[key],box={x:w,y:h,r:0,b:0,add:0,del:0};
  while(todo.length){
   const n=todo.pop(),c=cells.get(n);
   if(!c||c.used||c.add+c.del<5)continue;
   c.used=true;
   box.x=Math.min(box.x,c.x);box.r=Math.max(box.r,c.r);box.y=Math.min(box.y,c.y);box.b=Math.max(box.b,c.b);
   box.add+=c.add;box.del+=c.del;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(n%cols+i>=0&&n%cols+i<cols)todo.push(n+i+j*cols);
  }
  if(box.add+box.del>=14)regions.push(box);
 }
 if(regions.length>100)throw Error('Too many scattered marks for a reliable overlay. Try cleaner, matching exports.');
 regions.forEach((box,i)=>{
  box.type=box.add&&box.del?'Mixed':box.add?'Added':'Removed';
  box.location=Math.round(50*(box.x+box.r)/w)+'% across, '+Math.round(50*(box.y+box.b)/h)+'% down';
  ctx.strokeStyle='#284266';ctx.lineWidth=2;
  ctx.strokeRect(box.x-6,box.y-6,box.r-box.x+12,box.b-box.y+12);
  const left=Math.max(0,Math.min(w-44,box.x-6)),top=box.y<36?Math.min(h-28,box.b+6):box.y-34;
  ctx.fillStyle='#193955';ctx.fillRect(left,top,44,28);ctx.fillStyle='white';ctx.font='bold 19px Arial';ctx.fillText(String(i+1),left+5,top+21);
 });
 return {overlay,regions,dx,dy};
}
