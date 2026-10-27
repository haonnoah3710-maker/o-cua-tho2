/* Shared visual effects and owner-supplied backgrounds. No generated images. */
'use strict';
const uiIcon=(paths,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const UI_ICONS={
 play:uiIcon('<path d="m9 5 11 7-11 7Z"/>'),
 pause:uiIcon('<path d="M8 5v14M16 5v14"/>'),
 next:uiIcon('<path d="m5 5 10 7-10 7ZM19 5v14"/>'),
 prev:uiIcon('<path d="m19 5-10 7 10 7ZM5 5v14"/>'),
 list:uiIcon('<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>'),
 bell:uiIcon('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/>'),
 moon:uiIcon('<path d="M20 15.8A9 9 0 0 1 8.2 4 8.8 8.8 0 1 0 20 15.8Z"/>'),
 sun:uiIcon('<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>'),
 volume:uiIcon('<path d="m3 9 5 0 5-4v14l-5-4H3ZM17 8c2 2 2 6 0 8M20 5c4 4 4 10 0 14"/>'),
 arrow:uiIcon('<path d="M5 19 19 5M5 5h14v14"/>')
};
const flourish=`<svg viewBox="0 0 420 70" aria-hidden="true"><path d="M8 40c75-55 133 30 202-10 70 40 128-45 202 10M59 34c20-36 52-23 50-4-2 15-21 15-25 5M361 34c-20-36-52-23-50-4 2 15 21 15 25 5M210 30V5m0 20-10-10 10-10 10 10-10 10M151 36l-9-6 10-7 10 6-11 7M269 36l9-6-10-7-10 6 11 7"/></svg>`;
const portalRune=kind=>kind==='characters'?`<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M60 11v14m0 78v15M18 65h15m54 0h15M30 30l10 10m40 50 10 10M90 30 80 40m-40 50-10 10"/><path d="M43 79c-17-37-6-55 5-19m17-4c-1-42 18-43 14-14-1 10-5 16-5 16M36 84c-4-24 11-37 25-29 20-9 37 10 27 31-7 15-45 18-52-2Z"/><path d="m49 86 12-7 12 7m-12-7v16"/><circle cx="49" cy="71" r="1.5"/><circle cx="73" cy="70" r="1.5"/></svg>`:`<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M15 41c17-11 30-10 45 2 15-12 28-13 45-2v57c-16-10-30-11-45 0-16-11-30-10-45 0ZM60 43v55M28 53c8-4 16-2 22 2m-22 9c8-4 16-2 22 2m20-11c7-5 14-5 22-2m-22 13c7-5 14-5 22-2M60 12v13m-7-7 7-7 7 7-7 7-7-7M26 23l4-7 4 7-4 7-4-7m63 0 4-7 4 7-4 7-4-7"/></svg>`;
let backdropVersion=0,backdropUrl='',backdropActive=0,temporaryBackdrop=null;
function ensureBackdrop(){
 if($('#site-backdrop'))return;
 const el=document.createElement('div');el.id='site-backdrop';el.setAttribute('aria-hidden','true');
 el.innerHTML=sceneryMarkup()+'<div class="backdrop-image" id="backdrop-a"></div><div class="backdrop-image" id="backdrop-b"></div><div class="backdrop-wash"></div><div class="ambient-orb orb-one"></div><div class="ambient-orb orb-two"></div><div class="ambient-line line-one"></div><div class="ambient-line line-two"></div><div class="ambient-stars">'+Array.from({length:9},(_,i)=>`<span style="--n:${i};--x:${[8,17,29,43,55,67,79,88,94][i]}%;--y:${[22,65,12,83,29,73,16,51,88][i]}%">✧</span>`).join('')+'</div>';
 document.body.prepend(el);
}
function backgroundChoice(s,theme){
 const night=theme==='night',raw=night?(s.backgroundNightSource||s.backgroundDaySource||''):(s.backgroundDaySource||'');
 const resolved=img(raw||B.backgrounds?.[night?'night':'day']||''),position=(night?s.backgroundNightPosition:s.backgroundDayPosition)||'center';
 const overlay=Math.min(.9,Math.max(0,Number(night?s.backgroundNightOverlay??.20:s.backgroundDayOverlay??.14)));
 return {raw,url:resolved,position:['top','center','bottom'].includes(position)?position:'center',overlay};
}
function applySiteBackground(overrides=null,themeOverride=''){
 ensureBackdrop();
 const s=overrides||temporaryBackdrop||settings(),theme=themeOverride||document.documentElement.dataset.theme;
 const choice=backgroundChoice(s,theme),visible=s.backgroundScope!=='home'||page==='home'||!!overrides;
 const host=$('#site-backdrop');host.classList.toggle('scope-hidden',!visible);
 document.body.dataset.motion=s.motion==='off'?'off':'soft';
 host.style.setProperty('--background-wash',String(choice.overlay));
 host.dataset.hasImage=String(!!choice.url&&visible);
 if(!visible)return;
 if(choice.url===backdropUrl){for(const el of host.querySelectorAll('.backdrop-image'))el.style.backgroundPosition=choice.position;return}
 backdropUrl=choice.url;const token=++backdropVersion;
 if(!choice.url){host.querySelectorAll('.backdrop-image').forEach(x=>x.classList.remove('visible'));return}
 const loader=new Image();loader.decoding='async';
 loader.onload=()=>{if(token!==backdropVersion)return;const next=backdropActive?$('#backdrop-a'):$('#backdrop-b'),old=backdropActive?$('#backdrop-b'):$('#backdrop-a');next.style.backgroundImage=`url(${JSON.stringify(choice.url)})`;next.style.backgroundPosition=choice.position;next.classList.add('visible');old.classList.remove('visible');backdropActive=backdropActive?0:1};
 loader.onerror=()=>{if(token!==backdropVersion)return;host.dataset.hasImage='false';host.querySelectorAll('.backdrop-image').forEach(x=>x.classList.remove('visible'))};
 loader.src=choice.url;
}
function previewSiteBackground(s,theme){temporaryBackdrop=s;document.documentElement.dataset.theme=theme;applySiteBackground(s,theme)}
function stopBackgroundPreview(){temporaryBackdrop=null;applyTheme()}
let revealObserver,mobileCardRevealObserver;
const mobileScrollCards=new Set();
function prepareScrollCard(el){
 el.dataset.scrollCard='true';el.dataset.scrollInView='false';el.classList.add('reveal-ready');
 const image=el.querySelector('.picture-button img');
 const reveal=()=>{el.classList.add('card-image-ready');if(el.dataset.scrollInView==='true')el.classList.add('has-arrived')};
 if(!image){reveal();return}
 const ready=()=>{
  if(!image.complete||!image.naturalWidth||image.classList.contains('workshop-image-pending')||el._decodingCard)return;
  const source=image.currentSrc||image.src;el._decodingCard=true;
  Promise.resolve(image.decode?.()).catch(()=>{}).then(()=>{el._decodingCard=false;if(el.isConnected&&(image.currentSrc||image.src)===source)reveal()});
 };
 image.addEventListener('load',ready);image.addEventListener('burrow:image-ready',ready);
 image.addEventListener('error',()=>{if(image.dataset.imageBank&&image.dataset.imageBankState!=='fallback')return;el.classList.add('card-image-failed');reveal()});ready();
}
function enhanceMotion(){
 for(const el of mobileScrollCards)if(!el.isConnected){mobileCardRevealObserver?.unobserve(el);mobileScrollCards.delete(el)}
 if(typeof syncOptimizedImages==='function')syncOptimizedImages();
 if(settings().motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 if(!('IntersectionObserver' in window))return;
 revealObserver??=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('has-arrived');revealObserver.unobserve(e.target)}})},{threshold:.06});
 if(mobileProfileMode)mobileCardRevealObserver??=new IntersectionObserver(entries=>{for(const e of entries){const el=e.target;el.dataset.scrollInView=String(e.isIntersecting);el.classList.toggle('has-arrived',e.isIntersecting&&el.classList.contains('card-image-ready'))}},{root:document,threshold:.01});
 document.querySelectorAll('.archive-card:not([data-motion-ready]),.portal-door:not([data-motion-ready])').forEach((el,i)=>{
  el.dataset.motionReady='true';
  if(mobileProfileMode&&el.classList.contains('archive-card')){prepareScrollCard(el);mobileCardRevealObserver.observe(el);mobileScrollCards.add(el)}
  else{el.style.setProperty('--reveal-delay',(i%4)*65+'ms');el.classList.add('reveal-ready');revealObserver.observe(el)}
 });
}
let tiltFrame,tiltTarget;
document.addEventListener('pointermove',e=>{
 if(document.body.dataset.motion==='off'||!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const el=e.target.closest('.archive-card,.portal-door');if(!el)return;
 const rect=el.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;tiltTarget=el;cancelAnimationFrame(tiltFrame);
 tiltFrame=requestAnimationFrame(()=>{el.style.setProperty('--tilt-x',((x-.5)*5).toFixed(2)+'deg');el.style.setProperty('--tilt-y',((.5-y)*4).toFixed(2)+'deg');el.style.setProperty('--pointer-x',Math.round(x*100)+'%');el.style.setProperty('--pointer-y',Math.round(y*100)+'%')});
},{passive:true});
document.addEventListener('pointerout',e=>{const el=e.target.closest('.archive-card,.portal-door');if(el&&!el.contains(e.relatedTarget)){el.style.setProperty('--tilt-x','0deg');el.style.setProperty('--tilt-y','0deg')}},{passive:true});
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('is-away',document.hidden));
function updateMusicProgress(){const p=$('#music-progress'),seek=$('#music-seek'),time=$('#music-time');const fraction=Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration:0;if(p)p.style.transform=`scaleX(${Math.min(1,Math.max(0,fraction))})`;if(seek&&!seek.matches(':active'))seek.value=String(fraction*1000);if(time){const stamp=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;time.textContent=stamp(audio.currentTime||0)+' / '+stamp(Number.isFinite(audio.duration)?audio.duration:0)}}
audio.addEventListener('timeupdate',updateMusicProgress);audio.addEventListener('loadedmetadata',updateMusicProgress);

