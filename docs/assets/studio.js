'use strict';
// Một xưởng duy nhất: đăng nhập chủ sở hữu và lưu lên Firebase.
const BASE_FIELDS=[['name','Tên hồ sơ','text',true],['world','Thế giới / series','text'],['displayStatus','Nhãn hiển thị','status'],['imageSource','Ảnh chính · link hoặc tải từ máy','image'],['tags','Tag của hồ sơ','tags'],['contentWarning','Cảnh báo nội dung 18+ · hiện khi hồ sơ bật khóa','textarea'],['quote','Lời trích dẫn','textarea'],['blurb','Giới thiệu ngắn','textarea'],['backstory','Plot','long'],['opening','Opening scene','long'],['invocationUrl','Link Google AI Studio','url']];
const SCHEMAS={characters:[...BASE_FIELDS,['plotUrl','Link plot riêng','url']],worlds:[...BASE_FIELDS.map(f=>f[0]==='world'?['subtitle','Dòng phụ / tagline','text']:f),['worldbuildingUrl','Link Thiên thư / worldbuilding','url']],gallery:[['title','Tên món goods / tên khoảnh khắc','text',true],['imageSource','Ảnh khoe bé · tải từ máy hoặc dán link','image',true],['usagiCategory','Phân loại · ví dụ Gấu bông, Móc khóa, Khoảnh khắc','text'],['note','Kể chuyện về bé một chút','textarea'],['moment','Ngày / dịp rước bé về · tùy chọn','text']],shareHub:[['title','Tên lệnh / tip','text',true],['type','Loại nội dung','shareType'],['body','Nội dung lệnh để sao chép','long'],['steps','Các bước hướng dẫn','steps']],music:[['title','Tên bài hát','text',true],['artist','Nghệ sĩ','text'],['src','Link nhạc · Google Drive hoặc MP3 / M4A / WebM','url',true]],notices:[['title','Tiêu đề thông báo','text',true],['type','Thông báo về','noticeType'],['targetId','Hồ sơ mở khi bấm thông báo','noticeTarget'],['kicker','Dòng nhãn nhỏ','text'],['body','Nội dung thông báo','long']],oracles:[['title','Tên quẻ','text',true],['targetSystemName','Tên hệ thống của nhân vật','character'],['grade','Phẩm quẻ','text'],['symbol','Biểu tượng','text'],['focus','Trọng tâm','text'],['omen','Lời quẻ','long'],['bond','Duyên phận','long'],['hiddenMeaning','Điều chưa nói','long'],['advice','Lời nhắn','long']],calls:[['title','Tên lời gọi để quản lý','text',true],['targetSystemName','Tên hệ thống của nhân vật','character'],['speaker','Tên người gọi','text'],['focus','Hoàn cảnh','text'],['text','Lời gọi','long'],['whisper','Lời thì thầm phía sau','long']]};
function installStudioControls(){
 if($('#studio-controls-style'))return;
 const style=document.createElement('style');style.id='studio-controls-style';
 style.textContent=`
.studio-tag-editor{min-width:0;margin:0;padding:21px;border:1px solid var(--line);border-radius:15px;background:var(--glass)}
.studio-tag-editor>legend{padding:0 9px;font:19px/1.5 var(--serif);color:var(--wine)}
.studio-tag-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}
.studio-tag-collapse{display:flex;align-items:center;gap:9px;min-width:0;padding:5px 0;color:var(--muted);font:11px/1.8 var(--sans);text-align:left}
.studio-tag-collapse>svg{width:18px;height:18px;flex:0 0 auto;fill:none;stroke:var(--wine);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}
.studio-tag-collapse[aria-expanded=false]>svg{transform:rotate(-90deg)}
.studio-tag-delete-mode{flex:0 0 auto;padding:7px 12px;border:1px solid var(--line);border-radius:8px;color:var(--wine);background:var(--paper-light);font:11px/1.6 var(--sans)}
.studio-tag-delete-mode[aria-pressed=true]{background:var(--wine);color:var(--paper-light);border-color:var(--wine)}
.studio-tag-panel[hidden]{display:none}
.studio-tag-mode-hint{font:10px/1.8 var(--sans);color:var(--wine);margin:-2px 0 12px}
.studio-tag-mode-hint[hidden]{display:none}
.studio-tag-section{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.studio-tag-section>span,.studio-tag-add-label{font:11px/1.7 var(--sans);color:var(--muted)}
.studio-tag-clear{font:10px/1.6 var(--sans);color:var(--wine);text-decoration:underline;text-underline-offset:3px}
.studio-tag-clear:disabled{opacity:.4;cursor:default}
.studio-tag-current,.studio-tag-library{display:flex;flex-wrap:wrap;gap:8px;min-width:0}
.studio-tag-current{min-height:37px;padding-bottom:17px;border-bottom:1px dashed var(--line);margin-bottom:18px;align-items:center}
.studio-tag-current>small{font:10px/1.8 var(--sans);color:var(--muted)}
.studio-tag-pill{display:inline-flex;align-items:center;max-width:100%;gap:7px;border:1px solid var(--wine);border-radius:22px;padding:6px 7px 6px 12px;background:var(--wine);color:var(--paper-light);font:11px/1.6 var(--sans)}
.studio-tag-pill>span{overflow-wrap:anywhere;min-width:0}
.studio-tag-pill>button{display:grid;place-items:center;flex:0 0 23px;width:23px;height:23px;border-radius:50%;font:18px/1 var(--sans);color:inherit;background:#ffffff18}
.studio-tag-pill>button:hover{background:#ffffff35}
.studio-tag-library{margin-bottom:21px}
.studio-tag-search-label{display:block;margin-bottom:7px;font:11px/1.7 var(--sans);color:var(--muted)}
.studio-tag-search-box{display:flex;align-items:center;gap:9px;padding:4px 9px 4px 12px;border:1px solid var(--line);border-radius:11px;background:var(--paper-light)}
.studio-tag-search-box:focus-within{border-color:var(--wine)}
.studio-tag-search-box>svg{width:17px;height:17px;flex:0 0 auto;fill:none;stroke:var(--wine);stroke-width:1.5;stroke-linecap:round}
.studio-tag-editor .studio-tag-search-box>input{min-width:0;flex:1;width:100%;border:0;border-radius:0;background:transparent;padding:8px 0;color:var(--ink);font:12px/1.7 var(--sans);appearance:none}
.studio-tag-search-box>input::-webkit-search-cancel-button{display:none}
.studio-tag-search-clear{display:grid;place-items:center;flex:0 0 27px;width:27px;height:27px;border-radius:50%;background:var(--wine-light);color:var(--wine);font:19px/1 var(--sans)}
.studio-tag-search-clear[hidden]{display:none}
.studio-tag-panel>.studio-tag-search-count{font:10px/1.7 var(--sans);margin:7px 0 12px;min-height:17px;color:var(--muted)}
.studio-tag-choice{max-width:100%;display:flex;align-items:center;gap:6px;overflow-wrap:anywhere;text-align:left;padding:7px 12px;border:1px solid var(--line);border-radius:20px;background:var(--paper-light);color:var(--ink);font:11px/1.7 var(--sans);transition:background .16s,color .16s,border-color .16s,transform .16s}
.studio-tag-choice[aria-pressed=true]{background:var(--wine-light);border-color:var(--wine);color:var(--wine)}
.studio-tag-choice>i{font:10px/1 var(--sans);font-style:normal}
.studio-tag-choice:hover{transform:translateY(-1px);border-color:var(--wine)}
.studio-tag-library-item{max-width:100%;display:inline-flex;align-items:center;min-width:0;border:1px solid transparent;border-radius:20px}
.studio-tag-editor.is-deleting-tags .studio-tag-library-item{border-color:var(--wine);background:var(--wine-light);padding-right:4px}
.studio-tag-editor.is-deleting-tags .studio-tag-choice{border-color:transparent;background:transparent;color:var(--wine);cursor:default;transform:none;opacity:1}
.studio-tag-delete{display:grid;place-items:center;flex:0 0 26px;width:26px;height:26px;padding:0;border-radius:50%;background:var(--wine);color:var(--paper-light);font:19px/1 var(--sans)}
.studio-tag-delete:hover{box-shadow:0 0 0 3px color-mix(in srgb,var(--wine) 15%,transparent)}
.studio-tag-library>.hint{font-size:10px;margin:0}
.studio-tag-add-label{display:block;margin-bottom:8px}
.studio-tag-add-row{display:flex;gap:10px;align-items:stretch}
.studio-tag-editor .studio-tag-add-row>input{min-width:0;flex:1;width:100%;border:1px solid var(--line);border-radius:9px;background:var(--paper-light);color:var(--ink);padding:11px 12px;font:12px/1.7 var(--sans)}
.studio-tag-add-row>button{flex:0 0 auto;border:1px solid var(--line);border-radius:9px;background:var(--wine-light);color:var(--wine);padding:9px 16px;font:11px/1.7 var(--sans)}
.studio-tag-panel>p{font:10px/1.8 var(--sans);color:var(--muted);margin-top:10px;min-height:18px}
.studio-tag-editor button:focus-visible,.studio-tag-editor input:focus-visible{outline:2px solid var(--wine);outline-offset:3px}
.record-actions .studio-delete,.editor-sticky-actions .studio-delete{color:var(--wine);border-color:color-mix(in srgb,var(--wine) 55%,var(--line));background:color-mix(in srgb,var(--wine-light) 55%,transparent)}
.studio-delete-copy>p:not(.eyebrow){overflow-wrap:anywhere}
.studio-delete-confirm-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}
.studio-delete-confirm-actions>.button,.studio-delete-confirm-actions>.outline-button{font-size:11px}
.studio-delete-copy [role=status]{color:var(--wine);font-size:11px;line-height:1.9;margin-top:17px}
.record-actions.has-reorder{max-width:266px;align-items:center}
.record-actions>.studio-move-first{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 10px;border-radius:8px;color:var(--wine);border-color:color-mix(in srgb,var(--wine) 32%,var(--line));background:var(--wine-light);font-size:10px;transition:transform .18s,background .18s,box-shadow .18s}
.studio-move-first>svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.studio-move-first:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 3px 10px color-mix(in srgb,var(--wine) 12%,transparent)}
.studio-move-first:not(:disabled):active{transform:translateY(0) scale(.97)}
.studio-move-first:focus-visible{outline:2px solid var(--wine);outline-offset:3px}
.studio-move-first:disabled{opacity:.55;cursor:default}
.studio-record.is-promoted{animation:studio-front-glow 1.5s ease-out both}
@keyframes studio-front-glow{0%,30%{border-color:var(--wine);box-shadow:0 0 0 3px color-mix(in srgb,var(--wine) 12%,transparent)}100%{border-color:var(--line);box-shadow:0 0 0 0 transparent}}
@media(max-width:700px){.record-actions.has-reorder{max-width:none}}
@media(max-width:640px){
 .studio-tag-editor{padding:16px 13px;border-radius:12px}
 .studio-tag-editor>legend{font-size:18px}
 .studio-tag-toolbar{gap:8px}.studio-tag-collapse{font-size:10px;gap:6px}.studio-tag-delete-mode{font-size:10px;padding:7px 10px}
 .studio-tag-library{gap:7px}.studio-tag-choice{padding:7px 10px;font-size:11px}
 .studio-tag-add-row{gap:8px}.studio-tag-add-row>button{padding-inline:11px;font-size:10px}
 .studio-tag-section>span{font-size:10px}.studio-tag-clear{font-size:9px}
}
@media(prefers-reduced-motion:reduce){.studio-tag-choice,.studio-tag-collapse>svg,.studio-move-first{transition:none}.studio-tag-choice:hover,.studio-move-first:not(:disabled):hover{transform:none}.studio-record.is-promoted{animation:none;border-color:var(--wine)}}
`;
 document.head.append(style);
}
const studioTagKey=t=>String(t).trim().normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('vi-VN');
const studioTagSearchKey=t=>studioTagKey(t).normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
function uniqueStudioTags(values){
 const seen=new Set();return C.tags(values).map(t=>t.trim().normalize('NFC').replace(/\s+/g,' ')).filter(t=>{const k=studioTagKey(t);if(!k||seen.has(k))return false;seen.add(k);return true});
}
function availableStudioTags(kind=studioKind){
 return ['characters','worlds'].includes(kind)?uniqueStudioTags(Object.values(data[kind]||{}).filter(r=>!r.removed).flatMap(r=>C.tags(r.tags))):[];
}
function studioTagsHtml(values){
 const label=studioKind==='worlds'?'OW':'Char';
 return `<fieldset class="field wide studio-tag-editor" data-tag-kind="${studioKind}"><legend>Tag của ${label}</legend><input type="hidden" id="field-tags" name="tags" value="${E(uniqueStudioTags(values).join(', '))}"><div class="studio-tag-toolbar"><button class="studio-tag-collapse" type="button" data-studio-tags-collapse aria-expanded="true" aria-controls="studio-tag-content"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg><span data-studio-tag-summary></span></button><button type="button" class="studio-tag-delete-mode" data-studio-tag-delete-mode aria-pressed="false">Xóa tag</button></div><div class="studio-tag-panel" id="studio-tag-content"><div class="studio-tag-section"><span>Đang chọn · bấm × để bỏ khỏi hồ sơ này</span><button type="button" class="studio-tag-clear" data-studio-tags-clear>Bỏ chọn hết</button></div><div class="studio-tag-current" data-studio-selected-tags></div><div class="studio-tag-section"><span>Kho tag ${label} · bấm để chọn nhanh</span></div><p class="studio-tag-mode-hint" data-studio-tag-mode-hint hidden>Bấm dấu × để xóa hẳn tag khỏi kho ${label} và tất cả ${label} đang dùng tag đó. Bấm Xong để thoát chế độ xóa.</p><label class="studio-tag-search-label" for="studio-tag-search">Tìm tag</label><div class="studio-tag-search-box"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input id="studio-tag-search" type="search" autocomplete="off" placeholder="Gõ tên tag · có dấu hoặc không dấu" aria-controls="studio-tag-library" aria-describedby="studio-tag-search-count"><button type="button" class="studio-tag-search-clear" data-studio-tag-search-clear aria-label="Xóa từ khóa tìm tag" hidden>×</button></div><p id="studio-tag-search-count" class="studio-tag-search-count" role="status" aria-live="polite"></p><div class="studio-tag-library" id="studio-tag-library" data-studio-tag-library></div><label class="studio-tag-add-label" for="studio-new-tag">Thêm tag mới</label><div class="studio-tag-add-row"><input id="studio-new-tag" type="text" autocomplete="off" placeholder="Nhập tag mới rồi bấm Thêm hoặc Enter"><button type="button" data-studio-tag-add>＋ Thêm tag</button></div><p id="studio-tag-status" role="status">Tag mới sẽ được lưu cùng hồ sơ.</p></div></fieldset>`;
}
function paintStudioTags(){
 const root=$('.studio-tag-editor'),input=$('#field-tags');if(!root||!input)return;
 const kind=root.dataset.tagKind;
 if(root._collapsed===undefined)root._collapsed=read('burrow.studio.tagsCollapsed.'+kind,read('burrow.studio.tagsCollapsed',false))===true;
 const focusedTag=document.activeElement?.dataset?.studioTag||document.activeElement?.dataset?.studioTagRemove||document.activeElement?.dataset?.studioTagDelete;
 const selected=uniqueStudioTags(input.value),keys=new Set(selected.map(studioTagKey));
 root._available=uniqueStudioTags([...(root._available||[]),...availableStudioTags(kind),...C.tags(editing?.tags),...selected]);
 const all=[...root._available].sort((a,b)=>a.localeCompare(b,'vi')),deleting=!!root._deleteMode;
 const search=root.querySelector('#studio-tag-search'),terms=studioTagSearchKey(search.value).split(/[\s#]+/).filter(Boolean);
 const matches=terms.length?all.filter(t=>terms.every(term=>studioTagSearchKey(t).includes(term))):all;
 search.oninput=e=>{e.stopPropagation();paintStudioTags()};
 search.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter')e.preventDefault();if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';paintStudioTags()}};
 root.querySelector('[data-studio-tag-search-clear]').hidden=!search.value;
 root.querySelector('#studio-tag-search-count').textContent=terms.length?'Tìm thấy '+matches.length+' / '+all.length+' tag':'Có '+all.length+' tag · tìm có dấu hoặc không dấu đều được';
 root.classList.toggle('is-deleting-tags',deleting);
 const collapse=root.querySelector('[data-studio-tags-collapse]'),mode=root.querySelector('[data-studio-tag-delete-mode]');
 collapse.setAttribute('aria-expanded',String(!root._collapsed));collapse.title=root._collapsed?'Mở danh sách tag':'Thu gọn danh sách tag';
 root.querySelector('[data-studio-tag-summary]').textContent=selected.length+' đang chọn · '+all.length+' tag trong kho';
 root.querySelector('#studio-tag-content').hidden=!!root._collapsed;
 mode.setAttribute('aria-pressed',String(deleting));mode.textContent=deleting?'Xong':'Xóa tag';
 root.querySelector('[data-studio-tag-mode-hint]').hidden=!deleting;
 root.querySelector('[data-studio-selected-tags]').innerHTML=selected.length?selected.map(t=>`<span class="studio-tag-pill"><span>${E(t)}</span><button type="button" data-studio-tag-remove="${E(t)}" aria-label="Bỏ tag ${E(t)}">×</button></span>`).join(''):'<small>Chưa chọn tag nào.</small>';
 root.querySelector('[data-studio-tag-library]').innerHTML=matches.length?matches.map(t=>`<span class="studio-tag-library-item"><button type="button" class="studio-tag-choice" data-studio-tag="${E(t)}" aria-pressed="${keys.has(studioTagKey(t))}" ${deleting?'disabled':''}>${keys.has(studioTagKey(t))?'<i aria-hidden="true">✓</i>':''}${E(t)}</button>${deleting?`<button type="button" class="studio-tag-delete" data-studio-tag-delete="${E(t)}" aria-label="Xóa hẳn tag ${E(t)} khỏi kho">×</button>`:''}</span>`).join(''):terms.length?'<p class="hint">Không tìm thấy tag phù hợp. Thử từ khóa khác nhé.</p>':'<p class="hint">Thêm tag đầu tiên ở ô bên dưới nhé.</p>';
 root.querySelector('[data-studio-tags-clear]').disabled=!selected.length;
 if(focusedTag)Array.from(root.querySelectorAll(deleting?'[data-studio-tag-delete]':'[data-studio-tag]')).find(b=>studioTagKey(deleting?b.dataset.studioTagDelete:b.dataset.studioTag)===studioTagKey(focusedTag))?.focus({preventScroll:true});
}
function setStudioTags(values,message=''){
 requireStudioOwner();const input=$('#field-tags');if(!input)return;
 input.value=uniqueStudioTags(values).join(', ');paintStudioTags();
 input.dispatchEvent(new Event('input',{bubbles:true}));
 if(message)$('#studio-tag-status').textContent=message;
}
function addStudioTags(){
 const input=$('#studio-new-tag');if(!input)return;
 try{
  requireStudioOwner();const added=uniqueStudioTags(input.value);
  if(!added.length){$('#studio-tag-status').textContent='Nhập tên tag trước nhé.';input.focus();return}
  if(added.some(t=>t.length>80))throw new Error('Mỗi tag cần ngắn hơn 80 ký tự.');
  const pool=uniqueStudioTags([...($('.studio-tag-editor')._available||[]),...availableStudioTags()]);
  const canonical=added.map(t=>pool.find(x=>studioTagKey(x)===studioTagKey(t))||t);
  setStudioTags([...C.tags($('#field-tags').value),...canonical],'Đã thêm tag đang chọn. Bấm Lưu để cập nhật hồ sơ.');input.value='';input.focus();
 }catch(err){$('#studio-tag-status').textContent=err.message}
}
function studioTagUses(value,kind=studioKind){
 if(!['characters','worlds'].includes(kind))return [];
 const key=studioTagKey(value),uses=[];
 for(const [id,r] of Object.entries(data[kind]||{}))if(!r.removed&&C.tags(r.tags).some(t=>studioTagKey(t)===key))uses.push({kind,id});
 return uses;
}
function confirmStudioTagDelete(value){
 requireStudioOwner();const kind=studioKind,label=kind==='worlds'?'OW':'Char',count=studioTagUses(value,kind).length;
 const token=openDialog(`<div class="gate-copy studio-delete-copy"><p class="eyebrow">XÓA TAG KHỎI KHO ${label}</p><h2 id="modal-title">Xóa hẳn tag này?</h2><p><strong>${E(value)}</strong></p><p>${count?'Tag này sẽ được gỡ khỏi '+count+' hồ sơ '+label+' đang dùng, gồm cả hồ sơ ẩn hoặc đã cất.':'Tag này sẽ được xóa khỏi kho tag '+label+'.'}</p><div class="studio-delete-confirm-actions"><button class="outline-button" type="button" data-action="close">Giữ lại</button><button class="button primary" type="button" id="studio-tag-delete-confirm">Xóa hẳn tag</button></div><p id="studio-tag-delete-error" role="status"></p></div>`,'small-dialog');
 $('#studio-tag-delete-confirm').onclick=async()=>{
  const button=$('#studio-tag-delete-confirm');button.disabled=true;button.textContent='Đang xóa tag…';
  try{await deleteStudioTag(value,kind);if(token===dialogToken){closeDialog();$('.studio-tag-editor [data-studio-tag-delete-mode]')?.focus({preventScroll:true})}toast('Đã xóa tag khỏi kho '+label+'.')}
  catch(err){if(token===dialogToken){$('#studio-tag-delete-error').textContent=err.message;button.disabled=false;button.textContent='Thử xóa lại'}else toast(err.message)}
 };
}
async function deleteStudioTag(value,kind=studioKind){
 requireStudioOwner();if(!['characters','worlds'].includes(kind))throw new Error('Chọn kho tag Char hoặc OW trước nhé.');const key=studioTagKey(value);if(!key)throw new Error('Tag không hợp lệ.');
 await ensureLegacyKinds([kind]);requireStudioOwner();
 const uses=studioTagUses(value,kind),batch={},updatedAt=Date.now();
 const full=await Promise.all(uses.map(async({kind,id})=>({kind,record:await loadFull(kind,id)})));
 for(const {kind,record} of full){
  if(record.removed)continue;
  const next={...record,tags:uniqueStudioTags(record.tags).filter(t=>studioTagKey(t)!==key),updatedAt,_full:true};
  batch[kind]??={};batch[kind][record.id]=next;
 }
 if(Object.keys(batch).length)await saveStudioBatch(batch);
 for(const [id,draft] of Object.entries(drafts))if(id.startsWith(kind+':')&&draft&&typeof draft==='object')draft.tags=uniqueStudioTags(draft.tags).filter(t=>studioTagKey(t)!==key);
 try{write(DRAFTS,drafts)}catch{}
 const root=$('.studio-tag-editor');
 if(root?.dataset.tagKind===kind){
  root._available=(root._available||[]).filter(t=>studioTagKey(t)!==key);
  if(editing)editing.tags=uniqueStudioTags(editing.tags).filter(t=>studioTagKey(t)!==key);
  const input=$('#field-tags');input.value=uniqueStudioTags(input.value).filter(t=>studioTagKey(t)!==key).join(', ');paintStudioTags();
  input.dispatchEvent(new Event('input',{bubbles:true}));$('#studio-tag-status').textContent='Đã xóa hẳn tag khỏi kho '+(kind==='worlds'?'OW':'Char')+' và các hồ sơ cùng loại đang dùng.';
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 try{
  if(button.dataset.moveFirst){promoteStudioRecord(button);return}
  if(button.hasAttribute('data-studio-tag-search-clear')){const input=$('#studio-tag-search');input.value='';paintStudioTags();input.focus({preventScroll:true});return}
  if(button.hasAttribute('data-studio-tags-collapse')){requireStudioOwner();const root=$('.studio-tag-editor');root._collapsed=!root._collapsed;if(root._collapsed)root._deleteMode=false;try{write('burrow.studio.tagsCollapsed.'+root.dataset.tagKind,root._collapsed)}catch{}paintStudioTags();return}
  if(button.hasAttribute('data-studio-tag-delete-mode')){requireStudioOwner();const root=$('.studio-tag-editor');root._deleteMode=!root._deleteMode;if(root._deleteMode)root._collapsed=false;paintStudioTags();return}
  if(button.hasAttribute('data-studio-tag-delete')){confirmStudioTagDelete(button.dataset.studioTagDelete);return}
  if(button.hasAttribute('data-studio-tag')){const value=button.dataset.studioTag,current=C.tags($('#field-tags').value),key=studioTagKey(value);setStudioTags(current.some(t=>studioTagKey(t)===key)?current.filter(t=>studioTagKey(t)!==key):[...current,value]);return}
  if(button.hasAttribute('data-studio-tag-remove')){setStudioTags(C.tags($('#field-tags').value).filter(t=>studioTagKey(t)!==studioTagKey(button.dataset.studioTagRemove)));return}
  if(button.hasAttribute('data-studio-tags-clear')){setStudioTags([]);return}
  if(button.hasAttribute('data-studio-tag-add')){addStudioTags();return}
  if(button.dataset.action==='restore-draft')paintStudioTags();
  if(button.dataset.deleteRecord)confirmStudioDelete(button.dataset.deleteKind||studioKind,button.dataset.deleteRecord);
 }catch(err){toast(err.message)}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='studio-new-tag'){e.preventDefault();addStudioTags()}});
