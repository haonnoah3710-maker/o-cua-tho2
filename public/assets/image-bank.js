/* Bản ảnh đã chuẩn bị: tách khỏi catalogue, giữ link Drive gốc và tải theo vùng nhìn. */
(function(){
 'use strict';
 const memory=new Map(),jobs=new Map(),watched=new WeakSet();let observer,scheduled=false;
 const phone=matchMedia('(max-width: 640px), (max-width: 1024px) and (pointer: coarse)').matches;
 const cacheName='burrow-prepared-images-v1',blank='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
 const validData=(s,max=650000)=>typeof s==='string'&&s.length<=max&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s);
 const timeout=(work,ms)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('image-timeout')),ms);Promise.resolve(work).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})});
 function descriptor(el){const [kind,id,variant,revision]=String(el.dataset.imageBank||'').split(':');if(!['characters','worlds'].includes(kind)||!/^[A-Za-z0-9_-]{1,150}$/.test(id)||!['card','profile'].includes(variant)||!/^[A-Za-z0-9_-]{1,64}$/.test(revision))return null;return {kind,id,variant,revision,source:el.dataset.imageSource||''}}
 function keyFor(d){return '/__burrow-prepared/'+C.fnv1a(B.firebase.databaseURL+'|'+B.namespace)+'/'+[d.kind,d.id,d.revision,d.variant].map(encodeURIComponent).join('/')}
 function verified(value,d){return value&&value.revision===d.revision&&value.source===d.source&&validData(value.data,d.variant==='card'?200000:650000)}
 async function savedImage(d){const key=keyFor(d);if(memory.has(key))return memory.get(key);if(jobs.has(key))return jobs.get(key);
  const work=(async()=>{let cache;try{if(window.caches){cache=await caches.open(cacheName);const hit=await cache.match(key);if(hit){const value=await hit.json();if(verified(value,d)){remember(key,value);return value}await cache.delete(key)}}}catch{}
   const {dbm,db}=await getPublicDatabase(),snap=await dbm.get(dbm.ref(db,B.namespace+'/imageBank/'+d.kind+'/'+d.id+'/'+d.variant)),value=snap.val();if(!verified(value,d))throw Error('image-version');remember(key,value);
   const save=async()=>{try{if(cache){await cache.put(key,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-(phone?64:32))))await cache.delete(old)}}catch{}};if(phone)save();else await save();
   return value;
  })();jobs.set(key,work);try{return await work}finally{jobs.delete(key)}
 }
 function remember(key,value){if(memory.has(key))memory.delete(key);memory.set(key,value);while(memory.size>(phone?24:12))memory.delete(memory.keys().next().value)}
 function finish(el){el.classList.remove('workshop-image-pending','image-failed');if(phone)el.dispatchEvent(new CustomEvent('burrow:image-ready'))}
 function fallback(el){if(!el.isConnected)return;el.dataset.imageBankState='fallback';el.addEventListener('load',()=>finish(el),{once:true});el.src=el.dataset.imageFallback||blank;el.classList.remove('workshop-image-pending')}
 async function load(el){if(!el.isConnected||el.dataset.imageBankState)return;const d=descriptor(el);if(!d){fallback(el);return}el.dataset.imageBankState='loading';
  if(phone&&d.variant==='profile'){const preview=memory.get(keyFor({...d,variant:'card'}));if(verified(preview,{...d,variant:'card'})){el.src=preview.data;el.classList.remove('workshop-image-pending')}}
  try{const value=await timeout(savedImage(d),5000);if(!el.isConnected)return;el.dataset.imageBankState='ready';el.addEventListener('load',()=>finish(el),{once:true});el.addEventListener('error',()=>fallback(el),{once:true});el.src=value.data;if(el.complete&&el.naturalWidth)finish(el)}catch{fallback(el)}
 }
 function sync(){document.querySelectorAll('img[data-image-bank]').forEach(el=>{if(watched.has(el))return;watched.add(el);if(el.loading==='eager'||!('IntersectionObserver' in window)){load(el);return}observer??=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);load(e.target)}},{root:phone?document:null,rootMargin:phone?'650px 0px':'250px'});observer.observe(el)})}
 function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;sync()})}
 function draw(bitmap,width,height,quality,max){const scale=Math.min(1,width/bitmap.width,height/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);let data=canvas.toDataURL('image/webp',quality);for(const q of [.72,.62,.52]){if(validData(data,max))break;data=canvas.toDataURL('image/webp',q)}if(!validData(data,max)){ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fffaf5';ctx.fillRect(0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/jpeg',.68)}if(!validData(data,max))throw Error('image-size');return data}
 async function prepare(source){
  if(!C.driveId(source))throw Error('drive-source');const revision=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10),url=driveImage(source)+'?w=1600&v='+revision;
  const res=await fetch(url,{signal:AbortSignal.timeout(20000),cache:'no-store'});if(!res.ok)throw Error('drive-fetch');const blob=await res.blob();if(!blob.type.startsWith('image/')||blob.type==='image/gif'||blob.size>20*1024*1024)throw Error('image-format');const bitmap=await createImageBitmap(blob);
  try{const card=draw(bitmap,640,1100,.8,200000),profile=draw(bitmap,1280,1920,.84,650000),placeholder=draw(bitmap,12,20,.4,3000),meta={revision,source,placeholder};return {meta,media:{card:{revision,source,data:card},profile:{revision,source,data:profile}}}}finally{bitmap.close?.()}
 }
 window.BurrowImages={sync,prepare,validData};
 const changes=new MutationObserver(schedule);if($('#main'))changes.observe($('#main'),{childList:true,subtree:true});if($('#modal'))changes.observe($('#modal'),{childList:true,subtree:true});sync();
})();
