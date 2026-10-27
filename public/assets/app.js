/* Ổ của Thỏ · Tàng thư. Vanilla JS, no animation framework or initial Firebase SDK. */
'use strict';
const B=window.BURROW_BOOT,C=window.BurrowCore,E=C.escape,$=s=>document.querySelector(s);
const KINDS=['characters','worlds','gallery','shareHub','music','notices','oracles','calls'];
const mobileProfileMode=matchMedia('(max-width: 640px), (max-width: 1024px) and (pointer: coarse)').matches;
const LABELS={characters:'Nhân vật',worlds:'Open World',gallery:'Nhà của Usagi',shareHub:'Lệnh & tips',music:'Nhạc trong ổ',notices:'Thông báo',oracles:'Gieo quẻ',calls:'Lời gọi'};
const ICONS={characters:'♧',worlds:'✧',gallery:'🐰',shareHub:'⌘',music:'♫',notices:'✉',oracles:'✦',calls:'☏'};
const LOCAL='burrow.v2.edits',FAVORITES='burrow.v2.favorites',DRAFTS='burrow.v2.drafts';
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
let edits=read(LOCAL,{}),data=C.merge(B.data,edits),favorites=read(FAVORITES,[]),drafts=read(DRAFTS,{});
let page=document.body.dataset.page||'home',query='',selectedTags=[],onlyFav=false,sort='new',studioKind='characters',editing=null,editorDirty=false,showArchived=false;
let cloud=null,cloudMode=false,cloudOverlay={},remoteReady=false,fullCache=new Map(),lastFocus=null,dialogToken=0;
const mobileFullRequests=new Map(),mobileFullVersions=new Map();
let savedTheme='';try{savedTheme=localStorage.getItem('burrow.theme')||''}catch{}
let themeChoice=read('burrow.themeChoice',null)||savedTheme||B.data.settings.theme||'day';
const media=matchMedia('(prefers-color-scheme: dark)');
const settings=()=>data.settings||{};
const pageDisplayName=()=>String(settings().pageName||'Ổ của Thỏ').normalize('NFC').trim().slice(0,40)||'Ổ của Thỏ';
function isPageActor(uid){return !!uid&&(uid===(cloudOverlay.settings?.pageOwnerUid||settings().pageOwnerUid)||!!(cloudMode&&uid===cloud?.auth?.currentUser?.uid))}
function publicActorName(uid,fallback='Ẩn danh'){return isPageActor(uid)?pageDisplayName():String(fallback||'Ẩn danh')}
function actorNameMarkup(uid,fallback='Ẩn danh'){return `<span data-actor-name="${E(uid||'')}" data-actor-fallback="${E(fallback||'Ẩn danh')}">${E(publicActorName(uid,fallback))}</span>`}
function refreshActorIdentity(){
 document.querySelectorAll('[data-actor-name]').forEach(el=>{el.textContent=publicActorName(el.dataset.actorName,el.dataset.actorFallback)});
 if(typeof paintMemberAvatars==='function')for(const uid of new Set(Array.from(document.querySelectorAll('[data-member-avatar]'),el=>el.dataset.memberAvatar)))paintMemberAvatars(uid,publicProfiles.get(uid));
 if(typeof paintAccount==='function')paintAccount();
}
const img=s=>C.mediaUrl(s,B.assets,B.originalSite,location.protocol==='file:'||!!window.BURROW_PREVIEW);
function driveImage(s){const id=C.driveId(s);return id?(location.protocol==='file:'||window.BURROW_PREVIEW?B.originalSite:'')+'/image/'+encodeURIComponent(id):''}
const artwork=r=>img(C.imageSource(r));
const live=k=>C.sortRecords(data[k]).filter(r=>!r.hidden&&!r.deleted);
const num=n=>String(n).padStart(2,'0');
const smallTags=r=>C.tags(r.tags).slice(0,3).map(t=>`<span>${E(t)}</span>`).join('');
const rabbit=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 31C15 11 23 6 28 28M35 29C34 8 46 4 41 25M17 43c0-12 9-19 18-16 11-3 17 7 13 17-2 10-30 13-31-1Zm8 5 8-5 8 5m-8-5v9"/><circle cx="27" cy="37" r="1"/><circle cx="40" cy="36" r="1"/></svg>`;
const leaf=`<svg viewBox="0 0 180 270" aria-hidden="true"><path d="M89 263C73 200 107 151 95 86 92 59 102 26 111 8M96 125c-53-3-80-37-68-65 35 7 57 32 68 65Zm1-30c40-8 62-35 50-58-25 6-45 29-50 58Zm-5 71c-43-4-65-27-60-50 34 0 57 20 60 50Zm-7 39c40-1 67-26 64-50-35-1-55 22-64 50ZM87 237c-37-1-56-21-53-43 30 0 49 20 53 43Z"/></svg>`;
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),4200)}
function applyTheme(){const t=C.resolveTheme(themeChoice,media.matches);temporaryBackdrop=null;document.documentElement.dataset.theme=t;document.querySelector('meta[name="theme-color"]').content=t==='night'?'#191425':'#efe8f3';document.querySelectorAll('[data-theme-choice]').forEach(x=>{const selected=x.dataset.themeChoice===t;x.classList.toggle('active',selected);x.setAttribute('aria-pressed',String(selected))});applySiteBackground()}
media.addEventListener?.('change',()=>{if(themeChoice==='auto')applyTheme()});
function setTheme(t){themeChoice=t;try{localStorage.setItem('burrow.theme',t);write('burrow.themeChoice',t)}catch{}applyTheme()}
function installHeaderStyle(){
 if(document.getElementById('burrow-header-style'))return;
 const style=document.createElement('style');
 style.id='burrow-header-style';
 style.textContent=`

.account-orbit{width:35px;height:35px;flex:0 0 35px;display:grid;place-items:center;border:1px solid var(--line);border-radius:50%;color:var(--wine);background:var(--paper-light);transition:transform .2s,background .2s;overflow:hidden}
.account-orbit>svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round}.account-orbit:hover{transform:translateY(-2px)}.account-orbit:active{transform:scale(.92)}.account-orbit.is-signed-in{background:var(--wine);color:var(--paper-light);font:19px/1 var(--serif)}
.account-card{text-align:center;padding:20px 10px}.account-seal{display:grid;place-items:center;width:77px;height:77px;border:1px solid var(--gold);border-radius:50%;margin:0 auto 24px;background:var(--glass);color:var(--wine)}.account-seal>svg{width:53px;height:53px;fill:none;stroke:currentColor;stroke-width:1.2}.account-card h2{font:42px/1.2 var(--serif);overflow-wrap:anywhere}.account-card h2 em{display:block;font:48px/1.15 Carattere,cursive;color:var(--wine)}.account-card p{font:13px/1.9 var(--sans);overflow-wrap:anywhere}.account-google{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;max-width:330px;margin:25px auto 17px;padding:15px;border:1px solid var(--line);border-radius:12px;background:var(--paper-light);color:var(--ink);font:600 13px/1.5 var(--sans);transition:box-shadow .2s,transform .2s}.account-google>svg{width:23px;height:23px}.account-google:hover{box-shadow:0 4px 18px #6f42751a;transform:translateY(-2px)}.account-card>small{display:block;font:11px/1.9 var(--sans);color:var(--muted)}.account-card>.outline-button{display:block;margin:16px auto}.account-required{margin:12px 0 16px;padding:12px 15px;border:1px dashed var(--line);border-radius:10px;background:var(--glass);font:11px/1.8 var(--sans);color:var(--muted)}.account-required button{font:inherit;color:var(--wine)}#account-status{color:var(--wine);font-size:12px}.studio-gate h2{font:42px/1.25 var(--serif)}.studio-gate .gate-rabbit{display:block}
@media(max-width:400px){.header-actions>.account-orbit{display:none}}

.site-header{
  height:94px;padding-inline:clamp(18px,2.6vw,46px);gap:18px;
  background:color-mix(in srgb,var(--paper-light) 90%,transparent);
  border-bottom:1px solid color-mix(in srgb,var(--gold) 48%,transparent);
}
.site-header:after{
  display:block;content:'';position:absolute;left:4%;right:4%;bottom:4px;
  height:1px;border:0;opacity:.55;pointer-events:none;
  background:linear-gradient(90deg,transparent,var(--gold),transparent);
}
.site-header .desktop-nav{
  display:flex;flex-shrink:0;gap:3px;align-items:center;padding:5px;
  border:1px solid color-mix(in srgb,var(--line) 55%,transparent);
  border-radius:23px 10px 23px 10px;
  background:color-mix(in srgb,var(--paper-light) 38%,transparent);
  box-shadow:inset 0 1px 0 #ffffff12;
}
.site-header .desktop-nav a{
  position:relative;isolation:isolate;white-space:nowrap;
  padding:12px 13px;border:1px solid transparent;
  border-radius:18px 7px 18px 7px;font-family:var(--serif);
  font-size:16px;font-weight:450;line-height:1.3;letter-spacing:-.025em;
  color:var(--ink);transition:color .2s,background .2s,box-shadow .2s,transform .2s;
}
.site-header .desktop-nav a:before{
  content:'';position:absolute;inset:3px;border:1px solid transparent;
  border-radius:14px 5px 14px 5px;pointer-events:none;
}
.site-header .desktop-nav a:after{
  content:'';position:absolute;left:50%;right:auto;bottom:-5px;
  height:5px;width:5px;background:var(--gold);opacity:0;
  transform:translateX(-50%) rotate(45deg);transition:opacity .2s;
  border:1px solid var(--paper-light);box-shadow:0 0 0 2px var(--paper-light);
}
.site-header .desktop-nav a:hover{
  color:var(--wine);background:color-mix(in srgb,var(--wine-light) 72%,transparent);
  transform:translateY(-1px);
}
.site-header .desktop-nav a.active{
  color:#fff4fb;background:linear-gradient(135deg,#8c607f,#665177);
  border-color:#a782a2;box-shadow:0 4px 15px #5a355b25,inset 0 1px 0 #ffffff30;
}
.site-header .desktop-nav a.active:before{border-color:#f7daee50}
.site-header .desktop-nav a.active:after{opacity:1}
html[data-theme=night] .site-header .desktop-nav a.active{
  color:#3e2d48;background:linear-gradient(135deg,#f1d7e9,#d0b8e3);
  border-color:#edcee7;box-shadow:0 4px 19px #d5afd71c,inset 0 1px 0 #ffffff90;
}
html[data-theme=night] .site-header .desktop-nav a.active:before{border-color:#ffffff85}
.site-header .header-actions{gap:12px;flex-shrink:0}
.site-header .studio-link{
  --atelier-ink:#79506d;--atelier-edge:#b68ba7;--atelier-light:#fff8f4;--atelier-shade:#eadbe9;
  position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;
  gap:9px;min-height:48px;padding:4px 13px;white-space:nowrap;overflow:hidden;
  border:1px solid var(--atelier-edge);border-radius:17px 7px 17px 7px;
  color:var(--atelier-ink);background:linear-gradient(120deg,var(--atelier-light),var(--atelier-shade));
  box-shadow:0 4px 12px #6b406416,inset 0 1px 0 #fff9;text-decoration:none;
  transition:transform .2s,box-shadow .2s,border-color .2s;
}
.site-header .studio-link:before{
  content:'';position:absolute;inset:3px;z-index:-1;pointer-events:none;
  border:1px solid color-mix(in srgb,var(--atelier-edge) 42%,transparent);
  border-radius:13px 4px 13px 4px;
}
.site-header .studio-link:after{
  content:'';position:absolute;inset:-70% -35%;z-index:2;pointer-events:none;
  background:linear-gradient(110deg,transparent 38%,#fff9 49%,transparent 60%);
  transform:translateX(-100%);opacity:0;
}
.site-header .studio-link .studio-label{
  display:block;position:relative;padding-block:2px;
  font:400 26px/1.3 'Carattere',var(--serif);font-synthesis:none;letter-spacing:0;
  text-shadow:0 1px 0 color-mix(in srgb,var(--atelier-light) 65%,transparent);
}
.site-header .studio-link .studio-key{
  flex:0 0 auto;width:21px;height:28px;fill:none;stroke:currentColor;stroke-width:1.15;
  stroke-linecap:round;stroke-linejoin:round;transform-origin:45% 35%;
  filter:drop-shadow(0 1px 1px #fff5);transition:transform .25s;
}
.site-header .studio-link .studio-arrow{
  display:grid;place-items:center;width:15px;height:21px;margin-left:1px;opacity:.75;
  border-left:1px solid color-mix(in srgb,var(--atelier-edge) 40%,transparent);padding-left:5px;
}
.site-header .studio-arrow svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
.site-header .studio-link .studio-glint{
  position:absolute;left:12px;top:9px;width:5px;height:5px;pointer-events:none;
  background:currentColor;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);
  opacity:.45;transition:transform .25s;
}
.site-header .studio-link:hover{
  color:var(--atelier-ink);background:linear-gradient(120deg,var(--atelier-light),var(--atelier-shade));
  border-color:var(--atelier-ink);transform:translateY(-2px);
  box-shadow:0 7px 18px #6b406427,inset 0 1px 0 #fff9;
}
.site-header .studio-link:hover .studio-key{transform:rotate(-8deg)}
.site-header .studio-link:hover .studio-glint{transform:scale(1.35) rotate(45deg)}
.site-header .studio-link:hover:after{animation:atelier-sheen .8s ease-out}
.site-header .studio-link:active{transform:translateY(1px) scale(.96);box-shadow:inset 0 2px 8px #6b406424}
.site-header .studio-link.is-entering{animation:atelier-press .26s ease-out both;pointer-events:none}
.site-header .studio-link.is-entering .studio-key{animation:atelier-unlock .26s ease-out both}
.site-header .studio-link.is-entering:after{animation:atelier-sheen .26s ease-out both}
html[data-theme=night] .site-header .studio-link{
  --atelier-ink:#f1cfe7;--atelier-edge:#a47e9f;--atelier-light:#50384f;--atelier-shade:#362a45;
  box-shadow:0 5px 17px #130e252b,inset 0 1px 0 #edcce321;
}
html[data-theme=night] .site-header .studio-link .studio-label{text-shadow:0 0 11px #edcce321}
html[data-theme=night] .site-header .studio-link .studio-key{filter:drop-shadow(0 0 5px #d7afd029)}
@keyframes atelier-sheen{0%{opacity:0;transform:translateX(-100%)}20%{opacity:.7}100%{opacity:0;transform:translateX(100%)}}
@keyframes atelier-press{0%{transform:scale(.96)}55%{transform:scale(.985);box-shadow:0 0 0 5px #b38aaa15}100%{transform:scale(1);box-shadow:0 0 0 9px #b38aaa00}}
@keyframes atelier-unlock{0%{transform:rotate(-8deg)}60%{transform:rotate(16deg)}100%{transform:rotate(5deg)}}
.site-header .pocket-menu{
  top:calc(100% - 2px);padding:14px;min-width:265px;
  border-radius:22px 8px 22px 8px;border-color:var(--gold);
  box-shadow:0 16px 45px #2e17352b,inset 0 0 0 4px var(--paper-light);
}
.site-header .pocket-menu a,.site-header .pocket-menu button{
  font-size:14px;padding:12px 15px;line-height:1.5;
  border-radius:12px 5px 12px 5px;transition:background .2s,color .2s;
}
.site-header .pocket-menu a.active{
  background:var(--wine);color:var(--paper-light);box-shadow:inset 0 0 0 1px var(--gold);
}
.site-header .header-notice,.back-to-top.burrow-return{
  position:relative;isolation:isolate;display:inline-grid;place-items:center;
  padding:0;flex-shrink:0;overflow:visible;color:var(--wine);
  border:1px solid color-mix(in srgb,var(--gold) 85%,transparent);
  background:radial-gradient(ellipse at 30% 18%,#ffffff75,transparent 62%),var(--paper-light);
  box-shadow:0 5px 17px #3d234c1a,inset 0 0 0 3px var(--paper-light);
  transition:transform .22s,box-shadow .22s,background .22s;
}
.site-header .header-notice{height:45px;width:45px;border-radius:50%}
.site-header .header-notice:before{
  content:'';position:absolute;inset:4px;pointer-events:none;
  border:1px solid color-mix(in srgb,var(--gold) 50%,transparent);border-radius:inherit;
}
.site-header .header-notice:after{
  content:'✧';position:absolute;right:-4px;top:-7px;font-family:var(--serif);
  font-size:17px;color:var(--gold);text-shadow:0 0 8px var(--paper-light);
  pointer-events:none;animation:burrow-jewel-glimmer 3.5s ease-in-out infinite;
}
.site-header .header-notice>svg{
  width:29px;height:29px;fill:none;stroke:currentColor;stroke-width:1.25;
  stroke-linecap:round;stroke-linejoin:round;overflow:visible;
}
.site-header .header-notice .notice-count{
  position:absolute;top:-5px;right:-6px;z-index:3;min-width:19px;height:19px;
  padding:0 5px;display:flex;align-items:center;justify-content:center;
  border:2px solid var(--paper-light);border-radius:999px;
  background:#ed354f;color:#fff;font:700 10px/1 var(--sans);
  font-variant-numeric:tabular-nums;box-shadow:0 3px 7px #a7193430;
}
.site-header .header-notice .notice-count[hidden]{display:none}
.site-header .header-notice.has-new:after{right:-9px;top:13px}
.site-header .header-notice:active{transform:translateY(0) scale(.94)}
.site-header .header-notice:hover,.back-to-top.burrow-return:hover{
  transform:translateY(-3px);background-color:var(--wine-light);
  box-shadow:0 8px 23px #55395f30,inset 0 0 0 3px var(--paper-light);
}
.site-header .header-notice:hover .bell-body{
  transform-origin:16px 11px;animation:burrow-bell-sway .65s ease-in-out;
}
.site-header a:focus-visible,.site-header button:focus-visible,
.back-to-top.burrow-return:focus-visible{
  outline:2px solid var(--wine);outline-offset:4px;
}
.back-to-top.burrow-return{
  position:fixed;right:24px;bottom:26px;width:46px;height:46px;
  border-radius:50%;z-index:42;
}
.back-to-top.burrow-return>svg{
  width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.6;
  stroke-linecap:round;stroke-linejoin:round;transition:transform .22s;
}
.back-to-top.burrow-return:hover>svg{transform:translateY(-2px)}
.burrow-control-tip{
  position:absolute;top:calc(100% + 12px);left:50%;transform:translate(-50%,-4px);
  padding:7px 11px;border:1px solid var(--line);border-radius:10px 3px 10px 3px;
  background:var(--paper-light);color:var(--ink);font:11px/1.4 var(--sans);
  white-space:nowrap;pointer-events:none;opacity:0;visibility:hidden;
  box-shadow:0 4px 16px #29173220;transition:opacity .18s,transform .18s,visibility .18s;
}
.header-notice:hover .burrow-control-tip,.header-notice:focus-visible .burrow-control-tip{
  opacity:1;visibility:visible;transform:translate(-50%,0);
}
html[data-theme=night] .site-header .header-notice,
html[data-theme=night] .back-to-top.burrow-return{
  background:radial-gradient(ellipse at 25% 10%,#efcbea18,transparent 70%),#32263f;
  box-shadow:0 5px 22px #130d2445,inset 0 0 0 3px #32263f;
}
@keyframes burrow-jewel-glimmer{0%,100%{opacity:.5;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}
@keyframes burrow-bell-sway{0%,100%{transform:rotate(0)}25%{transform:rotate(9deg)}65%{transform:rotate(-7deg)}}
@media(min-width:1450px){.site-header .desktop-nav a{font-size:17px;padding-inline:17px}}
@media(max-width:1240px){
  .site-header{height:84px;padding-inline:26px}
  .site-header .desktop-nav{display:none}
  .site-header .menu-toggle{display:grid}
}
@media(max-width:640px){
  .site-header{height:78px;padding-inline:14px;gap:8px}
  .site-header .header-actions{gap:5px}
  .site-header .header-actions>.header-notice{display:inline-grid;width:35px;height:35px}
  .site-header .header-notice>svg{width:25px;height:25px}
  .site-header .header-notice:after{font-size:13px;right:-3px;top:-6px}
  .site-header .header-notice .notice-count{min-width:17px;height:17px;font-size:9px;top:-6px;right:-5px;padding-inline:4px}
  .site-header .studio-link{width:38px;min-height:38px;padding:0;border-radius:50%;gap:0}
  .site-header .studio-link:before{border-radius:50%}
  .site-header .studio-link .studio-label,.site-header .studio-link .studio-arrow{display:none}
  .site-header .studio-link .studio-key{width:23px;height:27px}
  .site-header .studio-link .studio-glint{left:7px;top:7px;width:4px;height:4px}
  .site-header .menu-toggle{width:25px}
  .site-header .pocket-menu{right:12px;max-width:calc(100vw - 24px)}
  .site-header .theme-switch{padding:3px}
  .site-header .theme-switch button{width:23px;height:23px}
  .back-to-top.burrow-return{right:16px;bottom:max(19px,env(safe-area-inset-bottom));width:42px;height:42px}
  .back-to-top.burrow-return>svg{width:21px;height:21px}
  .header-notice .burrow-control-tip{left:auto;right:-5px;transform:translateY(-4px)}
  .header-notice:hover .burrow-control-tip,.header-notice:focus-visible .burrow-control-tip{transform:translateY(0)}
}
@media(max-width:360px){
  .site-header{padding-inline:10px;gap:6px}
  .site-header .wordmark>span:last-child{font-size:26px}
  .site-header .brand-logo{width:29px;height:32px}
  .site-header .brand-lockup{gap:4px}
  .site-header .header-actions{gap:3px}
  .site-header .header-actions>.header-notice{width:32px;height:32px}
  .site-header .theme-switch button{width:21px;height:23px}
  .site-header .studio-link{width:34px;min-height:34px}
  .site-header .studio-link .studio-key{width:21px;height:25px}
}
@media(prefers-reduced-motion:reduce){
  .site-header .header-notice:after,
  .site-header .header-notice:hover .bell-body{animation:none}
  .site-header .desktop-nav a,.site-header .header-notice,
  .back-to-top.burrow-return,.back-to-top.burrow-return>svg,.burrow-control-tip{transition:none}
  .site-header .studio-link,.site-header .studio-link .studio-key,.site-header .studio-link .studio-glint{transition:none}
  .site-header .studio-link:hover:after,.site-header .studio-link.is-entering,
  .site-header .studio-link.is-entering:after,.site-header .studio-link.is-entering .studio-key{animation:none}
}
/* Bưu điện: giấy thư, tem bưu chính và dấu sáp. */
#modal.post-office-dialog{
  width:min(960px,calc(100vw - 32px));max-height:90dvh;padding:0;
  border:1px solid #b28b9c;border-radius:24px 24px 14px 14px;
  background:#fbf3ed;color:#59404e;overflow:auto;overscroll-behavior:contain;
  box-shadow:0 30px 100px #1d102f60;scrollbar-width:thin;scrollbar-color:#c799ac transparent;
}
#modal.post-office-dialog::backdrop{background:#20152d9c;backdrop-filter:blur(7px)}
.post-office-dialog>.dialog-close{
  top:24px;right:22px;z-index:5;width:34px;height:34px;
  border:1px solid #bc8e9e65;border-radius:50%;background:#fbf3ede0;
  color:#87576f;font-size:23px;box-shadow:0 3px 10px #53344a0d;
}
.post-office{position:relative;isolation:isolate;overflow:hidden;--post-paper:#fffaf5;--post-ink:#604251;--post-muted:#8e7180;--post-line:#ddbec8;--post-accent:#a65477;--post-surface:#f7e9e4;color:var(--post-ink)}
.post-airmail{
  height:9px;background:repeating-linear-gradient(130deg,#b56f89 0 13px,#faeee8 13px 23px,#9b8aaf 23px 36px,#faeee8 36px 46px);
}
.post-office-header{
  position:relative;text-align:center;padding:29px 90px 28px;
  background:radial-gradient(ellipse at 50% 30%,#fffaf5,transparent 70%),linear-gradient(120deg,#f5e2df,#f6e8ed 60%,#eae0ee);
  border-bottom:1px solid var(--post-line);
}
.post-office-header:before,.post-office-header:after{
  content:'';position:absolute;top:38px;bottom:26px;width:24%;border-top:1px solid var(--post-line);border-bottom:1px solid var(--post-line);opacity:.6;pointer-events:none;
}
.post-office-header:before{left:22px;border-left:1px solid var(--post-line);border-radius:70px 0 0 0}
.post-office-header:after{right:22px;border-right:1px solid var(--post-line);border-radius:0 70px 0 0}
.post-office-emblem{display:grid;place-items:center;width:55px;height:55px;margin:0 auto 15px;color:#86536e;border:1px solid #b3899d70;border-radius:50%;background:#fff9f0a0;box-shadow:0 0 0 5px #fff7f380}
.post-office-emblem img{width:45px;height:45px;object-fit:contain;border-radius:50%}
.post-office-emblem>svg{width:36px;height:36px;fill:none;stroke:currentColor;stroke-width:1.2}
.post-office-eyebrow{font:500 8px/1.7 var(--sans);letter-spacing:.2em;color:var(--post-muted)}
.post-office .post-office-header h2{font:400 clamp(37px,5vw,50px)/1.45 'Burrow Mail',var(--serif);letter-spacing:0;margin:9px 0 5px;color:var(--post-ink)}
.post-office .post-office-header h2 em{font:inherit;font-size:1.13em;color:var(--post-accent);white-space:nowrap}
.post-office-caption{font:11px/1.8 var(--sans);color:var(--post-muted);margin:0 auto;max-width:350px}
.post-office-postmark{position:absolute;right:45px;bottom:31px;width:86px;height:86px;border:1px solid #a8799270;outline:1px solid #a8799240;outline-offset:-6px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;rotate:-14deg;color:#9d6c8680;pointer-events:none}
.post-office-postmark:after{content:'';position:absolute;left:-34px;top:28px;width:40px;height:22px;border-top:1px solid currentColor;border-bottom:1px solid currentColor;transform:skewY(-9deg);opacity:.7}
.post-office-postmark>span{font:8px/1.6 var(--sans);letter-spacing:.09em}
.post-office-postmark b{font:25px/1.15 var(--serif);font-weight:400}
.post-office-postmark small{font:6px/1.8 var(--sans);letter-spacing:.18em}
.post-office-spark{position:absolute;font-family:var(--serif);color:#b78e9e;pointer-events:none}
.post-office-spark.spark-left{left:80px;top:84px;font-size:29px;animation:post-glimmer 4s ease-in-out infinite}
.post-office-spark.spark-right{right:154px;top:54px;font-size:13px;animation:post-glimmer 4s 1s ease-in-out infinite}
.post-toolbar{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:23px 31px 0}
.post-filters{display:flex;gap:5px;flex-wrap:wrap}
.post-filters button{display:flex;align-items:center;gap:9px;padding:10px 13px;border:1px solid transparent;border-radius:30px;font:11px/1.5 var(--sans);color:var(--post-muted);transition:color .2s,background .2s,transform .2s}
.post-filters button.active{background:#ead5dc;color:#80506a;border-color:#d9b4c1}
.post-filters button>span{display:grid;place-items:center;min-width:20px;height:20px;padding-inline:4px;background:#fff9f38c;border-radius:50%;font-size:9px;font-variant-numeric:tabular-nums}
.post-filters button:hover{color:var(--post-accent);transform:translateY(-1px)}
.post-read-all{display:flex;align-items:center;gap:8px;white-space:nowrap;color:var(--post-accent);font:10px/1.5 var(--sans);padding:8px 0}
.post-read-all>span{display:grid;place-items:center;width:19px;height:19px;border:1px solid var(--post-line);border-radius:50%}
.post-read-all:disabled{opacity:.4;cursor:default}
.post-connection{min-height:20px;margin:7px 34px 5px;font:9px/1.8 var(--sans);color:var(--post-muted)}
.post-letter-grid{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 22px;padding:8px 33px 34px;align-items:start;min-height:160px}
.post-letter{
  position:relative;isolation:isolate;display:block;min-width:0;padding:22px 22px 27px;
  background:var(--post-paper);border:1px solid var(--post-line);border-radius:4px 4px 13px 4px;
  box-shadow:0 5px 0 -2px #f6e7e0,0 6px 0 -2px var(--post-line),0 10px 23px #7444510b;
  transform-origin:50% 80%;text-decoration:none;color:var(--post-ink);
  transition:transform .28s,border-color .28s,box-shadow .28s;
  animation:post-arrive .45s backwards;animation-delay:var(--letter-delay,0ms);
}
.post-letter:before{content:'';position:absolute;inset:6px;border:1px solid color-mix(in srgb,var(--post-line) 50%,transparent);border-radius:1px 1px 9px 1px;z-index:-1;pointer-events:none}
.post-letter:after{content:'';position:absolute;inset:auto 0 0;height:13px;border-top:1px solid var(--post-line);opacity:.5;background:repeating-linear-gradient(135deg,transparent 0 12px,#d8bcc44a 12px 14px,transparent 14px 26px);border-radius:0 0 12px 0;pointer-events:none}
.post-tone-1{--post-paper:#f7f1fc;--post-line:#d5c1dd;--post-accent:#90749f;--post-surface:#eee3f5}
.post-tone-2{--post-paper:#fdf5e8;--post-line:#dec9a8;--post-accent:#ab805b;--post-surface:#f4e6cf}
.post-flap{position:absolute;inset:0 0 auto;height:74px;background:linear-gradient(160deg,var(--post-surface),var(--post-paper));clip-path:polygon(0 0,100% 0,50% 80%);opacity:.42;z-index:-1;transform-origin:top;transition:transform .45s,opacity .45s;pointer-events:none}
.post-letter-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:18px}
.post-letter-category{font:8px/1.6 var(--sans);letter-spacing:.11em;color:var(--post-muted)}
.post-letter-state{display:flex;align-items:center;gap:5px;font:8px/1.6 var(--sans);color:var(--post-muted);white-space:nowrap}
.post-letter-state i{display:block;width:5px;height:5px;border-radius:50%;background:#de597e;box-shadow:0 0 0 3px #de597e12}
.post-address{display:flex;align-items:flex-start;gap:16px;min-width:0}
.post-stamp{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;flex:0 0 64px;width:64px;min-height:84px;padding:6px;background:var(--post-surface);border:1px dashed var(--post-accent);outline:3px solid var(--post-paper);rotate:-5deg;box-shadow:0 2px 6px #73576213}
.post-stamp img{width:50px;height:57px;object-fit:cover;border:1px solid color-mix(in srgb,var(--post-accent) 30%,transparent)}
.post-stamp svg{height:48px;width:45px;fill:none;stroke:var(--post-accent);stroke-width:1}
.post-stamp small{font:5px/1.7 var(--sans);letter-spacing:.12em;color:var(--post-accent);margin-top:4px;white-space:nowrap}
.post-recipient{display:block;min-width:0;padding-top:1px}
.post-recipient>small{font:7px/1.7 var(--sans);letter-spacing:.06em;color:var(--post-muted);display:block;overflow-wrap:anywhere}
.post-office .post-recipient h3{font:400 27px/1.5 'Burrow Mail',var(--serif);letter-spacing:0;margin:7px 0 8px;overflow-wrap:anywhere;color:var(--post-ink)}
.post-letter-body{display:block;margin-top:19px;font:11px/1.95 var(--sans);color:var(--post-muted);overflow-wrap:anywhere}
.post-letter-body p+p{margin-top:8px}
.post-letter-bottom{display:flex;flex-direction:column;gap:12px;margin-top:22px;padding-top:15px;border-top:1px dashed var(--post-line);padding-right:34px;min-height:50px}
.post-date{font:8px/1.7 var(--sans);color:var(--post-muted);font-variant-numeric:tabular-nums}
.post-destination{display:flex;gap:8px;align-items:center;font:10px/1.6 var(--sans);color:var(--post-accent)}
.post-destination svg{width:14px;height:14px;fill:none;stroke:currentColor}
.post-wax{position:absolute;right:20px;bottom:25px;display:grid;place-items:center;width:37px;height:37px;border-radius:47% 50% 43% 47%;background:linear-gradient(145deg,#ca869b,#9e526f);border:2px solid #bc748c;box-shadow:inset 0 0 0 2px #e9abba80,inset 0 1px 4px #713d5e80,0 3px 5px #65405a30;color:#f8d3df;rotate:12deg;transition:transform .3s}
.post-wax>svg{width:25px;height:25px;stroke:currentColor;fill:none;stroke-width:1.2}
.post-letter.is-read .post-letter-state{opacity:.65}
.post-letter.is-read .post-wax{background:linear-gradient(145deg,#c09bab,#947587);border-color:#b391a3}
.post-dispatch{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px;background:var(--post-paper);border-radius:inherit;opacity:0;pointer-events:none;transition:opacity .14s;color:var(--post-accent)}
.post-dispatch svg{height:54px;width:70px;fill:none;stroke:currentColor;stroke-width:1}
.post-dispatch>span{font:11px/1.7 var(--sans)}
.post-letter.is-dispatching{animation:post-send .22s both;pointer-events:none}
.post-letter.is-dispatching .post-dispatch{opacity:1}
.post-empty{grid-column:1/-1;text-align:center;padding:32px 14px 40px;color:var(--post-muted)}
.post-empty>svg{width:75px;height:60px;fill:none;stroke:var(--post-accent);stroke-width:1;margin:0 auto 15px}
.post-office .post-empty h3{font:400 30px/1.5 'Burrow Mail',var(--serif);color:var(--post-ink);margin-bottom:10px}
.post-empty p{font:11px/1.9 var(--sans)}
.post-office-footer{display:flex;gap:12px;align-items:center;justify-content:center;padding:19px 28px;background:var(--post-surface);border-top:1px solid var(--post-line);color:var(--post-muted);font:9px/1.9 var(--sans)}
.post-office-footer>svg{height:22px;width:30px;fill:none;stroke:currentColor;stroke-width:1;flex-shrink:0}
.post-office-footer>i{font:17px/1 var(--serif);font-style:normal;color:var(--post-accent);margin-left:6px}
.post-office button:focus-visible,.post-letter:focus-visible{outline:2px solid var(--post-accent);outline-offset:4px}
@media(hover:hover){
  .post-letter:hover{transform:translateY(-5px) rotate(-.4deg);border-color:var(--post-accent);box-shadow:0 5px 0 -2px #f6e7e0,0 6px 0 -2px var(--post-line),0 16px 30px #74445116}
  .post-letter:hover .post-flap{transform:scaleY(.25);opacity:.18}
  .post-letter:hover .post-wax{transform:rotate(-16deg) scale(1.06)}
}
html[data-theme=night] #modal.post-office-dialog{background:#2b2334;border-color:#8c657f;color:#ead7e5}
html[data-theme=night] .post-office{--post-paper:#372b3d;--post-ink:#f0dce7;--post-muted:#c2a6b8;--post-line:#705368;--post-accent:#e2a6c5;--post-surface:#443146}
html[data-theme=night] .post-office-header{background:radial-gradient(ellipse at 50% 5%,#63435d70,transparent 75%),linear-gradient(120deg,#34283c,#3d2c40 60%,#30283f)}
html[data-theme=night] .post-office-emblem{background:#33263d;box-shadow:0 0 0 5px #ead4e40c;border-color:#b3899d50;color:#dbaccb}
html[data-theme=night] .post-office-dialog>.dialog-close{background:#372b3de0;color:#e6b5d1;border-color:#9e708d60}
html[data-theme=night] .post-filters button.active{background:#60405b;color:#f4d9eb;border-color:#976c88}
html[data-theme=night] .post-filters button>span{background:#f4d9eb16}
html[data-theme=night] .post-tone-1{--post-paper:#332c43;--post-line:#685878;--post-accent:#c9b1e6;--post-surface:#433752}
html[data-theme=night] .post-tone-2{--post-paper:#3d3037;--post-line:#80666b;--post-accent:#e2b9aa;--post-surface:#503d44}
html[data-theme=night] .post-letter{box-shadow:0 5px 0 -2px #251e30,0 6px 0 -2px var(--post-line),0 10px 23px #170e281c}
html[data-theme=night] .post-airmail{background:repeating-linear-gradient(130deg,#aa718a 0 13px,#372c42 13px 23px,#8975a3 23px 36px,#372c42 36px 46px)}
@keyframes post-arrive{from{opacity:0;transform:translateY(12px) rotate(-1deg)}to{opacity:1;transform:translateY(0) rotate(0)}}
@keyframes post-send{to{opacity:.65;transform:translateY(-5px) scale(.98)}}
@keyframes post-glimmer{50%{opacity:.4;transform:scale(.85) rotate(15deg)}}
@media(max-width:640px){
  #modal.post-office-dialog{width:calc(100vw - 22px);max-height:91dvh;border-radius:21px 21px 12px 12px}
  .post-office-dialog>.dialog-close{top:23px;right:14px;width:31px;height:31px}
  .post-office-header{padding:29px 30px 24px}
  .post-office-header:before,.post-office-header:after{width:14%;top:37px;bottom:23px}
  .post-office-header:before{left:14px}.post-office-header:after{right:14px}
  .post-office-emblem{width:48px;height:48px;margin-bottom:16px}
  .post-office-emblem img{width:40px;height:40px}
  .post-office-eyebrow{font-size:6px;letter-spacing:.12em}
  .post-office .post-office-header h2{font-size:37px;line-height:1.55;margin:9px 0}
  .post-office-caption{font-size:10px;max-width:240px;line-height:1.9}
  .post-office-postmark{display:none}
  .post-office-spark.spark-left{left:40px;top:66px;font-size:22px}
  .post-office-spark.spark-right{right:42px;top:96px;font-size:10px}
  .post-toolbar{padding:20px 15px 0;gap:6px;align-items:flex-start}
  .post-filters{gap:1px}.post-filters button{padding:8px 9px;font-size:10px;gap:6px}
  .post-filters button>span{height:18px;min-width:18px;font-size:8px}
  .post-read-all{font-size:9px;gap:4px;padding:10px 0}
  .post-read-all>span{display:none}
  .post-connection{margin:6px 22px 4px;font-size:8px;min-height:18px}
  .post-letter-grid{grid-template-columns:1fr;padding:9px 21px 30px;gap:23px}
  .post-letter{padding:20px 20px 26px}
  .post-office .post-recipient h3{font-size:28px;line-height:1.5;margin:7px 0}
  .post-recipient>small{font-size:7px}
  .post-address{gap:15px}.post-stamp{flex-basis:60px;width:60px;min-height:80px}
  .post-stamp img{width:46px;height:53px}
  .post-letter-body{font-size:11px;line-height:1.95;margin-top:18px}
  .post-office-footer{padding:18px 22px;font-size:8px;gap:10px;justify-content:flex-start}
  .post-office-footer>i{display:none}
}
@media(min-width:641px){.portal-doors>.door-requests:last-child{grid-column:2}}
.catalog-tag-heading{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:8px}.catalog-tag-heading>.tag-label{padding:0}.catalog-selected-tags{display:flex;gap:7px;flex-wrap:wrap;align-items:center;min-width:0}.catalog-selected-tags>button:not(.catalog-tags-reset){display:inline-flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border:1px solid var(--wine);border-radius:20px;background:var(--wine);color:var(--paper-light);font:11px/1.7 var(--sans);max-width:100%;overflow-wrap:anywhere}.catalog-selected-tags i{font:17px/1 var(--sans);display:grid;place-items:center;border-radius:50%;background:#ffffff20;width:20px;height:20px;flex-shrink:0}.catalog-selected-tags .catalog-tags-reset{font:10px/1.7 var(--sans);color:var(--muted);text-decoration:underline;padding:6px}.catalog-tag-help{font:10px/1.8 var(--sans);color:var(--muted);margin:0 0 14px}.catalog-selected-tags button:focus-visible{outline:2px solid var(--wine);outline-offset:3px}
/* Xác nhận độ tuổi cho Char / OW có khóa. */
.age-check-dialog{width:560px;border-radius:19px;background:var(--paper-light);border-color:var(--line)}
.age-gate{padding:35px clamp(23px,5vw,36px) 30px;background:radial-gradient(ellipse at 100% 0,color-mix(in srgb,var(--wine-light) 70%,transparent),transparent 65%);animation:age-gate-arrive .22s ease-out both}
.age-gate-heading{display:flex;align-items:center;gap:18px;padding-right:10px}
.age-gate-heading>div{min-width:0}.age-gate-heading .eyebrow{font-size:7px;letter-spacing:.13em;line-height:1.8}
.age-gate-badge{display:flex;align-items:center;justify-content:center;gap:1px;flex:0 0 67px;height:67px;border:4px double var(--wine);border-radius:50%;color:var(--wine);background:var(--wine-light);font:28px/1 var(--serif);box-shadow:0 0 0 5px color-mix(in srgb,var(--wine-light) 45%,transparent)}
.age-gate-badge>span{font-size:17px;align-self:center;margin-top:-13px}
.age-gate h2{font:clamp(28px,4vw,36px)/1.2 var(--serif);color:var(--wine);margin:7px 0 0}
.age-gate-description{font:12px/1.9 var(--sans);color:var(--muted);margin:24px 0 9px}
.age-gate-name{font:10px/1.9 var(--sans);color:var(--muted);overflow-wrap:anywhere;margin-bottom:20px}.age-gate-name>span{padding-inline:5px}.age-gate-name>strong{color:var(--ink);font-weight:500}
.age-gate-warning{padding:16px 18px;border:1px solid var(--line);border-left:3px solid var(--wine);border-radius:5px 13px 13px 5px;background:var(--wine-light);margin:19px 0}
.age-gate h3{font:600 11px/1.8 var(--sans);color:var(--wine);margin-bottom:8px}
.age-gate-warning p,.age-gate-disclaimer p{font:12px/1.95 var(--sans);color:var(--ink);overflow-wrap:anywhere;margin-bottom:10px}.age-gate-warning p:last-child,.age-gate-disclaimer p:last-child{margin-bottom:0}
.age-gate-disclaimer{padding:18px 0;border-top:1px dashed var(--line);border-bottom:1px dashed var(--line)}
.age-gate-consent{font:10px/1.85 var(--sans);color:var(--muted);margin:16px 0 20px}
.age-gate-actions{display:grid;grid-template-columns:1fr 1.6fr;gap:11px}.age-gate-actions>button{width:100%;padding:12px 14px;border-radius:9px;font-size:11px;min-height:45px}
.age-profile-paused>.button{margin:0 16px 18px 0}.age-profile-paused>.underlink{display:inline-block}
@keyframes age-gate-arrive{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:480px){.age-gate{padding-top:42px}.age-gate-heading{gap:13px;padding-right:0}.age-gate-badge{flex-basis:53px;height:53px;font-size:24px}.age-gate h2{font-size:28px}.age-gate-actions{grid-template-columns:1fr}.age-gate-warning{padding:13px 14px}.age-profile-paused{padding:45px 24px}}
@media(prefers-reduced-motion:reduce){.age-gate{animation:none}}
@media(prefers-reduced-motion:reduce){
  .post-letter,.post-letter.is-dispatching,.post-office-spark{animation:none}
  .post-letter,.post-flap,.post-wax,.post-filters button,.post-dispatch{transition:none}
}
`;
 document.head.append(style);
}
function studioLinkMarkup(){return `<a class="studio-link" href="/studio/" aria-label="Xưởng của Thỏ" title="Xưởng của Thỏ"><svg class="studio-key" viewBox="0 0 28 36" aria-hidden="true"><path d="M13 15c-6-3-8-8-4-10 2-1 4 0 4 2 0-2 3-3 5-2 4 2 1 7-5 10ZM13 15v14l4 3m-4-8h5v4h-5M8 3 6 1M18 3l2-2M5 11H2m21 0h3"/><path d="m20 18 1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5Z"/></svg><span class="studio-label">Xưởng của Thỏ</span><span class="studio-arrow" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 12 12 4M4 4h8v8"/></svg></span><i class="studio-glint" aria-hidden="true"></i></a>`}
let accountModulePromise=null;
function loadAccountModule(){
 if(!$('#social-style')){const css=document.createElement('link');css.id='social-style';css.rel='stylesheet';css.href='/assets/social.css?v=20261020-comments2';document.head.append(css)}
 if(typeof getAccountConnection==='function')return Promise.resolve();
 if(accountModulePromise)return accountModulePromise;
 accountModulePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/assets/account.js?v=20261020-comments2';script.onload=resolve;script.onerror=()=>{accountModulePromise=null;script.remove();reject(new Error('Chưa tải được phần tài khoản. Bạn thử lại nhé.'))};document.head.append(script)});return accountModulePromise;
}
async function needGoogleAccount(reason,after){await loadAccountModule();return requireGoogleAccount(reason,after)}
function reportActivity(type,info){loadAccountModule().then(()=>emitOwnerActivity(type,info)).catch(()=>{})}
function header(){
 installHeaderStyle();
 $('#header').innerHTML=`<div class="brand-lockup"><a class="rabbit-mark brand-logo" href="${E(C.safeUrl(settings().facebook)||'/')}" target="_blank" rel="noopener noreferrer" aria-label="Facebook của Ổ của Thỏ">${img(settings().logoImageSource)?`<img src="${E(img(settings().logoImageSource))}" alt="Logo Ổ của Thỏ" width="48" height="48">`:rabbit}</a><a class="wordmark" href="/" aria-label="Ổ của Thỏ, về trang chủ"><span>Ổ của Thỏ<small>CHARACTER · OPEN WORLD</small></span></a></div><nav class="desktop-nav" aria-label="Điều hướng chính"><a href="/">Trang chủ</a><a href="/characters/">Nhân vật</a><a href="/worlds/">Thế giới mở</a><a href="/favorites/">Đã đánh dấu</a><a href="/share/">Lệnh & tips</a><a href="/requests/">Gửi request</a></nav><div class="header-actions"><div class="theme-switch" aria-label="Chế độ nền"><button data-theme-choice="day" aria-label="Ban ngày">${UI_ICONS.sun}</button><button data-theme-choice="night" aria-label="Ban đêm">${UI_ICONS.moon}</button></div><button class="icon-btn header-notice" data-action="notice" aria-label="Mở thông báo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 9c-6-1-8-6-5-6 3 0 5 6 5 6Zm0 0c6-1 8-6 5-6-3 0-5 6-5 6Z"/><g class="bell-body"><path d="M10 16c0-4 2-6 6-6s6 2 6 6c0 5 2 6 3 7H7c1-1 3-2 3-7ZM13 26c1 2 5 2 6 0M12 20h8"/></g><path d="m27 8 1-2 1 2-1 2Z"/></svg><span class="notice-count" aria-hidden="true" hidden></span><span class="burrow-control-tip" aria-hidden="true">Thông báo</span></button><div id="header-account-slot" class="header-account-slot"><button type="button" class="studio-link account-entry" data-account-open><span class="account-entry-spark" aria-hidden="true">✧</span><span>Đăng ký / Đăng nhập</span></button></div><button class="menu-toggle icon-btn" data-action="menu" aria-label="Mở mục lục" aria-controls="pocket-menu" aria-expanded="false">☰</button></div><div class="pocket-menu" id="pocket-menu" hidden><a href="/">Trang chủ</a><a href="/characters/">Kho nhân vật</a><a href="/worlds/">Thế giới mở</a><a href="/favorites/">Đã đánh dấu</a><a href="/share/">Lệnh & tips</a><a href="/requests/">Gửi request</a><a href="/feedback/">Gửi lời cho chiếc ổ</a><button data-action="games">Một chút trò vui ✦</button><button data-action="auto-theme">Nền theo thiết bị</button><div data-account-menu-slot><button type="button" data-account-open>Đăng ký / Đăng nhập</button></div></div>`;
 $('#footer').innerHTML=`<div class="quiet-footer"><a class="footer-signature" href="/">Ổ của Thỏ</a><nav aria-label="Liên kết cuối trang"><a href="/favorites/">Đã đánh dấu</a><a href="/feedback/">Gửi lời</a><a href="${E(C.safeUrl(settings().facebook))}" target="_blank" rel="noopener noreferrer">Facebook ↗</a></nav><small>© 2026</small></div>`;
 const top=$('#back-to-top');
 if(top&&!top.classList.contains('burrow-return')){
  top.classList.add('burrow-return');top.setAttribute('title','Lên đầu trang');
  top.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 6-6 6 6M12 6v12"/></svg>`;
 }
 $('#header')._catalogSettings=JSON.stringify(settings());applyTheme();highlightNav();refreshNotices(false);loadAccountModule().then(()=>getAccountConnection()).then(()=>paintAccount()).catch(()=>{});
}
function setPocketMenu(open){
 const menu=$('#pocket-menu');
 if(!menu)return;
 menu.hidden=!open;
 $('#header [data-action="menu"]')?.setAttribute('aria-expanded',String(open));
}
document.addEventListener('keydown',e=>{
 const menu=$('#pocket-menu');
 if(e.key==='Escape'&&menu&&!menu.hidden){
  e.preventDefault();setPocketMenu(false);
  $('#header [data-action="menu"]')?.focus();
 }
});
function highlightNav(){
 const current=page==='profile'?ROUTES[profileRoute.kind]:ROUTES[page];
 document.querySelectorAll('.desktop-nav a,.pocket-menu a').forEach(a=>{
  const active=!!current&&new URL(a.href,location.href).pathname===current;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current',page==='profile'?'location':'page');
  else a.removeAttribute('aria-current');
 });
}
const ROUTES={home:'/',characters:'/characters/',worlds:'/worlds/',gallery:'/gallery/',shareHub:'/share/',letters:'/feedback/',requests:'/requests/',favorites:'/favorites/',studio:'/studio/'};
function profileSlugText(value){
 let text=C.fold(value).trim(),previous;
 const badge=/(?:\s*[\[(]\s*(?:(?:char(?:acter)?|ow|world|open[\s-]*world)[\s-]+)?(?:new|coming[\s-]*soon|remake|dang[\s-]*fix|da[\s-]*fix|chua[\s-]*co[\s-]*link)\s*[\])]|\s*[-–—|·:]\s*(?:(?:char(?:acter)?|ow|world|open[\s-]*world)[\s-]+)?(?:new|coming[\s-]*soon|remake|dang[\s-]*fix|da[\s-]*fix|chua[\s-]*co[\s-]*link)|\s+(?:char(?:acter)?|ow|world|open[\s-]*world)[\s-]+(?:new|coming[\s-]*soon|remake|dang[\s-]*fix|da[\s-]*fix|chua[\s-]*co[\s-]*link))\s*$/i;
 do{previous=text;text=text.replace(badge,'').trim()}while(text!==previous);
 return text.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function entitySlug(r){return profileSlugText(r.profileSlug||r.systemName||r.baseName||r.name||r.id)||r.id}
function findProfileRecord(k,key){
 const records=Object.values(data[k]||{}),clean=profileSlugText(key);
 return data[k]?.[key]||records.find(r=>entitySlug(r)===key)||records.find(r=>C.fold(r.systemName||r.name||r.id).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')===key)||records.find(r=>entitySlug(r)===clean);
}
function entityHref(k,r){return '/'+(k==='worlds'?'world':'char')+'/'+encodeURIComponent(entitySlug(r))+'/'}
let studioEntryTimer=0;
let navigationToken=0,studioModulePromise=null;
function internalRoute(href){
 try{
  const url=new URL(href,location.href);if(url.origin!==location.origin)return null;
  const path=url.pathname.replace(/\/index\.html$/,'/').replace(/\/+$/,'')||'/';
  return Object.values(ROUTES).some(p=>(p.replace(/\/+$/,'')||'/')===path)||/^\/(char|world)\/[^/]+$/.test(path)?url:null;
 }catch{return null}
}
function loadStudioModule(){
 if(typeof studio==='function')return Promise.resolve();
 if(studioModulePromise)return studioModulePromise;
 studioModulePromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/assets/studio.js?v=20261027-usagi2';
  script.onload=()=>{if(typeof studio==='function')resolve();else{studioModulePromise=null;script.remove();reject(Error('Chưa mở được xưởng. Bạn bấm lại nhé.'))}};
  script.onerror=()=>{studioModulePromise=null;script.remove();reject(Error('Chưa tải được xưởng. Kiểm tra mạng rồi bấm lại nhé.'))};
  document.head.append(script);
 });return studioModulePromise;
}
function visitRoute(url,fromHistory=false){
 const token=++navigationToken,main=$('#main');
 const apply=()=>{
  if(token!==navigationToken)return false;
  main.removeAttribute('aria-busy');
  if($('#modal').open)closeDialog();
  if(window.BURROW_PREVIEW&&!fromHistory){const hash='!'+url.pathname+url.search+url.hash;if(location.hash.slice(1)!==hash){location.hash=hash;return true}}
  else if(!fromHistory&&url.href!==location.href)history.pushState(null,'',url.pathname+url.search+url.hash);
  navigate({scroll:!fromHistory});return true;
 };
 const studioPath=url.pathname.replace(/\/index\.html$/,'/').replace(/\/+$/,'')==='/studio';
 if(studioPath&&typeof studio!=='function'){
  main.setAttribute('aria-busy','true');
  return loadStudioModule().then(apply).catch(err=>{if(token===navigationToken){main.removeAttribute('aria-busy');toast(err.message)}return false});
 }
 return Promise.resolve(apply());
}
function go(href){const url=internalRoute(href);if(url)return visitRoute(url);location.href=href;return Promise.resolve(false)}
let imageBankModulePromise=null;
function loadImageBankModule(){
 if(window.BurrowImages)return Promise.resolve(window.BurrowImages);
 if(!imageBankModulePromise)imageBankModulePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/assets/image-bank.js?v=20261028-complete1';script.onload=()=>window.BurrowImages?resolve(window.BurrowImages):reject(Error('image-module'));script.onerror=()=>{script.remove();imageBankModulePromise=null;reject(Error('image-module'))};document.head.append(script)});
 return imageBankModulePromise;
}
function preparedImageAttrs(k,r,variant,fallback){
 const source=variant==='profile'?r.profileImageSource||r.imageSource||r.gallerySources?.[0]||'':C.imageSource(r),m=r.imageBank;
 if(!['characters','worlds'].includes(k)||!m||m.source!==source||!/^[A-Za-z0-9_-]{1,64}$/.test(m.revision||''))return `src="${E(fallback)}"`;
 const placeholder=typeof m.placeholder==='string'&&m.placeholder.length<=3000&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(m.placeholder)?m.placeholder:'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
 return `src="${E(placeholder)}" class="workshop-image-pending" data-image-bank="${E(k+':'+r.id+':'+variant+':'+m.revision)}" data-image-source="${E(source)}" data-image-fallback="${E(fallback)}"`;
}
function syncOptimizedImages(){if(!document.querySelector('img[data-image-bank]'))return;loadImageBankModule().then(api=>api.sync()).catch(()=>{document.querySelectorAll('img[data-image-bank]').forEach(el=>{el.src=el.dataset.imageFallback||'';el.classList.remove('workshop-image-pending')})})}
function cardArtwork(r){
 const url=artwork(r),id=C.driveId(C.imageSource(r));
 if(!id||!url.endsWith('/image/'+encodeURIComponent(id)))return url;
 const revision=Number(r.updatedAt)||0;return url+'?w='+(matchMedia('(max-width: 640px)').matches?640:960)+(mobileProfileMode?'&mobile=1':'')+(revision?'&v='+Math.floor(revision):'');
}
function card(r,k='characters',i=0){
 // Thứ tự gốc của kho: trên cùng mới nhất, dưới cùng cũ nhất.
 // Đếm giảm dần từ tổng số hồ sơ về 01; lọc và A–Z vẫn giữ số gốc.
 const ordered=live(k);
 const position=ordered.findIndex(x=>x.id===r.id),serial=position<0?i+1:ordered.length-position;
 const url=cardArtwork(r),firstRow=i<(matchMedia('(max-width: 640px)').matches?2:3),isFav=favorites.includes(k+':'+r.id),accent=/^#[0-9a-f]{6}$/i.test(r.accentColor||'')?r.accentColor:'#9b789f';
 return `<article class="archive-card ${k==='worlds'?'world-card':''}" ${mobileProfileMode?`data-card-key="${E(k+':'+r.id)}"`: ''} style="--accent:${accent}"><div class="card-picture"><a class="picture-button" href="${E(entityHref(k,r))}" aria-label="Mở ${E(r.name||r.title)}">${url?`<img ${preparedImageAttrs(k,r,'card',url)} alt="${E(r.name||r.title)}" loading="${firstRow?'eager':'lazy'}" fetchpriority="${i===0?'high':'auto'}" decoding="async" width="700" height="1000">`:`<span class="art-placeholder">${E(r.mark||'✧')}</span>`}<span class="picture-tint"></span><span class="card-corner corner-top"></span><span class="card-corner corner-bottom"></span><span class="card-file">${k==='worlds'?'WORLD':'CHARACTER'} ${num(serial)}</span>${r.displayStatus?`<span class="status-ribbon"><i></i>${E(r.displayStatus)}</span>`:''}<span class="card-copy"><small>${E(r.world||r.subtitle||'')}</small><span class="card-name">${E(r.name||r.title)}</span><span class="tags">${smallTags(r)}</span><span class="card-open">${k==='worlds'?'Khám phá thế giới':'Mở hồ sơ'} ${UI_ICONS.arrow}</span></span></a><button class="bookmark ${isFav?'saved':''}" data-favorite="${E(r.id)}" data-kind="${k}" aria-pressed="${isFav}" aria-label="Đánh dấu ${E(r.name||r.title)}">${isFav?'♥':'♡'}</button><span class="card-sheen"></span></div>${cardCommunityMarkup(k,r)}</article>`;
}
function home(){
 const keptFilm=$('burrow-home-film');
 const film=keptFilm?'<span data-home-film-mount></span>':`<burrow-home-film class="portal-film"><span class="portal-film-mat"><video muted loop playsinline preload="none" poster="/assets/home/hello-poster.webp" data-film-src="/assets/home/hello-loop.mp4" width="540" height="314" aria-hidden="true"></video></span><button type="button" class="portal-film-toggle" aria-label="Phát hình động trang chủ">${UI_ICONS.play}</button><span class="portal-film-spark" aria-hidden="true">✧</span></burrow-home-film>`;
 const doors=[['characters','Kho nhân vật',num(live('characters').length)+' HỒ SƠ','/characters/'],['worlds','Thế giới mở',num(live('worlds').length)+' THẾ GIỚI','/worlds/'],['gallery','Nhà của Usagi','GÓC KHOE BÉ CỦA THỎ','/gallery/'],['share','Lệnh & tips','GÓC BÀN VIẾT','/share/'],['games','Trò vui','MỘT CHÚT TÌNH CỜ',''],['letters','Gửi lời','HỘP THƯ CỦA THỎ','/feedback/'],['requests','Gửi request','HẸN MỘT CÂU CHUYỆN','/requests/']];
 $('#main').innerHTML=`<section class="portal-home wrap"><div class="portal-title"><div class="portal-crown">${flourish}</div><h1>Ổ của <em>Thỏ</em></h1>${settings().homeSubtitle?`<p>${E(settings().homeSubtitle)}</p>`:''}${film}<div class="portal-title-line"><span></span><i>✧</i><span></span></div></div><nav class="portal-doors" aria-label="Các góc trong ổ">${doors.map(([kind,title,meta,href],i)=>`<${href?'a':'button'} class="portal-door door-${kind}" ${href?`href="${href}"`:'data-action="games"'}><span class="door-edge"></span><span class="door-number">${num(i+1)}</span><span class="door-rune door-jewel">${portalJewel(kind)}</span><span class="door-heading">${title}</span><span class="door-meta">${meta}</span><span class="door-arrow">${UI_ICONS.arrow}</span><span class="door-bottom-flourish">${flourish}</span></${href?'a':'button'}>`).join('')}</nav></section><section class="wrap ranking-section" aria-labelledby="ranking-title"><div class="ranking-heading"><span class="rank-crown">${portalEmblem('crown')}</span><p class="eyebrow">NHỮNG CÁI TÊN ĐƯỢC YÊU MẾN</p><h2 id="ranking-title">Bảng <em>xếp hạng</em></h2><span class="live-status" id="ranking-status" role="status"><i></i>Đang kết nối</span></div><div class="ranking-columns">${['characters','worlds'].map(k=>`<section class="ranking-panel"><header><span>${k==='characters'?'01':'02'}</span><h3>${k==='characters'?'Nhân vật':'Thế giới mở'}</h3><small>TOP 5</small></header><div data-rank="${k}" class="ranking-list"><p class="hint">Đang tải bảng xếp hạng…</p></div></section>`).join('')}</div><p class="ranking-rule">Điểm = tim + lượt chơi × 3 <span>✧</span> Cập nhật trực tiếp</p></section>`;
 if(keptFilm)$('[data-home-film-mount]').replaceWith(keptFilm);
 if(!customElements.get('burrow-home-film')&&!$('#home-film-module')){
  const script=document.createElement('script');script.id='home-film-module';script.src='/assets/home-film.js?v=20261028-complete1';script.onerror=()=>script.remove();document.head.append(script);
 }
}
function refreshHome(){
 if(!$('.portal-home')){home();return}
 for(const [kind,label]of [['characters','HỒ SƠ'],['worlds','THẾ GIỚI']]){const el=$('.door-'+kind+' .door-meta'),text=num(live(kind).length)+' '+label;if(el&&el.textContent!==text)el.textContent=text}
 const title=$('.portal-title'),text=String(settings().homeSubtitle||'');let subtitle=title.querySelector('p');
 if(text){if(!subtitle){subtitle=document.createElement('p');title.insertBefore(subtitle,title.querySelector('burrow-home-film,.portal-title-line'))}if(subtitle.textContent!==text)subtitle.textContent=text}else subtitle?.remove();
 syncCommunity();
}
function catalog(k){
 const isWorld=k==='worlds',all=live(k),title=isWorld?'Thế giới <em>mở</em>':'Kho <em>nhân vật</em>';
 const allTags=[...new Set(all.flatMap(r=>C.tags(r.tags)))].sort((a,b)=>a.localeCompare(b,'vi'));
 const current=mobileProfileMode&&$('#catalog-results')?.dataset.kind===k?$('#catalog-results'):null;
 if(current){const stamp=JSON.stringify(allTags);if(current._tagStamp!==stamp){$('.filter-tags').innerHTML='<button data-tag="">Tất cả</button>'+allTags.map(t=>`<button data-tag="${E(t)}">${E(t)}</button>`).join('');current._tagStamp=stamp}paintCatalogTags();catalogResults(k);return}
 $('#main').innerHTML=`<section class="wrap catalog-page"><div class="page-heading"><p class="eyebrow">${isWorld?'OPEN WORLD / KHO THẾ GIỚI':'CHARACTER ARCHIVE / KHO NHÂN VẬT'}</p><h1>${title}</h1></div><div class="catalog-tools"><label class="search-box"><span>⌕</span><input id="catalog-search" type="search" placeholder="Tìm tên, thế giới hoặc tag..." value="${E(query)}" aria-label="Tìm hồ sơ"><kbd>⌕</kbd></label><select id="catalog-sort" aria-label="Sắp xếp"><option value="new">Thứ tự của Thỏ</option><option value="az">Theo tên A–Z</option></select><button class="outline-button ${onlyFav?'selected':''}" data-action="favorite-filter" aria-pressed="${onlyFav}">♡ Đã đánh dấu</button></div><div class="tag-drawer always-visible"><div class="catalog-tag-heading"><p class="tag-label">Lọc theo tag</p><div class="catalog-selected-tags" id="catalog-selected-tags" aria-label="Các tag đang lọc"></div></div><p class="catalog-tag-help">Có thể chọn nhiều tag · hiển thị hồ sơ có đủ các tag đã chọn.</p><div class="filter-tags"><button data-tag="" aria-pressed="${!selectedTags.length}" class="${!selectedTags.length?'selected':''}">Tất cả</button>${allTags.map(t=>`<button data-tag="${E(t)}" aria-pressed="${selectedTags.includes(t)}" class="${selectedTags.includes(t)?'selected':''}">${E(t)}</button>`).join('')}</div></div><div class="results-line"><span id="results-count"></span></div><div class="card-grid ${isWorld?'world-catalog-grid':'character-catalog-grid'}" id="catalog-results"></div></section>`;
 $('#catalog-results').dataset.kind=k;$('#catalog-results')._tagStamp=JSON.stringify(allTags);
 $('#catalog-sort').value=sort;paintCatalogTags();catalogResults(k);
 $('#catalog-search').addEventListener('input',e=>{query=e.target.value;catalogResults(k)});
 $('#catalog-sort').addEventListener('change',e=>{sort=e.target.value;catalogResults(k)});
}
function paintCatalogTags(){
 const host=$('#catalog-selected-tags');if(!host)return;
 host.innerHTML=selectedTags.map(t=>`<button type="button" data-filter-tag-remove="${E(t)}" aria-label="Bỏ lọc tag ${E(t)}"><span>${E(t)}</span><i aria-hidden="true">×</i></button>`).join('')+(selectedTags.length?'<button type="button" class="catalog-tags-reset" data-tag="">Bỏ hết</button>':'');
 document.querySelectorAll('.filter-tags [data-tag]').forEach(b=>{const on=b.dataset.tag?selectedTags.includes(b.dataset.tag):!selectedTags.length;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
}
let requestModulePromise=null;
function loadRequestModule(){
 if(typeof renderRequestsPage==='function')return Promise.resolve();
 if(!$('#request-page-style')){const css=document.createElement('link');css.id='request-page-style';css.rel='stylesheet';css.href='/assets/requests.css?v=20261020-mail2';document.head.append(css)}
 if(!requestModulePromise)requestModulePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/assets/requests.js?v=20261020-page1';script.onload=resolve;script.onerror=()=>{script.remove();requestModulePromise=null;reject(new Error('Chưa mở được hộp request. Tải lại trang để thử nhé.'))};document.head.append(script)});
 return requestModulePromise;
}
function requestPage(){
 if(typeof requestSending!=='undefined'&&requestSending&&$('#request-form'))return;
 $('#main').innerHTML='<section class="wrap catalog-page"><div class="loading-page"><p class="eyebrow">MỘT CHỖ CHO Ý TƯỞNG CỦA BẠN</p><h2>Đang mở hộp request…</h2><p role="status" id="request-load-status"></p></div></section>';
 Promise.all([loadAccountModule(),loadRequestModule()]).then(()=>{if(page==='requests')renderRequestsPage()}).catch(err=>{const status=$('#request-load-status');if(status)status.textContent=err.message});
}
let limit=12;
const catalogSignatures=new WeakMap();
function updateMobileCards(host,list,k){
 const previous=new Map(Array.from(host.querySelectorAll('[data-card-key]'),el=>[el.dataset.cardKey,el])),keep=new Set(),serials=new Map(live(k).map((r,i)=>[r.id,i]));
 let cursor=host.firstElementChild;
 for(const [i,r]of list.slice(0,limit).entries()){
  const raw=data[k]?.[r.id]||r;let signature=catalogSignatures.get(raw);if(!signature){signature=JSON.stringify(C.summary(raw));catalogSignatures.set(raw,signature)}
  const key=k+':'+r.id,serial=serials.get(r.id);let el=previous.get(key);
  if(!el||el._catalogSignature!==signature||el._catalogSerial!==serial){const old=el,template=document.createElement('template');template.innerHTML=card(r,k,i);el=template.content.firstElementChild;el._catalogSignature=signature;el._catalogSerial=serial;if(old?.parentNode===host){host.replaceChild(el,old);if(cursor===old)cursor=el}}
  if(el!==cursor)host.insertBefore(el,cursor);cursor=el.nextElementSibling;keep.add(el);
 }
 for(const el of Array.from(host.children))if(el.matches('.archive-card')&&!keep.has(el)||!el.matches('.archive-card,[data-action="load-more"]'))el.remove();
 let button=host.querySelector('[data-action="load-more"]');
 if(list.length>limit){if(!button){button=document.createElement('button');button.type='button';button.className='button load-more';button.dataset.action='load-more';button.textContent='Mở thêm những trang sau ↓';host.append(button)}button.style.overflowAnchor='none'}else button?.remove();
}
function catalogResults(k){
 if(typeof catalogWaiting==='function'&&catalogWaiting(k)){$('#results-count').textContent='Đang mở kho…';$('#catalog-results').innerHTML='<div class="catalog-first-loading" role="status"><span class="visually-hidden">Đang nhận những hồ sơ mới nhất từ xưởng.</span>'+Array.from({length:6},()=>'<span class="catalog-loading-card" aria-hidden="true"></span>').join('')+'</div>';return}
 let list=live(k).filter(r=>C.search(r,query)&&selectedTags.every(t=>C.tags(r.tags).includes(t))&&(!onlyFav||favorites.includes(k+':'+r.id)));if(sort==='az')list.sort((a,b)=>(a.name||'').localeCompare(b.name||'','vi'));$('#results-count').textContent=`${num(list.length)} ${k==='worlds'?'cánh cửa':'hồ sơ'} được tìm thấy`;
 const host=$('#catalog-results');
 if(mobileProfileMode&&list.length)updateMobileCards(host,list,k);
 else host.innerHTML=list.length?list.slice(0,limit).map((r,i)=>card(r,k,i)).join('')+(list.length>limit?'<button class="button load-more" data-action="load-more">Mở thêm những trang sau ↓</button>':''):`<div class="empty-state"><span>⌕</span><h3>Trang này còn để ngỏ.</h3><p>Thử một từ khóa khác hoặc bỏ bớt bộ lọc nhé.</p><button class="outline-button" data-action="clear-filters">Xem tất cả hồ sơ</button></div>`;
 enhanceMotion();syncCommunity();
}
function extendCatalog(k,button){
 const anchor=mobileProfileMode?$('#catalog-results .archive-card:last-of-type'):null,top=anchor?.getBoundingClientRect().top;
 if(anchor)button.blur();limit+=12;catalogResults(k);
 if(anchor?.isConnected){const delta=anchor.getBoundingClientRect().top-top;if(Math.abs(delta)>.5)window.scrollBy({top:delta,behavior:'instant'})}
}
async function loadFull(k,id){
 const r=data[k]?.[id];if(!r)throw new Error('Hồ sơ này không còn trong kho.');
 const key=k+':'+id,mobile=mobileProfileMode,version=(r._remote?'remote:':'local:')+(r.updatedAt||0);
 if(r._full)return r;if(fullCache.has(key)&&(!mobile||mobileFullVersions.get(key)===version))return {...r,...fullCache.get(key)};
 let work=mobile?mobileFullRequests.get(key):null;
 if(!work||work.version!==version){
  work={version};if(mobile)mobileFullRequests.set(key,work);
  work.promise=(async()=>{
   let detail={},cache,cacheKey,hit=false;
   if(mobile&&['characters','worlds'].includes(k)&&window.caches){try{
    cache=await window.caches.open('burrow-profile-details-v1');cacheKey='/__burrow-profile/'+encodeURIComponent(B.firebase.databaseURL+'|'+B.namespace)+'/'+k+'/'+encodeURIComponent(id)+'?v='+encodeURIComponent(version);
    const response=await cache.match(cacheKey);if(response){const value=await response.json();if(value.version===version&&Date.now()-value.savedAt<86400000&&value.detail&&typeof value.detail==='object'&&!Array.isArray(value.detail)){detail=value.detail;hit=true}}
   }catch{}}
   if(!hit){
    if(window.BURROW_DETAILS?.[id])detail=window.BURROW_DETAILS[id];
    else if((['characters','worlds','shareHub'].includes(k)||(k==='notices'&&r._remote||k==='gallery'&&r._usagiMedia&&r._remote))){
     const endpoint=r._remote?`${B.firebase.databaseURL}/${B.namespace}/details/${k}/${encodeURIComponent(id)}.json`:`/assets/details/${encodeURIComponent(id)}.json`;
     const res=await fetch(endpoint,{signal:AbortSignal.timeout(12000)});
     if(!res.ok)throw new Error('Chưa tải được trang viết. Thử mở lại khi mạng ổn hơn nhé.');
     detail=await res.json()||{};
    }
    if(cache&&cacheKey){const value=JSON.stringify({version,savedAt:Date.now(),detail});if(value.length<600000)(async()=>{try{await cache.put(cacheKey,new Response(value,{headers:{'Content-Type':'application/json'}}));const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-20)))await cache.delete(old)}catch{}})()}
   }
   if(!mobile||mobileFullRequests.get(key)===work){fullCache.set(key,detail);if(mobile)mobileFullVersions.set(key,version)}return detail;
  })();
 }
 try{return {...r,...await work.promise}}finally{if(mobile&&mobileFullRequests.get(key)===work)mobileFullRequests.delete(key)}
}
function openDialog(html,cls=''){lastFocus=document.activeElement;dialogToken++;const d=$('#modal');d.className=cls;d.setAttribute('aria-labelledby','modal-title');d.removeAttribute('aria-describedby');d.innerHTML=`<button class="dialog-close" data-action="close" aria-label="Đóng">×</button>${html}`;if(!d.open)d.showModal();document.body.classList.add('has-dialog');return dialogToken}
function closeDialog(){if(typeof stashNoteDraft==='function'&&$('#public-note-form'))stashNoteDraft();dialogToken++;$('#modal').close();document.body.classList.remove('has-dialog');lastFocus?.focus?.();if(catalogPaintPending)queueCatalogPaint()}
$('#modal').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}});
function profileLinkTarget(href){
 try{const url=new URL(href,location.href);if(url.origin!==location.origin)return null;const match=url.pathname.match(/^\/(char|world)\/([^/]+)\/?$/);if(!match)return null;
  const kind=match[1]==='world'?'worlds':'characters',key=decodeURIComponent(match[2]),record=findProfileRecord(kind,key);
  return record&&!record.removed?{kind,record,href:url.pathname+url.search+url.hash}:null;
 }catch{return null}
}
function openProfile(k,id,href=''){
 const r=data[k]?.[id];if(!r||r.removed)return;
 const enter=()=>{const current=data[k]?.[id];if(!current||current.removed)return;rememberContentAgeEntry(k,current);go(href||entityHref(k,current))};
 confirmContentAge(k,r,enter,true);
}
let profileLoadToken=0;
async function profilePage(){
 const token=++profileLoadToken,k=profileRoute.kind,key=decodeURIComponent(profileRoute.key||'');
 const loading='<div class="loading-page" role="status" aria-live="polite"><p class="eyebrow">HỒ SƠ ĐANG ĐƯỢC TẢI</p><h2>Đợi Thỏ một chút nhé…</h2><p>Thỏ đang chuẩn bị trang hồ sơ cho bạn. Bạn cứ ở đây nhé, tải xong hồ sơ sẽ tự hiện ra.</p></div>';
 $('#main').innerHTML=`<section class="wrap standalone-profile"><div class="profile-breadcrumb"><a href="${ROUTES[k]}">← ${k==='worlds'?'Kho thế giới':'Kho nhân vật'}</a></div><div id="profile-page" class="profile-page-view">${loading}</div></section>`;
 if(mobileProfileMode)$('#profile-page')._catalogRecord=findProfileRecord(k,key)||null;
 await syncPendingContentAge(k,key);if(token!==profileLoadToken||page!=='profile')return;
 const r=findProfileRecord(k,key);
 if(mobileProfileMode)$('#profile-page')._catalogRecord=r||null;
 if(!r||r.removed){$('#profile-page').innerHTML=r?.removed?`<div class="loading-page"><h2>Hồ sơ đã được xóa.</h2><p>Trang viết này không còn trong chiếc ổ.</p><a class="underlink" href="${ROUTES[k]}">Trở về kho ↗</a></div>`:loading;return}
 const show=full=>{if(token!==profileLoadToken||page!=='profile')return false;
  document.title=full.name+' · Ổ của Thỏ';consumeContentAgeEntry(k,full);
  if(!window.BURROW_PREVIEW&&entitySlug(full)!==key)try{history.replaceState(history.state,'',entityHref(k,full)+location.search+location.hash)}catch{}
  if(needsContentAge(k,full)){
   $('#profile-page').innerHTML=`<div class="loading-page age-profile-paused"><p class="eyebrow">NỘI DUNG DÀNH CHO NGƯỜI ĐỦ 18 TUỔI</p><h2>${E(full.name)}</h2><p>Đọc cảnh báo và xác nhận độ tuổi trước khi mở trang viết này nhé.</p><button class="button primary" type="button" id="profile-age-open">Xem cảnh báo & xác nhận 18+</button><a class="underlink" href="${ROUTES[k]}">Trở về kho ↗</a></div>`;
   const ask=()=>confirmContentAge(k,full,()=>{if(page==='profile'&&profileRoute.kind===k&&decodeURIComponent(profileRoute.key||'')===key)profilePage()});
   $('#profile-age-open').onclick=ask;if(!$('#modal').open)ask();return false;
  }
  profileContent(k,full,$('#profile-page'));return true;
 };
 if(mobileProfileMode){
  const version=(r._remote?'remote:':'local:')+(r.updatedAt||0),cached=mobileFullVersions.get(k+':'+r.id)===version?fullCache.get(k+':'+r.id):null;
  if(!show({...r,...cached}))return;
  const host=$('#profile-page');
  if(!r._full&&!cached)setTimeout(()=>{if(token!==profileLoadToken||page!=='profile')return;loadFull(k,r.id).then(full=>{if(token!==profileLoadToken||!host.isConnected)return;host._record=full;for(const tab of ['backstory','opening']){const button=host.querySelector('[data-profile-tab="'+tab+'"]');if(button)button.disabled=!full[tab]}}).catch(()=>{})},180);
  return;
 }
 try{const full=await loadFull(k,r.id);show(full);
 }catch(err){if(token!==profileLoadToken)return;$('#profile-page').innerHTML=`<div class="loading-page"><h2>Trang viết chưa mở được.</h2><p>${E(err.message)}</p><a class="underlink" href="${ROUTES[k]}">Trở về kho ↗</a></div>`}
}
function activeProfileHost(){return $('#modal').open&&$('#modal')._record?$('#modal'):$('#profile-page')||$('#modal')}
function profileContent(k,r,host=$('#modal')){
 const src=img(r.profileImageSource||r.imageSource||r.gallerySources?.[0]||''),isWorld=k==='worlds',saved=favorites.includes(k+':'+r.id);
 host.className=host.id==='modal'?'profile-dialog':'profile-page-view';host.innerHTML=`${host.id==='modal'?'<button class="dialog-close" data-action="close" aria-label="Đóng">×</button>':''}<div class="profile-art">${src?`<img ${preparedImageAttrs(k,r,'profile',src)} alt="${E(r.name)}" loading="eager" fetchpriority="high" width="700" height="1000">`:`<span>${E(r.mark||'✧')}</span>`}<div><small>${isWorld?'OPEN WORLD':'CHARACTER ARCHIVE'}</small><p>${E(r.world||r.subtitle||'MỘT CÂU CHUYỆN TRONG Ổ')}</p></div></div><div class="profile-copy"><p class="eyebrow">MỘT TRANG VIẾT CỦA THỎ ${r.displayStatus?' / '+E(r.displayStatus):''}</p><h2 id="modal-title">${E(r.name)}</h2><div class="tags">${smallTags(r)}</div><blockquote>${E(r.quote||r.hook||'')}</blockquote><nav class="profile-tabs" aria-label="Nội dung hồ sơ"><button class="active" data-profile-tab="intro">Giới thiệu</button><button data-profile-tab="backstory" ${!r.backstory&&!(mobileProfileMode&&r._backstory)?'disabled':''}>Plot</button><button data-profile-tab="opening" ${!r.opening&&!(mobileProfileMode&&r._opening)?'disabled':''}>Opening scene</button><button data-profile-tab="notes">Sổ tay riêng</button></nav><div class="profile-story" id="profile-story"></div><div class="profile-actions" ${host.id!=='modal'?`data-community-id="${publicKey(k,r)}"`:''}><button class="button primary" data-launch="${E(r.id)}" data-kind="${k}" ${!C.safeUrl(r.invocationUrl)?'disabled':''}>${r.accessLock?.enabled?'⌾ ':''}${isWorld?'Khởi hành vào thế giới':'Triệu hồi nhân vật'} <span>↗</span></button>${profileReactionMarkup(k,r,host.id==='modal')}<button class="outline-button profile-bookmark" data-favorite="${E(r.id)}" data-kind="${k}" aria-pressed="${saved}">${saved?'♥ Đã đánh dấu':'♡ Đánh dấu'}</button></div>${C.safeUrl(r.worldbuildingUrl||r.plotUrl)?`<a class="underlink profile-extra-link" href="${E(C.safeUrl(r.worldbuildingUrl||r.plotUrl))}" target="_blank" rel="noopener noreferrer">${isWorld?'Đọc Thiên thư':'Plot riêng'} ↗</a>`:''}${!C.safeUrl(r.invocationUrl)?'<small class="hint">Thỏ chưa gắn cổng khởi hành cho hồ sơ này.</small>':''}</div>`;
 host._record=r;host._kind=k;syncOptimizedImages();profileTab('intro',host);if(host.id!=='modal'){host.insertAdjacentHTML('afterend',communityMarkup(k,r));syncCommunity();if(location.hash.endsWith('#comments'))$('#comments')?.scrollIntoView({block:'start'})}
}
function paragraphs(s){return String(s||'').split(/\n\s*\n/).map(p=>`<p>${E(p).replace(/\n/g,'<br>')}</p>`).join('')}
function profileTab(tab,host=activeProfileHost()){const r=host._record,k=host._kind;if(!r)return;host.querySelectorAll('[data-profile-tab]').forEach(b=>b.classList.toggle('active',b.dataset.profileTab===tab));const el=host.querySelector('#profile-story');if(mobileProfileMode&&['backstory','opening'].includes(tab)&&!Object.hasOwn(r,tab)&&r['_'+tab]){const token=host._tabLoad=(host._tabLoad||0)+1;el.innerHTML='<p class="hint" role="status">Thỏ đang mở phần '+(tab==='backstory'?'plot':'opening')+'…</p>';loadFull(k,r.id).then(full=>{if(!host.isConnected||host._tabLoad!==token||host.querySelector('[data-profile-tab].active')?.dataset.profileTab!==tab)return;host._record={...full,[tab]:full[tab]||''};profileTab(tab,host)}).catch(()=>{if(host.isConnected&&host._tabLoad===token&&host.querySelector('[data-profile-tab].active')?.dataset.profileTab===tab)el.innerHTML='<p class="hint">Phần này chưa tải được. Bạn bấm lại thẻ phía trên để thử nhé.</p>'});return}if(tab==='notes'){const n=read('burrow.note.'+k+'.'+r.id,'');el.innerHTML=`<p class="hint">Chỉ mình bạn nhìn thấy những dòng này, trên trình duyệt này.</p><label class="field"><span>Một điều muốn nhớ về ${E(r.name)}</span><textarea id="private-note" rows="6">${E(n)}</textarea></label><button class="outline-button" data-action="save-note">Cất vào sổ tay</button>`}else el.innerHTML=paragraphs(tab==='intro'?r.blurb||r.quote:r[tab])}
function toggleFavorite(k,id){const key=k+':'+id;favorites=favorites.includes(key)?favorites.filter(x=>x!==key):[...favorites,key];try{write(FAVORITES,favorites)}catch{toast('Chưa lưu được dấu trang trên trình duyệt này.')}document.querySelectorAll(`[data-favorite]`).forEach(b=>{if(b.dataset.favorite===id&&b.dataset.kind===k){const saved=favorites.includes(key);b.setAttribute('aria-pressed',String(saved));b.classList.toggle('saved',saved);b.textContent=b.classList.contains('bookmark')?(saved?'♥':'♡'):(saved?'♥ Đã đánh dấu':'♡ Đánh dấu')}});if(page==='favorites'){favoritePage();syncCommunity()}else if(onlyFav)catalogResults(page==='worlds'?'worlds':'characters')}
function favoritePage(){const chars=live('characters').filter(r=>favorites.includes('characters:'+r.id)),worlds=live('worlds').filter(r=>favorites.includes('worlds:'+r.id));$('#main').innerHTML=`<section class="wrap catalog-page"><div class="page-heading"><p class="eyebrow">SỔ ĐÁNH DẤU / NHỮNG ĐIỀU MUỐN GIỮ</p><h1>Những trang<br><em>đã thương.</em></h1><p>Dấu trang của riêng bạn, được cất trên trình duyệt này.</p></div>${chars.length?`<div class="section-heading"><h2>Những người đã gặp.</h2></div><div class="card-grid character-catalog-grid">${chars.map((r,i)=>card(r,'characters',i)).join('')}</div>`:''}${worlds.length?`<div class="section-heading" style="margin-top:55px"><h2>Những thế giới muốn về.</h2></div><div class="card-grid world-catalog-grid">${worlds.map((r,i)=>card(r,'worlds',i)).join('')}</div>`:''}${!chars.length&&!worlds.length?'<div class="empty-state"><span>♡</span><h3>Chưa có trang nào được đánh dấu.</h3><p>Nhấn trái tim trên một hồ sơ để cất người ấy vào đây.</p><a href="/characters/" class="button primary">Ghé kho nhân vật ↗</a></div>':''}</section>`}
async function hashPassword(p,algo='sha256'){p=p.trim().normalize('NFC');if(algo==='fnv1a')return 'fnv1a:'+C.fnv1a(p);const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p));return 'sha256:'+Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('')}
const contentAgeConfirmations=new Map();
const contentAgeVersion=r=>JSON.stringify([!!r.accessLock?.enabled,r.accessLock?.passwordHash||'',String(r.contentWarning||'')]);
function needsContentAge(k,r){return ['characters','worlds'].includes(k)&&!!r.accessLock?.enabled&&contentAgeConfirmations.get(k+':'+r.id)!==contentAgeVersion(r)}
function confirmContentAge(k,r,done,force=false){
 if(!['characters','worlds'].includes(k)||!r.accessLock?.enabled||(!force&&!needsContentAge(k,r))){done();return}
 const version=contentAgeVersion(r),token=openDialog(`<section class="age-gate"><header class="age-gate-heading"><span class="age-gate-badge" aria-hidden="true">18<span>+</span></span><div><p class="eyebrow">TRƯỚC KHI MỞ TRANG VIẾT</p><h2 id="age-dialog-title">Bạn đã đủ 18 tuổi?</h2></div></header><p id="age-dialog-description" class="age-gate-description">Nội dung này chỉ dành cho người từ đủ 18 tuổi.</p><p class="age-gate-name">${k==='worlds'?'OPEN WORLD':'NHÂN VẬT'} <span>·</span> <strong>${E(r.name||r.title||'Trang viết của Thỏ')}</strong></p>${String(r.contentWarning||'').trim()?`<section class="age-gate-warning"><h3>Cảnh báo riêng của trang viết</h3><div>${paragraphs(r.contentWarning)}</div></section>`:''}<section class="age-gate-disclaimer"><h3>Lưu ý & miễn trừ trách nhiệm</h3><p>Nhân vật, sự kiện và tình huống trong trang viết là hư cấu. Việc mô tả nội dung nhạy cảm không có nghĩa tác giả cổ súy, hướng dẫn hoặc chấp nhận những hành vi tương tự ngoài đời.</p><p>Người đọc tự cân nhắc mức độ phù hợp với bản thân và chịu trách nhiệm với quyết định truy cập, cách sử dụng nội dung. Bạn có thể hủy hoặc rời trang bất cứ lúc nào nếu cảm thấy không thoải mái.</p></section><p class="age-gate-consent">Bấm “Tôi đã đủ 18 tuổi” nghĩa là bạn xác nhận đã đủ 18 tuổi, đã đọc cảnh báo và tự nguyện tiếp cận nội dung.</p><div class="age-gate-actions"><button type="button" class="outline-button" data-action="close">Hủy bỏ</button><button type="button" class="button primary" id="content-age-confirm">Tôi đã đủ 18 tuổi</button></div></section>`,'age-check-dialog');
 const modal=$('#modal');modal.setAttribute('aria-labelledby','age-dialog-title');modal.setAttribute('aria-describedby','age-dialog-description');
 $('#content-age-confirm').onclick=()=>{
  if(token!==dialogToken||!modal.open)return;
  const current=data[k]?.[r.id]||r;if(current.removed){closeDialog();return}
  if(contentAgeVersion(current)!==version){closeDialog();confirmContentAge(k,current,done);return}
  contentAgeConfirmations.set(k+':'+r.id,version);closeDialog();done();
 };
 modal.querySelector('.age-gate-actions [data-action=close]')?.focus({preventScroll:true});
}
const CONTENT_AGE_ENTRY='burrow.contentAgeEntry.v1';
function rememberContentAgeEntry(k,r){
 if(!r.accessLock?.enabled||needsContentAge(k,r))return;
 try{sessionStorage.setItem(CONTENT_AGE_ENTRY,JSON.stringify({key:k+':'+r.id,version:C.fnv1a(contentAgeVersion(r)),expires:Date.now()+60000}))}catch{}
}
function readContentAgeEntry(){
 try{const entry=JSON.parse(sessionStorage.getItem(CONTENT_AGE_ENTRY)||'null');if(!entry)return null;if(!Number.isFinite(entry.expires)||entry.expires<Date.now()){sessionStorage.removeItem(CONTENT_AGE_ENTRY);return null}return entry}catch{return null}
}
async function syncPendingContentAge(k,key){
 const entry=readContentAgeEntry();if(!entry||typeof entry.key!=='string'||!entry.key.startsWith(k+':'))return;
 const current=findProfileRecord(k,key);if(current&&entry.key===k+':'+current.id&&entry.version===C.fnv1a(contentAgeVersion(current)))return;
 const id=entry.key.slice(k.length+1);if(!/^[a-zA-Z0-9_-]{1,150}$/.test(id))return;let timer;
 try{await Promise.race([(async()=>{
  const {dbm,db}=await getPublicDatabase(),snapshot=await dbm.get(dbm.ref(db,B.namespace+'/catalog/'+k+'/'+id)),raw=snapshot.val();
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
   const record={...raw,id,_remote:true};delete record._full;C.validateRecord(k,record);
   cloudOverlay[k]={...(cloudOverlay[k]||{}),[id]:record};fullCache.delete(k+':'+id);rebuildData();
  }else await ensureLegacyKinds([k]);
 })(),new Promise(resolve=>timer=setTimeout(resolve,12000))])}catch{}finally{clearTimeout(timer)}
}
function consumeContentAgeEntry(k,r){
 const entry=readContentAgeEntry();if(entry?.key!==k+':'+r.id||entry.version!==C.fnv1a(contentAgeVersion(r)))return;
 try{sessionStorage.removeItem(CONTENT_AGE_ENTRY)}catch{}contentAgeConfirmations.set(entry.key,contentAgeVersion(r));
}
const unlocked=new Set();
function locked(r){return !!(r.accessLock?.enabled&&r.accessLock?.passwordHash&&!unlocked.has(r.id))}
function askUnlock(r,done){
 const token=openDialog(`<div class="gate-copy"><p class="eyebrow">NỘI DUNG CÓ MẬT KHẨU</p><h2 id="modal-title">Nhập pass để tiếp tục.</h2><p>${E(r.accessLock.hint||'Nhập mật khẩu Thỏ đã gửi để tiếp tục.')}</p><form id="unlock-form"><label class="field"><span>Mật khẩu nội dung</span><input type="password" id="content-pass" autocomplete="off" required></label><p id="unlock-error" role="status"></p><button class="button primary">Xác nhận pass ↗</button></form></div>`,'small-dialog');
 $('#unlock-form').onsubmit=async e=>{
  e.preventDefault();try{
   const stored=r.accessLock.passwordHash,h=await hashPassword($('#content-pass').value,stored.startsWith('fnv1a:')?'fnv1a':'sha256');
   if(token!==dialogToken||!$('#modal').open)return;
   if(h!==stored){$('#unlock-error').textContent='Pass chưa đúng. Nhập lại nhé.';return}
   unlocked.add(r.id);done();
  }catch{if(token===dialogToken&&$('#modal').open)$('#unlock-error').textContent='Cần mở web qua HTTPS để kiểm tra khóa.'}
 };
}
async function launch(k,id){const r=data[k]?.[id]||{},url=C.safeUrl(r.invocationUrl);if(!url||r.removed)return;if(['characters','worlds'].includes(k)&&r.accessLock?.enabled){try{const c=await needGoogleAccount('Đăng nhập Google để chơi '+(k==='worlds'?'OW':'char')+' có khóa nhé.',()=>launch(k,id));if(!c)return}catch{toast('Chưa kết nối được tài khoản. Thử lại nhé.');return}}if(needsContentAge(k,r)){confirmContentAge(k,r,()=>launch(k,id));return}const go=()=>{closeDialog();openDialog(`<div class="gate-copy"><p class="eyebrow">CÁNH CỬA ĐÃ MỞ</p><h2 id="modal-title">Câu chuyện đang chờ.</h2><p>${E(r.name)}</p><a class="button primary" data-count-launch="${E(r.id)}" data-kind="${k}" href="${E(url)}" target="_blank" rel="noopener noreferrer">Mở trong Google AI Studio ↗</a></div>`,'small-dialog')};if(locked(r))askUnlock(r,go);else go()}
function sharePage(){const list=live('shareHub');$('#main').innerHTML=`<section class="wrap catalog-page"><div class="page-heading"><p class="eyebrow">GÓC BÀN VIẾT / SHARE LỆNH & TIPS</p><h1>Những chiếc<br><em>chìa khóa nhỏ.</em></h1><p>Một câu lệnh đúng lúc có thể mở tiếp cả một câu chuyện.</p></div><div class="share-grid">${list.map((r,i)=>`<button class="share-card" data-share="${E(r.id)}"><small>${num(i+1)} / ${r.type==='tip'?'TIPS & HƯỚNG DẪN':'LỆNH DÙNG NHANH'}</small><h2>${E(r.title)}</h2><span>Đọc & lưu lại ↗</span><i>${r.type==='tip'?'✧':'⌘'}</i></button>`).join('')||'<p class="empty-state">Bàn viết đang chờ mẩu lệnh đầu tiên.</p>'}</div></section>`}
async function openShare(id){try{const r=await loadFull('shareHub',id);openDialog(`<div class="reading-copy"><p class="eyebrow">${r.type==='tip'?'MỘT CHÚT KINH NGHIỆM':'SHARE LỆNH / DÙNG NHANH'}</p><h2 id="modal-title">${E(r.title)}</h2>${r.type==='tip'?(r.steps||[]).map((s,i)=>`<section class="tip-step"><small>BƯỚC ${num(i+1)}</small>${paragraphs(s.text)}${img(s.imageSource)?`<img src="${E(img(s.imageSource))}" alt="Minh họa bước ${i+1}" loading="lazy">`:''}</section>`).join(''):`<pre class="command-body">${E(r.body)}</pre><button class="button primary" data-copy-share="${E(id)}">Sao chép lệnh ⧉</button>`}</div>`,'reading-dialog')}catch(e){toast(e.message)}}
let usagiModulePromise=null;
function loadUsagiModule(){
 if(window.BurrowUsagi)return Promise.resolve(window.BurrowUsagi);
 if(!$('#usagi-style')){const css=document.createElement('link');css.id='usagi-style';css.rel='stylesheet';css.href='/assets/usagi.css?v=20261027-usagi2';document.head.append(css)}
 if(!usagiModulePromise)usagiModulePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/assets/usagi.js?v=20261028-complete1';script.onload=()=>window.BurrowUsagi?resolve(window.BurrowUsagi):reject(Error('Chưa mở được Nhà của Usagi.'));script.onerror=()=>{script.remove();usagiModulePromise=null;reject(Error('Chưa tải được góc của bé. Bấm lại để thử nhé.'))};document.head.append(script)});
 return usagiModulePromise;
}
function galleryPage(){
 if(window.BurrowUsagi){window.BurrowUsagi.mount();return}
 $('#main').innerHTML='<section class="wrap loading-page" role="status"><h2>Đợi bé Usagi một xíu nha…</h2><p>Thỏ đang mở chiếc kệ nhỏ.</p></section>';
 loadUsagiModule().then(api=>{if(page==='gallery')api.mount()}).catch(err=>{if(page==='gallery')$('#main').innerHTML=`<section class="wrap loading-page"><h2>Usagi đi lạc một xíu rồi!</h2><p>${E(err.message)}</p><button class="button primary" data-action="usagi-retry">Mở lại góc của bé</button></section>`});
}
function openGallery(id){loadUsagiModule().then(api=>api.open(id)).catch(err=>toast(err.message))}
function lettersPage(){renderLettersPage()}
function noticeTarget(n){
 if(n._private){if(n.targetKind==='requests')return {href:'/requests/?request='+encodeURIComponent(n.targetId)+(n.type==='reply'?'#comment-'+encodeURIComponent(n.parentId):'#request-'+encodeURIComponent(n.targetId)),label:'Ghé sổ request',kind:'requests',record:null};const r=data[n.targetKind]?.[n.targetId];return {href:r?entityHref(n.targetKind,r)+'#comment-'+encodeURIComponent(n.parentId):ROUTES[n.targetKind]||'/',label:'Đọc lời đáp dành cho bạn',kind:n.targetKind,record:r||null}}
 const k=n.type==='world'?'worlds':n.type==='character'?'characters':null;
 if(!k)return {href:'/',label:'Về giao diện web',kind:'home',record:null};
 const r=data[k]?.[n.targetId]||Object.values(data[k]||{}).find(r=>r.systemName===n.targetName||r.name===n.targetName);
 return {href:r?entityHref(k,r):ROUTES[k],label:k==='worlds'?'Khám phá thế giới':'Mở hồ sơ nhân vật',kind:k,record:r};
}
const NOTICE_READ='burrow.noticeReads.v1';
let noticeReads=read(NOTICE_READ,{}),postFilter='all',postLoading=false;
if(!noticeReads||typeof noticeReads!=='object'||Array.isArray(noticeReads))noticeReads={};
const postEnvelope=`<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="4" y="8" width="56" height="36" rx="4"/><path d="m5 11 27 20 27-20M5 41l18-17m36 17L41 24M24 6c-2-6-8-4-5 0l9 7m12-7c2-6 8-4 5 0l-9 7"/><path d="m30 34 2-2 2 2-2 3Z"/></svg>`;
function noticeSignature(n){return C.fnv1a(JSON.stringify([n.id,n.title,n.kicker,n.type,n.targetId,n.targetName,n.createdAt,n.updatedAt]))}
function unreadNotice(n){return n._private?!n.read:noticeReads[n.id]!==noticeSignature(n)}
function allPostMail(){const own=typeof privateMailRecords==='undefined'?[]:Object.values(privateMailRecords).map(m=>({...m,title:m.type==='requestAccepted'?publicActorName(m.fromUid,m.fromName)+' đã nhận lời hẹn của bạn ♡':publicActorName(m.fromUid,m.fromName)+' vừa gửi bạn một lời đáp ♡',kicker:m.type==='requestAccepted'?'REQUEST ĐÃ ĐƯỢC NHẬN':'MỘT LỜI ĐÁP DÀNH RIÊNG CHO BẠN',body:m.type==='requestAccepted'?'Ý tưởng của bạn đã được '+publicActorName(m.fromUid,m.fromName)+' nhận vào sổ hẹn rồi nè. Ghé xem trạng thái và cùng trò chuyện ở phần bình luận nhé.':'Có một câu trả lời mới'+(m.targetKind==='requests'?' trong sổ request':m.targetName?' tại '+m.targetName:'')+'. Một chiếc thư nhỏ đã bay đến đúng người, bấm mở để đọc nha.'}));return [...live('notices'),...own].sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0))}
function refreshNotices(paint=true){
 const count=allPostMail().filter(unreadNotice).length,button=$('#header [data-action="notice"]'),badge=button?.querySelector('.notice-count');
 if(button){button.classList.toggle('has-new',count>0);button.setAttribute('aria-label',count?'Mở bưu điện · '+count+' thông báo chưa đọc':'Mở bưu điện · Không có thông báo chưa đọc')}
 if(badge){badge.textContent=count>99?'99+':String(count);badge.hidden=count===0}
 if(paint&&$('#modal').open&&$('#modal').classList.contains('post-office-dialog'))paintPostOffice();
}
function saveNoticeReads(){
 const ids=new Set(live('notices').map(n=>n.id));
 noticeReads=Object.fromEntries(Object.entries(noticeReads).filter(([id])=>ids.has(id)));
 try{write(NOTICE_READ,noticeReads)}catch{}
}
function markNoticeRead(id,paint=true){if(id.startsWith('private_')&&typeof markPrivateMailRead==='function')return markPrivateMailRead([id]);const n=data.notices?.[id];if(!n)return;noticeReads[id]=noticeSignature(n);saveNoticeReads();refreshNotices(paint)}
function readAllNotices(){for(const n of live('notices'))noticeReads[n.id]=noticeSignature(n);saveNoticeReads();if(typeof markPrivateMailRead==='function')markPrivateMailRead(Object.keys(privateMailRecords));refreshNotices()}
function noticeDate(n){
 const raw=n.createdAt||n.updatedAt,d=new Date(typeof raw==='string'&&/^\d+$/.test(raw)?Number(raw):raw);
 return raw&&Number.isFinite(d.getTime())?d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'}):'Thư từ chiếc ổ';
}
function postLetter(n,i){
 const target=noticeTarget(n),unread=unreadNotice(n),picture=n._private&&isPageActor(n.fromUid)?img(settings().logoImageSource):target.record?artwork(target.record):img(settings().logoImageSource);
 const kind=n._private?'THƯ RIÊNG · CHỈ GỬI BẠN':target.kind==='worlds'?'THẾ GIỚI MỞ':target.kind==='characters'?'NHÂN VẬT':'TIN TỪ CHIẾC Ổ';
 return `<a class="post-letter ${unread?'is-unread':'is-read'} post-tone-${i%3}" href="${E(target.href)}" data-post-letter="${E(n.id)}" style="--letter-delay:${Math.min(i,5)*45}ms" aria-label="${E(n.title)} · ${unread?'Chưa đọc':'Đã đọc'} · ${E(target.label)}"><span class="post-flap" aria-hidden="true"></span><span class="post-letter-top"><span class="post-letter-category">${kind}</span><span class="post-letter-state">${unread?'<i></i> Chưa đọc':'Đã đọc'}</span></span><div class="post-address"><span class="post-stamp" aria-hidden="true">${picture?`<img src="${E(picture)}" alt="" loading="lazy" width="54" height="62">`:rabbit}<small>${E(n._private&&isPageActor(n.fromUid)?pageDisplayName():'Ổ CỦA THỎ')}</small></span><div class="post-recipient"><small>${E(n.kicker||'GỬI BẠN MỘT CHÚT TIN VUI')}</small><h3>${E(n.title||'Một lá thư của Thỏ')}</h3></div></div><div class="post-letter-body">${paragraphs(n.body||'Mở lá thư để ghé thăm câu chuyện này nhé.')}</div><div class="post-letter-bottom"><span class="post-date">${E(noticeDate(n))}</span><span class="post-destination">${E(target.label)} ${UI_ICONS.arrow}</span></div><span class="post-wax" aria-hidden="true">${rabbit}</span><span class="post-dispatch" aria-hidden="true">${postEnvelope}<span>Thư đang đưa bạn đến…</span></span></a>`;
}
function paintPostOffice(){
 const root=$('.post-office');if(!root||root.querySelector('.is-dispatching'))return;
 const all=allPostMail(),unread=all.filter(unreadNotice),privateList=all.filter(n=>n._private),list=postFilter==='unread'?unread:postFilter==='private'?privateList:all;
 root.querySelectorAll('[data-post-filter]').forEach(b=>{const active=b.dataset.postFilter===postFilter;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));b.querySelector('span').textContent=String(b.dataset.postFilter==='unread'?unread.length:b.dataset.postFilter==='private'?privateList.length:all.length)});
 const readAll=root.querySelector('[data-action="notice-read-all"]');readAll.disabled=!unread.length;
 root.querySelector('[data-post-caption]').textContent=unread.length?'Có '+unread.length+' lá thư chưa đọc đang đợi bạn.':'Mọi lá thư đã được mở. Chờ Thỏ gửi tin mới nhé.';
 root.querySelector('[data-post-status]').textContent=postLoading?'Đang nhận thư mới…':(typeof privateMailError==='string'?privateMailError:'');
 const host=root.querySelector('[data-post-list]'),scroll=host.scrollTop;
 host.innerHTML=list.length?list.map(postLetter).join(''):`<div class="post-empty">${postEnvelope}<h3>${postFilter==='unread'?'Thư đã được mở hết rồi.':'Hòm thư đang chờ một lời nhắn.'}</h3><p>${postFilter==='unread'?'Những lá thư vẫn được cất trong mục Tất cả thư.':'Tin mới từ Thỏ sẽ được gửi vào đây.'}</p></div>`;
 if(postFilter==='private'&&!privateList.length){host.innerHTML=`<div class="post-empty">${postEnvelope}<h3>Một ngăn thư chỉ dành cho bạn.</h3><p>${typeof googleAccount==='function'&&googleAccount()?'Lời đáp bình luận và tin nhận request sẽ tự bay vào đây.':'Đăng nhập để nhận những lá thư riêng của mình nha.'}</p>${typeof googleAccount!=='function'||!googleAccount()?'<button type="button" class="button primary" data-account-open>Đăng ký / Đăng nhập</button>':''}</div>`}if(typeof privateMailLimit!=='undefined'&&privateList.length>=privateMailLimit)host.insertAdjacentHTML('beforeend','<button type="button" class="underlink" data-private-mail-more>Tải thêm thư riêng cũ</button>');if(typeof privateMailError==='string'&&privateMailError)host.insertAdjacentHTML('beforeend','<button type="button" class="underlink" data-private-mail-retry>Tải lại thư riêng</button>');host.scrollTop=scroll;
}
async function receiveNotices(token){
 try{
  await ensureLegacyKinds(mobileProfileMode?['notices','characters','worlds']:['notices']);if(token!==dialogToken||!$('#modal').open)return;
  const pending=live('notices').filter(n=>n._remote&&n._body&&!n.body&&!n._noticeHydrated);
  const results=await Promise.allSettled(pending.map(n=>loadFull('notices',n.id)));
  if(token!==dialogToken||!$('#modal').open)return;
  for(let i=0;i<results.length;i++)if(results[i].status==='fulfilled'){const r=results[i].value,current=data.notices?.[r.id];if(current&&noticeSignature(current)===noticeSignature(pending[i]))data.notices[r.id]={...current,...r,_noticeHydrated:true}}
  postLoading=false;refreshNotices();
  if(results.some(r=>r.status==='rejected'))$('[data-post-status]').textContent='Một vài lá thư chưa tải đủ. Mở lại bưu điện để thử lại nhé.';
 }catch{
  if(token!==dialogToken||!$('#modal').open)return;
  postLoading=false;paintPostOffice();$('[data-post-status]').textContent='Chưa nhận được thư mới. Bạn vẫn có thể đọc thư đã tải.';
 }
}
function noticeDialog(){
 postFilter='all';postLoading=true;
 const logo=img(settings().logoImageSource);
 const token=openDialog(`<section class="post-office"><div class="post-airmail" aria-hidden="true"></div><header class="post-office-header"><span class="post-office-spark spark-left" aria-hidden="true">✧</span><span class="post-office-spark spark-right" aria-hidden="true">✦</span><span class="post-office-emblem" aria-hidden="true">${logo?`<img src="${E(logo)}" alt="" width="56" height="56">`:rabbit}</span><p class="post-office-eyebrow">MỘT TRẠM THƯ NHỎ TRONG CHIẾC Ổ</p><h2 id="modal-title">Bưu điện <em>của Thỏ</em></h2><p class="post-office-caption" data-post-caption></p><span class="post-office-postmark" aria-hidden="true"><span>Ổ CỦA THỎ</span><b>♡</b><small>GỬI BẠN</small></span></header><div class="post-toolbar"><nav class="post-filters" aria-label="Lọc thư"><button type="button" data-post-filter="all" aria-pressed="true">Tất cả thư <span>0</span></button><button type="button" data-post-filter="unread" aria-pressed="false">Chưa đọc <span>0</span></button><button type="button" data-post-filter="private" aria-pressed="false">Thư riêng <span>0</span></button></nav><button class="post-read-all" type="button" data-action="notice-read-all">Đọc tất cả <span aria-hidden="true">✓</span></button></div><p class="post-connection" data-post-status role="status"></p><div class="post-letter-grid" data-post-list></div><footer class="post-office-footer">${postEnvelope}<span>Những lời nhắn nhỏ, được gửi bằng thật nhiều thương mến.</span><i aria-hidden="true">♡</i></footer></section>`,'post-office-dialog');
 paintPostOffice();receiveNotices(token);
}
window.addEventListener('storage',e=>{if(e.key===NOTICE_READ||e.key===null){noticeReads=read(NOTICE_READ,{});if(!noticeReads||typeof noticeReads!=='object'||Array.isArray(noticeReads))noticeReads={};refreshNotices()}});
function gameLoading(label){
 const logo=img(settings().logoImageSource);
 return openDialog(`<section class="game-loading" role="status"><div class="loading-constellation"><span></span><span></span><span></span><span></span><div class="loading-logo">${logo?`<img src="${E(logo)}" alt="Logo Ổ của Thỏ" width="100" height="100">`:rabbit}</div><i class="loading-orbit"></i><i class="loading-orbit orbit-two"></i></div><p class="game-loading-brand">Ổ của Thỏ</p><p class="game-loading-label">${E(label)}</p><span class="loading-dots"><i></i><i></i><i></i></span><button class="underlink" data-action="games-cancel">Trở lại</button></section>`,'game-dialog game-loading-dialog');
}
async function prepareGame(kind){
 const returnFocus=$('#modal').open?lastFocus:document.activeElement;let gameTimeout;
 const token=gameLoading(kind==='oracle'?'Đang lật lá bài dành cho bạn…':'Đang nối một cuộc gọi trong ổ…');
 try{await Promise.all([new Promise(resolve=>setTimeout(resolve,850)),Promise.race([ensureLegacyKinds(['characters','oracles','calls']).catch(()=>{}),new Promise(resolve=>gameTimeout=setTimeout(resolve,2500))])]);
  if(token!==dialogToken||!$('#modal').open)return;
  showGameResult(kind);lastFocus=returnFocus;
 }finally{clearTimeout(gameTimeout)}
}
function games(){showGames();ensureLegacyKinds(['characters','oracles','calls']).catch(()=>{})}
function drawGame(type){prepareGame(type==='oracle'?'oracle':'call')}
function showGames(){
 const portrait=artwork(live('characters').find(c=>c.systemName==='Thẩm Nghiễn Chu')||live('characters')[0]||{});
 openDialog(`<div class="game-intro game-salon"><p class="eyebrow">TRÒ VUI TRONG Ổ</p><h2 id="modal-title">Một chút <em>tình cờ.</em></h2><div class="game-choices illustrated-games"><button class="game-choice oracle-choice" data-game="oracle"><span class="game-stage tarot-stage"><i class="tarot-card tarot-back">${flourish}</i><i class="tarot-card tarot-front"><span class="tarot-stars">✧ · ✦ · ✧</span>${portalEmblem('games')}<span class="tarot-caption">THE ENCOUNTER</span></i><span class="game-spark gs-one">✧</span><span class="game-spark gs-two">✦</span></span><small>01 / LÁ BÀI HÔM NAY</small><h3>Gieo quẻ tương phùng</h3><p>Lật một lá bài, gặp một câu chuyện.</p><span class="game-enter">Lật bài ${UI_ICONS.arrow}</span></button><button class="game-choice call-choice" data-game="call"><span class="game-stage call-stage"><span class="call-orbit orbit-a"></span><span class="call-orbit orbit-b"></span><span class="caller-medallion">${portrait?`<img src="${E(portrait)}" alt="" loading="lazy">`:rabbit}</span><span class="call-badge">${phoneGlyph}</span><span class="call-wave"><i></i><i></i><i></i><i></i><i></i></span><span class="game-spark gs-one">✧</span></span><small>02 / CUỘC GỌI BẤT NGỜ</small><h3>Ai đang gọi bạn?</h3><p>Một người trong ổ đang đợi ở đầu dây.</p><span class="game-enter">Nhấc máy ${UI_ICONS.arrow}</span></button></div></div>`,'game-dialog');
}
function showGameResult(type){
 const items=live(type==='oracle'?'oracles':'calls'),chars=live('characters');if(!chars.length&&!items.length){openDialog('<div class="gate-copy"><h2 id="modal-title">Trò chơi đang chờ nội dung.</h2><p>Thêm nhân vật hoặc nội dung trò chơi trong Xưởng nhé.</p><button class="outline-button" data-action="games">Về hai trò chơi</button></div>','game-dialog');return}
 const r=items[Math.floor(Math.random()*items.length)],ch=r?chars.find(c=>c.systemName===r.targetSystemName||c.name===r.targetName):chars[Math.floor(Math.random()*chars.length)],picture=ch?artwork(ch):'';
 openDialog(`<div class="game-result illustrated-result ${type==='oracle'?'oracle-result':'call-result'}"><div class="result-portrait">${picture?`<img src="${E(picture)}" alt="${E(ch.name)}">`:`<span>${portalEmblem(type==='oracle'?'games':'letters')}</span>`}<div class="result-portrait-shade"></div><span class="result-frame"></span><span class="result-sigil">${type==='oracle'?E(r?.symbol||'✦'):phoneGlyph}</span><small>${type==='oracle'?'THE ENCOUNTER':'INCOMING CALL'}</small></div><div class="result-copy"><p class="eyebrow">${type==='oracle'?'QUẺ TƯƠNG PHÙNG':'ĐẦU DÂY BÊN KIA'}</p>${r?.grade?`<span class="fortune-grade">${E(r.grade)}</span>`:''}<h2 id="modal-title">${E(r?.title||r?.speaker||ch?.name||'Một cuộc gặp tình cờ')}</h2><blockquote>${E(r?.omen||r?.text||ch?.quote||'Một câu chuyện mới đang chờ bạn.')}</blockquote>${r?.bond?paragraphs(r.bond):''}${r?.advice?`<p class="fortune-advice">${E(r.advice)}</p>`:''}${r?.whisper?`<em>${E(r.whisper)}</em>`:''}<div class="game-result-actions">${ch?`<a class="button primary" href="${E(entityHref('characters',ch))}">Gặp ${E(ch.name)} ↗</a>`:''}<button class="outline-button" data-game="${type}">${type==='oracle'?'Lật lá bài khác':'Nghe cuộc gọi khác'} ✦</button><button class="underlink" data-action="games">← Trở về trò vui</button></div></div></div>`,'game-dialog');
}

