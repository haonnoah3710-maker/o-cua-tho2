(function(){
 'use strict';
 const FC=globalThis.BurrowFrameCore,C=globalThis.BurrowCore,E=C.escape,boot=window.BURROW_BOOT;
 const sample={id:'usagi-fan',name:'Usagi fan',source:'/assets/avatar-frames/usagi-source.webp',avatarScale:.84,offsetX:0,offsetY:0,order:0,hidden:false,autoWhite:true};
 let frames=new Map([[sample.id,sample]]),started=false,stopFrames=null,definitionsError='',sampleImage='',samplePromise=null;
 const selected=new Map(),watches=new Map(),drafts=new WeakMap();
 const local=value=>window.BurrowPages?window.BurrowPages.url(value):new URL(value,location.origin).href;
 const safeImage=value=>typeof value==='string'&&value.length<=700000&&(/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value)||/^\/?assets\/[A-Za-z0-9_./-]+$/.test(value)&&!value.includes('..')||/^https:\/\/[^\s<>"']+$/.test(value))?value:'';
 const isOwner=()=>typeof studioOwner==='function'&&studioOwner();
 const owner=()=>{if(!isOwner())throw Error('Chỉ chủ xưởng được quản lý khung.');return cloud};
 function currentFrames(){return [...frames.values()].sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name,'vi'))}
 function active(id){const frame=frames.get(FC.frameId(id));return frame&&!frame.hidden?frame:null}
 function selectedId(uid){return selected.get(uid)?.frameId||''}
 function avatarContents(avatar,fallback,uid,previewFrame){
  const frame=previewFrame===undefined?active(selectedId(uid)):previewFrame;
  const base=avatar?`<img class="avatar-base-image" src="${E(avatar)}" alt="" loading="lazy" width="80" height="80">`:`<span class="avatar-base-letter">${fallback}</span>`;
  if(!frame)return `<span class="avatar-face">${base}</span>`;
  const image=safeImage(frame.thumbnail)||safeImage(frame.image)||(frame.id===sample.id?sampleImage:'');
  return `<span class="avatar-face" style="width:${frame.avatarScale*100}%;height:${frame.avatarScale*100}%;left:calc(50% + ${frame.offsetX*100}%);top:calc(50% + ${frame.offsetY*100}%)">${base}</span>${image?`<img class="avatar-frame-image" src="${E(image.startsWith('/assets/')?local(image):image)}" alt="" loading="lazy" width="160" height="160">`:''}`;
 }
 function mountAvatar(el,avatar,fallback,uid,previewFrame){
  const frame=previewFrame===undefined?active(selectedId(uid)):previewFrame;
  el.classList.toggle('is-framed',!!frame);el.innerHTML=avatarContents(avatar,fallback,uid,previewFrame);
  if(frame?.id===sample.id&&!frame.image&&!sampleImage)loadSample().then(()=>{if(el.isConnected)mountAvatar(el,avatar,fallback,uid,previewFrame)}).catch(()=>{});
 }
 function repaint(onlyUid=''){
  if(typeof paintMemberAvatars==='function'&&typeof publicProfiles!=='undefined'){if(onlyUid)paintMemberAvatars(onlyUid,publicProfiles.get(onlyUid),true);else for(const [uid,p]of publicProfiles)paintMemberAvatars(uid,p,true);}
  if(typeof cloud!=='undefined'&&cloud?.auth?.currentUser&&(!onlyUid||cloud.auth.currentUser.uid===onlyUid)&&typeof paintMemberAvatars==='function')paintMemberAvatars(cloud.auth.currentUser.uid,typeof accountProfile!=='undefined'?accountProfile:null,true);
  document.querySelectorAll('[data-frame-picker]').forEach(host=>{if(!onlyUid||host.dataset.framePicker===onlyUid)paintPicker(host)});
 }
 function watchUser(uid){
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid||'')||watches.has(uid))return;
  const slot={stop:null};watches.set(uid,slot);
  getPublicDatabase().then(c=>{if(watches.get(uid)!==slot)return;slot.stop=c.dbm.onValue(c.dbm.ref(c.db,'profileFrames/'+uid),snapshot=>{const value=snapshot.val();selected.set(uid,{frameId:FC.frameId(value?.frameId),updatedAt:Number(value?.updatedAt)||0});repaint(uid)},()=>{selected.set(uid,{frameId:'',error:true});repaint(uid)})}).catch(()=>{watches.delete(uid)});
 }
 function start(){
  if(started)return;started=true;
  getPublicDatabase().then(c=>{stopFrames=c.dbm.onValue(c.dbm.ref(c.db,boot.namespace+'/avatarFrames'),snapshot=>{const next=new Map([[sample.id,sample]]);for(const [id,value]of Object.entries(snapshot.val()||{})){const row=FC.frameRecord(id,value);if(row&&(!row.image||safeImage(row.image)))next.set(id,row)}frames=next;definitionsError='';repaint()},()=>{definitionsError='Chưa tải được danh sách khung.';repaint()})}).catch(()=>{started=false});
 }
 async function decode(source){
  const url=source.startsWith('data:')?source:source.startsWith('/assets/')||source.startsWith('assets/')?local(source):C.mediaUrl(source,boot.assets,boot.originalSite);
  if(!url)throw Error('Dán link ảnh hoặc chọn ảnh từ máy nhé.');
  const response=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!response.ok)throw Error('Chưa tải được ảnh. Kiểm tra quyền chia sẻ Drive.');
  const blob=await response.blob();if(blob.size>15*1024*1024||!blob.type.startsWith('image/'))throw Error('Chọn ảnh PNG, WebP hoặc JPG dưới 15 MB.');
  return createImageBitmap(blob);
 }
 async function process(source,{remove=false,threshold=238}={}){
  const bitmap=typeof source==='string'?await decode(source):await createImageBitmap(source);
  try{
   if(bitmap.width>12000||bitmap.height>12000)throw Error('Ảnh quá lớn. Chọn ảnh nhỏ hơn nhé.');
   const canvas=document.createElement('canvas'),size=Math.min(768,Math.max(bitmap.width,bitmap.height));canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),scale=size/Math.max(bitmap.width,bitmap.height),w=bitmap.width*scale,h=bitmap.height*scale;ctx.drawImage(bitmap,(size-w)/2,(size-h)/2,w,h);
   let removed=0;if(remove){const original=ctx.getImageData(0,0,size,size),result=FC.removeWhite(original.data,size,size,{threshold});removed=result.removed;original.data.set(result.data);ctx.putImageData(original,0,0)}
   let image=canvas.toDataURL('image/webp',.94);if(image.length>650000)image=canvas.toDataURL('image/webp',.8);if(image.length>650000)throw Error('Ảnh khung còn quá nặng. Chọn ảnh gọn hơn nhé.');
   const thumb=document.createElement('canvas');thumb.width=thumb.height=160;thumb.getContext('2d').drawImage(canvas,0,0,160,160);
   return {image,thumbnail:thumb.toDataURL('image/webp',.9),width:bitmap.width,height:bitmap.height,removed};
  }catch(err){if(err.name==='SecurityError'||err.name==='TypeError')throw Error('Nguồn ảnh không cho xử lý trực tiếp. Tải ảnh về rồi chọn “Tải ảnh từ máy” nhé.');throw err}finally{bitmap.close()}
 }
 function loadSample(){if(sampleImage)return Promise.resolve(sampleImage);if(!samplePromise)samplePromise=process(sample.source,{remove:true}).then(result=>{sampleImage=result.image;sample.image=result.image;sample.thumbnail=result.thumbnail;repaint();return sampleImage}).catch(err=>{samplePromise=null;throw err});return samplePromise}
 function mountPicker(host,uid,{avatar='',fallback='♡'}={}){
  if(!host)return;host.dataset.framePicker=uid;drafts.set(host,{uid,avatar,fallback,selection:selectedId(uid),dirty:false,busy:false,error:'',saved:false});watchUser(uid);start();paintPicker(host);
 }
 function paintPicker(host){
  const state=drafts.get(host);if(!state||!host.isConnected)return;
  if(!state.dirty)state.selection=selectedId(state.uid);
  const picked=active(state.selection),list=currentFrames().filter(frame=>!frame.hidden);
  host.innerHTML=`<section class="avatar-frame-picker"><div class="frame-picker-heading"><h3>Chọn khung avatar</h3><span>${state.dirty?'Đang xem thử':'Khung của bạn'}</span></div><div class="avatar-frame-options" role="group" aria-label="Chọn khung avatar"><button type="button" class="avatar-frame-option${!state.selection?' selected':''}" data-pick-frame="" aria-pressed="${!state.selection}"><span class="frame-option-art">${avatarContents(state.avatar,state.fallback,state.uid,null)}</span><span>Không khung</span></button>${list.map(frame=>`<button type="button" class="avatar-frame-option${state.selection===frame.id?' selected':''}" data-pick-frame="${E(frame.id)}" aria-pressed="${state.selection===frame.id}"><span class="frame-option-art is-framed">${avatarContents(state.avatar,state.fallback,state.uid,frame)}</span><span>${E(frame.name)}</span></button>`).join('')}</div><button type="button" class="button primary frame-save" data-save-frame ${state.busy||!state.dirty?'disabled':''}>${state.busy?'Đang lưu…':'Lưu khung avatar'}</button><p class="frame-picker-status" role="status">${E(state.error||(state.saved?'Đã lưu khung avatar ♡':definitionsError||'Khung sẽ hiện cùng avatar khi bạn bình luận và gửi lời.'))}</p></section>`;
  host.querySelectorAll('[data-pick-frame]').forEach(button=>button.onclick=()=>{if(state.busy)return;state.selection=button.dataset.pickFrame;state.dirty=state.selection!==selectedId(state.uid);state.saved=false;state.error='';paintPicker(host);Array.from(host.querySelectorAll('[data-pick-frame]')).find(b=>b.dataset.pickFrame===state.selection)?.focus()});
  host.querySelector('[data-save-frame]').onclick=()=>saveChoice(host);
  const portrait=host.closest?.('#account-dialog')?.querySelector('.account-seal>.member-avatar');if(portrait)mountAvatar(portrait,state.avatar,state.fallback,state.uid,picked);
  if(!sampleImage)loadSample().then(()=>{if(host.isConnected)paintPicker(host)}).catch(()=>{});
 }
 async function saveChoice(host){
  const state=drafts.get(host);if(!state||state.busy||!state.dirty)return;
  state.busy=true;state.error='';paintPicker(host);
  try{const c=await getAccountConnection(),user=c.auth.currentUser;if(!googleAccount(user)||user.uid!==state.uid)throw Error('Đăng nhập lại để lưu khung nhé.');if(state.selection&&!active(state.selection))throw Error('Khung này đã được chủ xưởng ẩn. Chọn khung khác nhé.');
   await c.dbm.set(c.dbm.ref(c.db,'profileFrames/'+user.uid),{frameId:state.selection,updatedAt:c.dbm.serverTimestamp()});
   selected.set(user.uid,{frameId:state.selection});state.dirty=false;state.saved=true;repaint(user.uid);
  }catch(err){state.error=/permission|denied/i.test(String(err.code||err.message))?'Tài khoản chưa được phép lưu khung. Bạn báo chủ web kiểm tra giúp nhé.':err.message||'Chưa lưu được khung. Thử lại nhé.'}
  finally{state.busy=false;if(host.isConnected)paintPicker(host)}
 }
 function manager(){
  owner();start();editorDirty=false;
  const host=document.querySelector('#studio-main');if(!host)return;
  host.innerHTML=`<div class="studio-topline"><p class="eyebrow">XƯỞNG / KHUNG AVATAR</p></div><div class="studio-title-row"><h1>Khung <em>avatar.</em></h1><button type="button" class="button primary" id="frame-new">Thêm khung mới</button></div><p class="frame-manager-help">Thêm ảnh từ máy hoặc Google Drive, xóa vùng trắng nếu cần, rồi căn avatar vào lòng khung. Người dùng chọn khung trong cửa sổ tài khoản.</p><div class="frame-manager-list" id="frame-manager-list"></div><section id="frame-editor"></section>`;
  const list=host.querySelector('#frame-manager-list');
  const paint=()=>{if(!list.isConnected)return;list.innerHTML=currentFrames().map(frame=>`<article class="frame-management-card"><span class="frame-management-thumb is-framed">${avatarContents('', '♡','',frame)}</span><div><h2>${E(frame.name)}</h2><p>${frame.hidden?'Đang ẩn':'Cho phép người dùng chọn'}</p></div><div><button type="button" data-frame-edit="${E(frame.id)}">Chỉnh sửa</button><button type="button" data-frame-toggle="${E(frame.id)}">${frame.hidden?'Hiện khung':'Ẩn khung'}</button></div></article>`).join('');list.querySelectorAll('[data-frame-edit]').forEach(b=>b.onclick=()=>editFrame(b.dataset.frameEdit));list.querySelectorAll('[data-frame-toggle]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const c=owner(),frame=frames.get(b.dataset.frameToggle);if(!frame)return;const value={...frame,hidden:!frame.hidden};delete value.autoWhite;if(frame.id===sample.id&&!value.image)value.image=await loadSample();await c.dbm.set(c.dbm.ref(c.db,boot.namespace+'/avatarFrames/'+frame.id),value);frames.set(frame.id,value);paint();repaint()}catch(err){toast(err.message)}finally{b.disabled=false}})};
  host.querySelector('#frame-new').onclick=()=>editFrame('');paint();loadSample().then(paint).catch(()=>{});
 }
 let editorRun=0;
 function validateSnapshot(values){
  if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length>64)throw Error('Bản sao khung không hợp lệ.');
  const out={};let bytes=0;
  for(const [id,value]of Object.entries(values)){
   const row=FC.frameRecord(id,value);if(!row||!safeImage(row.image))throw Error('Ảnh khung trong bản sao không hợp lệ.');
   row.thumbnail=safeImage(row.thumbnail)&&row.thumbnail.length<=100000?row.thumbnail:'';row.source=row.source.startsWith('/assets/')?safeImage(row.source):C.safeUrl(row.source);
   bytes+=row.image.length+row.thumbnail.length;if(bytes>8000000)throw Error('Bộ khung trong bản sao quá lớn.');out[id]=row;
  }
  return out;
 }
 function editFrame(id){
  owner();const host=document.querySelector('#frame-editor');if(!host)return;
  const old=frames.get(id),row=old?{...old}:{id:'frame_'+Date.now().toString(36),name:'',avatarScale:.84,offsetX:0,offsetY:0,order:Date.now(),hidden:false};
  const state={row,source:old?.source||'',image:old?.image||'',thumbnail:old?.thumbnail||'',busy:false,loaded:false,version:++editorRun};
  host.innerHTML=`<form class="avatar-frame-editor" id="avatar-frame-form"><h2>${id?'Chỉnh khung':'Thêm một chiếc khung'}</h2><div class="frame-editor-grid"><div><label class="field"><span>Tên khung</span><input name="name" required maxlength="60" value="${E(row.name)}"></label><label class="field"><span>Link ảnh Drive hoặc ảnh trực tiếp</span><input type="url" name="source" value="${E(state.source.startsWith('/')?'':state.source)}" placeholder="https://drive.google.com/file/d/…/view"></label><div class="frame-image-actions"><button type="button" class="outline-button" id="frame-load-source">Mở ảnh từ link</button><label class="outline-button upload-label">Tải ảnh từ máy<input id="frame-upload" type="file" accept="image/png,image/jpeg,image/webp" hidden></label><button type="button" class="underlink" id="frame-use-sample">Dùng ảnh Usagi mẫu</button></div><label class="check-label"><input type="checkbox" id="frame-remove-white" checked> Tự xóa nền trắng ngoài khung và trong lòng khung</label><label class="field"><span>Mức xóa nền trắng</span><input id="frame-white-threshold" type="range" min="220" max="250" value="238"></label><button type="button" class="outline-button" id="frame-reprocess">Xử lý lại ảnh gốc</button><p class="hint">Ảnh PNG có sẵn nền trong suốt có thể dùng nguyên bản. Công cụ chỉ xóa vùng trắng nối với mép hoặc lòng khung, không tách phông nhiều màu.</p><label class="field"><span>Kích thước avatar trong khung <output id="frame-scale-label">${Math.round(row.avatarScale*100)}%</output></span><input name="avatarScale" type="range" min="45" max="100" value="${Math.round(row.avatarScale*100)}"></label><label class="field"><span>Dịch avatar trái / phải</span><input name="offsetX" type="range" min="-20" max="20" value="${Math.round(row.offsetX*100)}"></label><label class="field"><span>Dịch avatar lên / xuống</span><input name="offsetY" type="range" min="-20" max="20" value="${Math.round(row.offsetY*100)}"></label><label class="check-label"><input name="hidden" type="checkbox" ${row.hidden?'checked':''}> Ẩn khung khỏi bộ chọn</label></div><div class="frame-preview-desk"><h3>Xem trước</h3><div class="frame-large-preview"><span id="frame-large-avatar" class="member-avatar is-framed"></span></div><div class="frame-checker-preview"><img id="frame-transparent-image" alt="Khung sau khi xử lý" hidden></div><p id="frame-size-hint">Ảnh vuông giúp khung cân đối.</p></div></div><div class="frame-editor-footer"><button class="button primary" type="submit" id="frame-save-definition">Lưu khung vào Xưởng</button><button class="outline-button" type="button" id="frame-cancel-editor">Đóng chỉnh sửa</button><p id="frame-edit-status" role="status"></p></div></form>`;
  const form=host.querySelector('form'),status=host.querySelector('#frame-edit-status');form.addEventListener('input',()=>{editorDirty=true});
  const measure=()=>{state.row.avatarScale=Number(form.elements.avatarScale.value)/100;state.row.offsetX=Number(form.elements.offsetX.value)/100;state.row.offsetY=Number(form.elements.offsetY.value)/100;host.querySelector('#frame-scale-label').textContent=Math.round(state.row.avatarScale*100)+'%';preview()};
  const preview=()=>{const frame={...state.row,image:state.image,thumbnail:''},photo=img(settings().logoImageSource)||(typeof accountProfile!=='undefined'?safeAvatar(accountProfile?.avatar):'');mountAvatar(host.querySelector('#frame-large-avatar'),photo,rabbit,'',frame);const image=host.querySelector('#frame-transparent-image');image.hidden=!state.image;if(state.image)image.src=state.image};
  const prepare=async source=>{if(state.busy)return;editorDirty=true;state.busy=true;const run=state.version;status.textContent='Đang chuẩn bị khung…';host.querySelector('#frame-save-definition').disabled=true;try{const result=await process(source,{remove:host.querySelector('#frame-remove-white').checked,threshold:host.querySelector('#frame-white-threshold').value});if(run!==editorRun||!host.isConnected)return;state.image=result.image;state.thumbnail=result.thumbnail;state.loaded=true;host.querySelector('#frame-size-hint').textContent=`Ảnh gốc ${result.width} × ${result.height} px · khung vuông, avatar ${Math.round(state.row.avatarScale*100)}%`;status.textContent=result.removed?'Đã xóa vùng trắng. Xem thử trước khi lưu nhé.':'Đã mở ảnh, giữ nguyên nền trong suốt có sẵn.';preview()}catch(err){if(run===editorRun)status.textContent=err.message}finally{state.busy=false;if(run===editorRun&&host.isConnected)host.querySelector('#frame-save-definition').disabled=false}};
  host.querySelector('#frame-load-source').onclick=()=>{state.source=form.elements.source.value.trim();state.file=null;prepare(state.source)};
  host.querySelector('#frame-upload').onchange=e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>15*1024*1024){status.textContent='Chọn ảnh dưới 15 MB nhé.';return}state.source='';state.file=file;form.elements.source.value='';prepare(file)};
  host.querySelector('#frame-use-sample').onclick=()=>{state.source=sample.source;state.file=null;prepare(sample.source)};
  host.querySelector('#frame-reprocess').onclick=()=>prepare(state.file||state.source||form.elements.source.value.trim());
  for(const name of ['avatarScale','offsetX','offsetY'])form.elements[name].oninput=measure;
  host.querySelector('#frame-cancel-editor').onclick=()=>{++editorRun;editorDirty=false;host.innerHTML=''};
  form.onsubmit=async event=>{event.preventDefault();if(state.busy)return;const button=host.querySelector('#frame-save-definition');button.disabled=true;try{const c=owner();if(!state.image)throw Error('Mở và kiểm tra ảnh khung trước khi lưu nhé.');const name=form.elements.name.value.trim();if(!name)throw Error('Điền tên khung nhé.');const value={...state.row,name,image:state.image,thumbnail:state.thumbnail,source:state.source.startsWith('/assets/')?state.source:C.safeUrl(state.source),hidden:form.elements.hidden.checked,updatedAt:Date.now()};delete value.autoWhite;await c.dbm.set(c.dbm.ref(c.db,boot.namespace+'/avatarFrames/'+value.id),value);frames.set(value.id,value);++editorRun;manager();repaint();toast('Đã lưu khung. Người dùng có thể chọn trong cửa sổ tài khoản ♡')}catch(err){status.textContent=/permission|denied/i.test(String(err.code||err.message))?'Firebase chưa cho phép chủ xưởng lưu mục avatarFrames. Giữ quy tắc ghi CMS chỉ dành cho chủ web.':err.message}finally{if(button.isConnected)button.disabled=false}};
  preview();if(old?.id===sample.id&&!state.image)loadSample().then(image=>{if(state.version===editorRun){state.image=image;state.thumbnail=sample.thumbnail;preview()}}).catch(()=>{});host.scrollIntoView({block:'start',behavior:'smooth'});
 }
 window.BurrowAvatarFrames={start,watchUser,selectedId,hasActiveFrame:uid=>!!active(selectedId(uid)),avatarContents,mountAvatar,mountPicker,manager,process,loadSample,currentFrames,validateSnapshot,frameKey:uid=>selectedId(uid)+'|'+String(active(selectedId(uid))?.updatedAt||0),snapshot:()=>Object.fromEntries(currentFrames().filter(frame=>safeImage(frame.image)).map(frame=>[frame.id,frame]))};
})();
