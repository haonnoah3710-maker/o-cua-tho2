'use strict';
// Một kết nối lời đáp cho trang đang mở, dùng chung cho số đếm và các nhánh thu gọn.
const replyThreads=new Map(),replyDrafts=new Map(),replyEntities=new Map();let requestCommentsStop=null,requestCommentsVersion=0,requestCommentsRecords=[],requestCommentsId='',lastCommentFocus='';
const threadHost=key=>Array.from(document.querySelectorAll('[data-thread]')).find(el=>el.dataset.thread===key);
const replyPath=h=>'discussionReplies/'+h.dataset.threadScope+'/'+h.dataset.threadEntity+'/'+h.dataset.threadParent;
const parentCommentPath=h=>h.dataset.threadScope==='request'?'requestComments/'+h.dataset.threadEntity+'/'+h.dataset.threadParent:'interactions/'+h.dataset.threadEntity+'/comments/'+h.dataset.threadParent;
const replyEntityKey=(scope,id)=>scope+':'+id;
function discussionReplyTotal(scope,id){return replyEntities.get(replyEntityKey(scope,id))?.total||0}
function getReplyState(key){if(!replyThreads.has(key))replyThreads.set(key,{records:[],limit:50,open:false,error:'',loaded:false});return replyThreads.get(key)}
function paintRequestCommentTotal(){const host=document.querySelector('[data-request-discussion]');if(host&&host.dataset.requestDiscussion===requestCommentsId)host.querySelector('[data-request-comments-status]').textContent=(requestCommentsRecords.length+discussionReplyTotal('request',requestCommentsId))+' bình luận'}
function stopReplyEntity(key){const state=replyEntities.get(key);if(!state)return;state.version++;state.stop?.();replyEntities.delete(key)}
function syncDiscussions(){
 const desired=new Map();document.querySelectorAll('[data-comments-entity]').forEach(h=>desired.set(replyEntityKey('profile',h.dataset.commentsEntity),['profile',h.dataset.commentsEntity]));document.querySelectorAll('[data-request-discussion]').forEach(h=>{if(!h.closest('[hidden]'))desired.set(replyEntityKey('request',h.dataset.requestDiscussion),['request',h.dataset.requestDiscussion])});
 for(const key of replyEntities.keys())if(!desired.has(key))stopReplyEntity(key);
 for(const [scope,id]of desired.values())connectReplyEntity(scope,id);
 for(const host of document.querySelectorAll('[data-thread]')){const key=host.dataset.thread,state=getReplyState(key),entity=replyEntities.get(replyEntityKey(host.dataset.threadScope,host.dataset.threadEntity));state.records=entity?.groups[host.dataset.threadParent]||[];state.loaded=!!entity?.loaded;state.error=entity?.error||'';paintReplyThread(key)}
}
async function connectReplyEntity(scope,id,force=false){
 const key=replyEntityKey(scope,id);let state=replyEntities.get(key);if(state&&(state.stop||state.pending)&&!force)return;if(!state){state={groups:{},total:0,loaded:false,error:'',pending:false,version:0,stop:null};replyEntities.set(key,state)}
 state.stop?.();state.stop=null;state.pending=true;state.error='';const version=++state.version;
 const paint=()=>{for(const host of document.querySelectorAll('[data-thread]'))if(host.dataset.threadScope===scope&&host.dataset.threadEntity===id){const s=getReplyState(host.dataset.thread);s.records=state.groups[host.dataset.threadParent]||[];s.loaded=state.loaded;s.error=state.error;paintReplyThread(host.dataset.thread)}if(scope==='profile')paintCommentTotals(id);else paintRequestCommentTotal()};
 try{const {dbm,db}=await getPublicDatabase();if(version!==state.version||replyEntities.get(key)!==state)return;state.stop=dbm.onValue(dbm.ref(db,'discussionReplies/'+scope+'/'+id),snap=>{
  if(version!==state.version||replyEntities.get(key)!==state)return;state.groups={};state.total=0;
  for(const [parent,rows]of Object.entries(snap.val()||{})){const records=Object.entries(rows||{}).filter(([,n])=>n&&typeof n.comment==='string').map(([id,n])=>({...n,id})).sort((a,b)=>Number(a.createdAt)-Number(b.createdAt));state.groups[parent]=records;state.total+=records.length}
  state.loaded=true;state.error='';paint();
 },()=>{if(version!==state.version)return;state.error='Chưa đọc được câu trả lời. Bấm để tải lại nhé.';paint()})}catch{if(version===state.version){state.error='Chưa kết nối được câu trả lời.';paint()}}finally{if(version===state.version)state.pending=false}
}
function focusCommentFromLink(){const id=decodeURIComponent(location.hash.slice(1));if(!id.startsWith('comment-')||lastCommentFocus===location.pathname+'#'+id)return;const node=document.getElementById(id);if(node){lastCommentFocus=location.pathname+'#'+id;node.classList.add('discussion-highlight');node.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}}
function connectReplyThread(key,force=false){const host=threadHost(key);if(!host)return;getReplyState(key).open=true;syncDiscussions();if(force)connectReplyEntity(host.dataset.threadScope,host.dataset.threadEntity,true);paintReplyThread(key)}
function paintReplyThread(key){
 const host=threadHost(key),s=replyThreads.get(key);if(!host||!s)return;const list=host.querySelector('[data-thread-replies]'),button=host.querySelector('[data-thread-expand]'),count=s.records.length;
 list.hidden=!s.open;button.hidden=!count&&!s.error;button.setAttribute('aria-expanded',String(s.open));button.querySelector('span').textContent=s.error?'Tải lại câu trả lời':(s.open?'Ẩn ':'Xem ')+count+' câu trả lời';if(!s.open)return;
 const visible=s.records.slice(-s.limit),paintKey=C.fnv1a(JSON.stringify([visible,s.error,s.loaded,s.limit]));if(list.dataset.paintKey===paintKey)return;list.dataset.paintKey=paintKey;
 list.innerHTML=s.error?`<p class="hint">${E(s.error)}</p>`:visible.length?visible.map(n=>`<article class="discussion-reply" id="reply-${E(n.id)}">${profileAvatar(n.ownerUid,n.displayName)}<div><header><b>${actorNameMarkup(n.ownerUid,n.displayName)}</b><span class="comment-meta"><time>${formatPublicTime(n.createdAt)}</time>${n.editedAt?'<small class="comment-edited">Đã sửa</small>':''}${commentManageMarkup(host.dataset.threadScope,host.dataset.threadEntity,n,host.dataset.threadParent)}</span></header><p>${n.replyToName?'<span>@'+actorNameMarkup(n.recipientUid,n.replyToName)+'</span> ':''}${E(n.comment)}</p><div class="comment-thread-tools"><button type="button" data-thread-reply="${E(n.id)}">Trả lời</button></div></div></article>`).join(''):`<p class="hint">${s.loaded?'Chưa có lời đáp nào. Bạn có thể viết lời đầu tiên.':'Đang mở những lời đáp…'}</p>`;
 if(count>s.limit)list.insertAdjacentHTML('beforeend','<button type="button" class="discussion-load-more" data-thread-older>Tải thêm lời đáp cũ</button>');
}
async function openReplyForm(key,replyToId=''){
 const host=threadHost(key);if(!host)return;try{await optionalAccountConnection();if(!threadHost(key))return;const to=replyToId?getReplyState(key).records.find(r=>r.id===replyToId):null,name=to?publicActorName(to.ownerUid,to.displayName):publicActorName(host.dataset.threadAuthorUid,host.dataset.threadAuthor);
 host.querySelector('[data-thread-composer]').innerHTML=`<form class="discussion-reply-form" data-reply-to="${E(replyToId)}"><label>Trả lời ${E(name)}</label><textarea name="comment" rows="3" maxlength="800" minlength="2" aria-label="Trả lời ${E(name)}" required placeholder="Một lời đáp nhỏ…">${E(replyDrafts.get(key)||'')}</textarea><div><button type="submit" class="button primary">Gửi lời đáp ♡</button><button type="button" class="underlink" data-thread-cancel>Hủy</button></div><p role="status"></p></form>`;const form=host.querySelector('form');form.oninput=()=>replyDrafts.set(key,form.elements.comment.value);form.onsubmit=e=>submitThreadReply(e,key);form.elements.comment.focus({preventScroll:true});getReplyState(key).open=true;connectReplyThread(key)
 }catch{toast('Chưa kết nối được tài khoản. Thử lại nhé.')}
}
async function submitThreadReply(e,key){
 e.preventDefault();const form=e.target,button=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');if(button.disabled)return;const comment=form.elements.comment.value.normalize('NFC').trim();if(comment.length<2||comment.length>800){status.textContent='Viết 2–800 ký tự nhé.';return}button.disabled=true;
 try{const c=await getCommentConnection();const host=threadHost(key);if(!host)throw Error('missing');const parent=(await c.dbm.get(c.dbm.ref(c.db,parentCommentPath(host)))).val();if(!parent)throw Error('parent-deleted');const toId=form.dataset.replyTo;let to=parent;if(toId){to=(await c.dbm.get(c.dbm.ref(c.db,replyPath(host)+'/'+toId))).val();if(!to)throw Error('reply-deleted')}
  const ref=c.dbm.push(c.dbm.ref(c.db,replyPath(host))),id=ref.key||String(ref).split('/').pop(),recipientUid=String(to.ownerUid||''),record={uid:publicDeviceId,ownerUid:c.auth.currentUser?.uid||'',displayName:accountName(),comment,scope:host.dataset.threadScope,entityId:host.dataset.threadEntity,parentId:host.dataset.threadParent,replyToId:toId||'',recipientUid,replyToName:publicActorName(to.ownerUid,to.displayName).slice(0,40),targetKind:host.dataset.threadKind,targetId:host.dataset.threadTarget,createdAt:c.dbm.serverTimestamp()},patch={[replyPath(host)+'/'+id]:record};
  if(recipientUid&&recipientUid!==(c.auth.currentUser?.uid||''))patch['privateMail/'+recipientUid+'/reply_'+id]=makePrivateMail('reply',{scope:record.scope,targetKind:record.targetKind,targetId:record.targetId,entityId:record.entityId,parentId:record.parentId,sourceId:id,targetName:host.dataset.threadName},c);
  await c.dbm.update(c.dbm.ref(c.db),patch);replyDrafts.delete(key);if(form.isConnected)form.remove();const state=getReplyState(key);state.open=true;paintReplyThread(key);if(host.dataset.threadScope==='profile')paintPublicComments(host.dataset.threadEntity);else paintRequestComments();reportActivity('comment',{targetKind:record.targetKind,targetId:record.targetId,targetName:host.dataset.threadName,sourceId:id});toast('Một lời đáp đã được gửi ♡')
 }catch(err){if(status.isConnected)status.textContent=/deleted/.test(err.message)?'Bình luận này đã được gỡ. Bạn tải lại trang nhé.':'Chưa gửi được lời đáp. Nội dung vẫn được giữ lại để bạn thử tiếp.'}finally{if(button.isConnected)button.disabled=false}
}
async function connectRequestDiscussion(id){
 stopRequestDiscussion();requestCommentsId=id;const version=++requestCommentsVersion,host=document.querySelector('[data-request-discussion]');if(!host)return;host.querySelector('form').onsubmit=submitRequestComment;
 try{const {dbm,db}=await getPublicDatabase();if(version!==requestCommentsVersion)return;requestCommentsStop=dbm.onValue(dbm.ref(db,'requestComments/'+id),snap=>{if(version!==requestCommentsVersion||requestCommentsId!==id)return;requestCommentsRecords=Object.entries(snap.val()||{}).filter(([,n])=>n&&typeof n.comment==='string').map(([id,n])=>({...n,id})).sort((a,b)=>Number(b.createdAt)-Number(a.createdAt));paintRequestComments()},()=>{const status=$('[data-request-comments-status]');if(version===requestCommentsVersion&&status)status.textContent='Chưa tải được bình luận. Request có thể đã được gỡ hoặc kết nối đang gián đoạn.'})}catch{const status=$('[data-request-comments-status]');if(status)status.textContent='Chưa kết nối được bình luận.'}
}
function stopRequestDiscussion(){++requestCommentsVersion;requestCommentsStop?.();requestCommentsStop=null;requestCommentsId='';requestCommentsRecords=[];for(const key of replyEntities.keys())if(key.startsWith('request:'))stopReplyEntity(key)}
function paintRequestComments(){const host=document.querySelector('[data-request-discussion]');if(!host||host.dataset.requestDiscussion!==requestCommentsId)return;const list=host.querySelector('[data-request-comments-list]');if(list.querySelector('.discussion-reply-form'))return;paintRequestCommentTotal();list.innerHTML=requestCommentsRecords.length?requestCommentsRecords.slice(0,100).map(n=>commentMarkup(n,'request',requestCommentsId,'requests',requestCommentsId,publicRequestRecords[requestCommentsId]?.sender||'Sổ request')).join(''):'<p class="hint">Để lại lời đầu tiên cho ý tưởng này nhé.</p>';syncDiscussions();focusCommentFromLink()}
async function submitRequestComment(e){
 e.preventDefault();const form=e.target,button=form.querySelector('button[type=submit]'),status=form.querySelector('.comment-status'),id=requestCommentsId,comment=form.elements.comment.value.normalize('NFC').trim();if(button.disabled)return;if(comment.length<2||comment.length>800){status.textContent='Viết 2–800 ký tự nhé.';return}button.disabled=true;try{const {dbm,db,auth}=await getCommentConnection(),record={uid:publicDeviceId,...(auth.currentUser?.uid?{ownerUid:auth.currentUser.uid}:{}),displayName:accountName(),comment,createdAt:dbm.serverTimestamp()};await dbm.set(dbm.push(dbm.ref(db,'requestComments/'+id)),record);form.elements.comment.value='';status.textContent='Đã đăng bình luận ♡';reportActivity('comment',{targetKind:'requests',targetId:id,targetName:publicRequestRecords[id]?.sender||'Sổ request',sourceId:id})}catch{if(status.isConnected)status.textContent='Chưa đăng được bình luận. Nội dung vẫn ở đây nhé.'}finally{if(button.isConnected)button.disabled=false}
}
let commentActionOpening=false;
function commentActionTarget(button){
 const el=button.closest('[data-comment-controls]');if(!el)return null;const {commentScope:scope,commentEntity:entity,commentId:id,commentParent:parent}=el.dataset;
 const safe=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!/[.#$\[\]\/\u0000-\u001f]/.test(value);
 if(!['profile','request'].includes(scope)||!safe(entity)||!safe(id)||parent&&!safe(parent))return null;
 const thread='discussionReplies/'+scope+'/'+entity+'/'+(parent||id);
 return {scope,entity,id,parent,path:parent?thread+'/'+id:scope==='request'?'requestComments/'+entity+'/'+id:'interactions/'+entity+'/comments/'+id,thread};
}
async function openCommentAction(button){
 if(commentActionOpening)return;const target=commentActionTarget(button),action=button.dataset.commentAction;if(!target||!['edit','delete'].includes(action))return;commentActionOpening=true;
 try{
  const c=await getAccountConnection(),record=(await c.dbm.get(c.dbm.ref(c.db,target.path))).val(),uid=c.auth.currentUser?.uid;
  if(!record){toast('Bình luận này đã được xóa rồi.');return}if(!commentRights(record)[action]){toast('Bạn không có quyền thực hiện thao tác này.');return}
  const deleting=action==='delete',token=openDialog(`<section class="comment-action-dialog"><span class="comment-action-seal" aria-hidden="true">${COMMENT_ACTION_ICONS[action]}</span><p class="eyebrow">MỘT LỜI NHẮN TRONG Ổ</p><h2 id="comment-action-title">${deleting?'Xóa bình luận này?':'Chỉnh sửa <em>lời nhắn.</em>'}</h2>${deleting?`<blockquote>${E(record.comment.slice(0,200))}${record.comment.length>200?'…':''}</blockquote><p>${target.parent?'Câu trả lời này sẽ được xóa.':'Bình luận này cùng các câu trả lời bên dưới sẽ được xóa.'}</p>`:''}<form id="comment-manage-form">${deleting?'':`<label class="field"><span>Nội dung bình luận</span><textarea name="comment" rows="5" minlength="2" maxlength="800" required>${E(record.comment)}</textarea></label>`}<div class="comment-confirm-actions"><button type="button" class="outline-button" data-action="close">Hủy</button><button type="submit" class="button primary ${deleting?'comment-confirm-delete':''}">${deleting?'Xác nhận xóa':'Lưu chỉnh sửa'}</button></div><p class="comment-action-status" role="status"></p></form></section>`,'small-dialog comment-manage-dialog');
  $('#modal').setAttribute('aria-labelledby','comment-action-title');const form=$('#comment-manage-form');form.onsubmit=e=>{e.preventDefault();commitCommentChange(target,action,record,form,token,uid)};if(!deleting)form.elements.comment.focus({preventScroll:true});
 }catch{toast('Chưa tải được bình luận. Bạn thử lại nhé.')}finally{commentActionOpening=false}
}
async function commitCommentChange(target,action,original,form,token,actorUid){
 const button=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');if(button.disabled)return;const comment=action==='edit'?form.elements.comment.value.normalize('NFC').trim():'';
 if(action==='edit'&&(comment.length<2||comment.length>800)){status.textContent='Viết 2–800 ký tự nhé.';return}button.disabled=true;status.textContent=action==='delete'?'Đang xóa…':'Đang lưu…';
 try{
  const c=await getAccountConnection();if(token!==dialogToken||!form.isConnected)return;if(!actorUid||c.auth.currentUser?.uid!==actorUid)throw Error('account-changed');
  const current=(await c.dbm.get(c.dbm.ref(c.db,target.path))).val();if(!current)throw Error('already-deleted');if(!commentRights(current)[action])throw Error('permission');
  if(action==='edit'){
   if(comment===original.comment){closeDialog();toast('Nội dung chưa thay đổi.');return}
   const result=await c.dbm.runTransaction(c.dbm.ref(c.db,target.path),latest=>latest&&latest.ownerUid===actorUid&&latest.comment===original.comment?{...latest,comment,editedAt:c.dbm.serverTimestamp()}:undefined,{applyLocally:false});
   if(!result.committed)throw Error('conflict');
  }else{
   const patch={[target.path]:null};if(!target.parent)patch[target.thread]=null;await c.dbm.update(c.dbm.ref(c.db),patch);
   const key=[target.scope,target.entity,target.parent||target.id].join(':');if(!target.parent)replyDrafts.delete(key);
  }
  if(token===dialogToken)closeDialog();toast(action==='edit'?'Đã sửa bình luận ♡':'Đã xóa bình luận.');
 }catch(err){
  if(!status.isConnected)return;status.textContent=err.message==='account-changed'?'Tài khoản đã thay đổi. Đóng ô này rồi mở lại nhé.':err.message==='already-deleted'?'Bình luận này đã được xóa.':err.message==='conflict'?'Bình luận đã thay đổi ở nơi khác. Đóng ô này rồi mở lại trước khi sửa nhé.':err.message==='permission'?'Bạn không có quyền thực hiện thao tác này.':'Chưa thực hiện được. Nội dung vẫn còn ở đây, bạn thử lại nhé.';
 }finally{if(button.isConnected)button.disabled=false}
}
document.addEventListener('click',e=>{const button=e.target.closest('button'),host=button?.closest('[data-thread]');if(!button||!host)return;const key=host.dataset.thread,s=getReplyState(key);if(button.hasAttribute('data-thread-reply')){openReplyForm(key,button.dataset.threadReply);return}if(button.hasAttribute('data-thread-expand')){if(s.error){connectReplyThread(key,true);return}s.open=!s.open;paintReplyThread(key);return}if(button.hasAttribute('data-thread-older')){s.limit+=50;paintReplyThread(key);return}if(button.hasAttribute('data-thread-cancel')){host.querySelector('.discussion-reply-form')?.remove();if(host.dataset.threadScope==='profile')paintPublicComments(host.dataset.threadEntity);else paintRequestComments()}});
window.addEventListener('pagehide',()=>{for(const key of replyEntities.keys())stopReplyEntity(key);stopRequestDiscussion()});
window.addEventListener('pageshow',e=>{if(e.persisted){syncDiscussions();const host=document.querySelector('[data-request-discussion]');if(host)connectRequestDiscussion(host.dataset.requestDiscussion)}});
