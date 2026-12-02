import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const runtime=read('docs/assets/pages.js'),core=read('docs/assets/core.js'),app=read('docs/assets/app.js');
function boot(base='/archive/'){
  let current=new URL('https://example.github.io'+base);
  const scripts=[],pushes=[],attrs=new Map();
  const location={get href(){return current.href},set href(v){current=new URL(v,current)},get pathname(){return current.pathname},get origin(){return current.origin},get search(){return current.search},get hash(){return current.hash}};
  const main={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)},modal={open:false};
  const context=vm.createContext({URL,TextEncoder,btoa,location,Promise,document:{currentScript:{src:'https://example.github.io'+base+'assets/pages.js'},baseURI:'https://example.github.io'+base,createElement:()=>({remove(){}}),head:{append:s=>scripts.push(s)}},history:{pushState:(state,title,href)=>{current=new URL(href,current);pushes.push(href)}},window:{},$:s=>s==='#main'?main:s==='#modal'?modal:null,closeDialog:()=>{modal.open=false},navigate(){},toast(){}});
  vm.runInContext(runtime+'\n'+core,context);
  context.P=context.BurrowPages;context.C=context.BurrowCore;
  context.ROUTES=Object.fromEntries(Object.entries({home:'/',characters:'/characters/',worlds:'/worlds/',studio:'/studio/',requests:'/requests/'}).map(([key,value])=>[key,context.P.url(value)]));
  const routing=app.slice(app.indexOf('let studioEntryTimer=0;'),app.indexOf('let imageBankModulePromise=null;'));
  vm.runInContext(routing+';globalThis.api={go,internalRoute};',context);
  return {context,location,scripts,pushes};
}
test('Pages links, queries, profile routes and history work at the domain root and under any repository',async()=>{
  for(const base of ['/','/archive/','/another-repo/']){
    const {context:c,location,pushes}=boot(base);
    for(const route of ['/characters/','/worlds/','/char/new-from-firebase/','/world/new-world/','/requests/?request=r1#request-r1']){
      assert.equal(await c.api.go(route),true);assert.equal(location.href,'https://example.github.io'+base+route.slice(1));
    }
    assert.equal(c.api.internalRoute('https://other.example/characters/'),null);
    assert.equal(c.api.internalRoute('assets/music/test.mp3'),null);
    assert.equal(pushes.length,5);
  }
});
test('workshop loads from the current repository without a document navigation',async()=>{
  const {context:c,scripts,location}=boot('/archive/');const pending=c.api.go('/studio/');
  assert.equal(scripts.length,1);assert.match(c.P.url(scripts[0].src),/^https:\/\/example.github.io\/archive\/assets\/studio\.js/);
  vm.runInContext('function studio(){}',c);scripts[0].onload();assert.equal(await pending,true);assert.equal(location.pathname,'/archive/studio/');
});
test('existing Drive music uses packaged audio and new public Drive tracks avoid the old GGAI server',()=>{
  const {context:c}=boot();
  assert.match(c.P.musicSource({src:'https://o-cua-tho.ai.studio/audio/1vuUCVpDWasgVrX0JXfyF4tbnzJjpUS-u'}),/^https:\/\/example.github.io\/archive\/assets\/music\/.+\.mp3$/);
  assert.match(c.P.musicSource({driveUrl:'https://drive.google.com/file/d/NEW_PUBLIC_DRIVE_ID_12345/view'}),/^https:\/\/drive.google.com\/uc\?export=download&id=NEW_PUBLIC_DRIVE_ID_12345$/);
  assert.equal(c.P.musicSource({src:'javascript:alert(1)'}),'');
});
test('local artwork stays inside the repository and Drive artwork has no proxy dependency',()=>{
  const {context:c}=boot();
  assert.equal(c.C.mediaUrl('image',{'image':'assets/img/a.webp'}),'https://example.github.io/archive/assets/img/a.webp');
  assert.equal(c.C.mediaUrl('https://drive.google.com/file/d/PUBLIC_IMAGE_ID_12345/view'), 'https://drive.google.com/thumbnail?id=PUBLIC_IMAGE_ID_12345&sz=w1600');
});
test('custom 404 serves new Firebase profiles at both root and repository URLs',()=>{
  const code=read('docs/404.html').match(/<script data-pages-base>([\s\S]+?)<\/script>/)[1];
  for(const [pathname,expected]of [['/archive/char/new/','/archive/'],['/archive/world/new/','/archive/'],['/char/new/','/']]){
    let base;
    vm.runInNewContext(code,{URL,location:{pathname,href:'https://example.github.io'+pathname},document:{createElement:()=>({}),head:{append:value=>base=value.href}}});
    assert.equal(base,expected);
  }
});
test('Pages build preserves the complete original Firebase configuration and both live CMS readers',()=>{
  assert.equal(read('docs/assets/catalog.js'),read('public/assets/catalog.js'));
  assert.equal(read('docs/assets/legacy-sync.js'),read('public/assets/legacy-sync.js'));
  assert.ok(fs.existsSync(new URL('../docs/.nojekyll',import.meta.url)));
  assert.equal(fs.readdirSync(new URL('../docs/assets/music/',import.meta.url)).length,20);
});
