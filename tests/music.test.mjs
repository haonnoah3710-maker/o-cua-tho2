import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/assets/core.js';

const root=new URL('../',import.meta.url);
const app=fs.readFileSync(new URL('public/assets/app.js',root),'utf8');
const start=app.indexOf("const audio=$('#audio');"),end=app.indexOf('async function readCloudCatalog()',start);
const source=app.slice(start,end);
const songs=[0,1,2,3].map(i=>({id:'song_'+i,title:'Bài '+i,src:'https://cdn.example/song'+i+'.mp3'}));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function target(){
 const listeners=new Map();return {addEventListener(type,fn,options={}){const all=listeners.get(type)||[];all.push({fn,once:options.once});listeners.set(type,all)},removeEventListener(type,fn){listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn))},fire(type,event={}){const all=[...(listeners.get(type)||[])];listeners.set(type,all.filter(x=>!x.once));for(const x of all)x.fn(event)}};
}
function boot({local=new Map(),session=new Map(),records=songs,random=0,now=1800000000000,waiting=false,brokenStorage=false,playError='',holdMusic=false}={}){
 const audio=Object.assign(target(),{_src:'',paused:true,currentTime:0,duration:180,volume:.5,muted:false,loads:[],plays:0,
  getAttribute(k){return k==='src'?this._src||null:null},removeAttribute(k){if(k==='src'){this._src='';this.currentTime=0}},
  async play(){this.plays++;if(state.playError){const err=Error(state.playError);err.name=state.playError;throw err}this.paused=false;this.fire('play')},
  pause(){if(!this.paused){this.paused=true;this.fire('pause')}}});
 Object.defineProperty(audio,'src',{get(){return this._src},set(v){this._src=v;this.currentTime=0;this.loads.push(v)}});
 const nodes=new Map([['#audio',audio],['#music',{innerHTML:''}]]);
 for(const id of ['#volume','#volume-value','#music-seek'])nodes.set(id,Object.assign(target(),{textContent:''}));
 const state={records,waiting,playError,now},held=[],recordMap=()=>Object.fromEntries(state.records.map(r=>[r.id,r]));
 const safeUrl=v=>{try{const u=new URL(String(v).trim());return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
 const context=vm.createContext({console,URL,setTimeout,clearTimeout,AbortSignal,matchMedia:()=>({matches:false}),mobileProfileMode:false,
  Date:class extends Date{static now(){return state.now}},Math:Object.assign(Object.create(Math),{random:()=>random}),
  sessionStorage:{getItem:k=>{if(brokenStorage)throw Error('blocked');return session.get(k)||null},setItem:(k,v)=>{if(brokenStorage)throw Error('blocked');session.set(k,v)}},
  read:(k,f)=>{try{return JSON.parse(local.get(k))??f}catch{return f}},write:(k,v)=>{if(brokenStorage)throw Error('blocked');local.set(k,JSON.stringify(v))},
  C:globalThis.BurrowCore,
  B:{originalSite:'https://o-cua-tho.ai.studio',namespace:'cms/redesign',firebase:{databaseURL:'https://database.example'},data:{music:recordMap()}},location:{origin:'https://web.example'},data:{music:recordMap()},edits:{},cloudOverlay:{},
  fetch:url=>{const response={ok:true,json:async()=>url.includes('/catalog/music')?recordMap():{}};return holdMusic?new Promise(resolve=>held.push(()=>resolve(response))):Promise.resolve(response)},
  live:()=>state.records.filter(x=>!x.hidden&&!x.deleted),catalogWaiting:k=>{assert.equal(k,'music');return state.waiting},
  settings:()=>({musicVolume:.5}),$:k=>nodes.get(k)||null,E:String,num:n=>String(n).padStart(2,'0'),musicNoteGlyph:'♪',UI_ICONS:{},
  updateMusicProgress(){},positionMusic(){},document:Object.assign(target(),{hidden:false}),window:target()});
 vm.runInContext(source+`;globalThis.api={musicInit,setMusicCatalog,refreshPlaylist,persistMusic,setTrack,tryMusic,musicSource,renderMusic,current:()=>playlist[track],state:()=>({track,userPaused,musicStarting,musicWaiting}),pause:()=>{userPaused=true;audio.pause()},resume:()=>{userPaused=false;return tryMusic()}}`,context);
 const api=context.api;let currentRecords=records;Object.defineProperty(state,'records',{get:()=>currentRecords,set:value=>{currentRecords=value;context.data.music=recordMap();api.setMusicCatalog(recordMap())}});
 api.musicInit();return {audio,api,state,local,session,context,nodes,releaseMusic:()=>held.splice(0).forEach(fn=>fn()),html:()=>nodes.get('#music').innerHTML};
}

test('new visits choose every eligible song, not always the first',async()=>{
 const seen=new Set();
 for(const random of [0,.26,.51,.76]){const t=boot({random});await flush();seen.add(t.api.current().id);assert.equal(t.audio.currentTime,0);assert.ok(t.audio.volume>0);assert.equal(t.audio.muted,false)}
 assert.equal(seen.size,4);
});
test('a new tab chooses a different song from the last visit when possible',async()=>{
 const local=new Map();const first=boot({local,random:0});await flush();first.audio.currentTime=48;first.api.persistMusic();
 const next=boot({local,random:0});await flush();assert.notEqual(next.api.current().id,first.api.current().id);assert.equal(next.audio.currentTime,0);
});
test('physical page navigation resumes the selected song by ID despite reordering',async()=>{
 const local=new Map(),session=new Map();const first=boot({local,session,random:.76});await flush();first.audio.currentTime=53;first.audio.volume=.72;first.api.persistMusic();
 const next=boot({local,session,records:[...songs].reverse(),random:0});await flush();next.audio.fire('loadedmetadata');
 assert.equal(next.api.current().id,first.api.current().id);assert.equal(next.audio.currentTime,53);assert.equal(next.audio.volume,.72);
 assert.equal(next.audio.loads.length,1);
 next.api.refreshPlaylist();assert.equal(next.audio.loads.length,1,'catalogue refresh does not restart audio');
});
test('manual song selection, previous/next and pause persist through navigation',async()=>{
 const local=new Map(),session=new Map();const first=boot({local,session});await flush();first.api.setTrack(2);await flush();first.audio.currentTime=35;first.api.pause();
 const next=boot({local,session});await flush();next.audio.fire('loadedmetadata');assert.equal(next.api.current().id,'song_2');assert.equal(next.audio.currentTime,35);assert.equal(next.audio.plays,0);assert.equal(next.api.state().userPaused,true);
 await next.api.resume();assert.equal(next.audio.paused,false);next.api.setTrack(3);await flush();assert.equal(next.api.current().id,'song_3');next.api.setTrack(4);await flush();assert.equal(next.api.current().id,'song_0');
});
test('expired visits start fresh without repeating the previous song',async()=>{
 const local=new Map(),session=new Map();const first=boot({local,session});await flush();first.api.pause();
 const next=boot({local,session,now:first.state.now+31*60*1000});await flush();assert.notEqual(next.api.current().id,first.api.current().id);assert.equal(next.api.state().userPaused,false);assert.equal(next.audio.plays,1);
});
test('the small music feed starts playback while the main catalogue is still waiting',async()=>{
 const added={id:'new_from_studio',title:'Nhạc mới',src:'https://cdn.example/new.mp3'};
 const t=boot({waiting:true,records:[...songs,added],random:.99});await flush();assert.equal(t.api.current().id,'new_from_studio');assert.equal(t.audio.plays,1);assert.equal(t.state.waiting,true);
 t.state.records=[{id:'later',title:'Thêm nữa',src:'https://cdn.example/later.mp3'},...t.state.records];t.api.refreshPlaylist();assert.equal(t.api.current().id,'new_from_studio');assert.equal(t.audio.loads.length,1);
});
test('empty, single-song and hidden/deleted catalogues behave correctly',async()=>{
 const empty=boot({records:[]});await flush();assert.equal(empty.audio.plays,0);assert.doesNotMatch(empty.html(),/Đang nhận playlist/);
 empty.state.records=[songs[1]];empty.api.refreshPlaylist();await flush();assert.equal(empty.api.current().id,'song_1');
 const local=empty.local;const one=boot({local,records:[songs[1],{...songs[0],hidden:true},{...songs[2],deleted:true}]});await flush();assert.equal(one.api.current().id,'song_1');assert.equal(one.audio.plays,1);
});
test('legacy saved positions are supported for avoiding repeat, but new visits start at zero',async()=>{
 const local=new Map([['burrow.music',JSON.stringify({track:0,time:88,volume:.25})]]);const t=boot({local});await flush();assert.equal(t.api.current().id,'song_1');assert.equal(t.audio.currentTime,0);assert.equal(t.audio.volume,.25);
});
test('storage denial and malformed session data do not break playback',async()=>{
 const blocked=boot({brokenStorage:true});await flush();assert.equal(blocked.audio.plays,1);blocked.api.persistMusic();
 const bad=boot({session:new Map([['burrow.music.visit','{invalid']])});await flush();assert.equal(bad.audio.plays,1);
});
test('deleted songs or edited URLs do not restore an unrelated old seek position',async()=>{
 const local=new Map(),session=new Map();const old=boot({local,session});await flush();old.audio.currentTime=75;old.api.persistMusic();
 const changed=boot({local,session,records:[{...songs[0],src:'https://cdn.example/changed.mp3'},songs[1]]});await flush();changed.audio.fire('loadedmetadata');assert.equal(changed.api.current().id,'song_0');assert.equal(changed.audio.currentTime,0);
 const deleted=boot({local,session,records:[songs[1],songs[2]]});await flush();assert.notEqual(deleted.api.current().id,'song_0');assert.equal(deleted.audio.currentTime,0);
});
test('Drive fix, autoplay permission, failed-link replacement and stale play requests survive',async()=>{
 const song={id:'drive',title:'Backseat',src:'https://drive.google.com/file/d/1SWmDtv8r5Kr96VFta_qfWuqV2l6qm8jY/view?usp=sharing'};
 const t=boot({records:[song],playError:'NotAllowedError'});await flush();assert.equal(t.audio.src,'https://o-cua-tho.ai.studio/audio/1SWmDtv8r5Kr96VFta_qfWuqV2l6qm8jY');assert.match(t.html(),/Chạm nút phát/);assert.doesNotMatch(t.html(),/Chưa tải được nhạc/);
 t.state.playError='NotSupportedError';await t.api.tryMusic();assert.match(t.html(),/Chưa tải được nhạc/);
 t.state.playError='';t.state.records=[{...song,src:'https://cdn.example/fixed.mp3'}];t.api.refreshPlaylist();await flush();assert.equal(t.audio.src,'https://cdn.example/fixed.mp3');assert.match(t.html(),/Đang phát/);
 let rejectOld;t.audio.play=()=>new Promise((resolve,reject)=>{rejectOld=reject});const pending=t.api.tryMusic();
 t.audio.play=async()=>{t.audio.paused=false;t.audio.fire('play')};t.state.records=[{...song,src:'https://cdn.example/newer.mp3'}];t.api.refreshPlaylist();await flush();const err=Error('old');err.name='NotSupportedError';rejectOld(err);await pending;assert.doesNotMatch(t.html(),/Chưa tải được nhạc/);
});
test('a cached playlist starts without waiting for either network or page content',async()=>{
 const cache={updatedAt:1800000000000,records:Object.fromEntries(songs.map(r=>[r.id,r]))};
 const t=boot({local:new Map([['burrow.music.playlist.v1',JSON.stringify(cache)]]),holdMusic:true,waiting:true});await flush();assert.equal(t.audio.plays,1);assert.equal(t.state.waiting,true);const loads=t.audio.loads.length;t.releaseMusic();await flush();assert.equal(t.audio.loads.length,loads);
});
test('an early user gesture is not lost while the music feed is loading',async()=>{
 const t=boot({holdMusic:true,playError:'NotAllowedError'});const event={target:{closest:()=>null}};
 t.context.document.fire('pointerup',event);t.releaseMusic();await flush();assert.match(t.html(),/Chạm nút phát/);t.state.playError='';t.context.document.fire('pointerup',event);await flush();assert.equal(t.audio.paused,false);
});
test('live music updates run even while a dialog blocks catalogue painting',async()=>{
 for(const mobile of [false,true]){
 const t=boot({holdMusic:true});t.nodes.set('#modal',{open:true});Object.assign(t.context,{editorDirty:false,refreshActorIdentity(){},refreshNotices(){}});
 t.context.matchMedia=()=>({matches:mobile});t.context.mobileProfileMode=mobile;
 vm.runInContext(fs.readFileSync(new URL('../public/assets/legacy-sync.js',import.meta.url),'utf8')+`;modernStatus='connected';modernKindStatus.set('music','connected');legacyStatus.set('music','connected');cloudOverlay.music={fresh:{id:'fresh',title:'Nhạc mới',src:'https://cdn.example/fresh.mp3',order:-100}};rebuildData();queueCatalogPaint();`,t.context);
 await flush();assert.equal(t.api.current().id,'fresh');assert.equal(t.audio.plays,1);t.releaseMusic();await flush();assert.equal(t.api.current().id,'fresh','a late REST response must not replace a newer live snapshot');
 }
});
