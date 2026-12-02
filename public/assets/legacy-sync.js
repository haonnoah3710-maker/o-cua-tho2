'use strict';
// Original CMS remains a live source. New design edits take precedence; no migration writes.
let legacyOverlay={},catalogSyncStarted=false,catalogPaintTimer=0,catalogPaintPending=false;
const legacyWatches=new Map(),legacyStatus=new Map();let modernWatch=null,modernStatus='idle';
const mobileCatalog=matchMedia('(max-width: 640px), (max-width: 1024px) and (pointer: coarse)').matches;
const modernKindWatches=new Map(),modernKindStatus=new Map(),catalogPaintKinds=new Set();
const catalogWaits=new Map(),catalogReleased=new Set();
// Chờ lượt dữ liệu đầu tiên, thay vì vẽ kho cũ rồi mới chèn hồ sơ xưởng lên đầu.
function catalogWaiting(k){
 if(catalogReleased.has(k))return false;
 const ready=['connected','error'].includes(mobileCatalog?modernKindStatus.get(k):modernStatus)&&['connected','error'].includes(legacyStatus.get(k));
 const pending=catalogWaits.get(k);
 if(ready||pending&&Date.now()>=pending.until){clearTimeout(pending?.timer);catalogWaits.delete(k);catalogReleased.add(k);return false}
 if(!pending){const entry={until:Date.now()+2500,timer:setTimeout(()=>{catalogWaits.delete(k);catalogReleased.add(k);queueCatalogPaint(k)},2500)};catalogWaits.set(k,entry)}
 return true;
}
function rebuildData(){data=C.merge(C.merge(C.merge(B.data,legacyOverlay),cloudOverlay),edits);if(typeof syncMusicCatalog==='function')syncMusicCatalog();refreshActorIdentity();refreshNotices()}
function queueCatalogPaint(kind){
 if(kind)catalogPaintKinds.add(kind);
 catalogPaintPending=true;clearTimeout(catalogPaintTimer);catalogPaintTimer=setTimeout(()=>{
  if(mobileCatalog&&document.body?.classList.contains('is-phone-scrolling'))return;
  if(editorDirty||$('#modal').open||typeof imageBankBulkBusy!=='undefined'&&imageBankBulkBusy)return;const focus=document.activeElement;if(focus?.matches('input,textarea,select'))return;catalogPaintPending=false;
  const kinds=new Set(catalogPaintKinds);catalogPaintKinds.clear();
  if(!mobileCatalog){header();if(page!=='letters')render();else refreshLetterTargets();return}
  if(kinds.has('settings')){if($('#header')?._catalogSettings!==JSON.stringify(settings()))header();applySiteBackground()}
  if(page==='home'){if(typeof refreshHome==='function')refreshHome();else render();return}
  if(page==='letters'){if(kinds.has('characters')||kinds.has('worlds'))refreshLetterTargets();return}
  if(page==='profile'){
   const host=$('#profile-page'),record=findProfileRecord(profileRoute.kind,decodeURIComponent(profileRoute.key||''));
   if(!host||JSON.stringify(host._catalogRecord??null)!==JSON.stringify(record??null))render();
  }else if(page==='studio'||legacyKindsForPage().some(k=>kinds.has(k))||page==='home'&&kinds.has('settings'))render();
 },70);
}
function legacyKindsForPage(){if(page==='studio')return KINDS;if(page==='home'||page==='favorites')return ['characters','worlds'];if(page==='profile')return [profileRoute.kind];if(page==='letters'||mobileCatalog&&page==='requests')return ['characters','worlds'];return KINDS.includes(page)?[page]:[]}
function ensureModernKinds(kinds){
 return Promise.all([...new Set(kinds.map(k=>k==='hero'?'settings':k))].filter(k=>k==='settings'||KINDS.includes(k)).map(k=>{
  if(modernKindWatches.has(k))return modernKindWatches.get(k).first;
  let resolveFirst,rejectFirst;const first=new Promise((resolve,reject)=>{resolveFirst=resolve;rejectFirst=reject}),entry={first,stop:null,resolve:resolveFirst};modernKindWatches.set(k,entry);modernKindStatus.set(k,'loading');
  getPublicDatabase().then(({dbm,db})=>{
   if(modernKindWatches.get(k)!==entry)return;
   entry.stop=dbm.onValue(dbm.ref(db,B.namespace+'/catalog/'+k),snapshot=>{
    if(modernKindWatches.get(k)!==entry)return;
    cloudOverlay[k]=snapshot.val()||{};modernKindStatus.set(k,'connected');remoteReady=true;rebuildData();
    if(k==='settings'&&!savedTheme&&!read('burrow.themeChoice',null))themeChoice=settings().theme||'day';queueCatalogPaint(k);resolveFirst();
   },err=>{modernKindStatus.set(k,'error');queueCatalogPaint(k);rejectFirst(err)});
  }).catch(err=>{modernKindStatus.set(k,'error');queueCatalogPaint(k);rejectFirst(err)});
  return first;
 }));
}
function ensureLegacyKinds(kinds){
 const modern=mobileCatalog?ensureModernKinds(kinds):Promise.resolve();
 const tasks=kinds.filter(k=>KINDS.includes(k)||k==='hero').map(k=>{
  if(legacyWatches.has(k))return legacyWatches.get(k).first;if(legacyStatus.get(k)==='error')return Promise.resolve();
  let resolveFirst,rejectFirst;const first=new Promise((resolve,reject)=>{resolveFirst=resolve;rejectFirst=reject}),entry={first,stop:null};legacyWatches.set(k,entry);legacyStatus.set(k,'loading');
  getPublicDatabase().then(({dbm,db})=>{
   entry.stop=dbm.onValue(dbm.ref(db,'cms/'+k),snapshot=>{
    const raw=snapshot.val();if(k==='hero'){if(raw&&typeof raw.logoImageSource==='string')legacyOverlay.settings={...legacyOverlay.settings,logoImageSource:raw.logoImageSource}}
    else legacyOverlay[k]=C.normalizeLegacy(k,raw,B.data[k],B.originalSite);
    legacyStatus.set(k,'connected');rebuildData();if(!mobileCatalog)fullCache.clear();queueCatalogPaint(k==='hero'?'settings':k);resolveFirst();
   },err=>{legacyStatus.set(k,'error');legacyWatches.delete(k);queueCatalogPaint(k);rejectFirst(err)});
  }).catch(err=>{legacyStatus.set(k,'error');legacyWatches.delete(k);queueCatalogPaint(k);rejectFirst(err)});
  return first;
 });return Promise.all([modern,...tasks]);
}
async function startCatalogSync(){
 if(catalogSyncStarted){ensureLegacyKinds(legacyKindsForPage()).catch(()=>{});return}catalogSyncStarted=true;modernStatus='loading';
 ensureLegacyKinds(['hero','music','notices',...legacyKindsForPage()]).catch(()=>{});
 if(mobileCatalog)return;
 try{const {dbm,db}=await getPublicDatabase();modernWatch=dbm.onValue(dbm.ref(db,B.namespace+'/catalog'),snapshot=>{
  modernStatus='connected';cloudOverlay=snapshot.val()||{};rebuildData();remoteReady=true;fullCache.clear();if(!savedTheme&&!read('burrow.themeChoice',null))themeChoice=settings().theme||'day';queueCatalogPaint();
 },()=>{modernStatus='error';queueCatalogPaint()})}catch{modernStatus='error';queueCatalogPaint()}
}
function stopCatalogSync(){for(const entry of legacyWatches.values())entry.stop?.();legacyWatches.clear();legacyStatus.clear();modernWatch?.();modernWatch=null;for(const entry of modernKindWatches.values()){entry.stop?.();entry.resolve()}modernKindWatches.clear();modernKindStatus.clear();catalogSyncStarted=false;modernStatus='idle';clearTimeout(catalogPaintTimer);catalogPaintKinds.clear();for(const wait of catalogWaits.values())clearTimeout(wait.timer);catalogWaits.clear()}
window.addEventListener('pagehide',stopCatalogSync);window.addEventListener('pageshow',e=>{if(e.persisted)startCatalogSync()});

document.addEventListener('focusout',()=>{if(catalogPaintPending&&!editorDirty)queueCatalogPaint()});

document.addEventListener('burrow:scroll-state',()=>{if(catalogPaintPending&&!document.body.classList.contains('is-phone-scrolling'))queueCatalogPaint()});