// Mỗi lượt ghé mới chọn một bài; các trang trong cùng lượt ghé giữ bài đang nghe.
const audio=$('#audio');let playlist=[],track=0,playerExpanded=false,wantsMusic=true,userPaused=false,autoplayBlocked=false,skipErrors=0,musicIssue='',musicPlayAttempt=0;
const MUSIC_VISIT='burrow.music.visit';
let musicVisit=readMusicVisit(),musicStarting=true,musicWaiting=false;
const MUSIC_CACHE='burrow.music.playlist.v1';
let musicCatalog=null,musicCatalogJSON='',musicCacheRefreshed=false,musicInitialized=false,musicFeedPending=true,musicFeedPromise=null,musicLiveRevision=0;
function readMusicVisit(){
 try{const visit=JSON.parse(sessionStorage.getItem(MUSIC_VISIT)),age=Date.now()-Number(visit?.updatedAt);return visit&&age>=0&&age<30*60*1000?visit:null}catch{return null}
}
function musicSource(r){
 const source=String(r?.src||'').trim()||String(r?.driveUrl||'').trim();
 const id=C.driveId(source),origin=String(B.originalSite||location.origin).replace(/\/+$/,'');
 // Link chia sẻ Drive là trang HTML; dùng cùng đường phát âm thanh với nhạc cũ.
 if(id)return C.safeUrl(origin+'/audio/'+encodeURIComponent(id));
 if(/^\/audio\/[A-Za-z0-9_-]{10,150}$/.test(source))return C.safeUrl(origin+source);
 return C.safeUrl(source);
}
function musicStartChoice(){
 let found=musicVisit?playlist.findIndex(r=>r.id===musicVisit.id):-1;
 if(found<0&&musicVisit?.src)found=playlist.findIndex(r=>musicSource(r)===musicVisit.src);
 if(found>=0){userPaused=musicVisit.paused===true;return {index:found,time:musicSource(playlist[found])===musicVisit.src?Math.max(0,Number(musicVisit.time)||0):0}}
 const previous=read('burrow.music',{}),last=previous.id||previous.src?previous:playlist[previous.track];
 const choices=playlist.map((r,i)=>i).filter(i=>playlist[i].id!==last?.id&&(!last?.src||musicSource(playlist[i])!==last.src));
 const pool=choices.length?choices:playlist.map((r,i)=>i);
 return {index:pool[Math.floor(Math.random()*pool.length)],time:0};
}
function setMusicCatalog(records){
 const fields=['title','artist','src','driveUrl','order','createdAt','hidden','deleted','removed'];
 const next=Object.fromEntries(Object.entries(records||{}).filter(([id,r])=>/^[A-Za-z0-9_-]{1,150}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id)&&r&&typeof r==='object'&&!Array.isArray(r)).map(([id,r])=>[id,Object.fromEntries([['id',id],...fields.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])])])),json=JSON.stringify(next),changed=json!==musicCatalogJSON;
 musicCatalog=next;musicCatalogJSON=json;
 musicFeedPending=false;
 if(changed||!musicCacheRefreshed){try{write(MUSIC_CACHE,{updatedAt:Date.now(),records:musicCatalog})}catch{}musicCacheRefreshed=true}
 if(musicInitialized&&(changed||musicStarting))refreshPlaylist();
}
function syncMusicCatalog(){
 if(typeof modernStatus==='undefined'||(mobileProfileMode&&typeof modernKindStatus!=='undefined'?modernKindStatus.get('music'):modernStatus)!=='connected'||typeof legacyStatus==='undefined'||legacyStatus.get('music')!=='connected')return;
 musicLiveRevision++;setMusicCatalog(data.music||{});
}
function startMusicFeed(){
 if(musicFeedPromise)return musicFeedPromise;
 const revision=musicLiveRevision,db=C.safeUrl(B.firebase?.databaseURL).replace(/\/+$/,'');
 if(!db){setMusicCatalog(data.music||{});return Promise.resolve()}
 musicFeedPromise=Promise.allSettled(['cms/music',B.namespace+'/catalog/music'].map(async path=>{
  const response=await fetch(db+'/'+path+'.json',{signal:AbortSignal.timeout(4000),cache:'no-store'});
  if(!response.ok)throw Error('music-feed');return await response.json();
 })).then(([old,current])=>{
  if(revision!==musicLiveRevision)return;
  const legacy=old.status==='fulfilled'?C.normalizeLegacy('music',old.value,B.data.music,B.originalSite):(musicCatalog||data.music||{});
  const modern=current.status==='fulfilled'?current.value||{}:cloudOverlay.music||{};
  setMusicCatalog({...legacy,...modern,...edits.music});
 });return musicFeedPromise;
}
function musicInit(){
 const previous=read('burrow.music',{}),cached=read(MUSIC_CACHE,null),age=Date.now()-Number(cached?.updatedAt);
 if(cached?.records&&typeof cached.records==='object'&&age>=0&&age<86400000){musicCatalog=cached.records;musicCatalogJSON=JSON.stringify(musicCatalog)}
 musicInitialized=true;audio.preload='auto';audio.volume=C.initialVolume(previous.volume??settings().musicVolume);audio.muted=false;
 refreshPlaylist();startMusicFeed();
}
async function tryMusic(){
 if(!playlist.length||userPaused)return;
 const attempt=++musicPlayAttempt,source=audio.getAttribute('src');
 try{audio.muted=false;await audio.play();if(attempt!==musicPlayAttempt||audio.getAttribute('src')!==source)return;autoplayBlocked=false;skipErrors=0;musicIssue='';document.removeEventListener('pointerup',musicGesture);document.removeEventListener('keydown',musicGesture);renderMusic()}
 catch(err){if(attempt!==musicPlayAttempt||audio.getAttribute('src')!==source||err.name==='AbortError')return;autoplayBlocked=true;musicIssue=err.name==='NotAllowedError'?'':'Chưa tải được nhạc · kiểm tra file và quyền chia sẻ';renderMusic()}
}
function renderMusic(){
 const t=playlist[track],playing=!audio.paused;
 $('#music').innerHTML=`<div class="music-orbit ${playing?'is-playing':''} ${autoplayBlocked?'needs-touch':''}"><span class="music-notes" aria-hidden="true"><i>♪</i><i>✧</i><i>♫</i><i>✦</i></span><button class="music-record orbit-launcher" data-action="music-expand" aria-label="${E((t?.title||'Nhạc trong ổ')+' · mở trình phát; kéo để di chuyển')}" aria-expanded="${playerExpanded}" aria-controls="music-panel"><span class="vinyl-grooves"></span><span class="vinyl-label">${musicNoteGlyph}</span><span class="orbit-ring"></span><span class="orbit-gem"></span></button></div><div id="music-panel" class="music-panel" ${playerExpanded?'':'hidden'}><div class="music-panel-head"><div><small>PLAYLIST</small><h3>Nhạc trong ổ</h3></div><button class="icon-btn" data-action="music-expand" aria-label="Đóng playlist">×</button></div><div class="music-now"><span>${E(t?.title||'Chưa có bài hát')}</span><small>${E(t?.artist||'')}</small><em id="music-state">${!t?(musicWaiting?'Đang nhận playlist…':'Thêm bài trong Xưởng'):playing?'Đang phát':musicIssue?E(musicIssue):autoplayBlocked?'Chạm nút phát để nghe nhạc':'Tạm dừng'}</em></div><label class="seek-label"><input id="music-seek" type="range" min="0" max="1000" value="0" aria-label="Vị trí phát nhạc"><span id="music-time">0:00 / 0:00</span></label><div class="music-panel-controls"><button data-action="music-prev" aria-label="Bài trước">${UI_ICONS.prev}</button><button class="panel-play" data-action="music-toggle" aria-label="${playing?'Tạm dừng':'Phát nhạc'}">${playing?UI_ICONS.pause:UI_ICONS.play}</button><button data-action="music-next" aria-label="Bài tiếp theo">${UI_ICONS.next}</button></div><label class="volume-label"><span>${UI_ICONS.volume}</span><input id="volume" type="range" min="5" max="100" value="${Math.round(audio.volume*100)}" aria-label="Âm lượng nhạc"><span id="volume-value">${Math.round(audio.volume*100)}%</span></label><div class="track-list">${playlist.map((x,i)=>`<button data-track="${i}" class="${track===i?'active':''}"><small>${num(i+1)}</small><span>${E(x.title)}<em>${E(x.artist||'')}</em></span><b>${track===i&&playing?'♫':'·'}</b></button>`).join('')||'<p class="hint">Playlist đang trống.</p>'}</div></div>`;
 $('#volume')?.addEventListener('input',e=>{audio.volume=C.initialVolume(Number(e.target.value)/100);audio.muted=false;$('#volume-value').textContent=Math.round(audio.volume*100)+'%';persistMusic()});
 $('#music-seek')?.addEventListener('input',e=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(e.target.value)/1000*audio.duration});updateMusicProgress();positionMusic();
}
function persistMusic(){
 const current=playlist[track];if(!current)return;
 const state={track,id:current.id,src:musicSource(current),time:audio.currentTime||0,volume:audio.volume};
 try{write('burrow.music',state)}catch{}
 musicVisit={...state,paused:userPaused,updatedAt:Date.now()};
 try{sessionStorage.setItem(MUSIC_VISIT,JSON.stringify(musicVisit))}catch{}
}
function refreshPlaylist(){
 if(!musicInitialized)return;
 musicWaiting=musicCatalog===null&&musicFeedPending;
 if(musicWaiting){renderMusic();return}
 const old=playlist[track];playlist=C.sortRecords({...musicCatalog,...edits.music}).filter(r=>!r.hidden&&!r.deleted&&!r.removed&&musicSource(r));let resumeTime=0;
 if(musicStarting&&playlist.length){const choice=musicStartChoice();track=choice.index;resumeTime=choice.time;musicStarting=false}
 else{const found=playlist.findIndex(x=>x.id===old?.id);track=found>=0?found:0}
 const current=playlist[track],nextUrl=current?musicSource(current):'';
 if(!current){musicPlayAttempt++;musicIssue='';audio.pause();audio.removeAttribute('src')}
 else if(audio.getAttribute('src')!==nextUrl){
  musicPlayAttempt++;musicIssue='';skipErrors=0;audio.src=nextUrl;
  if(resumeTime>0)audio.addEventListener('loadedmetadata',()=>{if(audio.getAttribute('src')===nextUrl&&resumeTime<audio.duration){audio.currentTime=resumeTime;persistMusic()}},{once:true});
  persistMusic();if(wantsMusic&&!userPaused)tryMusic();
 }
 renderMusic();
}
function setTrack(i,play=true){if(!playlist.length)return;musicPlayAttempt++;musicIssue='';track=(i+playlist.length)%playlist.length;audio.src=musicSource(playlist[track]);audio.muted=false;userPaused=!play;renderMusic();persistMusic();if(play)tryMusic()}
audio.addEventListener('ended',()=>setTrack(track+1));audio.addEventListener('play',()=>{renderMusic();persistMusic()});audio.addEventListener('pause',()=>{renderMusic();persistMusic()});audio.addEventListener('error',()=>{if(userPaused)return;if(skipErrors<Math.min(2,playlist.length-1)){skipErrors++;setTrack(track+1)}else{autoplayBlocked=true;musicIssue='Link nhạc chưa mở được · kiểm tra file và quyền chia sẻ';renderMusic()}});
function musicGesture(e){if(['Tab','Shift','Control','Alt','Meta'].includes(e.key)||e.target.closest?.('[data-action="music-toggle"],[data-track]'))return;if(wantsMusic&&!userPaused&&!musicIssue&&audio.paused)tryMusic()}
document.addEventListener('pointerup',musicGesture);document.addEventListener('keydown',musicGesture);
window.addEventListener('pagehide',()=>{persistMusic();clearTimeout(studioEntryTimer);studioEntryTimer=0;$('#header .studio-link')?.classList.remove('is-entering')});document.addEventListener('visibilitychange',()=>{if(document.hidden)persistMusic()});
async function readCloudCatalog(){await startCatalogSync()}
function render(){document.body.dataset.page=page;if(page!=='gallery')window.BurrowUsagi?.leave();if(page!=='requests'&&typeof stopPublicRequests==='function')stopPublicRequests();if(typeof syncDiscussions==='function')queueMicrotask(syncDiscussions);if(page!=='studio'&&typeof stopOwnerActivity==='function')stopOwnerActivity();if(page!=='studio'&&typeof stopRequestInbox==='function')stopRequestInbox();if(page!=='requests'&&typeof stopOwnRequests==='function')stopOwnRequests();if(page!=='letters'&&notesUnsubscribe)stopNotes();highlightNav();if(page==='profile')profilePage();else if(page==='home')home();else if(page==='characters'||page==='worlds')catalog(page);else if(page==='favorites'){favoritePage();syncCommunity()}else if(page==='shareHub')sharePage();else if(page==='gallery')galleryPage();else if(page==='letters')lettersPage();else if(page==='requests')requestPage();else if(page==='studio')studio();else home();if(typeof paintAccount==='function')paintAccount();applySiteBackground();enhanceMotion();syncCommunity();if(catalogSyncStarted)ensureLegacyKinds(legacyKindsForPage()).catch(()=>{})}
let profileRoute={kind:'characters',key:''};
function navigate(options={}){
 if(temporaryBackdrop)stopBackgroundPreview();
 const path=(window.BURROW_PREVIEW?(location.hash.startsWith('#!')?location.hash.slice(2):'/'):location.pathname).replace(/\/index\.html$/,'/');
 const clean=path.split('#')[0].replace(/\/+$/,'')||'/',match=clean.match(/^\/(char|world)\/([^/]+)$/);
 if(page==='studio'&&editorDirty&&$('#record-form'))saveDraft(false);editorDirty=false;
 if(match){page='profile';profileRoute={kind:match[1]==='world'?'worlds':'characters',key:match[2]}}
 else page=Object.keys(ROUTES).find(k=>(ROUTES[k].replace(/\/+$/,'')||'/')===clean)||'home';
 query='';selectedTags=[];onlyFav=page==='favorites';limit=12;
 document.title=page==='home'?'Ổ của Thỏ':(page==='profile'?'Hồ sơ':page==='favorites'?'Đã đánh dấu':page==='letters'?'Gửi lời':page==='requests'?'Gửi request':page==='studio'?'Xưởng của Thỏ':LABELS[page]||'Ổ của Thỏ')+' · Ổ của Thỏ';
 setPocketMenu(false);render();if(options.scroll!==false)window.scrollTo({top:0,behavior:'instant'});
}
document.addEventListener('click',async e=>{
 const atelier=e.target.closest('#header a.studio-link');
 if(studioEntryTimer&&!atelier&&e.target.closest('a[href]')){
  clearTimeout(studioEntryTimer);studioEntryTimer=0;
  $('#header .studio-link')?.classList.remove('is-entering');
 }
 if(atelier){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();if(studioEntryTimer)return;
  atelier.classList.add('is-entering');
  studioEntryTimer=setTimeout(()=>{
   studioEntryTimer=0;atelier.classList.remove('is-entering');go(atelier.getAttribute('href'));
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:260);
  return;
 }
 const menu=$('#pocket-menu');
 if(menu&&!menu.hidden){
  const inside=e.target.closest('#pocket-menu');
  const toggle=e.target.closest('[data-action="menu"]');
  if((!inside&&!toggle)||e.target.closest('#pocket-menu a,#pocket-menu button'))setPocketMenu(false);
 }
 const letter=e.target.closest('a[data-post-letter]');
 if(letter){
  if(e.defaultPrevented)return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey){markNoticeRead(letter.dataset.postLetter,false);setTimeout(()=>refreshNotices(),0);return}
  e.preventDefault();if(letter.classList.contains('is-dispatching'))return;
  letter.classList.add('is-dispatching');await markNoticeRead(letter.dataset.postLetter,false);
  const token=dialogToken,href=letter.getAttribute('href');
  setTimeout(()=>{if(token!==dialogToken||!$('#modal').open)return;closeDialog();const target=profileLinkTarget(href);if(target)openProfile(target.kind,target.record.id,target.href);else go(href)},matchMedia('(prefers-reduced-motion: reduce)').matches?0:220);
  return;
 }
 const profileLink=e.target.closest('a[href]');
 if(profileLink&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!profileLink.hasAttribute('download')&&(!profileLink.target||profileLink.target==='_self')){
  const target=profileLinkTarget(profileLink.href);
  if(target?.record.accessLock?.enabled){e.preventDefault();openProfile(target.kind,target.record.id,target.href);return}
  const href=profileLink.getAttribute('href');
  if(href&&!href.trim().startsWith('#')&&internalRoute(profileLink.href)){e.preventDefault();go(profileLink.href);return}
 }
 const b=e.target.closest('button,a[data-action]');if(!b)return;if(b.hasAttribute('data-account-open')){loadAccountModule().then(()=>openAccountDialog()).catch(err=>toast(err.message));return;}
 if(b.dataset.postFilter){postFilter=b.dataset.postFilter;paintPostOffice();return}
 if(b.dataset.themeChoice){setTheme(b.dataset.themeChoice);return}
 if(b.dataset.open){openProfile(b.dataset.kind,b.dataset.open);return}
 if(b.dataset.favorite){toggleFavorite(b.dataset.kind,b.dataset.favorite);return}
 if(b.dataset.launch){launch(b.dataset.kind,b.dataset.launch);return}
 if(b.dataset.profileTab){profileTab(b.dataset.profileTab);return}
 if(b.dataset.share){openShare(b.dataset.share);return}
 if(b.dataset.gallery){openGallery(b.dataset.gallery);return}
 if(b.dataset.game){drawGame(b.dataset.game);return}
 if(b.dataset.copyShare){try{const r=await loadFull('shareHub',b.dataset.copyShare);await navigator.clipboard.writeText(r.body||'');toast('Đã sao chép lệnh ♡')}catch{const pre=$('.command-body');if(pre){const range=document.createRange();range.selectNodeContents(pre);const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}toast('Lệnh đã được chọn. Nhấn Ctrl/Cmd+C để sao chép nhé.')}return}
 if(Object.hasOwn(b.dataset,'tag')||b.hasAttribute('data-filter-tag-remove')){const value=b.dataset.tag??b.dataset.filterTagRemove;selectedTags=value?(selectedTags.includes(value)?selectedTags.filter(t=>t!==value):[...selectedTags,value]):[];limit=12;paintCatalogTags();catalogResults(page==='worlds'?'worlds':'characters');return}
 if(b.dataset.studioKind){if(editorDirty)saveDraft(false);studioKind=b.dataset.studioKind;studio();return}
 if(b.dataset.edit){editRecord(b.dataset.edit);return}
 if(b.dataset.visibility||b.dataset.archive){const id=b.dataset.visibility||b.dataset.archive;try{const r=await loadFull(studioKind,id);if(b.dataset.visibility)r.hidden=!r.hidden;else r.deleted=!r.deleted;await saveRecord(studioKind,{...r,_full:true});studio();toast(b.dataset.archive?(r.deleted?'Đã cất vào kho, có thể khôi phục.':'Đã đưa mục trở lại.'):'Đã đổi trạng thái hiển thị.')}catch(err){toast(err.message)}return}
 if(Object.hasOwn(b.dataset,'track')){userPaused=false;setTrack(Number(b.dataset.track));return}
 switch(b.dataset.action){
 case 'close':closeDialog();break;
 case 'menu':setPocketMenu($('#pocket-menu').hidden);break;
 case 'notice':noticeDialog();break;
 case 'notice-read-all':readAllNotices();break;
 case 'usagi-retry':galleryPage();break;
 case 'games':games();break;
 case 'games-cancel':closeDialog();break;
 case 'auto-theme':setTheme('auto');toast('Nền đang theo chế độ thiết bị.');break;
 case 'scroll-comments':$('#comments')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});$('#comments textarea[name=comment]')?.focus({preventScroll:true});break;
 case 'to-top':window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});break;
 case 'favorite-filter':onlyFav=!onlyFav;b.classList.toggle('selected',onlyFav);b.setAttribute('aria-pressed',String(onlyFav));catalogResults(page==='worlds'?'worlds':'characters');break;
 case 'clear-filters':query='';selectedTags=[];onlyFav=false;catalog(page==='worlds'?'worlds':'characters');break;
 case 'load-more':extendCatalog(page==='worlds'?'worlds':'characters',b);break;
 case 'save-note':try{const host=activeProfileHost(),r=host._record;write('burrow.note.'+host._kind+'.'+r.id,$('#private-note').value);toast('Đã cất vào sổ tay riêng ♡')}catch{toast('Chưa cất được ghi chú trên máy này.')}break;
 case 'music-toggle':if(!audio.paused){userPaused=true;audio.pause()}else{userPaused=false;tryMusic()}break;
 case 'music-expand':playerExpanded=!playerExpanded;renderMusic();break;
 case 'music-next':userPaused=false;setTrack(track+1);break;
 case 'music-prev':userPaused=false;setTrack(track-1);break;
 case 'new-record':editRecord();break;
 case 'back-to-list':if(editorDirty)saveDraft(false);studio();break;
 case 'save-draft':saveDraft();break;
 case 'restore-draft':{const key=$('#record-form').dataset.draftKey,d=drafts[key];if(d){for(const [f,,type] of SCHEMAS[studioKind]){const el=$('#field-'+f);if(el&&type!=='steps')el.value=type==='tags'?C.tags(d[f]).join(', '):type==='lines'?(d[f]||[]).join('\n'):d[f]||''}if(studioKind==='notices'){$('#field-type').dispatchEvent(new Event('change'));$('#field-targetId').value=d.targetId||''}if($('#tip-steps'))$('#tip-steps').innerHTML=(d.steps||[]).map(stepHtml).join('');$('#record-form').elements.hidden.checked=!!d.hidden;$('#record-form').elements.order.value=d.order||0;editorDirty=true;toast('Đã mở lại bản nháp.')}break;}
 case 'preview-record':{const r=collectForm();if(!r)break;if(['characters','worlds'].includes(studioKind)){openDialog('','profile-dialog');profileContent(studioKind,r)}else openDialog(`<div class="reading-copy"><p class="eyebrow">BẢN XEM TRƯỚC / CHƯA LƯU</p><h2 id="modal-title">${E(r.title||r.name)}</h2>${artwork(r)?`<img class="preview-art" src="${E(artwork(r))}" alt="Xem trước">`:''}${paragraphs(r.body||r.note||r.text||r.omen||r.blurb||'')}${(r.steps||[]).map((s,i)=>`<h3>Bước ${i+1}</h3>${paragraphs(s.text)}`).join('')}</div>`,'reading-dialog');break;}
 case 'add-step':{const root=$('#tip-steps');root.insertAdjacentHTML('beforeend',stepHtml({},root.children.length));editorDirty=true;break;}
 case 'remove-step':b.closest('.tip-editor-step').remove();editorDirty=true;break;
 case 'connect':connectDialog();break;
 case 'disconnect':loadAccountModule().then(()=>signOutAccount()).catch(()=>toast('Chưa kết nối được tài khoản.'));break;
 case 'export':exportBackup();break;
 case 'download-draft':download('O-cua-Tho-ban-nhap.json',{format:'burrow-v2-drafts',drafts});break;
 case 'publish-catalog':publishCatalog();break;
 }
});
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'){e.target.classList.add('image-failed');e.target.alt='Ảnh chưa mở được · '+(e.target.alt||'')}},true);
if(window.BURROW_PREVIEW)window.addEventListener('hashchange',navigate);else window.addEventListener('popstate',()=>{const url=internalRoute(location.href);if(url)visitRoute(url,true)});window.addEventListener('beforeunload',e=>{if(editorDirty){saveDraft(false);e.preventDefault();e.returnValue=''}});
document.addEventListener('DOMContentLoaded',()=>{
 musicInit();if(!mobileProfileMode)readCloudCatalog().catch(()=>{});header();navigate();if(mobileProfileMode)readCloudCatalog().catch(()=>{});applyTheme();
});
