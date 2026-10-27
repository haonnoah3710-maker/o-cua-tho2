import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/assets/core.js';
import {handle} from '../server.mjs';
const C=globalThis.BurrowCore;
const app=fs.readFileSync(new URL('../public/assets/app.js',import.meta.url),'utf8');
const studio=fs.readFileSync(new URL('../public/assets/studio.js',import.meta.url),'utf8');
const room=fs.readFileSync(new URL('../public/assets/usagi.js',import.meta.url),'utf8');
const saveSource=studio.slice(studio.indexOf('async function saveStudioBatch('),studio.indexOf('async function saveRecord('));
function saveHarness(owner=true){
 const writes=[],cached=[];
 const context=vm.createContext({C,KINDS:['gallery','characters','worlds','music','notices','shareHub','oracles','calls'],B:{namespace:'cms/redesign'},data:{},
  requireStudioOwner(){if(!owner)throw Error('owner-only');return{auth:{currentUser:{uid:'owner'}},db:{},dbm:{ref:(_,p)=>p,update:async(p,values)=>writes.push({p,values})}}},
  makeUsagiThumbnail:async source=>source.startsWith('data:')?'data:image/webp;base64,AAAA':source,cacheStudioData:batch=>cached.push(batch)});
 vm.runInContext(saveSource+';globalThis.save=saveStudioBatch;',context);return{save:context.save,writes,cached};
}
const photo={id:'photo_one',title:'Bé Usagi',album:'usagi',imageSource:'data:image/webp;base64,'+'A'.repeat(80000),note:'Lời kể đầy đủ về chiếc em bé.',usagiCategory:'Gấu bông',_full:true};
test('Usagi upload stores original and thumbnail outside the shared catalogue',async()=>{
 const t=saveHarness();await t.save({gallery:{photo_one:photo}});assert.equal(t.writes.length,1);
 const patch=t.writes[0].values,summary=patch['catalog/gallery/photo_one'],detail=patch['details/gallery/photo_one'];
 assert.equal(summary.imageSource,'');assert.equal(summary._usagiMedia,true);assert.equal(summary.album,'usagi');
 assert.ok(JSON.stringify(summary).length<1500);assert.equal(detail.imageSource,photo.imageSource);assert.equal(detail.thumbnail,'data:image/webp;base64,AAAA');
 assert.equal(t.cached[0].gallery.photo_one.imageSource,photo.imageSource);assert.equal(t.cached[0].gallery.photo_one._full,true);
});
test('Drive photos retain their original link and the thumbnail can use the same source',async()=>{
 const t=saveHarness(),source='https://drive.google.com/file/d/1abcdefghijABCDEFGHIJ/view';await t.save({gallery:{photo_one:{...photo,imageSource:source}}});
 const patch=t.writes[0].values;assert.equal(patch['catalog/gallery/photo_one'].imageSource,source);assert.equal(patch['details/gallery/photo_one'].imageSource,source);
});
test('only owner can publish photos; removal still clears the corresponding details',async()=>{
 const denied=saveHarness(false);await assert.rejects(denied.save({gallery:{photo_one:photo}}),/owner-only/);assert.equal(denied.writes.length,0);
 const t=saveHarness();await t.save({gallery:{photo_one:{id:'photo_one',title:'Deleted',removed:true,deleted:true}}});assert.equal(t.writes[0].values['details/gallery/photo_one'],null);
});
test('the public shelf omits old character gallery entries and nonpublic photos; likes use stable IDs',()=>{
 const gallery={photo_one:photo,old:{id:'old',title:'Old character art'},hidden:{...photo,id:'hidden',hidden:true},removed:{...photo,id:'removed',removed:true},deleted:{...photo,id:'deleted',deleted:true}};
 const context=vm.createContext({window:{},document:{addEventListener(){}},live:k=>C.sortRecords(gallery).filter(r=>!r.hidden&&!r.deleted),Map,Set});vm.runInContext(room,context);
 assert.deepEqual(Array.from(context.window.BurrowUsagi.posts(),r=>r.id),['photo_one']);
 assert.equal(context.window.BurrowUsagi.likeId(photo),context.window.BurrowUsagi.likeId({...photo,title:'Renamed'}));
});
test('opening a remote Usagi photo reads its detail rather than a bundled character detail',async()=>{
 const source=app.slice(app.indexOf('async function loadFull('),app.indexOf('function openDialog('));const reads=[];
 const context=vm.createContext({mobileProfileMode:true,data:{gallery:{photo_one:{id:'photo_one',title:'Bé',album:'usagi',_remote:true,_usagiMedia:true,updatedAt:1}}},fullCache:new Map(),mobileFullVersions:new Map(),mobileFullRequests:new Map(),window:{},B:{firebase:{databaseURL:'https://database.example'},namespace:'cms/redesign'},AbortSignal,fetch:async url=>{reads.push(url);return{ok:true,json:async()=>({imageSource:photo.imageSource,note:'Full caption'})}}});
 vm.runInContext(source+';globalThis.load=loadFull;',context);const full=await context.load('gallery','photo_one');assert.equal(full.imageSource,photo.imageSource);assert.match(reads[0],/\/details\/gallery\/photo_one\.json$/);
});
test('Usagi media is local and the shared player remains a single audio element on the gallery page',()=>{
 const html=fs.readFileSync(new URL('../public/gallery/index.html',import.meta.url),'utf8');assert.equal((html.match(/<audio\b/g)||[]).length,1);assert.match(html,/Nhà của Usagi/);
 for(const name of ['wallpaper.jpg','usagi-loop.mp4','video-poster.jpg'])assert.ok(fs.statSync(new URL('../public/assets/usagi/'+name,import.meta.url)).size>0);
 assert.match(room,/<video[^>]*autoplay loop muted playsinline/);assert.ok(fs.statSync(new URL('../public/assets/usagi/usagi-loop.mp4',import.meta.url)).size<2000000);
});
test('owner cache retains the current photo in memory while storing only lightweight metadata for the next visit',()=>{
 const source=studio.slice(studio.indexOf('function cacheStudioData('),studio.indexOf('let imageBankBulkBusy'));
 let stored;const context=vm.createContext({C,edits:{},LOCAL:'edits',KINDS:['gallery'],fullCache:new Map(),write:(_,value)=>{stored=value},rebuildData(){},refreshPlaylist(){}});
 vm.runInContext(source+';globalThis.cache=cacheStudioData;',context);context.cache({gallery:{photo_one:{...photo,_usagiMedia:true}}});
 assert.equal(stored.gallery.photo_one.imageSource,'');assert.equal(stored.gallery.photo_one._full,false);assert.equal(stored.gallery.photo_one._remote,true);
 assert.equal(context.edits.gallery.photo_one.imageSource,photo.imageSource);
});
test('the static server sends video and wallpaper with their correct media types',async()=>{
 for(const[file,type]of[['usagi-loop.mp4','video/mp4'],['wallpaper.jpg','image/jpeg']]){
  const response={status:0,headers:{},writeHead(status,headers){this.status=status;this.headers=headers},end(){}};
  await handle({url:'/assets/usagi/'+file,method:'HEAD'},response);assert.equal(response.status,200);assert.equal(response.headers['Content-Type'],type);assert.ok(Number(response.headers['Content-Length'])>0);
 }
});
