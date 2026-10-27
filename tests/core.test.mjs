import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../public/assets/core.js';
import {handle} from '../server.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const C=globalThis.BurrowCore;
test('Vietnamese search is accent insensitive, including đ',()=>{
 assert.equal(C.search({name:'Kỷ Vô Chước',tags:['Sư Đồ Luyến']},'ky vo chuoc'),true);
 assert.equal(C.search({name:'Thế giới',tags:['Đời thường']},'doi thuong'),true);
});
test('public cards omit full scenes, while export retains full scenes',()=>{
 const r={id:'abc',name:'Một thế giới',opening:'Cảnh mở đầu rất dài',backstory:'Plot đầy đủ',tags:['Cổ Trang']};
 const s=C.summary(r);assert.equal(s.opening,undefined);assert.equal(s._opening,true);
 assert.deepEqual({...s,...C.detail(r)}.opening,r.opening);
 assert.equal(r.opening,'Cảnh mở đầu rất dài');
});
test('URLs cannot execute JavaScript or escape the local asset tree',()=>{
 for(const s of ['javascript:alert(1)','data:text/html,hi','file:///etc/passwd','assets/../../secret'])assert.equal(C.safeUrl(s,true),'');
 assert.equal(C.safeUrl('https://aistudio.google.com/'),'https://aistudio.google.com/');
 assert.equal(C.safeUrl('assets/img/a.webp',true),'assets/img/a.webp');
 assert.equal(C.escape('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
});
test('day/night follows system only when Auto is selected',()=>{
 assert.equal(C.resolveTheme('day',true),'day');assert.equal(C.resolveTheme('night',false),'night');
 assert.equal(C.resolveTheme('auto',true),'night');assert.equal(C.resolveTheme('auto',false),'day');
});
test('Drive image links resolve consistently on every physical page',()=>{
 const id='1abcdefghijABCDEFGHIJ';
 for(const url of [`https://drive.google.com/file/d/${id}/view?usp=sharing`,`https://drive.google.com/open?id=${id}`,`https://drive.google.com/uc?export=view&id=${id}`]){
  assert.equal(C.driveId(url),id);assert.equal(C.mediaUrl(url,{},'https://old.example',false),'/image/'+id);
  assert.equal(C.mediaUrl(url,{},'https://old.example',true),'https://old.example/image/'+id);
 }
 assert.equal(C.mediaUrl('photo',{'photo':'assets/img/local.webp'}),'/assets/img/local.webp');
 assert.equal(C.mediaUrl('https://example.com/image?id='+id),'https://example.com/image?id='+id);
 assert.equal(C.driveId('https://drive.google.com/drive/folders/'+id),'');
 assert.equal(C.mediaUrl('javascript:bad()'),'');
});
test('music always starts with a nonzero finite volume',()=>{
 for(const v of [0,-2,undefined,'bad',NaN,Infinity])assert.ok(C.initialVolume(v)>0&&C.initialVolume(v)<=1);
 assert.equal(C.initialVolume(.5),.5);
});
test('archiving is reversible and preserves the original record identity',()=>{
 const orig={characters:{stable_id:{id:'stable_id',name:'Một nhân vật',opening:'Cảnh mở'}}};
 const archived=C.merge(orig,{characters:{stable_id:{...orig.characters.stable_id,deleted:true}}});
 assert.equal(archived.characters.stable_id.opening,'Cảnh mở');assert.equal(orig.characters.stable_id.deleted,undefined);
 const restored=C.merge(archived,{characters:{stable_id:{...archived.characters.stable_id,deleted:false}}});assert.equal(restored.characters.stable_id.deleted,false);
});
test('backup imports reject malformed data without destructive writes',()=>{
 assert.throws(()=>C.validateImport({format:'wrong',data:{}}));
 assert.throws(()=>C.validateImport({format:'burrow-v2',data:{characters:{'bad/key':{name:'Invalid'}}}}));
 assert.throws(()=>C.validateImport({format:'burrow-v2',data:{characters:{safe:{name:'Bad URL',invocationUrl:'javascript:bad()'}}}}));
 const out=C.validateImport({format:'burrow-v2',data:{characters:{safe:{name:'Nhân vật',opening:'Cảnh nguyên vẹn'}}}});assert.equal(out.characters.safe.opening,'Cảnh nguyên vẹn');
});
test('shipped catalogue has all 25 profiles and valid local artwork',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../public/assets/catalog.js',import.meta.url),'utf8'),context);
 const b=context.window.BURROW_BOOT;assert.equal(Object.keys(b.data.characters).length,15);assert.equal(Object.keys(b.data.worlds).length,10);
 assert.equal(b.namespace,'cms/redesign');
 for(const [src,file] of Object.entries(b.assets)){assert.ok(src.startsWith('https://'));assert.ok(fs.existsSync(new URL('../public/'+file,import.meta.url)));}
 for(const k of ['characters','worlds','shareHub'])for(const [id,r] of Object.entries(b.data[k])){
  assert.ok(fs.existsSync(new URL('../public/assets/details/'+id+'.json',import.meta.url)));C.validateRecord(k,JSON.parse(JSON.stringify(r)));
 }
 const oracle=Object.values(b.data.oracles)[0];assert.equal(typeof oracle.hidden,'boolean');assert.equal(typeof oracle.hiddenMeaning,'string');
});
test('server serves source and blocks writes without a network listener',async()=>{
 function response(){return{status:0,body:'',headers:{},writeHead(s,h={}){this.status=s;this.headers=h},end(s=''){this.body+=s}}}
 let res=response();await handle({url:'/api',method:'POST'},res);assert.equal(res.status,405);
 res=response();await handle({url:'/%ZZ',method:'GET'},res);assert.equal(res.status,400);
 res=response();await handle({url:'/assets/not-present.js',method:'GET'},res);assert.equal(res.status,404);
 res=response();await handle({url:'/',method:'HEAD'},res);assert.equal(res.status,200);assert.match(res.headers['Content-Type'],/text\/html/);
 res=response();await handle({url:'/assets/app.js',method:'HEAD'},res);assert.equal(res.status,200);assert.match(res.headers['Content-Type'],/javascript/);
 res=response();await handle({url:'/characters/',method:'HEAD'},res);assert.equal(res.status,200);assert.notEqual(res.headers['Content-Length'],fs.statSync(new URL('../public/index.html',import.meta.url)).size);
 res=response();await handle({url:'/studio/',method:'HEAD'},res);assert.equal(res.status,200);
 res=response();await handle({url:'/char/a-new-character/',method:'HEAD'},res);assert.equal(res.status,200);
});
test('each section and profile has its own page; studio code loads only in the studio',()=>{
 const root=fileURLToPath(new URL('../public/',import.meta.url));
 const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)]);
 const pages=walk(root).filter(p=>p.endsWith('.html'));assert.equal(pages.length,34);assert.ok(pages.includes(path.join(root,'requests/index.html')));
 for(const file of pages){
  const text=fs.readFileSync(file,'utf8');
  for(const m of text.matchAll(/(?:src|href)="(\/assets\/[^"#]+)"/g))assert.ok(fs.existsSync(path.join(root,m[1].split('?')[0])),m[1]);
  assert.equal(text.includes('/assets/studio.js'),file===path.join(root,'studio/index.html'));
 }
 const app=fs.readFileSync(new URL('../public/assets/app.js',import.meta.url),'utf8');
 assert.ok(app.includes('href="/characters/"'));assert.ok(app.includes('href="/worlds/"'));assert.ok(app.includes('href="/studio/"'));
 assert.equal(app.includes('href="#characters"'),false);
 assert.ok(fs.readFileSync(path.join(root,'worlds/index.html'),'utf8').includes('Kho thế giới mở'));
});
test('public IDs preserve original Firebase keys and normalize Vietnamese NFC',()=>{
 const name='Kỷ Vô Chước',key='character-'+Buffer.from(name.normalize('NFC')).toString('base64url');
 assert.equal(C.publicEntityId('character',name),key);
 assert.equal(C.publicEntityId('character',name.normalize('NFD')),key);
 assert.notEqual(C.publicEntityId('world',name),key);
});
test('live ranking uses authoritative hearts and the old three-point launch score',()=>{
 const records=[{id:'a',name:'A',systemName:'A'},{id:'b',name:'B',systemName:'B'},{id:'c',name:'C',systemName:'C',hidden:true}];
 const a=C.publicEntityId('character','A'),b=C.publicEntityId('character','B');
 const ranked=C.rankRecords(records.slice(0,2),'characters',{[a]:{likes:100,launches:2},[b]:{likes:0,launches:3}},{[a]:1,[b]:2});
 assert.deepEqual(ranked.map(x=>x.id),['b','a']);assert.equal(ranked[0].score,11);assert.equal(ranked[1].score,7);
 assert.deepEqual(C.rankRecords(records.slice(0,2),'characters').map(x=>x.id),['a','b']);
 assert.equal(C.rankRecords(records.slice(0,1),'characters')[0].likes,null);
});
test('original CMS records remain compatible with live imports and tombstones',()=>{
 const base={a:{id:'a',name:'Tên cũ',opening:'Cảnh cũ'},b:{id:'b',name:'Đã bỏ'}};
 const out=C.normalizeLegacy('characters',{a:{name:'Tên mới (Coming Soon)',systemName:'Tên cũ',opening:'Cảnh mới'}},base);
 assert.equal(out.a.name,'Tên mới');assert.equal(out.a.displayStatus,'Coming Soon');assert.equal(out.a.opening,'Cảnh mới');assert.equal(out.a._full,true);assert.equal(out.b.deleted,true);
 const oracle=C.normalizeLegacy('oracles',{q:{title:'Quẻ',hidden:'Điều bí mật'}},{});assert.equal(oracle.q.hidden,false);assert.equal(oracle.q.hiddenMeaning,'Điều bí mật');
 const music=C.normalizeLegacy('music',{base_1:{title:'Bài mới',hidden:true}},{base_1:{src:'https://old.test/song.mp3'},base_2:{src:'https://old.test/2.mp3'}});assert.equal(music.base_1.src,'https://old.test/song.mp3');assert.equal(music.base_1.hidden,true);assert.equal(music.base_2,undefined);
});
test('public notes preserve the original schema, ownership and selected paper colour',()=>{
 const old={ownerUid:'anonymous-original',sender:'Bạn cũ',forWhom:'Kỷ Vô Chước',message:'Lời cũ vẫn ở đây',icon:'❀',color:'#eadffd',createdAt:1700000000000,updatedAt:1700000000000};
 const normalized=C.normalizeNotes({old_note:old,bad_note:{message:'Hi',color:'red;position:fixed',icon:'☾'}});
 assert.equal(normalized.old_note.ownerUid,old.ownerUid);assert.equal(normalized.old_note.message,old.message);assert.equal(normalized.old_note.color,old.color);assert.equal(normalized.bad_note.color,'#fff0c4');
 assert.equal(C.validateNote(old),old);assert.throws(()=>C.validateNote({...old,ownerUid:''}));assert.throws(()=>C.validateNote({...old,message:'a'}));assert.throws(()=>C.validateNote({...old,color:'red;display:none'}));
});
test('paper automatically gets contrasting ink',()=>{
 assert.equal(C.paperInk('#3f3154'),'#fff8fa');assert.equal(C.paperInk('#fff0c4'),'#59424e');assert.equal(C.paperInk('invalid'),'#59424e');
});
