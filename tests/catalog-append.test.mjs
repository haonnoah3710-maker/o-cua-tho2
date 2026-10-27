import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const app=fs.readFileSync(new URL('../public/assets/app.js',import.meta.url),'utf8');
const source=app.slice(app.indexOf('const catalogSignatures='),app.indexOf('function catalogResults('));
function harness(){
 let detached=0;
 class Element{
  constructor(key='',serial=0){this.dataset=key?{cardKey:key}:{};this.serial=serial;this.style={};this.parent=null}
  get nextElementSibling(){const list=this.parent?.children||[];return list[list.indexOf(this)+1]||null}
  get parentNode(){return this.parent}
  matches(selector){return selector.includes('.archive-card')&&!!this.dataset.cardKey||selector.includes('[data-action="load-more"]')&&this.dataset.action==='load-more'}
  remove(){if(this.parent){if(this.dataset.cardKey)detached++;const list=this.parent.children;list.splice(list.indexOf(this),1);this.parent=null}}
 }
 const host={children:[],get firstElementChild(){return this.children[0]||null},querySelectorAll(){return this.children.filter(x=>x.dataset.cardKey)},querySelector(){return this.children.find(x=>x.dataset.action==='load-more')||null},replaceChild(el,old){const at=this.children.indexOf(old);old.remove();this.children.splice(at,0,el);el.parent=this},insertBefore(el,cursor){if(el.parent)el.remove();const at=cursor?this.children.indexOf(cursor):this.children.length;this.children.splice(at,0,el);el.parent=this},append(el){this.insertBefore(el,null)}};
 const records=Array.from({length:30},(_,i)=>({id:String(i),name:'Card '+i,updatedAt:1}));
 const data={characters:Object.fromEntries(records.map(r=>[r.id,r]))};
 const context=vm.createContext({Map,Set,WeakMap,Array,JSON,data,limit:12,C:{summary:r=>r},live:()=>records,card:(r,k)=>JSON.stringify({key:k+':'+r.id}),document:{createElement(tag){if(tag!=='template')return new Element();return{content:{},set innerHTML(text){this.content.firstElementChild=new Element(JSON.parse(text).key)}}}}});
 vm.runInContext(source+';globalThis.update=updateMobileCards;',context);
 return{host,records,data,context,get detached(){return detached},update(){context.update(host,records,'characters')}};
}
test('opening the next batch never detaches an existing card or collapses its parent',()=>{
 const t=harness();t.update();const original=t.host.children.slice(0,12);t.context.limit=24;t.update();
 assert.equal(t.detached,0);assert.deepEqual(t.host.children.slice(0,12),original);assert.equal(t.host.querySelectorAll().length,24);assert.equal(t.host.children.filter(x=>x.dataset.action==='load-more').length,1);
});
test('an edited card is replaced while unaffected cards keep their nodes',()=>{
 const t=harness();t.update();const first=t.host.children[0],second=t.host.children[1];t.data.characters['0']={...t.records[0],name:'Remake',updatedAt:2};t.update();
 assert.notEqual(t.host.children[0],first);assert.equal(t.host.children[1],second);assert.equal(t.detached,1);
});
