import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../public/assets/home-film.js',import.meta.url),'utf8');
function harness(reduced=false){
 class Events{constructor(){this.events=new Map()}addEventListener(k,f){this.events.set(k,f)}removeEventListener(k,f){if(this.events.get(k)===f)this.events.delete(k)}emit(k){this.events.get(k)?.()}}
 const doc=new Events();doc.hidden=false;doc.body={dataset:{motion:'soft'},classList:{contains:()=>false}};
 const video=new Events();Object.assign(video,{paused:true,muted:false,dataset:{filmSrc:'/hello.mp4'},src:'',currentTime:0,plays:0,loads:0,hasAttribute:k=>!!video[k],removeAttribute:k=>{video[k]=''},load:()=>{video.loads++},play:()=>{video.plays++;video.paused=false;video.emit('play');return Promise.resolve()},pause:()=>{video.paused=true;video.emit('pause')}});
 const button=new Events();button.setAttribute=(k,v)=>button[k]=v;
 const motion=new Events();motion.matches=reduced;
 let definition,view,setting;
 class Element{isConnected=true;querySelector(s){return s==='video'?video:button}}
 const context=vm.createContext({document:doc,HTMLElement:Element,customElements:{get:()=>definition,define:(name,klass)=>definition=klass},matchMedia:()=>motion,queueMicrotask,window:{IntersectionObserver:true},IntersectionObserver:class{constructor(fn){this.fn=fn;view=this}observe(){}disconnect(){this.stopped=true}},MutationObserver:class{constructor(fn){this.fn=fn;setting=this}observe(){}disconnect(){this.stopped=true}}});
 vm.runInContext(source,context);const film=new definition();film.connectedCallback();
 return{film,video,button,doc,motion,get view(){return view},get setting(){return setting},visible(value){view.fn([{isIntersecting:value}])}};
}
test('the home clip starts only when near the viewport; offscreen and hidden tabs pause decoding',async()=>{
 const t=harness();assert.equal(t.video.src,'');assert.equal(t.video.muted,true);t.visible(true);await Promise.resolve();assert.equal(t.video.src,'/hello.mp4');assert.equal(t.video.paused,false);
 t.visible(false);assert.equal(t.video.paused,true);t.visible(true);assert.equal(t.video.paused,false);t.doc.hidden=true;t.doc.emit('visibilitychange');assert.equal(t.video.paused,true);
});
test('a visitor pause survives scrolling away and coming back',()=>{
 const t=harness();t.visible(true);t.button.emit('click');assert.equal(t.video.paused,true);t.visible(false);t.visible(true);assert.equal(t.video.paused,true);t.button.emit('click');assert.equal(t.video.paused,false);
});
test('reduced motion shows the poster until the visitor explicitly asks to play',()=>{
 const t=harness(true);t.visible(true);assert.equal(t.video.src,'');t.button.emit('click');assert.equal(t.video.paused,false);t.button.emit('click');assert.equal(t.video.paused,true);
});
test('a catalogue repaint reuses the same media, preserving its current time and observers',async()=>{
 const t=harness();t.visible(true);t.video.currentTime=2.1;t.film.isConnected=false;t.film.disconnectedCallback();t.film.isConnected=true;t.film.connectedCallback();await Promise.resolve();assert.equal(t.video.currentTime,2.1);assert.equal(t.video.src,'/hello.mp4');assert.equal(t.video.loads,0);assert.equal(t.view.stopped,undefined);
});
test('leaving the home page releases the video and all global listeners',async()=>{
 const t=harness();t.visible(true);t.film.isConnected=false;t.film.disconnectedCallback();await Promise.resolve();assert.equal(t.video.paused,true);assert.equal(t.video.src,'');assert.equal(t.video.loads,1);assert.equal(t.doc.events.size,0);assert.equal(t.motion.events.size,0);assert.equal(t.view.stopped,true);assert.equal(t.setting.stopped,true);
});
test('a late playback promise cannot restart the clip after it has left the viewport',async()=>{
 const t=harness();let finish;t.video.play=()=>{t.video.paused=false;return new Promise(resolve=>finish=resolve)};t.visible(true);t.visible(false);finish();await Promise.resolve();assert.equal(t.video.paused,true);
});
