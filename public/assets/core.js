(function(root){
  'use strict';
  const text=v=>String(v??'');
  const escape=v=>text(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fold=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
  const tags=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):text(v).split(',').map(x=>x.trim()).filter(Boolean);
  const safeUrl=(v,media=false)=>{
    const s=text(v).trim();
    if(media&&/^data:image\/(webp|png|jpeg|gif);base64,[a-z0-9+/=]+$/i.test(s))return s;
    if(media&&/^\/?assets\/[a-zA-Z0-9_./-]+$/.test(s)&&!s.includes('..'))return s;
    try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}
  };
  const driveId=v=>{try{const u=new URL(text(v));if(u.hostname!=='drive.google.com')return '';const id=u.pathname.match(/^\/file\/d\/([^/]+)/)?.[1]||u.searchParams.get('id')||'';return /^[A-Za-z0-9_-]{10,150}$/.test(id)?id:''}catch{return ''}};
  const mediaUrl=(v,assets={},original='',preview=false)=>{
    const mapped=assets[v];if(mapped){const safe=safeUrl(mapped,true);return safe.startsWith('assets/')?'/'+safe:safe}
    const id=driveId(v);if(id)return (preview?original:'')+'/image/'+encodeURIComponent(id);
    const safe=safeUrl(v,true);return safe.startsWith('assets/')?'/'+safe:safe;
  };
  const imageSource=r=>r.cardImageSource||r.imageSource||r.gallerySources?.[0]||r.image||'';
  const sortRecords=obj=>Object.entries(obj||{}).filter(([,x])=>x&&typeof x==='object').map(([id,x])=>({...x,id})).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)||Number(b.createdAt||0)-Number(a.createdAt||0));
  const search=(r,q)=>fold([r.name,r.title,r.world,r.subtitle,r.blurb,...tags(r.tags)].join(' ')).includes(fold(q).trim());
  const summary=r=>{
    const o={...r};for(const f of ['backstory','opening','body','steps'])if(Object.hasOwn(o,f)){o['_'+f]=!!o[f]?.length;delete o[f]}return o;
  };
  const detail=r=>Object.fromEntries(['backstory','opening','body','steps'].filter(f=>Object.hasOwn(r,f)).map(f=>[f,r[f]]));
  const merge=(a,b)=>{
    const out={...a};for(const [k,v] of Object.entries(b||{})){if(k==='settings')out[k]={...a[k],...v};else if(v&&typeof v==='object'&&!Array.isArray(v))out[k]={...a[k],...v}}return out;
  };
  const validateRecord=(kind,r)=>{
    if(!r||typeof r!=='object'||Array.isArray(r))throw new Error('Dữ liệu phải là một hồ sơ.');
    if(!/^[a-zA-Z0-9_-]{1,150}$/.test(r.id||'')||['__proto__','constructor','prototype'].includes(r.id))throw new Error('Mã hồ sơ không hợp lệ.');
    if(!text(r.name||r.title).trim())throw new Error('Hãy điền tên hoặc tiêu đề.');
    if(tags(r.tags).some(x=>x.length>80))throw new Error('Mỗi tag cần ngắn hơn 80 ký tự.');
    for(const f of ['invocationUrl','worldbuildingUrl','plotUrl','src','driveUrl'])if(r[f]&&!safeUrl(r[f]))throw new Error('Link phải bắt đầu bằng https:// hoặc http://.');
    for(const f of ['imageSource','cardImageSource','profileImageSource'])if(r[f]&&!safeUrl(r[f],true))throw new Error('Ảnh cần là link hợp lệ hoặc ảnh tải từ máy.');
    return r;
  };
  const validateImport=x=>{
    if(x?.format!=='burrow-v2'||!x.data||typeof x.data!=='object')throw new Error('Đây chưa phải bản sao lưu Ổ của Thỏ phiên bản mới.');
    let n=0;const out={};
    for(const k of ['characters','worlds','gallery','shareHub','music','notices','oracles','calls']){
      if(x.data[k]&&typeof x.data[k]!=='object')throw new Error('Kho dữ liệu không hợp lệ.');
      out[k]={};for(const [id,r] of Object.entries(x.data[k]||{})){
        if(++n>3000)throw new Error('Bản sao lưu có quá nhiều mục.');
        validateRecord(k,{...r,id});out[k][id]={...r,id};
      }
    }
    if(x.data.settings)out.settings={...x.data.settings};
    return out;
  };
  const resolveTheme=(choice,systemDark)=>choice==='auto'?(systemDark?'night':'day'):(choice==='night'?'night':'day');
  const initialVolume=v=>Math.min(1,Math.max(0.05,Number.isFinite(Number(v))?Number(v):0.5));
  const fnv1a=v=>{let h=2166136261;for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,'0')};
  const publicEntityId=(kind,name)=>{const bytes=new TextEncoder().encode(text(name).normalize('NFC'));let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);return kind+'-'+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const rankRecords=(records,kind,stats={},counts={})=>records.map((r,index)=>{const id=publicEntityId(kind==='worlds'?'world':'character',r.systemName||r.baseName||r.name),stat=stats[id]||{},likes=Object.hasOwn(counts,id)?Number(counts[id]):Object.hasOwn(stat,'likes')?Number(stat.likes):null,launches=Math.max(0,Number(stat.launches)||0);return {...r,likes,launches,score:Math.max(0,likes||0)+launches*3,_rankOrder:index}}).sort((a,b)=>b.score-a.score||b.launches-a.launches||(b.likes||0)-(a.likes||0)||a._rankOrder-b._rankOrder);
  const normalizeLegacy=(kind,raw,base={},origin='')=>{
    if(!raw||typeof raw!=='object')raw={};const out={};
    for(const [id,old] of Object.entries(base||{}))if(!Object.hasOwn(raw,id)&&!(kind==='music'&&id.startsWith('base_')))out[id]={...old,hidden:true,deleted:true};
    for(const [id,value] of Object.entries(raw)){
      if(!value||typeof value!=='object'||Array.isArray(value)||!/^[a-zA-Z0-9_-]{1,150}$/.test(id)||['__proto__','constructor','prototype'].includes(id))continue;
      const r={...base[id],...value,id};
      if(kind==='oracles'&&typeof r.hidden==='string'){r.hiddenMeaning=r.hidden;r.hidden=false}
      if(r.displayStatus==='new')r.displayStatus='New';
      if(kind==='characters'&&text(r.name).endsWith(' (Coming Soon)')){r.name=r.name.replace(' (Coming Soon)','');r.displayStatus='Coming Soon'}
      if(kind==='music'){if(r.driveUrl){const d=driveId(r.driveUrl);r.src=d?origin+'/audio/'+d:safeUrl(r.driveUrl)}else if(text(r.src).startsWith('/'))r.src=origin+r.src}
      if(['characters','worlds','shareHub','notices'].includes(kind)&&Object.hasOwn(value,'body')||['characters','worlds','shareHub'].includes(kind)&&['backstory','opening','steps'].some(f=>Object.hasOwn(value,f)))r._full=true;
      delete r._remote;out[id]=r;
    }
    return out;
  };
  const paperInk=color=>{const h=/^#[0-9a-f]{6}$/i.test(text(color))?color.slice(1):'fff0c4';const luminance=.299*parseInt(h.slice(0,2),16)+.587*parseInt(h.slice(2,4),16)+.114*parseInt(h.slice(4,6),16);return luminance<145?'#fff8fa':'#59424e'};
  const normalizeNotes=raw=>Object.fromEntries(Object.entries(raw||{}).filter(([id,n])=>/^[a-zA-Z0-9_-]{1,150}$/.test(id)&&n&&typeof n==='object'&&typeof n.message==='string').map(([id,n])=>[id,{id,ownerUid:text(n.ownerUid),sender:text(n.sender).slice(0,40),forWhom:text(n.forWhom).slice(0,80),message:n.message.slice(0,1200),icon:text(n.icon||'☾').slice(0,8),color:/^#[0-9a-f]{6}$/i.test(n.color)?n.color:'#fff0c4',createdAt:Math.abs(Number(n.createdAt))<8640000000000000?Number(n.createdAt):0,updatedAt:Math.abs(Number(n.updatedAt))<8640000000000000?Number(n.updatedAt):0}]));
  const validateNote=r=>{if(!r||!text(r.ownerUid)||text(r.sender).length>40||text(r.forWhom).length>80||text(r.message).trim().length<3||text(r.message).length>1200||text(r.icon).length>8||!/^#[0-9a-f]{6}$/i.test(r.color)||!Number.isFinite(r.createdAt)||!Number.isFinite(r.updatedAt))throw new Error('Lời nhắn chưa hợp lệ.');return r};
  root.BurrowCore={text,escape,fold,tags,safeUrl,driveId,mediaUrl,imageSource,sortRecords,search,summary,detail,merge,validateRecord,validateImport,resolveTheme,initialVolume,fnv1a,publicEntityId,rankRecords,normalizeLegacy,paperInk,normalizeNotes,validateNote};
})(globalThis);