// Hand-drawn decorative marks reuse the site's line-art language; no bitmap generation.
const musicNoteGlyph=uiIcon('<path d="M9 17V6l10-3v11M9 9l10-3"/><ellipse cx="6" cy="18" rx="3" ry="2.3"/><ellipse cx="16" cy="15" rx="3" ry="2.3"/>');
const phoneGlyph=uiIcon('<path d="M6 3 3 6c0 8 7 15 15 15l3-3-5-4-2 2c-3-1-5-3-6-6l2-2-4-5Z"/>');
const flowerMini=`<svg viewBox="0 0 80 110" aria-hidden="true"><path d="M40 38c-31-22-29 18-10 18-17 29 19 32 20 9 31 12 35-24 12-23 9-30-24-28-22-4Z"/><circle cx="46" cy="48" r="8"/><path d="M45 61c-9 23-1 28-6 43m2-20c-18-20-27-9-21-2 8 9 21 4 21 4m1-11c8-21 23-16 18-6-4 8-18 10-18 10"/></svg>`;
const floralSpray=`<svg viewBox="0 0 240 220" aria-hidden="true"><path d="M218 211C127 181 69 128 37 24M180 193C103 146 148 79 123 27M118 152c-43 1-78-18-84-42 30-3 64 17 84 42Zm30 23c-10-31-1-61 17-71 8 28-1 58-17 71ZM71 91c17-27 17-55 1-68-14 23-14 47-1 68Zm89-50c-9-24-39-5-19 10-27 11-7 37 10 16 13 25 39 3 17-12 27-14 4-36-8-14Z"/><circle cx="154" cy="54" r="7"/><path d="M33 23c-21-15-30 11-9 17-20 20 8 33 18 12 17 17 34-9 11-19 16-22-12-33-20-10Z"/><circle cx="38" cy="36" r="6"/></svg>`;
function portalEmblem(kind){
 if(kind==='characters'||kind==='worlds')return portalRune(kind);
 const paths={
 gallery:'<rect x="24" y="23" width="72" height="77" rx="9"/><rect x="32" y="31" width="56" height="61" rx="5"/><path d="m34 80 18-24 16 18 9-11 10 14M60 23V12m-9 0h18M45 100l-9 17m39-17 9 17"/><circle cx="74" cy="46" r="7"/>',
 share:'<path d="M24 86h56c12 0 12 22 0 22H32c-14 0-14-22 0-22V29c-12 0-12-17 0-17h48c12 0 12 17 0 17H32M80 29v23M45 48h17M45 59h10M45 72h9M56 95c17-52 27-66 49-68-2 25-15 40-39 48m-2 0 28-34"/>',
 games:'<path d="m60 12 8 14 16 4-3 16 8 14-12 11-3 16-16-1-14 7-10-13-16-5 3-16-8-15 12-10 4-16 16 2 15-8Z"/><path d="M62 36c-23 8-17 35 6 36-30 12-43-26-19-39M92 92v22m-11-11h22M22 98v12m-6-6h12"/>',
 letters:'<path d="M17 51h86v58H17ZM17 52l43 33 43-33M18 107l29-31m55 31L73 76M34 51V25h52v26M47 36h26M53 44h14"/><path d="M60 92c-13-13-24 6 0 15 24-9 13-28 0-15Z"/>',
 crown:'<path d="m18 53 13 45h58l13-45-24 15-18-28-18 28-24-15ZM32 107h56M59 20v12m-6-6h12M14 37l8 4m84-4-8 4"/><circle cx="18" cy="49" r="4"/><circle cx="60" cy="36" r="4"/><circle cx="102" cy="49" r="4"/>'
 };
 return `<svg viewBox="0 0 120 130" aria-hidden="true">${paths[kind]||paths.letters}</svg>`;
}
let musicPosition=read('burrow.musicPosition',null),musicDrag=null,musicDraggedUntil=0;
if(!musicPosition||!Number.isFinite(musicPosition.x)||!Number.isFinite(musicPosition.y))musicPosition=null;
function musicBounds(){return {width:Math.max(100,window.innerWidth),height:Math.max(180,window.innerHeight),size:64,pad:12}}
function positionMusic(x=null,y=null){
 const root=$('#music');if(!root)return;const {width,height,size,pad}=musicBounds(),maxX=Math.max(pad,width-size-pad),maxY=Math.max(pad,height-size-pad);
 const left=Math.min(maxX,Math.max(pad,x??(musicPosition?pad+musicPosition.x*(maxX-pad):20))),top=Math.min(maxY,Math.max(pad,y??(musicPosition?pad+musicPosition.y*(maxY-pad):maxY-8)));
 root.style.left=left+'px';root.style.top=top+'px';root.style.bottom='auto';
 if(x!==null){musicPosition={x:(left-pad)/(maxX-pad||1),y:(top-pad)/(maxY-pad||1)}}
 const panel=$('#music-panel');if(!panel||panel.hidden)return;
 const pw=Math.min(350,width-24);panel.style.width=pw+'px';panel.style.maxHeight=(height-24)+'px';
 const ph=Math.min(panel.getBoundingClientRect().height||465,height-24),below=top+size+14;
 panel.style.left=Math.max(pad,Math.min(left,width-pw-pad))+'px';
 panel.style.top=Math.max(pad,Math.min(top>ph+pad+14?top-ph-14:below+ph<height-pad?below:pad,height-ph-pad))+'px';panel.style.bottom='auto';
}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.orbit-launcher');if(!b||e.button!==0||musicDrag||e.isPrimary===false)return;
 const r=$('#music');musicDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:parseFloat(r.style.left)||20,top:parseFloat(r.style.top)||20,moved:false};b.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 const d=musicDrag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.moved&&Math.hypot(dx,dy)<6)return;d.moved=true;$('#music').classList.add('is-dragging');positionMusic(d.left+dx,d.top+dy);
});
function finishMusicDrag(e){if(!musicDrag||musicDrag.id!==e.pointerId)return;if(musicDrag.moved){musicDraggedUntil=Date.now()+350;try{write('burrow.musicPosition',musicPosition)}catch{}}musicDrag=null;$('#music').classList.remove('is-dragging')}
document.addEventListener('pointerup',finishMusicDrag);document.addEventListener('pointercancel',finishMusicDrag);
document.addEventListener('click',e=>{e.burrowMusicOrigin=!!e.target.closest('#music');if(e.target.closest('.orbit-launcher')&&Date.now()<musicDraggedUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('click',e=>{if(playerExpanded&&!e.burrowMusicOrigin){playerExpanded=false;renderMusic()}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&playerExpanded){playerExpanded=false;renderMusic();$('.orbit-launcher')?.focus()}
 if(!e.target.matches('.orbit-launcher')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();const root=$('#music'),delta=e.shiftKey?35:12;positionMusic(parseFloat(root.style.left)+(e.key==='ArrowRight'?delta:e.key==='ArrowLeft'?-delta:0),parseFloat(root.style.top)+(e.key==='ArrowDown'?delta:e.key==='ArrowUp'?-delta:0));try{write('burrow.musicPosition',musicPosition)}catch{}
});
window.addEventListener('resize',()=>positionMusic());

let scrollTopFrame=0,phoneScrollTimer=0;
function markPhoneScroll(){
 if(!mobileProfileMode)return;const body=document.body;
 if(!body.classList.contains('is-phone-scrolling')){body.classList.add('is-phone-scrolling');document.dispatchEvent(new Event('burrow:scroll-state'))}
 clearTimeout(phoneScrollTimer);phoneScrollTimer=setTimeout(()=>{body.classList.remove('is-phone-scrolling');document.dispatchEvent(new Event('burrow:scroll-state'))},180);
}
function updateScrollTop(){const button=$('#back-to-top'),hidden=window.scrollY<320;if(button&&button.hidden!==hidden)button.hidden=hidden}
window.addEventListener('scroll',()=>{if(scrollTopFrame)return;scrollTopFrame=requestAnimationFrame(()=>{scrollTopFrame=0;updateScrollTop();markPhoneScroll()})},{passive:true});
document.addEventListener('DOMContentLoaded',updateScrollTop);window.addEventListener('pageshow',updateScrollTop);