function confirmStudioDelete(kind,id){
 requireStudioOwner();const r=data[kind]?.[id];if(!KINDS.includes(kind)||!r||r.removed)return;
 openDialog(`<div class="gate-copy studio-delete-copy"><p class="eyebrow">XÓA ${E(LABELS[kind].toUpperCase())}</p><h2 id="modal-title">Xóa mục này?</h2><p><strong>${E(r.name||r.title||r.speaker||'Mục chưa đặt tên')}</strong></p><p>Mục này sẽ được gỡ khỏi website và danh sách trong xưởng. Bạn cần bản sao lưu nếu muốn lấy lại sau khi xóa.</p><div class="studio-delete-confirm-actions"><button class="outline-button" type="button" data-action="close">Giữ lại</button><button class="button primary" type="button" id="studio-delete-confirm">Xóa mục này</button></div><p id="studio-delete-error" role="status"></p></div>`,'small-dialog');
 $('#studio-delete-confirm').onclick=async()=>{const button=$('#studio-delete-confirm');button.disabled=true;button.textContent='Đang xóa…';try{await deleteStudioRecord(kind,id);editorDirty=false;editing=null;closeDialog();studio();toast('Đã xóa mục khỏi website.')}catch(err){const error=$('#studio-delete-error');if(error)error.textContent=err.message;button.disabled=false;button.textContent='Thử xóa lại'}};
}
async function deleteStudioRecord(kind,id){
 const c=requireStudioOwner(),r=data[kind]?.[id];
 if(!KINDS.includes(kind)||!r||r.removed||!/^[A-Za-z0-9_-]{1,150}$/.test(id))throw new Error('Mục này không còn trong xưởng.');
 const marker={id,name:r.name||'',title:r.title||r.speaker||'',systemName:r.systemName||r.name||r.title||r.speaker||'',deleted:true,removed:true,hidden:true,updatedAt:Date.now()};
 C.validateRecord(kind,marker);
 // Giữ dấu xóa để dữ liệu gốc không xuất hiện lại khi đồng bộ Firebase.
 await c.dbm.update(c.dbm.ref(c.db,B.namespace),{[`catalog/${kind}/${id}`]:{...marker,_remote:true},[`details/${kind}/${id}`]:null,...(['characters','worlds'].includes(kind)?{[`imageBank/${kind}/${id}`]:null}:{}),updatedAt:marker.updatedAt});
 clearTimeout(editRecord.timer);cacheStudioData({[kind]:{[id]:{...marker,_full:true}}});fullCache.delete(kind+':'+id);
 delete drafts[kind+':'+id];try{write(DRAFTS,drafts)}catch{}
}
function studioOwner(){
 const owner=cloud?.auth?.currentUser;
 return Boolean(cloudMode&&owner&&typeof googleAccount==='function'&&googleAccount(owner)&&B.ownerEmail&&String(owner.email||'').toLowerCase()===String(B.ownerEmail).toLowerCase());
}
function requireStudioOwner(){if(!studioOwner())throw new Error('Bạn không có quyền truy cập xưởng. Đăng nhập tài khoản chủ xưởng để tiếp tục.');return cloud}
function studioFrontOrder(kind,records=data[kind]){
 let first=-Date.now();
 for(const record of Object.values(records||{})){
  const order=Number(record?.order);
  if(record&&!record.removed&&Number.isFinite(order))first=Math.min(first,order);
 }
 return first-1;
}
async function moveStudioRecordToTop(kind,id){
 const c=requireStudioOwner();
 if(!['characters','worlds'].includes(kind)||!/^[A-Za-z0-9_-]{1,150}$/.test(id))throw new Error('Chỉ Char và OW mới có chức năng lên đầu.');
 await ensureLegacyKinds([kind]);requireStudioOwner();
 const remote=(await c.dbm.get(c.dbm.ref(c.db,B.namespace+'/catalog/'+kind))).val()||{};
 requireStudioOwner();
 const records={...data[kind],...remote},record=records[id];
 if(!record||record.removed||record.deleted)throw new Error('Hồ sơ này không còn trong danh sách đang dùng.');
 if(C.sortRecords(records).find(r=>!r.removed&&!r.deleted)?.id===id)return false;
 const order=studioFrontOrder(kind,records),key='catalog/'+kind+'/'+id,patch={updatedAt:Date.now()};
 let summary;
 if(remote[id]){
  // Hồ sơ đã có trong xưởng: chỉ đổi thứ tự, giữ nguyên nội dung và bản ảnh nhẹ.
  patch[key+'/order']=order;summary={...remote[id],order};
 }else{
  // Hồ sơ từ web cũ cần giữ cả trang viết khi được lưu vào kho mới lần đầu.
  const full={...(await loadFull(kind,id)),id,order};requireStudioOwner();
  C.validateRecord(kind,full);delete full._full;delete full._remote;
  summary={...C.summary(full),_remote:true};patch[key]=summary;
  patch['details/'+kind+'/'+id]=C.detail(full);
 }
 requireStudioOwner();
 await c.dbm.update(c.dbm.ref(c.db,B.namespace),patch);
 cloudOverlay[kind]={...(cloudOverlay[kind]||{}),[id]:summary};
 if(edits[kind]?.[id]){edits[kind][id]={...edits[kind][id],order};try{write(LOCAL,edits)}catch{}}
 rebuildData();return true;
}
let studioMoveBusy=false;
async function promoteStudioRecord(button){
 if(button.disabled||studioMoveBusy)return;
 const kind=button.dataset.moveKind,id=button.dataset.moveFirst,search=$('#studio-search')?.value||'';
 const controls=Array.from(document.querySelectorAll('[data-move-first]'),el=>[el,el.disabled]);
 const label=button.querySelector('span');studioMoveBusy=true;
 controls.forEach(([el])=>{el.disabled=true});button.setAttribute('aria-busy','true');if(label)label.textContent='Đang đưa lên…';
 try{
  const moved=await moveStudioRecordToTop(kind,id);
  if(page==='studio'&&studioKind===kind&&!editing&&studioOwner()){
   clearTimeout(catalogPaintTimer);catalogPaintPending=false;studioList(search);
   const row=Array.from(document.querySelectorAll('[data-studio-record]')).find(el=>el.dataset.studioRecord===id);
   if(moved&&row){row.classList.add('is-promoted');row.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  }
  toast(moved?'Đã đưa '+(kind==='worlds'?'OW':'Char')+' lên đầu. Số thứ tự ngoài web đã cập nhật.':'Hồ sơ này đang ở đầu danh sách.');
 }catch(err){toast(err.message);if(label)label.textContent='Lên đầu'}
 finally{studioMoveBusy=false;controls.forEach(([el,disabled])=>{if(el.isConnected){el.disabled=disabled;el.removeAttribute('aria-busy')}})}
}
async function lockStudio(){await loadAccountModule();await signOutAccount()}
document.addEventListener('click',e=>{if(e.target.closest('[data-action="lock-studio"]'))lockStudio()});
function studio(){
 installStudioControls();
 if(!studioOwner()){
  cloudMode=false;if(typeof stopRequestInbox==='function')stopRequestInbox();if(typeof stopOwnerActivity==='function')stopOwnerActivity();
  const ready=!!studio.accountLoadError||(typeof accountReady!=='undefined'&&accountReady),other=typeof googleAccount==='function'&&googleAccount();
  $('#main').innerHTML=`<section class="wrap catalog-page"><div class="gate-copy studio-gate" style="max-width:560px;margin:0 auto;text-align:center"><span class="gate-rabbit">${rabbit}</span><p class="eyebrow">XƯỞNG CỦA THỎ</p><h2>${!ready?'Đang mở phiên đăng nhập…':other?'Bạn không có quyền truy cập':'Chào chủ nhân của chiếc ổ.'}</h2><p>${!ready?'Đợi Thỏ một chút nhé.':other?'Xưởng chỉ dành cho tài khoản chính chủ. Bạn vẫn có thể khám phá các mục khác của web.':'Đăng nhập Google bằng tài khoản chủ xưởng. Những lần sau trình duyệt này sẽ nhớ bạn.'}</p>${ready?(other?'<button class="button primary" data-account-open>Xem tài khoản / đổi tài khoản</button>':'<button class="button primary" data-action="connect">Đăng nhập bằng Google</button>'):''}<p class="hint"><a href="./">← Về trang chủ</a></p></div></section>`;
  if(!ready)loadAccountModule().then(()=>getAccountConnection()).then(()=>{if(page==='studio')studio()}).catch(err=>{studio.accountLoadError=err.message;if(page==='studio')studio()});return;
 }
 $('#main').innerHTML=`<div class="studio-shell"><aside class="studio-side"><div class="studio-side-title"><span>✳</span><p>Xưởng<br><em>của Thỏ.</em></p></div><p class="eyebrow">XƯỞNG CỦA THỎ</p><nav aria-label="Các mục trong Xưởng">${KINDS.map((k,i)=>`<button data-studio-kind="${k}" class="${studioKind===k?'active':''}"><span>${num(i+1)}</span>${LABELS[k]}<i>${Object.values(data[k]||{}).filter(x=>!x.deleted).length}</i></button>`).join('')}<button data-studio-kind="requests" class="${studioKind==='requests'?'active':''}"><span>09</span>Hộp request<i data-request-inbox-badge>✉</i></button><button data-studio-kind="activity" class="${studioKind==='activity'?'active':''}"><span>10</span>Hoạt động mới<i data-owner-activity-badge>✦</i></button><button data-studio-kind="settings" class="${studioKind==='settings'?'active':''}"><span>11</span>Nền & giao diện</button><button data-studio-kind="avatarFrames" class="${studioKind==='avatarFrames'?'active':''}">Khung avatar</button><button data-studio-kind="backup" class="${studioKind==='backup'?'active':''}"><span>12</span>Sao lưu & khôi phục</button></nav><div class="studio-mode"><span class="mode-dot online"></span><strong>Xưởng đang mở</strong><p>Bấm Lưu để cập nhật nội dung trên website.</p><button class="outline-button" type="button" data-account-open>Tài khoản của tôi</button><button class="outline-button" data-action="lock-studio">Đăng xuất</button></div><a href="./" class="underlink">← Trở lại chiếc ổ</a></aside><section class="studio-main" id="studio-main"></section></div>`;
 if(studioKind==='activity'){editing=null;editorDirty=false;$('#studio-main').innerHTML='<p class="hint">Đang nhận hoạt động mới…</p>'}else if(studioKind==='requests'){editing=null;editorDirty=false;$('#studio-main').innerHTML='<p class="hint" id="request-inbox-loading">Đang mở hộp request…</p>'}else if(studioKind==='avatarFrames'){editing=null;editorDirty=false;window.BurrowAvatarFrames.manager()}else if(studioKind==='settings')settingsEditor();else if(studioKind==='backup')backupEditor();else studioList();
 loadRequestModule().then(()=>{if(page==='studio'&&studioOwner()){startRequestInbox();startOwnerActivity();if(studioKind==='requests')renderRequestInbox();if(studioKind==='activity')renderOwnerActivity()}}).catch(err=>{const status=$('#request-inbox-loading');if(status)status.textContent=err.message});
}
function studioList(search=''){
 if(!studioOwner()){studio();return}
 editing=null;editorDirty=false;
 const kind=studioKind,canReorder=['characters','worlds'].includes(kind);
 const list=C.sortRecords(data[kind]).filter(r=>!r.removed&&(showArchived||!r.deleted));
 const firstId=list.find(r=>!r.deleted)?.id;
 $('#studio-main').innerHTML=`<div class="studio-topline"><p class="eyebrow">BÀN LÀM VIỆC / ${E(LABELS[kind])}</p><span class="mode-label">XƯỞNG CỦA THỎ</span></div><div class="studio-title-row"><h1>${E(LABELS[kind])}<em>${kind==='gallery'?'góc khoe bé của Thỏ.':'của chiếc ổ.'}</em></h1><button class="button primary" data-action="new-record">${kind==='gallery'?'＋ Đăng ảnh khoe bé':'＋ Tạo một mục mới'}</button></div><div class="studio-list-tools"><label class="search-box"><span>⌕</span><input id="studio-search" type="search" value="${E(search)}" placeholder="Tìm trong xưởng..." aria-label="Tìm nội dung trong xưởng"></label><label class="check-label"><input id="show-archived" type="checkbox" ${showArchived?'checked':''}> Hiện cả mục đã cất</label></div><div class="studio-records" id="studio-records"></div>`;
 const render=q=>{
  $('#studio-records').innerHTML=list.filter(r=>C.search(r,q)).map(r=>{
   const name=r.name||r.title||r.speaker||'Lời gọi chưa đặt tên',atTop=r.id===firstId;
   const move=canReorder&&!r.deleted?`<button class="studio-move-first" type="button" data-move-first="${E(r.id)}" data-move-kind="${kind}" ${atTop?'disabled':''} title="${atTop?'Hồ sơ đang ở đầu danh sách':'Đưa hồ sơ lên đầu và cập nhật số thứ tự ngoài web'}" aria-label="${atTop?'Đang ở đầu: ':'Đưa lên đầu: '}${E(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14M12 20V8m-5 5 5-5 5 5"/></svg><span>${atTop?'Ở đầu':'Lên đầu'}</span></button>`:'';
   return `<article class="studio-record" data-studio-record="${E(r.id)}">${kind==='gallery'&&r.album==='usagi'&&r._usagiMedia&&!r._full?`<img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" data-usagi-image="${E(r.id)}" data-usagi-version="${Number(r.updatedAt)||0}" data-usagi-fallback="${E(artwork(r))}" alt="" loading="lazy" width="64" height="80">`:artwork(r)?`<img ${preparedImageAttrs(kind,r,'card',artwork(r))} alt="" loading="lazy" width="64" height="80">`:`<span class="record-symbol">${ICONS[kind]}</span>`}<div><small>${r.deleted?'ĐÃ CẤT VÀO KHO':r.hidden?'ĐANG ẨN':kind==='gallery'&&r.album!=='usagi'?'ẢNH MỤC CŨ · CHƯA LÊN NHÀ USAGI':'ĐANG HIỂN THỊ'} ${r.displayStatus?' / '+E(r.displayStatus):''}</small><h3>${E(name)}</h3><p>${E(r.world||r.subtitle||r.artist||r.focus||'')}</p></div><div class="record-actions${canReorder?' has-reorder':''}"><button data-edit="${E(r.id)}">Sửa ↗</button>${move}<button data-visibility="${E(r.id)}">${r.hidden?'Hiện lại':'Ẩn'}</button><button data-archive="${E(r.id)}">${r.deleted?'Khôi phục':'Cất vào kho'}</button><button class="studio-delete" data-delete-record="${E(r.id)}" data-delete-kind="${kind}">Xóa</button></div></article>`;
  }).join('')||'<div class="empty-state"><h3>Xưởng còn một trang trắng.</h3><p>Thêm mục đầu tiên bằng nút phía trên nhé.</p></div>';
  syncOptimizedImages();if(kind==='gallery')loadUsagiModule().then(api=>api.syncThumbnails()).catch(()=>{});
 };
 render(search);
 $('#studio-search').oninput=e=>render(e.target.value);
 $('#show-archived').onchange=e=>{showArchived=e.target.checked;studioList($('#studio-search')?.value||'')};
}
function fieldHtml(f,r){const [key,label,type,required]=f;if(type==='tags'&&['characters','worlds'].includes(studioKind))return studioTagsHtml(r[key]??[]);const v=r[key]??'',value=type==='tags'?C.tags(v).join(', '):type==='lines'?(Array.isArray(v)?v.join('\n'):v):v;let control='';const common=`name="${key}" id="field-${key}" ${required?'required':''}`;if(['textarea','long','lines'].includes(type))control=`<textarea ${common} rows="${type==='long'?11:3}">${E(value)}</textarea>`;else if(type==='status')control=`<select ${common}>${['','New','Coming Soon','Đang fix','Remake'].map(x=>`<option ${v===x||(v==='Đã fix'&&x==='Remake')?'selected':''} value="${x}">${x||'Không gắn nhãn'}</option>`).join('')}</select>`;else if(type==='shareType')control=`<select ${common}><option value="command" ${v!=='tip'?'selected':''}>Lệnh dùng nhanh</option><option value="tip" ${v==='tip'?'selected':''}>Tips từng bước</option></select>`;else if(type==='noticeType')control=`<select ${common}>${[['home','Giao diện web / trang chủ'],['character','Nhân vật'],['world','Open World']].map(([id,label])=>`<option value="${id}" ${(v||'home')===id?'selected':''}>${label}</option>`).join('')}</select>`;else if(type==='noticeTarget'){const kind=r.type==='world'?'worlds':'characters';control=`<select ${common} ${!['character','world'].includes(r.type)?'disabled':''}><option value="">${!['character','world'].includes(r.type)?'Thông báo web sẽ mở trang chủ':'Chọn hồ sơ'}</option>${live(kind).map(x=>`<option value="${E(x.id)}" ${v===x.id?'selected':''}>${E(x.name)}</option>`).join('')}</select>`;}else if(type==='character')control=`<select ${common}><option value="">Chọn một nhân vật</option>${live('characters').map(x=>`<option value="${E(x.systemName||x.name)}" ${(x.systemName||x.name)===v?'selected':''}>${E(x.name)}</option>`).join('')}</select>`;else if(type==='steps')control=`<div id="tip-steps">${(Array.isArray(v)?v:[{text:'',imageSource:''}]).map((s,i)=>stepHtml(s,i)).join('')}</div><button class="outline-button" type="button" data-action="add-step">＋ Thêm một bước</button>`;else if(type==='image')control=`<input ${common} type="text" value="${E(value)}" placeholder="https://drive.google.com/file/d/... hoặc ảnh trực tiếp"><div class="image-field-bottom"><label class="upload-label">↥ Tải ảnh từ máy<input type="file" accept="image/png,image/jpeg,image/webp" data-upload-for="${key}" hidden></label><span>Ảnh tải lên được thu gọn thành WebP.</span></div><img class="editor-image-preview" id="preview-${key}" src="${E(img(value)||'')}" alt="Xem trước ảnh" ${!img(value)?'hidden':''}>`;else control=`<input ${common} type="${type==='url'?'url':'text'}" value="${E(value)}">`;return `<label class="field ${['long','textarea','steps','lines','image'].includes(type)?'wide':''}"><span>${E(label)}${required?' *':''}</span>${control}</label>`}
function stepHtml(s,i){return `<div class="tip-editor-step"><strong>Bước <span>${i+1}</span></strong><textarea data-step-text rows="4" aria-label="Nội dung bước ${i+1}">${E(s.text||'')}</textarea><input data-step-image type="url" placeholder="Link ảnh minh họa · tùy chọn" value="${E(s.imageSource||'')}" aria-label="Ảnh bước ${i+1}"><button class="text-btn" type="button" data-action="remove-step">Bỏ bước này</button></div>`}
async function editRecord(id){
 try{requireStudioOwner();const r=id?{...(await loadFull(studioKind,id))}:{id:'new_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name:'',title:'',tags:[],hidden:false,order:['characters','worlds'].includes(studioKind)?studioFrontOrder(studioKind):-Date.now(),createdAt:Date.now()};requireStudioOwner();if(r.removed)throw new Error('Mục này đã được xóa khỏi xưởng.');if(['characters','worlds'].includes(studioKind)&&!r.imageSource)r.imageSource=r.cardImageSource||r.profileImageSource||r.gallerySources?.[0]||'';editing=r;editorDirty=false;const draftKey=studioKind+':'+(id||'new');$('#studio-main').innerHTML=`<div class="studio-topline"><button class="text-btn" data-action="back-to-list">← Trở về danh sách</button><span class="mode-label">XƯỞNG CỦA THỎ</span></div><div class="studio-editor-heading"><p class="eyebrow">${studioKind==='gallery'?(id?'CHĂM CHÚT MỘT KHOẢNH KHẮC':'RƯỚC MỘT CHIẾC BÉ LÊN KỆ'):id?'MỘT CHÚT CHĂM CHÚT CHO TRANG VIẾT':'THÊM MỘT GIẤC MƠ VÀO CHIẾC Ổ'}</p><h1>${id?'Sửa lại':'Tạo mới'}<em>${E(LABELS[studioKind].toLowerCase())}.</em></h1></div>${drafts[draftKey]?'<div class="draft-banner">Có một bản nháp chưa cất xong. <button data-action="restore-draft">Mở lại bản nháp ↗</button></div>':''}<form id="record-form" class="editor-form"><div class="field-grid">${SCHEMAS[studioKind].map(f=>fieldHtml(f,r)).join('')}<label class="field"><span>Thứ tự hiển thị · số nhỏ đứng trước</span><input name="order" type="number" value="${Number(r.order)||0}"></label><label class="check-label"><input name="hidden" type="checkbox" ${r.hidden?'checked':''}> Ẩn khỏi trang dành cho người xem</label>${['characters','worlds'].includes(studioKind)?`<fieldset class="access-field wide"><legend>Khóa nội dung · tùy chọn</legend><label class="check-label"><input name="lockEnabled" type="checkbox" ${r.accessLock?.enabled?'checked':''}> Hỏi mật khẩu khi mở ${studioKind==='gallery'?'ảnh':'cổng Google AI Studio'}</label><label class="field"><span>Mật khẩu mới · để trống để giữ khóa cũ</span><input name="lockPassword" type="password" autocomplete="new-password"></label><label class="field"><span>Gợi ý</span><input name="lockHint" value="${E(r.accessLock?.hint||'')}"></label></fieldset>`:''}</div><div class="editor-sticky-actions"><span id="draft-status">Nội dung chưa thay đổi.</span><div>${id?`<button class="outline-button studio-delete" type="button" data-delete-record="${E(id)}" data-delete-kind="${studioKind}">Xóa mục này</button>`:''}<button class="outline-button" type="button" data-action="preview-record">Xem trước ↗</button><button class="outline-button" type="button" data-action="save-draft">Cất bản nháp</button><button class="button primary" id="save-record">Lưu ${id?'thay đổi':'mục mới'} ♡</button></div></div><p id="form-error" role="status"></p></form>`;$('#record-form').dataset.draftKey=draftKey;$('#record-form').onsubmit=saveForm;paintStudioTags();if(studioKind==='notices')$('#field-type').addEventListener('change',()=>{const type=$('#field-type').value,k=type==='world'?'worlds':'characters',select=$('#field-targetId');select.disabled=type==='home';select.innerHTML='<option value="">'+(type==='home'?'Thông báo web sẽ mở trang chủ':'Chọn hồ sơ')+'</option>'+live(k).map(x=>`<option value="${E(x.id)}">${E(x.name)}</option>`).join('')});$('#record-form').addEventListener('input',()=>{editorDirty=true;$('#draft-status').textContent='Có thay đổi chưa lưu.';clearTimeout(editRecord.timer);editRecord.timer=setTimeout(()=>saveDraft(false),1200)});$('#record-form').querySelectorAll('[data-upload-for]').forEach(el=>el.onchange=uploadImage);$('#record-form').querySelectorAll('.field input[id^="field-"]').forEach(el=>el.addEventListener('change',()=>{const preview=$('#preview-'+el.name);if(preview){preview.src=img(el.value);preview.hidden=!preview.src}}));$('#studio-main').scrollIntoView({block:'start'});
 }catch(e){toast(e.message)}
}
function collectForm(){const form=$('#record-form');if(!form||!editing)return null;const f=new FormData(form),r={...editing,_full:true};for(const [key,,type] of SCHEMAS[studioKind]){if(type==='steps')r.steps=Array.from(form.querySelectorAll('.tip-editor-step')).map(el=>({text:el.querySelector('[data-step-text]').value,imageSource:el.querySelector('[data-step-image]').value})).filter(s=>s.text.trim()||s.imageSource.trim());else if(type==='tags')r[key]=C.tags(f.get(key));else if(type==='lines')r[key]=String(f.get(key)||'').split('\n').map(x=>x.trim()).filter(Boolean);else r[key]=String(f.get(key)||'').trim()}if(studioKind==='notices'){if(r.type==='home'){r.targetId='';r.targetName=''}else{const k=r.type==='world'?'worlds':'characters',target=data[k]?.[r.targetId];if(!target)throw new Error('Chọn hồ sơ để thông báo dẫn đến đúng trang.');r.targetName=target.name}}r.hidden=f.get('hidden')==='on';r.order=Number(f.get('order'))||0;r.updatedAt=Date.now();r.systemName=r.systemName||r.name||r.title;r.deleted=false;if(studioKind==='gallery'){r.album='usagi';r._usagiMedia=true;for(const key of ['name','world','mood','tags','cardImageSource','profileImageSource','gallerySources'])delete r[key]}if(['characters','worlds'].includes(studioKind)){r.profileSlug=entitySlug(r);r.tags=uniqueStudioTags(r.tags);const obsolete=studioKind==='characters'?['accentColor','cardImageSource','profileImageSource','flowerName','flowerImageSource']:['accentColor','gallerySources'];for(const key of obsolete)delete r[key]}return r}
function saveDraft(notify=true){try{const r=collectForm();if(!r)return;drafts[$('#record-form').dataset.draftKey]=r;write(DRAFTS,drafts);$('#draft-status').textContent='Bản nháp đã tự cất trên máy.';if(notify)toast('Đã cất bản nháp ♡')}catch{if(notify)toast('Bộ nhớ máy đã đầy. Hãy sao lưu hoặc bỏ bớt ảnh tải lên.')}}
async function saveForm(e){e.preventDefault();const button=$('#save-record');button.disabled=true;try{const r=collectForm(),f=new FormData($('#record-form'));if(f.has('lockEnabled')){let h=editing.accessLock?.passwordHash||'';if(String(f.get('lockPassword')||'').trim())h=await hashPassword(String(f.get('lockPassword')));if(!h)throw new Error('Cần nhập mật khẩu khi bật khóa lần đầu.');r.accessLock={enabled:true,passwordHash:h,hint:String(f.get('lockHint')||'').trim()}}else if(['characters','worlds','gallery'].includes(studioKind))r.accessLock={enabled:false,passwordHash:'',hint:''};C.validateRecord(studioKind,r);button.textContent=needsPreparedImage(r)?'Đang lưu và chuẩn bị ảnh…':'Đang lưu…';const saved=await saveRecord(studioKind,r);delete drafts[$('#record-form').dataset.draftKey];try{write(DRAFTS,drafts)}catch{}editorDirty=false;toast(saved.imageWarnings.length?'Đã lưu hồ sơ. Ảnh chưa chuẩn bị được; vào Nền & giao diện → Chuẩn bị ảnh đã đổi để thử lại.':'Đã lưu nội dung và ảnh lên website ♡');studio()}catch(err){$('#form-error').textContent=err.message;button.disabled=false;button.textContent='Lưu hồ sơ ♡'}}
function cacheStudioData(batch){
 const next=C.merge(edits,batch);
 edits=next;
 try{const stored={...next,gallery:Object.fromEntries(Object.entries(next.gallery||{}).map(([id,r])=>[id,r.album==='usagi'&&r._usagiMedia?{...r,imageSource:r.imageSource?.startsWith('data:')?'':r.imageSource,note:(r.note||'').slice(0,280),_full:false,_remote:true}:r]))};write(LOCAL,stored)}catch{}
 rebuildData();
 for(const k of KINDS)for(const r of Object.values(batch[k]||{}))fullCache.set(k+':'+r.id,C.detail(r));
 if(batch.music)refreshPlaylist();
}
let imageBankBulkBusy=false;
function needsPreparedImage(r){const source=C.imageSource(r);return !!(C.driveId(source)&&!B.assets[source])}
async function saveStudioBatch(batch){
 const c=requireStudioOwner(),patch={},committed={...batch},imageWarnings=[];
 if(batch.$avatarFrames){const frameRows=window.BurrowAvatarFrames.validateSnapshot(batch.$avatarFrames);for(const [id,row]of Object.entries(frameRows))patch['avatarFrames/'+id]=row;delete committed.$avatarFrames;}
 for(const k of KINDS)for(const [id,record] of Object.entries(batch[k]||{})){
  const clean=JSON.parse(JSON.stringify({...record,id}));
  C.validateRecord(k,clean);delete clean._full;delete clean._remote;
  if(['characters','worlds'].includes(k)){
   const source=C.imageSource(clean);
   if(clean.imageBank&&data[k]?.[id]?.imageBank?.revision!==clean.imageBank.revision)delete clean.imageBank;
   if(clean.removed||clean.imageBank?.source!==source){delete clean.imageBank;patch[`imageBank/${k}/${id}`]=null}
   if(!clean.removed&&needsPreparedImage(clean)&&!clean.imageBank){
    try{const api=await loadImageBankModule(),prepared=await api.prepare(source);requireStudioOwner();clean.imageBank=prepared.meta;patch[`imageBank/${k}/${id}`]=prepared.media}catch{imageWarnings.push(clean.name||id)}
   }
  }
  let summary={...C.summary(clean),...(k==='notices'?{body:clean.body||''}:{}),_remote:true},detail=C.detail(clean);
  if(k==='gallery'&&clean.album==='usagi'&&!clean.removed){
   detail={imageSource:clean.imageSource,note:clean.note||'',thumbnail:await makeUsagiThumbnail(clean.imageSource)};
   summary={...summary,imageSource:clean.imageSource.startsWith('data:')?'':clean.imageSource,note:(clean.note||'').slice(0,280),_usagiMedia:true};
  }
  patch[`catalog/${k}/${id}`]=summary;
  patch[`details/${k}/${id}`]=clean.removed?null:detail;
  committed[k]={...(committed[k]||{}),[id]:{...clean,_full:true}};
 }
 if(batch.settings){committed.settings={...batch.settings,pageOwnerUid:c.auth.currentUser.uid};patch['catalog/settings']=committed.settings;}
 if(!Object.keys(patch).length)throw new Error('Chưa có nội dung để lưu.');
 patch.updatedAt=Date.now();requireStudioOwner();
 await c.dbm.update(c.dbm.ref(c.db,B.namespace),patch);
 cacheStudioData(committed);return {imageWarnings};
}
async function saveRecord(k,r){return saveStudioBatch({[k]:{[r.id]:r}})}
function imageBankSettings(){return `<section class="image-bank-settings"><p class="eyebrow">ẢNH TỪ XƯỞNG</p><h2>Chuẩn bị ảnh nhẹ.</h2><p>Chạy một lần cho các ảnh Drive bạn đã thay từ trước. Từ lần lưu hồ sơ tiếp theo, ảnh mới sẽ được chuẩn bị tự động cho thẻ và trang riêng.</p><button type="button" class="outline-button" data-prepare-workshop-images>Chuẩn bị ảnh đã đổi</button><p id="image-bank-bulk-status" role="status"></p></section>`}
async function prepareWorkshopImages(){
 if(imageBankBulkBusy)return;requireStudioOwner();const button=$('[data-prepare-workshop-images]'),status=$('#image-bank-bulk-status');if(!button||!status)return;
 const records=['characters','worlds'].flatMap(k=>live(k).filter(needsPreparedImage).map(r=>({k,r})));if(!records.length){status.textContent='Chưa có ảnh Drive mới cần chuẩn bị. Ảnh có sẵn trong web đã là bản nhẹ.';return}
 imageBankBulkBusy=true;button.disabled=true;let done=0;const failed=[];
 try{const api=await loadImageBankModule();for(let i=0;i<records.length;i++){
  const {k,r}=records[i];status.textContent=`Đang chuẩn bị ${i+1}/${records.length} · ${r.name}`;
  try{const c=requireStudioOwner(),modern=B.namespace+'/catalog/'+k+'/'+r.id;let origin=modern,current=(await c.dbm.get(c.dbm.ref(c.db,modern))).val();if(!current){origin='cms/'+k+'/'+r.id;current=(await c.dbm.get(c.dbm.ref(c.db,origin))).val()}
   const source=C.imageSource(current||{});if(!current||current.removed||source!==C.imageSource(r))throw Error('changed');const prepared=await api.prepare(source);requireStudioOwner();const latest=(await c.dbm.get(c.dbm.ref(c.db,origin))).val();if(!latest||latest.removed||C.imageSource(latest)!==source)throw Error('changed');
   await c.dbm.update(c.dbm.ref(c.db),{[B.namespace+'/imageBank/'+k+'/'+r.id]:prepared.media,[origin+'/imageBank']:prepared.meta});
   if(edits[k]?.[r.id]){edits[k][r.id]={...edits[k][r.id],imageBank:prepared.meta};try{write(LOCAL,edits)}catch{}rebuildData()}
   done++;
  }catch{failed.push(r.name);if(!studioOwner())break}
 }
 status.textContent=`Đã chuẩn bị ${done}/${records.length} ảnh.`+(failed.length?'\nChưa lấy được ảnh: '+failed.join(', ')+'. Kiểm tra quyền chia sẻ Drive rồi bấm lại nhé.':' Các trang sẽ dùng bản ảnh này từ bây giờ.');toast(`Đã chuẩn bị ${done} ảnh cho chiếc ổ ♡`)
 }catch{status.textContent='Chưa mở được phần chuẩn bị ảnh. Tải lại trang rồi thử nhé.'}finally{imageBankBulkBusy=false;if(page==='studio'&&studioKind==='settings'){clearTimeout(catalogPaintTimer);catalogPaintPending=false}if(button.isConnected)button.disabled=false}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-prepare-workshop-images]'))prepareWorkshopImages().catch(()=>toast('Chỉ chủ xưởng mới chuẩn bị được ảnh.'))});
async function makeUsagiThumbnail(source){
 if(!source.startsWith('data:'))return source;
 const bitmap=await createImageBitmap(await (await fetch(source)).blob());
 try{const scale=Math.min(1,540/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);let value;for(const q of [.76,.64,.5]){value=canvas.toDataURL('image/webp',q);if(value.length<=110000)return value}throw Error('Ảnh này còn nhiều chi tiết quá. Chọn ảnh nhẹ hơn để góc của bé tải nhanh nhé.')}finally{bitmap.close?.()}
}
async function uploadImage(e){const file=e.target.files?.[0],field=e.target.dataset.uploadFor;if(!file)return;if(file.size>20*1024*1024){toast('Ảnh lớn hơn 20 MB. Chọn ảnh nhẹ hơn nhé.');return}if(!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('Dùng ảnh PNG, JPEG hoặc WebP nhé.');return}try{const bitmap=await createImageBitmap(file),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const value=canvas.toDataURL('image/webp',0.8);if(value.length>1800000)throw new Error('Ảnh vẫn quá nặng. Chọn ảnh nhỏ hơn nhé.');$('#field-'+field).value=value;$('#preview-'+field).src=value;$('#preview-'+field).hidden=false;editorDirty=true;saveDraft(false);toast('Ảnh đã được thu gọn, sẵn sàng lưu.')}catch(err){toast(err.message||'Chưa đọc được ảnh này.')}}
function settingsEditor(){
 if(!studioOwner()){studio();return}
 const s=settings();
 const backgroundCard=(mode,label)=>{const prefix=mode==='day'?'backgroundDay':'backgroundNight',source=s[prefix+'Source']||'',overlay=Number(s[prefix+'Overlay']??(mode==='day'?.26:.38));return `<section class="background-editor-card" data-bg-card="${mode}"><div class="background-card-title">${mode==='day'?UI_ICONS.sun:UI_ICONS.moon}<h2>Nền ${label}</h2></div><div class="background-editor-preview ${mode}" id="bg-preview-${mode}"><img id="bg-image-${mode}" alt="Xem trước nền ${label}" hidden><span class="bg-preview-wash"></span><span class="bg-preview-title">Ổ của Thỏ</span><small id="bg-state-${mode}">Dán link ảnh của bạn bên dưới</small></div><label class="field"><span>Link Drive hoặc link ảnh trực tiếp</span><input type="url" name="${prefix}Source" id="bg-source-${mode}" value="${E(source)}" placeholder="https://drive.google.com/file/d/.../view"></label><div class="background-card-options"><label class="field"><span>Vị trí ảnh</span><select name="${prefix}Position" id="bg-position-${mode}">${['top','center','bottom'].map((v,i)=>`<option value="${v}" ${(s[prefix+'Position']||'center')===v?'selected':''}>${['Phía trên','Chính giữa','Phía dưới'][i]}</option>`).join('')}</select></label><label class="field"><span>Độ phủ <b id="bg-overlay-value-${mode}">${Math.round(overlay*100)}%</b></span><input type="range" name="${prefix}Overlay" id="bg-overlay-${mode}" min="0" max="90" step="1" value="${Math.round(overlay*100)}"></label></div><button type="button" class="outline-button" data-background-preview="${mode}">Xem thử nền ${label}</button></section>`};
 $('#studio-main').innerHTML=`<div class="studio-topline"><p class="eyebrow">XƯỞNG / NỀN & GIAO DIỆN</p><span class="mode-label">XƯỞNG CỦA THỎ</span></div><h1>Nền & <em>giao diện.</em></h1><form id="settings-form" class="editor-form background-settings-form"><div class="background-editor-grid">${backgroundCard('day','ban ngày')}${backgroundCard('night','ban đêm')}</div><div class="background-global-options field-grid"><label class="field"><span>Áp dụng ảnh nền</span><select name="backgroundScope"><option value="all" ${s.backgroundScope!=='home'?'selected':''}>Toàn bộ website</option><option value="home" ${s.backgroundScope==='home'?'selected':''}>Chỉ trang chủ</option></select></label><label class="field"><span>Hiệu ứng</span><select name="motion"><option value="soft" ${s.motion!=='off'?'selected':''}>Bật · nền, ánh sáng, rê thẻ</option><option value="off" ${s.motion==='off'?'selected':''}>Tắt chuyển động</option></select></label><label class="field"><span>Nền mặc định cho người mới</span><select name="theme"><option value="day" ${s.theme==='day'?'selected':''}>Ban ngày</option><option value="night" ${s.theme==='night'?'selected':''}>Ban đêm</option><option value="auto" ${s.theme==='auto'?'selected':''}>Theo thiết bị</option></select></label><label class="field"><span>Âm lượng mặc định</span><input name="musicVolume" type="range" min="0.05" max="1" step="0.05" value="${C.initialVolume(s.musicVolume)}"></label><label class="field wide"><span>Dòng nhỏ dưới tên web · để trống nếu không dùng</span><input name="homeSubtitle" value="${E(s.homeSubtitle||'')}" maxlength="140"></label><section class="brand-settings wide"><div class="brand-preview"><span class="brand-logo-preview" id="brand-logo-preview">${img(s.logoImageSource)?`<img src="${E(img(s.logoImageSource))}" alt="Logo đang dùng">`:rabbit}</span><div><h2>Danh tính của page</h2><p>Tên và logo này dùng khi bạn bình luận, trả lời và gửi thông báo. Bấm logo đầu web sẽ mở Facebook bên dưới.</p></div></div><label class="field"><span>Tên page hiển thị</span><input name="pageName" value="${E(pageDisplayName())}" maxlength="40" required></label><label class="field"><span>Link ảnh logo · Drive hoặc ảnh trực tiếp</span><input name="logoImageSource" type="url" id="logo-source" value="${E(s.logoImageSource||'')}" placeholder="https://drive.google.com/file/d/.../view"></label></section><label class="field wide"><span>Facebook của Thỏ</span><input name="facebook" type="url" value="${E(s.facebook||'')}"></label></div><p class="hint">Để trống link để dùng ảnh đồng hoa ban ngày và trời sao ban đêm. Ảnh Drive riêng cần bật quyền “Bất kỳ ai có đường liên kết”.</p><div class="settings-sticky-actions"><button class="button primary" id="save-settings">Lưu nền & giao diện ♡</button><button class="outline-button" id="stop-bg-preview" type="button">Kết thúc xem thử</button><span id="background-save-status" role="status"></span></div><p id="settings-error" role="alert"></p></form>`;
 $('#settings-form').insertAdjacentHTML('afterend',imageBankSettings());
 function collect(){const f=new FormData($('#settings-form')),next={...settings(),pageName:String(f.get('pageName')||'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,40)||'Ổ của Thỏ',homeSubtitle:String(f.get('homeSubtitle')||'').trim(),theme:f.get('theme'),motion:f.get('motion'),backgroundScope:f.get('backgroundScope'),musicVolume:C.initialVolume(f.get('musicVolume')),facebook:C.safeUrl(f.get('facebook')),logoImageSource:String(f.get('logoImageSource')||'').trim()};if(next.logoImageSource&&!C.safeUrl(next.logoImageSource,true))throw new Error('Link logo chưa hợp lệ.');for(const mode of ['day','night']){const p=mode==='day'?'backgroundDay':'backgroundNight',raw=String(f.get(p+'Source')||'').trim();if(raw&&!C.safeUrl(raw,true))throw new Error('Link nền '+(mode==='day'?'ban ngày':'ban đêm')+' chưa hợp lệ.');if(raw.includes('drive.google.com')&&!C.driveId(raw))throw new Error('Hãy dùng link một tệp ảnh Drive, không dùng link thư mục.');next[p+'Source']=raw;next[p+'Position']=f.get(p+'Position');next[p+'Overlay']=Number(f.get(p+'Overlay'))/100}return next}
 $('#logo-source').addEventListener('change',e=>{const url=img(e.target.value);$('#brand-logo-preview').innerHTML=url?`<img src="${E(url)}" alt="Xem trước logo">`:rabbit});
 function updatePreview(mode){let cfg;try{cfg=collect()}catch(e){$('#settings-error').textContent=e.message;return}$('#settings-error').textContent='';const choice=backgroundChoice(cfg,mode),el=$('#bg-image-'+mode),frame=$('#bg-preview-'+mode),state=$('#bg-state-'+mode);frame.style.setProperty('--preview-wash',String(choice.overlay));$('#bg-overlay-value-'+mode).textContent=Math.round(choice.overlay*100)+'%';el.style.objectPosition=choice.position;if(!choice.url){el.hidden=true;el.removeAttribute('src');state.textContent=mode==='night'?'Trời sao · nền mặc định':'Đồng hoa · nền mặc định';return}el.hidden=false;el.onload=()=>{state.textContent='Ảnh đã tải được'};el.onerror=()=>{el.hidden=true;state.textContent='Chưa mở được ảnh. Kiểm tra quyền chia sẻ Drive.'};if(el.getAttribute('src')!==choice.url){state.textContent='Đang tải ảnh...';el.src=choice.url}}
 for(const mode of ['day','night']){for(const type of ['source','position','overlay'])$('#bg-'+type+'-'+mode).addEventListener(type==='source'?'change':'input',()=>{updatePreview(mode);if(mode==='day')updatePreview('night')});updatePreview(mode)}
 document.querySelectorAll('[data-background-preview]').forEach(b=>b.onclick=()=>{try{const cfg=collect();previewSiteBackground(cfg,b.dataset.backgroundPreview);$('#background-save-status').textContent='Đang xem thử · chưa lưu'}catch(e){$('#settings-error').textContent=e.message}});
 $('#stop-bg-preview').onclick=()=>{stopBackgroundPreview();$('#background-save-status').textContent='Đã kết thúc xem thử'};
 $('#settings-form').onsubmit=async e=>{e.preventDefault();const button=$('#save-settings');button.disabled=true;try{const nextSettings=collect();await saveStudioBatch({settings:nextSettings});temporaryBackdrop=null;header();applySiteBackground();$('#background-save-status').textContent='Đã cập nhật website';toast('Đã lưu nền & giao diện')}catch(err){$('#settings-error').textContent=err.message}finally{button.disabled=false}};
}

function backupEditor(){
 if(!studioOwner()){studio();return}
 $('#studio-main').innerHTML=`<p class="eyebrow">SAO LƯU & KHÔI PHỤC</p><h1>Cất một bản,<em>yên tâm một chút.</em></h1><div class="backup-grid"><article><span>↧</span><h2>Tải bản sao lưu</h2><p>Tải đầy đủ hồ sơ, nội dung, ảnh và cài đặt thành một file JSON.</p><button class="button primary" data-action="export">Tải bản sao lưu JSON</button></article><article><span>↥</span><h2>Khôi phục bản sao lưu</h2><p>Chọn file JSON để kiểm tra và xác nhận khôi phục lên website. Những mục trùng mã sẽ được cập nhật.</p><label class="button outline-button upload-label">Chọn bản sao lưu<input type="file" id="import-backup" accept="application/json,.json" hidden></label></article><article><span>☁</span><h2>Lưu toàn bộ nội dung</h2><p>Lưu toàn bộ nội dung đang có trong xưởng lên website.</p><button class="outline-button" data-action="publish-catalog">Lưu toàn bộ nội dung</button></article><article><span>♧</span><h2>Bản nháp chưa lưu</h2><p>Bản nháp giúp giữ lại phần bạn đang viết trên thiết bị này. Bấm Lưu trong trang chỉnh sửa để đăng nội dung lên website.</p><button class="text-btn" data-action="download-draft">Tải các bản nháp ↧</button></article></div>`;
 $('#import-backup').onchange=importBackup;
}
function download(name,value){const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function fullSnapshot(){const out=JSON.parse(JSON.stringify(data));const tasks=[];for(const k of KINDS)for(const id of Object.keys(out[k]||{}))if(!out[k][id].removed)tasks.push([k,id]);let ix=0;await Promise.all(Array.from({length:Math.min(5,tasks.length)},async()=>{while(ix<tasks.length){const [k,id]=tasks[ix++];out[k][id]=await loadFull(k,id)}}));return out}
async function exportBackup(){toast('Đang gói các trang viết đầy đủ...');try{download('O-cua-Tho-sao-luu-'+new Date().toISOString().slice(0,10)+'.json',{format:'burrow-v2',createdAt:new Date().toISOString(),data:await fullSnapshot(),avatarFrames:window.BurrowAvatarFrames.snapshot()});toast('Bản sao lưu đã sẵn sàng ♡')}catch(e){toast('Chưa gói xong: '+e.message)}}
async function importBackup(e){
 const file=e.target.files?.[0];if(!file)return;
 if(file.size>30*1024*1024){toast('Bản sao lưu lớn hơn 30 MB.');e.target.value='';return}
 try{
  requireStudioOwner();
  const parsed=JSON.parse(await file.text()),incoming=C.validateImport(parsed);
  const incomingFrames=parsed.avatarFrames?window.BurrowAvatarFrames.validateSnapshot(parsed.avatarFrames):null;
  for(const k of KINDS)for(const r of Object.values(incoming[k]||{}))r._full=true;
  const count=KINDS.reduce((n,k)=>n+Object.keys(incoming[k]||{}).length,0);
  openDialog(`<div class="gate-copy"><p class="eyebrow">KHÔI PHỤC NỘI DUNG</p><h2 id="modal-title">Khôi phục<br><em>bản sao lưu.</em></h2><p>File có ${count} mục${incoming.settings?' và cài đặt giao diện':''}. Các mục trùng mã sẽ được cập nhật trên website; các mục khác được giữ lại.</p><button class="button primary" id="restore-confirm">Khôi phục lên website</button><p id="restore-error" role="status"></p></div>`,'small-dialog');
  $('#restore-confirm').onclick=async()=>{const button=$('#restore-confirm');button.disabled=true;try{await saveStudioBatch(incomingFrames?{...incoming,$avatarFrames:incomingFrames}:incoming);fullCache.clear();closeDialog();header();applySiteBackground();studio();toast('Đã khôi phục nội dung lên website ♡')}catch(err){if($('#restore-error'))$('#restore-error').textContent=err.message;button.disabled=false}};
 }catch(err){toast('Chưa nhập được: '+err.message)}finally{e.target.value=''}
}
async function getCloud(){await loadAccountModule();return getAccountConnection()}
async function connectDialog(){try{await loadAccountModule();await getAccountConnection();studio.accountLoadError='';openAccountDialog('Đăng nhập Google bằng tài khoản chính chủ để vào xưởng.')}catch{toast('Chưa kết nối được tài khoản. Thử lại nhé.')}}
async function publishCatalog(){
 if(!studioOwner()){studio();return}
 openDialog(`<div class="gate-copy"><p class="eyebrow">LƯU NỘI DUNG WEBSITE</p><h2 id="modal-title">Lưu toàn bộ<br><em>nội dung.</em></h2><p>Lưu các hồ sơ, bài viết và cài đặt hiện có trong xưởng lên website.</p><button class="button primary" id="publish-confirm">Lưu toàn bộ nội dung</button><p id="publish-error" role="status"></p></div>`,'small-dialog');
 $('#publish-confirm').onclick=async()=>{const button=$('#publish-confirm');button.disabled=true;button.textContent='Đang lưu nội dung...';try{await saveStudioBatch(await fullSnapshot());closeDialog();toast('Đã lưu toàn bộ nội dung lên website ♡')}catch(err){if($('#publish-error'))$('#publish-error').textContent=err.message;button.disabled=false;button.textContent='Thử lưu lại'}};
}
