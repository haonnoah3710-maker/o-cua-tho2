(function(root){
 'use strict';
 const idPattern=/^[A-Za-z0-9_-]{1,80}$/;
 function frameId(value){return typeof value==='string'&&idPattern.test(value)&&!['__proto__','constructor','prototype'].includes(value)?value:''}
 function frameRecord(id,value){
  if(!frameId(id)||!value||typeof value!=='object')return null;
  const number=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.min(max,Math.max(min,Number(value))):fallback;
  return {id,name:String(value.name||'Khung avatar').trim().slice(0,60),image:String(value.image||''),thumbnail:String(value.thumbnail||''),source:String(value.source||''),avatarScale:number(value.avatarScale,.84,.45,1),offsetX:number(value.offsetX,0,-.2,.2),offsetY:number(value.offsetY,0,-.2,.2),hidden:value.hidden===true,order:number(value.order,0,-1e15,1e15),updatedAt:number(value.updatedAt,0,0,1e16)};
 }
 function removeWhite(image,width,height,options={}){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>1600000||image.length!==width*height*4)throw Error('Ảnh khung không hợp lệ.');
  const pixels=new Uint8ClampedArray(image),seen=new Uint8Array(width*height),queue=new Int32Array(width*height),threshold=Math.max(205,Math.min(250,Number(options.threshold)||238));
  let head=0,tail=0;
  const pale=index=>{const p=index*4,r=pixels[p],g=pixels[p+1],b=pixels[p+2];return pixels[p+3]<10||Math.min(r,g,b)>=threshold&&Math.max(r,g,b)-Math.min(r,g,b)<24};
  const add=index=>{if(index<0||index>=seen.length||seen[index]||!pale(index))return;seen[index]=1;queue[tail++]=index};
  for(let x=0;x<width;x++){add(x);add((height-1)*width+x)}
  for(let y=0;y<height;y++){add(y*width);add(y*width+width-1)}
  // The avatar opening is often enclosed by the frame. Remove only connected pale areas.
  if(options.center!==false)for(const [x,y]of [[.5,.5],[.5,.38],[.38,.5],[.62,.5]])add(Math.floor(y*height)*width+Math.floor(x*width));
  while(head<tail){const at=queue[head++],x=at%width;pixels[at*4+3]=0;if(x)add(at-1);if(x<width-1)add(at+1);add(at-width);add(at+width)}
  // Feather the white matte immediately adjacent to removed pixels; closed white details stay intact.
  const edges=[];
  for(let at=0;at<seen.length;at++)if(!seen[at]){const x=at%width,p=at*4,min=Math.min(pixels[p],pixels[p+1],pixels[p+2]);if(min<205||pixels[p+3]===0)continue;if(x&&seen[at-1]||x<width-1&&seen[at+1]||at>=width&&seen[at-width]||at<seen.length-width&&seen[at+width])edges.push(at)}
  for(const at of edges){const p=at*4,min=Math.min(pixels[p],pixels[p+1],pixels[p+2]),alpha=Math.max(.08,(255-min)/50);pixels[p+3]=Math.round(pixels[p+3]*alpha);for(let channel=0;channel<3;channel++)pixels[p+channel]=Math.max(0,Math.min(255,(pixels[p+channel]-255*(1-alpha))/alpha))}
  return {data:pixels,removed:tail,total:width*height};
 }
 root.BurrowFrameCore={frameId,frameRecord,removeWhite};
})(globalThis);
