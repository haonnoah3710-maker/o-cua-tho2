/* Nhà của Usagi · a small scrapbook. The site's existing audio and public hearts stay shared. */
(function(){
 'use strict';
 const assets='assets/usagi/',blank='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
 const thumbCache=new Map(),thumbJobs=new Map();let selected='',shown=12,signature='',observer,video=null,userPaused=false,photoToken=0,videoViewObserver,videoInView=true;
 const posts=()=>live('gallery').filter(r=>r.album==='usagi'&&!r.removed);
 const likeId=r=>'usagi_'+r.id;
 const heart=r=>`<button class="public-like usagi-heart" type="button" data-public-like="${E(likeId(r))}" data-kind="gallery" data-record="${E(r.id)}" aria-label="Thả tim cho ${E(r.title||'ảnh Usagi')}" aria-pressed="false"><span class="heart-glyph" aria-hidden="true">♡</span><span data-like-count>…</span></button>`;
 const star='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 4 9 10 5-10 4-4 10-5-10-9-4 9-5Z"/></svg>';
 function mount(){
  if(document.querySelector('[data-usagi-root]')){refresh();return}
  signature='';
  $('#main').innerHTML=`<section class="usagi-room" data-usagi-root>
   <div class="usagi-topline"><a href="./" class="usagi-home-link">← Về chiếc ổ</a><span class="usagi-address">THỎ / MỘT CHIẾC GÓC RẤT THIÊN VỊ</span><span class="usagi-mini-stamp">うさぎ ♡</span></div>
   <div class="usagi-hero">
    <div class="usagi-hello"><span class="usagi-pencil">nhật ký của một đứa mê bé</span><h1>Nhà của<br><strong>Usagi<span class="usagi-title-star">✳</span></strong></h1><p class="usagi-intro">Một chiếc em bé vàng.<br>Và một chiếc Thỏ mê em không lối thoát.</p><button class="usagi-shelf-link" data-usagi-scroll>Ghé chiếc kệ nhỏ <span>↘</span></button><div class="usagi-little-note"><span>✎</span><p>Ở đây, bé làm gì<br>cũng được cưng.</p></div></div>
    <div class="usagi-tv-wrap"><span class="usagi-side-doodle" aria-hidden="true">ya-ha!</span><div class="usagi-tv"><div class="usagi-tv-top"><span><i></i> USAGI CAM</span><span>kênh: dễ thương vô hạn</span></div><div class="usagi-video-screen"><video id="usagi-video" autoplay loop muted playsinline preload="metadata" poster="${assets}video-poster.jpg" width="1200" height="628" aria-label="Video Usagi do Thỏ chia sẻ, phát lặp"><source src="${assets}usagi-loop.mp4" type="video/mp4"></video><button class="usagi-video-control" data-usagi-video aria-label="Tạm dừng video Usagi">Ⅱ</button></div><div class="usagi-tv-bottom"><span>một chiếc bé đang hoạt động</span><span aria-hidden="true">● ● ●</span></div></div><span class="usagi-love-seal">100%<br><b>thiên vị</b><small>USAGI ONLY</small></span><span class="usagi-tv-caption">↑ nhân vật chính của chiếc nhà này</span></div>
   </div>
   <div class="usagi-house-rules" aria-label="Một chút về chiếc nhà"><span>${star}<b>Chủ hộ:</b> Usagi</span><span>${star}<b>Chức vụ:</b> được cưng</span><span>${star}<b>Sở trường:</b> làm tui hết tiền</span></div>
   <section class="usagi-album" id="usagi-album" aria-labelledby="usagi-album-title"><div class="usagi-album-heading"><div><span class="usagi-section-label">MY LITTLE COLLECTION</span><h2 id="usagi-album-title">Chiếc kệ của tui<span>♡</span></h2></div><p data-usagi-count></p></div><nav class="usagi-filters" aria-label="Lọc ảnh và goods Usagi" data-usagi-filters></nav><div data-usagi-posts></div><div class="usagi-album-tail"><span>✿</span><p>Rước bé về một chút.<br>Thương bé thêm rất nhiều.</p><span>✿</span></div></section>
  </section>`;
  video=$('#usagi-video');userPaused=false;
  video.muted=true;video.addEventListener('play',paintVideo);video.addEventListener('pause',paintVideo);if(mobileProfileMode&&'IntersectionObserver'in window){videoInView=false;videoViewObserver=new IntersectionObserver(entries=>{videoInView=entries.at(-1).isIntersecting;syncVideoPlayback()},{root:document,rootMargin:'0px',threshold:.01});videoViewObserver.observe(video)}else videoInView=true;syncVideoPlayback();
  refresh();
 }
 function photo(r,index){
  const source=artwork(r),remote=r._usagiMedia&&!r._full,category=String(r.usagiCategory||'Khoảnh khắc'),id=E(r.id);
  return `<article class="usagi-polaroid tone-${index%4}" data-community-id="${E(likeId(r))}"><span class="usagi-photo-tape" aria-hidden="true"></span><button class="usagi-photo-open" data-gallery="${id}" aria-label="Xem ảnh ${E(r.title||'Usagi')}"><span class="usagi-photo-surface"><img src="${E(remote?blank:source||blank)}" ${remote?`data-usagi-image="${id}" data-usagi-version="${Number(r.updatedAt)||0}" data-usagi-fallback="${E(source)}"`:''} alt="${E(r.title||'Ảnh Usagi của Thỏ')}" loading="${index<2?'eager':'lazy'}" decoding="async" width="640" height="720"><span class="usagi-photo-wait" aria-hidden="true">bé đang tới…</span></span><span class="usagi-photo-category">${E(category)}</span><span class="usagi-photo-zoom" aria-hidden="true">↗</span></button><div class="usagi-photo-caption"><span class="usagi-photo-number">NO. ${String(index+1).padStart(2,'0')}</span><h3><button data-gallery="${id}">${E(r.title||'Một chiếc Usagi')}</button></h3>${r.note?`<p>${E(r.note)}</p>`:''}<div class="usagi-photo-footer"><span>${E(r.moment||'một ngày rất mê bé')}</span>${heart(r)}</div></div></article>`;
 }
 function empty(){return `<div class="usagi-empty"><div class="usagi-empty-stack" aria-hidden="true"><span></span><span></span><span class="usagi-empty-front"><i class="usagi-wall-sticker"></i><b>reserved for bé ♡</b></span></div><div><span class="usagi-section-label">MỘT CHIẾC KỆ SẮP ĐẦY</span><h3>Chỗ này để khoe con!</h3><p>Những em bé Thỏ rước về sẽ được lên hình ở đây.<br>Ghé xem Usagi trước, chờ Thỏ bày goods sau nha.</p><span class="usagi-empty-note">đang gom một túi dễ thương…</span></div></div>`}
 function refresh(force=false){
  const root=document.querySelector('[data-usagi-root]');if(!root||page!=='gallery')return;
  const all=posts(),stamp=JSON.stringify(all.map(r=>[r.id,r.updatedAt,r.title,r.usagiCategory,r._full]));if(!force&&signature===stamp)return;signature=stamp;
  const categories=[...new Set(all.map(r=>String(r.usagiCategory||'Khoảnh khắc')))];if(selected&&!categories.includes(selected))selected='';
  $('[data-usagi-count]').textContent=all.length?String(all.length).padStart(2,'0')+' khoảnh khắc được cưng':'chỗ dành riêng cho bé ♡';
  $('[data-usagi-filters]').innerHTML=[['','Tất cả các bé'],...categories.map(x=>[x,x])].map(([key,label])=>`<button type="button" data-usagi-filter="${E(key)}" aria-pressed="${key===selected}" class="${key===selected?'is-active':''}">${E(label)}<span>${key?all.filter(r=>String(r.usagiCategory||'Khoảnh khắc')===key).length:all.length}</span></button>`).join('');
  const list=selected?all.filter(r=>String(r.usagiCategory||'Khoảnh khắc')===selected):all;
  $('[data-usagi-posts]').innerHTML=all.length?`<div class="usagi-photo-grid">${list.slice(0,shown).map(photo).join('')}</div>${list.length>shown?'<button class="usagi-more" type="button" data-usagi-more>Mở thêm một ngăn dễ thương ↓</button>':''}`:empty();
  syncThumbnails();syncCommunity();
 }
 async function thumbnail(el){
  if(el.dataset.usagiState||!el.isConnected)return;el.dataset.usagiState='loading';
  const id=el.dataset.usagiImage,version=el.dataset.usagiVersion,key=id+':'+version;
  if(!/^[A-Za-z0-9_-]{1,150}$/.test(id)){return failImage(el)}
  try{
   let job=thumbCache.has(key)?Promise.resolve(thumbCache.get(key)):thumbJobs.get(key);
   if(!job){job=(async()=>{const res=await fetch(B.firebase.databaseURL+'/'+B.namespace+'/details/gallery/'+encodeURIComponent(id)+'/thumbnail.json',{signal:AbortSignal.timeout(8000)});if(!res.ok)throw Error('thumbnail');const raw=await res.json(),source=C.safeUrl(raw,true);if(!source||source.length>150000)throw Error('thumbnail');thumbCache.set(key,source);while(thumbCache.size>36)thumbCache.delete(thumbCache.keys().next().value);return source})();thumbJobs.set(key,job);job.finally(()=>thumbJobs.delete(key)).catch(()=>{})}
   const source=await job;if(!el.isConnected)return;el.onload=()=>el.classList.add('usagi-image-ready');el.onerror=()=>failImage(el);el.src=img(source);el.dataset.usagiState='ready';if(el.complete&&el.naturalWidth)el.classList.add('usagi-image-ready');
  }catch{failImage(el)}
 }
 function failImage(el){if(!el.isConnected)return;el.dataset.usagiState='failed';const fallback=el.dataset.usagiFallback;if(fallback&&el.src!==fallback){el.onerror=null;el.onload=()=>el.classList.add('usagi-image-ready');el.src=fallback}else{el.closest('.usagi-photo-surface')?.classList.add('usagi-photo-failed');el.alt='Chạm để mở lại ảnh Usagi'}}
 function syncThumbnails(){
  observer?.disconnect();document.querySelectorAll('img[data-usagi-image]').forEach(el=>{if(el.loading==='eager'||!('IntersectionObserver'in window)){thumbnail(el);return}observer??=new IntersectionObserver(entries=>{for(const item of entries)if(item.isIntersecting){observer.unobserve(item.target);thumbnail(item.target)}},{rootMargin:'160px'});observer.observe(el)});
 }
 async function open(id){
  const r=data.gallery?.[id];if(!r||r.album!=='usagi'||r.removed||r.deleted||r.hidden){toast('Bé này đang được Thỏ cất lại rồi nha.');return}
  const token=++photoToken,dialog=openDialog('<div class="usagi-photo-loading" role="status"><span>♡</span><h2 id="modal-title">Đợi bé lên hình nha…</h2></div>','usagi-dialog');
  try{const full=await loadFull('gallery',id);if(token!==photoToken||dialog!==dialogToken||!$('#modal').open)return;
   const list=posts(),index=list.findIndex(x=>x.id===id),previous=list[index-1],next=list[index+1];
   $('#modal').insertAdjacentHTML('beforeend',`<div class="usagi-lightbox"><div class="usagi-lightbox-image"><img src="${E(artwork(full))}" alt="${E(full.title||'Ảnh Usagi')}" width="1200" height="1400"></div><div class="usagi-lightbox-copy" data-community-id="${E(likeId(r))}"><span class="usagi-section-label">${E(full.usagiCategory||'MỘT CHIẾC USAGI')}</span><h2 id="usagi-photo-title">${E(full.title||'Bé của Thỏ')}</h2>${full.moment?`<span class="usagi-photo-date">${E(full.moment)}</span>`:''}<div class="usagi-full-caption">${paragraphs(full.note||'Một chiếc em bé được cưng rất nhiều.')}</div><div class="usagi-lightbox-bottom">${heart(r)}<span>thả một chiếc tim cho bé nha</span></div><nav class="usagi-photo-navigation" aria-label="Xem các ảnh Usagi"><button ${previous?`data-usagi-next="${E(previous.id)}"`:'disabled'}>← Bé trước</button><button ${next?`data-usagi-next="${E(next.id)}"`:'disabled'}>Bé tiếp theo →</button></nav></div></div>`);
   $('.usagi-photo-loading')?.remove();$('#modal').setAttribute('aria-labelledby','usagi-photo-title');syncCommunity();
  }catch{if(token!==photoToken||dialog!==dialogToken||!$('#modal').open)return;$('.usagi-photo-loading').innerHTML=`<h2 id="modal-title">Ảnh chưa kịp tới rồi.</h2><p>Chờ một chút rồi mở lại giúp bé nha.</p><button class="usagi-more" data-usagi-next="${E(id)}">Thử lại</button>`}
 }
 function paintVideo(){const button=$('[data-usagi-video]');if(!button||!video)return;button.textContent=video.paused?'▶':'Ⅱ';button.setAttribute('aria-label',video.paused?'Phát video Usagi':'Tạm dừng video Usagi')}
 function syncVideoPlayback(){if(!video)return;const current=video;if(!document.hidden&&!document.body.classList.contains('is-phone-scrolling')&&videoInView&&!userPaused){current.play().then(()=>{if(video!==current||document.hidden||!videoInView||userPaused)current.pause()}).catch(paintVideo)}else current.pause()}
 function leave(){observer?.disconnect();videoViewObserver?.disconnect();videoViewObserver=null;if(video){video.pause();video.autoplay=false;video.removeAttribute('src');video.querySelectorAll('source').forEach(source=>source.remove());video.load();video=null}videoInView=true;selected='';shown=12;signature='';photoToken++}
 document.addEventListener('visibilitychange',()=>{if(!video||page!=='gallery')return;syncVideoPlayback()});
 document.addEventListener('burrow:scroll-state',syncVideoPlayback);
 document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-usagi-filter')){selected=button.dataset.usagiFilter;shown=12;refresh(true)}
  else if(button.hasAttribute('data-usagi-more')){shown+=12;refresh(true)}
  else if(button.hasAttribute('data-usagi-scroll'))$('#usagi-album')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  else if(button.hasAttribute('data-usagi-video')&&video){userPaused=!video.paused;syncVideoPlayback()}
  else if(button.dataset.usagiNext)open(button.dataset.usagiNext);
  if(button.classList.contains('usagi-heart')&&!button.classList.contains('is-liked')){const burst=document.createElement('span');burst.className='usagi-heart-burst';burst.textContent='♥';burst.setAttribute('aria-hidden','true');button.append(burst);setTimeout(()=>burst.remove(),900)}
 });
 window.BurrowUsagi={mount,refresh,open,leave,posts,likeId,syncThumbnails};
})();
