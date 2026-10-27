import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/assets/core.js';
const app=fs.readFileSync(new URL('../public/assets/app.js',import.meta.url),'utf8');
const sync=fs.readFileSync(new URL('../public/assets/legacy-sync.js',import.meta.url),'utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const kinds=['characters','worlds','gallery','shareHub','music','notices','oracles','calls'];
const person={id:'one',name:'One',updatedAt:1,_remote:true};
function bootSync(mobile=true){
 const watches=new Map(),reads=[],stops=[],timers=new Map(),calls={render:0,header:0,background:0,letters:0,music:0};let timerId=0;
 const host={_catalogRecord:person},modal={open:false};
 const dbm={ref:(_,path)=>path,onValue:(path,fn,error)=>{reads.push(path);watches.set(path,{fn,error});return()=>{stops.push(path);watches.delete(path)}}};
 const context=vm.createContext({console,Date,Promise,Map,Set,JSON,C:globalThis.BurrowCore,B:{namespace:'cms/redesign',data:{characters:{one:person},worlds:{},settings:{},music:{}}},KINDS:kinds,
  matchMedia:()=>({matches:mobile}),getPublicDatabase:async()=>({dbm,db:{}}),data:{characters:{one:person}},edits:{},cloudOverlay:{},fullCache:new Map([['characters:one',{opening:'cached'}]]),savedTheme:'day',themeChoice:'day',settings:()=>context.data.settings||{},read:(_,fallback)=>fallback,
  page:'profile',profileRoute:{kind:'characters',key:'one'},editorDirty:false,remoteReady:false,refreshActorIdentity(){},refreshNotices(){},syncMusicCatalog(){calls.music++},
  $:q=>q==='#modal'?modal:q==='#profile-page'?host:null,document:{activeElement:{matches:()=>false},addEventListener(){}},window:{addEventListener(){}},
  findProfileRecord:(kind,key)=>context.data[kind]?.[key],header(){calls.header++},applySiteBackground(){calls.background++},refreshLetterTargets(){calls.letters++},
  render(){calls.render++;host._catalogRecord=context.data[context.profileRoute.kind]?.[context.profileRoute.key]||null},
  setTimeout(fn,ms){const id=++timerId;timers.set(id,{fn,ms});return id},clearTimeout(id){timers.delete(id)}});
 vm.runInContext(sync+';globalThis.api={startCatalogSync,stopCatalogSync,ensureLegacyKinds,catalogWaiting,queueCatalogPaint,legacyKindsForPage,states:()=>({modern:[...modernKindStatus],legacy:[...legacyStatus]})};',context);
 return {context,api:context.api,watches,reads,stops,calls,host,modal,emit(path,value){assert.ok(watches.has(path),path);watches.get(path).fn({val:()=>value})},paint(){for(const[id,timer]of [...timers])if(timer.ms===70){timers.delete(id);timer.fn()}},fail(path){watches.get(path).error(Error('offline'))}};
}
test('phone cold profile subscribes only to its own content and shared header/music; desktop keeps original root subscription',async()=>{
 const mobile=bootSync();await mobile.api.startCatalogSync();await flush();
 assert.ok(mobile.reads.includes('cms/redesign/catalog/characters'));assert.ok(mobile.reads.includes('cms/characters'));
 assert.ok(!mobile.reads.includes('cms/redesign/catalog'));assert.ok(!mobile.reads.some(x=>/worlds|gallery|shareHub/.test(x)));
 const world=bootSync();world.context.profileRoute.kind='worlds';await world.api.startCatalogSync();await flush();
 assert.ok(world.reads.includes('cms/redesign/catalog/worlds'));assert.ok(!world.reads.some(x=>x.endsWith('/characters')));
 const desktop=bootSync(false);await desktop.api.startCatalogSync();await flush();
 assert.ok(desktop.reads.includes('cms/redesign/catalog'));assert.equal(desktop.reads.filter(x=>x.startsWith('cms/redesign/catalog/')).length,0);
});
test('phone filter waits for the matching modern and legacy kind, independently of music readiness',async()=>{
 const t=bootSync();await t.api.startCatalogSync();await flush();
 t.emit('cms/redesign/catalog/music',{});t.emit('cms/music',{});t.emit('cms/characters',{one:person});
 assert.equal(t.api.catalogWaiting('characters'),true);
 t.emit('cms/redesign/catalog/characters',{one:person});assert.equal(t.api.catalogWaiting('characters'),false);
});
test('music, notices and unrelated character changes leave the current phone profile and detail cache intact',async()=>{
 const t=bootSync();await t.api.startCatalogSync();await flush();
 t.emit('cms/redesign/catalog/music',{});t.emit('cms/music',{});t.emit('cms/redesign/catalog/notices',{new:{id:'new',title:'New'}});t.paint();
 assert.equal(t.calls.render,0);assert.ok(t.context.fullCache.has('characters:one'));
 t.emit('cms/redesign/catalog/characters',{one:person,two:{id:'two',name:'Two'}});t.paint();assert.equal(t.calls.render,0);
 t.emit('cms/redesign/catalog/characters',{one:{...person,name:'Updated',updatedAt:2}});t.paint();assert.equal(t.calls.render,1);
});
test('phone navigation adds the next kind once and workshop still loads all editable collections',async()=>{
 const t=bootSync();await t.api.startCatalogSync();await flush();
 t.context.page='worlds';t.api.ensureLegacyKinds(t.api.legacyKindsForPage()).catch(()=>{});await flush();
 t.api.ensureLegacyKinds(['worlds']).catch(()=>{});await flush();assert.equal(t.reads.filter(x=>x==='cms/redesign/catalog/worlds').length,1);
 t.context.page='studio';t.api.ensureLegacyKinds(t.api.legacyKindsForPage()).catch(()=>{});await flush();
 for(const kind of kinds)assert.ok(t.reads.includes('cms/redesign/catalog/'+kind),kind);
 t.api.stopCatalogSync();assert.equal(t.watches.size,0);assert.ok(t.stops.includes('cms/redesign/catalog/worlds'));
});
test('phone settings keep background updates and pending profile edits survive a modal',async()=>{
 const t=bootSync();await t.api.startCatalogSync();await flush();
 t.emit('cms/redesign/catalog/settings',{pageName:'Page'});t.paint();assert.equal(t.calls.background,1);assert.equal(t.calls.render,0);
 t.modal.open=true;t.emit('cms/redesign/catalog/characters',{one:{...person,updatedAt:2}});t.paint();assert.equal(t.calls.render,0);
 t.modal.open=false;t.api.queueCatalogPaint();t.paint();assert.equal(t.calls.render,1);
});
test('desktop still repaints and clears its detail cache on the original live updates',async()=>{
 const t=bootSync(false);await t.api.startCatalogSync();await flush();
 t.emit('cms/redesign/catalog',{characters:{one:person},music:{}});t.paint();assert.equal(t.calls.render,1);assert.equal(t.context.fullCache.size,0);
});

const fullSource=app.slice(app.indexOf('async function loadFull('),app.indexOf('function openDialog(',app.indexOf('async function loadFull(')));
function bootFull(mobile=true){
 const pending=[],reads=[];const context=vm.createContext({console,Promise,Map,AbortSignal,encodeURIComponent,mobileProfileMode:mobile,data:{characters:{one:{...person}}},B:{firebase:{databaseURL:'https://database.example'},namespace:'cms/redesign'},window:{},fullCache:new Map(),mobileFullRequests:new Map(),mobileFullVersions:new Map(),
  fetch(url){reads.push(url);return new Promise((resolve,reject)=>pending.push({resolve,reject}))}});
 vm.runInContext(fullSource+';globalThis.load=loadFull;',context);
 return {context,reads,pending,load:context.load,resolve(index,value){pending[index].resolve({ok:true,json:async()=>value})}};
}
test('phone concurrent opens share one detail request and repeated opens reuse the finished result',async()=>{
 const t=bootFull(),a=t.load('characters','one'),b=t.load('characters','one');assert.equal(t.reads.length,1);
 t.resolve(0,{opening:'Scene'});assert.equal((await a).opening,'Scene');assert.equal((await b).opening,'Scene');
 assert.equal((await t.load('characters','one')).opening,'Scene');assert.equal(t.reads.length,1);
});
test('a remade phone profile fetches new detail; an older response cannot replace the new cache',async()=>{
 const t=bootFull(),old=t.load('characters','one');t.context.data.characters.one={...person,updatedAt:2};const fresh=t.load('characters','one');assert.equal(t.reads.length,2);
 t.resolve(1,{opening:'Fresh'});await fresh;t.resolve(0,{opening:'Old'});await old;
 assert.equal((await t.load('characters','one')).opening,'Fresh');assert.equal(t.reads.length,2);
});
test('failed phone details can be retried; legacy full records need no extra read',async()=>{
 const t=bootFull(),first=t.load('characters','one');t.pending[0].reject(Error('network'));await assert.rejects(first,/network/);
 const second=t.load('characters','one');t.resolve(1,{opening:'Recovered'});assert.equal((await second).opening,'Recovered');
 t.context.data.characters.one={...person,_full:true,opening:'Legacy'};assert.equal((await t.load('characters','one')).opening,'Legacy');assert.equal(t.reads.length,2);
});
test('desktop detail requests keep their existing behavior',async()=>{
 const t=bootFull(false),a=t.load('characters','one'),b=t.load('characters','one');assert.equal(t.reads.length,2);t.resolve(0,{opening:'A'});t.resolve(1,{opening:'A'});await Promise.all([a,b]);
 assert.equal((await t.load('characters','one')).opening,'A');assert.equal(t.reads.length,2);
});
test('app startup works without mobileCatalog from legacy-sync and resolves phone routes before loading the catalogue',()=>{
 const source=app.match(/^const mobileProfileMode=.*$/m)[0]+'\n'+app.slice(app.lastIndexOf("document.addEventListener('DOMContentLoaded',()=>{"));
 for(const mobile of [true,false]){
  let ready;const loaded=[],painted=[];const context=vm.createContext({matchMedia:()=>({matches:mobile}),page:'home',document:{addEventListener:(_,fn)=>{ready=fn}},musicInit(){},header(){painted.push('header')},navigate(){context.page='profile';painted.push('profile')},applyTheme(){painted.push('theme')},readCloudCatalog(){loaded.push(context.page);return Promise.resolve()}});
  vm.runInContext(source,context);ready();assert.deepEqual(loaded,[mobile?'profile':'home']);
  assert.deepEqual(painted,['header','profile','theme']);assert.equal('mobileCatalog' in context,false);
 }
});
