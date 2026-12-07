import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const app=fs.readFileSync(new URL('../public/assets/app.js',import.meta.url),'utf8');
const studio=fs.readFileSync(new URL('../public/assets/studio.js',import.meta.url),'utf8');
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const record={id:'one',name:'Hồ sơ thử',invocationUrl:'https://aistudio.google.com/app/prompts?state=demo',contentWarning:'Cảnh báo riêng <script>test</script>',accessLock:{enabled:true,passwordHash:'sha256:retired',hint:'Gợi ý cũ'}};
function boot(row=record,kind='characters'){
 const dialogs=[],confirm={},modal={open:false,setAttribute(){},querySelector:()=>({focus(){}})};
 const c=vm.createContext({data:{[kind]:{one:structuredClone(row)}},dialogToken:0,E:escape,paragraphs:s=>'<p>'+escape(s)+'</p>',C:{safeUrl:s=>String(s||'').startsWith('https://')?s:'',fnv1a:s=>s},$:s=>s==='#modal'?modal:s==='#content-age-confirm'?confirm:null,sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},Date,JSON,Map,
  needGoogleAccount(){throw Error('A warning must not require sign-in')},
  openDialog:(html,cls)=>{dialogs.push({html,cls});modal.open=true;return ++c.dialogToken},
  closeDialog:()=>{modal.open=false;c.dialogToken++}
 });
 vm.runInContext(app.slice(app.indexOf('function hasContentWarning('),app.indexOf('function sharePage('))+';globalThis.api={hasContentWarning,needsContentAge,confirmContentAge,launch,contentAgeVersion}',c);
 return {c,a:c.api,dialogs,confirm,modal,kind};
}
test('legacy passwords become warnings and an explicit checkbox overrides the legacy flag',()=>{
 const t=boot();assert.equal(t.a.hasContentWarning(record),true);
 assert.equal(t.a.hasContentWarning({...record,contentWarningEnabled:false}),false);
 assert.equal(t.a.hasContentWarning({contentWarningEnabled:true}),true);
 assert.equal(t.a.hasContentWarning({contentWarning:'Text alone'}),false);
 assert.equal(t.a.needsContentAge('gallery',record),false);
 assert.equal(t.a.contentAgeVersion(record),t.a.contentAgeVersion({...record,accessLock:{enabled:true,passwordHash:'another old password'}}));
});
test('the existing age warning retains its disclaimer, safely displays custom text, and confirms once',()=>{
 const t=boot();let entered=0;
 t.a.confirmContentAge('characters',record,()=>entered++);
 const dialog=t.dialogs.at(-1);assert.equal(dialog.cls,'age-check-dialog');
 for(const text of ['Bạn đã đủ 18 tuổi?','Cảnh báo riêng của trang viết','Lưu ý & miễn trừ trách nhiệm','Hủy bỏ','Tôi đã đủ 18 tuổi','&lt;script&gt;'])assert.ok(dialog.html.includes(text),text);
 assert.doesNotMatch(dialog.html,/type="password"|unlock-form|content-pass/);assert.equal(entered,0);
 t.confirm.onclick();assert.equal(entered,1);assert.equal(t.modal.open,false);
 t.confirm.onclick();assert.equal(entered,1);
 t.a.confirmContentAge('characters',record,()=>entered++);assert.equal(entered,2);assert.equal(t.dialogs.length,1);
});
test('a changed warning is shown again before opening the content',()=>{
 const t=boot();let entered=0;t.a.confirmContentAge('characters',record,()=>entered++);
 t.c.data.characters.one.contentWarning='Cảnh báo đã đổi';t.confirm.onclick();
 assert.equal(entered,0);assert.equal(t.dialogs.length,2);assert.match(t.dialogs.at(-1).html,/Cảnh báo đã đổi/);
 t.confirm.onclick();assert.equal(entered,1);
});
test('characters and worlds launch as guests after the warning without a password challenge',async()=>{
 for(const kind of ['characters','worlds']){
  const t=boot(record,kind);await t.a.launch(kind,'one');
  assert.equal(t.dialogs.length,1);assert.equal(t.dialogs[0].cls,'age-check-dialog');
  t.confirm.onclick();assert.equal(t.dialogs.at(-1).cls,'small-dialog');
  assert.match(t.dialogs.at(-1).html,/Mở trong Google AI Studio/);
  assert.doesNotMatch(t.dialogs.at(-1).html,/password|Nhập pass|Gợi ý cũ/);
 }
});
test('turning the warning off skips both the warning and the retired password flow',async()=>{
 const t=boot({...record,contentWarningEnabled:false});await t.a.launch('characters','one');
 assert.equal(t.dialogs.length,1);assert.equal(t.dialogs[0].cls,'small-dialog');
 assert.match(t.dialogs[0].html,/aistudio.google.com/);
 for(const row of [{...record,removed:true},{...record,invocationUrl:'javascript:alert(1)'}]){
  const blocked=boot(row);await blocked.a.launch('characters','one');assert.equal(blocked.dialogs.length,0);
 }
});
test('form collection saves warning on/off for characters and worlds while clearing retired credentials',()=>{
 for(const studioKind of ['characters','worlds'])for(const enabled of [true,false]){
  const values=new Map([['name','Hồ sơ thử'],['contentWarning','Giữ nguyên cảnh báo'],['order','-1']]);
  if(enabled)values.set('contentWarningEnabled','on');
  const form={querySelectorAll:()=>[]};
  const c=vm.createContext({studioKind,editing:{...record,tags:[]},SCHEMAS:{[studioKind]:[['name','','text'],['contentWarning','','textarea']]},$:()=>form,FormData:class{get(k){return values.get(k)??null}has(k){return values.has(k)}},C:{tags:()=>[]},entitySlug:()=> 'ho-so-thu',uniqueStudioTags:tags=>tags,Date});
  vm.runInContext(studio.slice(studio.indexOf('function collectForm(){'),studio.indexOf('function saveDraft('))+';globalThis.result=collectForm()',c);
  assert.equal(c.result.contentWarningEnabled,enabled);assert.equal(c.result.contentWarning,'Giữ nguyên cảnh báo');
  assert.equal(c.result.accessLock.enabled,false);assert.equal(c.result.accessLock.passwordHash,undefined);assert.equal(c.result.accessLock.hint,undefined);
 }
});
test('restoring a draft restores the warning checkbox including the unchecked state',()=>{
 const start=app.indexOf("case 'restore-draft':"),end=app.indexOf("case 'preview-record':",start);
 for(const enabled of [true,false]){
  const warning={checked:!enabled},form={dataset:{draftKey:'characters:one'},elements:{hidden:{},order:{},contentWarningEnabled:warning}};
  const c=vm.createContext({drafts:{'characters:one':{contentWarningEnabled:enabled,hidden:false,order:0}},studioKind:'characters',SCHEMAS:{characters:[]},$:s=>s==='#record-form'?form:null,editorDirty:false,toast(){},hasContentWarning:r=>r.contentWarningEnabled});
  vm.runInContext("switch('restore-draft'){"+app.slice(start,end)+'}',c);
  assert.equal(warning.checked,enabled);assert.equal(c.editorDirty,true);
 }
});
