import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const context=vm.createContext({Uint8ClampedArray,Uint8Array,Int32Array});vm.runInContext(read('public/assets/avatar-frame-core.js'),context);const FC=context.BurrowFrameCore;
function canvas(w,h,color=[255,255,255,255]){const image=new Uint8ClampedArray(w*h*4);for(let p=0;p<image.length;p+=4)image.set(color,p);return image}
function pixel(data,w,x,y,color){data.set(color,(y*w+x)*4)}
test('white removal clears the exterior and enclosed opening while retaining colored frame and white enclosed art',()=>{
 const w=31,h=31,source=canvas(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.hypot(x-15,y-15);if(d>11&&d<14)pixel(source,w,x,y,[110,160,60,255])}
 // A white ornament completely enclosed by a dark outline must remain white.
 for(let y=22;y<=28;y++)for(let x=12;x<=18;x++)pixel(source,w,x,y,[10,10,10,255]);
 for(let y=23;y<=27;y++)for(let x=13;x<=17;x++)pixel(source,w,x,y,[255,255,255,255]);
 const out=FC.removeWhite(source,w,h);
 assert.equal(out.data[3],0);assert.equal(out.data[(15*w+15)*4+3],0);assert.equal(out.data[(2*w+15)*4+3],255);assert.equal(out.data[(25*w+15)*4+3],255);
 assert.equal(source[3],255,'source pixels must remain unchanged for reprocessing/undo');assert.ok(out.removed>w*h/2);
});
test('already transparent artwork remains transparent and saturated pale yellow is not treated as white',()=>{
 const source=canvas(10,10,[0,0,0,0]);pixel(source,10,5,5,[255,245,125,255]);const out=FC.removeWhite(source,10,10);
 assert.equal(out.data[3],0);assert.equal(out.data[(5*10+5)*4+3],255);
});
test('frame identifiers and geometry reject unsafe names and constrain offsets',()=>{
 for(const bad of ['../../x','a/b','__proto__','constructor','prototype','a'.repeat(81),null])assert.equal(FC.frameId(bad),'');
 const record=FC.frameRecord('custom_frame',{name:'Usagi',avatarScale:3,offsetX:10,offsetY:-10});assert.equal(record.avatarScale,1);assert.equal(record.offsetX,.2);assert.equal(record.offsetY,-.2);
 assert.throws(()=>FC.removeWhite(new Uint8ClampedArray(4),2000,2000));
});
test('member choices write only their own profileFrames record and never alter the base avatar or CMS',async()=>{
 const writes=[],listeners=new Map(),host={dataset:{},isConnected:true,innerHTML:'',querySelectorAll:()=>[],querySelector:()=>({onclick:null})};
 const uid='member_1',adapter={auth:{currentUser:{uid}},db:{},dbm:{ref:(_,p)=>p,onValue:(p,yes,no)=>{listeners.set(p,{yes,no});return ()=>{}},set:async(p,v)=>{writes.push([p,v])},serverTimestamp:()=>123}};
 const ctx=vm.createContext({URL,Map,WeakMap,Promise,Date,Number,String,Math,Error,Uint8ClampedArray,Uint8Array,Int32Array,location:{origin:'https://example.test'},window:{BURROW_BOOT:{namespace:'cms/redesign'}},document:{querySelectorAll:()=>[]},getPublicDatabase:async()=>adapter,getAccountConnection:async()=>adapter,googleAccount:()=>true,paintMemberAvatars(){},publicProfiles:new Map(),cloud:null,studioOwner:()=>false,fetch:async()=>{throw Error('no image fixture')}});
 vm.runInContext(read('public/assets/core.js')+'\n'+read('public/assets/avatar-frame-core.js'),ctx);
 // Exercise the save function without adding a test hook to production code.
 let src=read('public/assets/avatar-frames.js');src=src.replace('window.BurrowAvatarFrames={','window.BurrowAvatarFrames={testState:(host,state)=>drafts.set(host,state),testSave:saveChoice,');vm.runInContext(src,ctx);
 const api=ctx.window.BurrowAvatarFrames;api.testState(host,{uid,avatar:'original',fallback:'M',selection:'usagi-fan',dirty:true,busy:false,error:''});await api.testSave(host);
 assert.equal(writes.length,1);assert.equal(writes[0][0],'profileFrames/member_1');assert.equal(writes[0][1].frameId,'usagi-fan');assert.deepEqual(Object.keys(writes[0][1]).sort(),['frameId','updatedAt']);
});
test('owner management is denied before any DOM action for a normal visitor',()=>{
 const ctx=vm.createContext({Map,WeakMap,window:{BURROW_BOOT:{}},document:{},globalThis:undefined});
 // A fresh scope with the real core and explicit public visitor state.
 const sandbox={URL,Map,WeakMap,location:{origin:'https://example.test'},window:{BURROW_BOOT:{namespace:'cms/redesign'}},document:{querySelectorAll:()=>[]},studioOwner:()=>false};
 const c=vm.createContext(sandbox);vm.runInContext(read('public/assets/core.js')+'\n'+read('public/assets/avatar-frame-core.js')+'\n'+read('public/assets/avatar-frames.js'),c);
 assert.throws(()=>c.window.BurrowAvatarFrames.manager(),/Chỉ chủ xưởng/);
});
test('Rules keep writes scoped to the signed in user and do not replace existing branches',()=>{
 const patch=JSON.parse(read('FIREBASE-THEM-NHANH-profileFrames.json'));assert.deepEqual(Object.keys(patch),['profileFrames']);assert.match(patch.profileFrames.$uid['.write'],/auth.uid === \$uid/);assert.match(patch.profileFrames.$uid['.write'],/sign_in_provider === 'google.com'/);assert.equal(patch.profileFrames.$uid.$other['.validate'],false);assert.match(patch.profileFrames.$uid.frameId['.validate'],/cms\/redesign\/avatarFrames/);
});
