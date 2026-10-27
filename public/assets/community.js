'use strict';

// Dùng chung mã tương tác với web cũ để giữ tim và bình luận.
let publicDatabasePromise=null;
let communityVersion=0;
let rankStats={};
let rankLoaded=false;
let publicConnected=false;

const publicSubscriptions=new Map();
const publicStates=new Map();
const publicBusy=new Set();
const launchTimes=new Map();

function publicKey(k,r){
 return C.publicEntityId(
  k==='worlds'?'world':'character',
  r.systemName||r.baseName||r.name
 );
}

function publicState(id){
 if(!publicStates.has(id)){
  publicStates.set(id,{
   likes:null,
   liked:false,
   comments:null,
   error:false
  });
 }

 return publicStates.get(id);
}

function publicDevice(){
 let id='';

 try{
  id=localStorage.getItem('rabbitArchivePublicDeviceIdV1')||'';
 }catch{}

 if(/^d_[A-Za-z0-9_-]{20,80}$/.test(id))return id;

 id='d_'+(
  crypto.randomUUID?.().replaceAll('-','')||
  Date.now().toString(36)+
  Math.random().toString(36).slice(2)+
  Math.random().toString(36).slice(2)
 );

 try{
  localStorage.setItem('rabbitArchivePublicDeviceIdV1',id);
 }catch{}

 return id;
}

const publicDeviceId=publicDevice();

async function getPublicDatabase(){
 if(!publicDatabasePromise){
  publicDatabasePromise=(async()=>{
   if(window.BURROW_COMMUNITY_ADAPTER){
    return await window.BURROW_COMMUNITY_ADAPTER();
   }

   const base='https://www.gstatic.com/firebasejs/12.16.0/';

   const [apps,dbm]=await Promise.all([
    import(base+'firebase-app.js'),
    import(base+'firebase-database.js')
   ]);

   const app=apps.getApps().find(
    a=>a.name==='rabbit-redesign'
   )||apps.initializeApp(B.firebase,'rabbit-redesign');

   return {
    app,
    dbm,
    db:dbm.getDatabase(app)
   };
  })().catch(err=>{
   publicDatabasePromise=null;
   throw err;
  });
 }

 return publicDatabasePromise;
}

function cardCommunityMarkup(k,r){
 const id=publicKey(k,r);

 return `
  <div class="card-community" data-community-id="${id}">
   <button
    class="public-like"
    data-public-like="${id}"
    data-kind="${k}"
    data-record="${E(r.id)}"
    aria-label="Thả tim công khai cho ${E(r.name)}"
    aria-pressed="false"
   >
    <span class="heart-glyph">♡</span>
    <span data-like-count>…</span>
   </button>

   <a
    href="${E(entityHref(k,r))}#comments"
    aria-label="Đọc bình luận về ${E(r.name)}"
   >
    ${uiIcon('<path d="M21 11c0 5-4 8-9 8H8l-5 3 1-6c-1-1-1-3-1-5 0-5 4-8 9-8s9 3 9 8Z"/>')}
    <span>Bình luận</span>
   </a>
  </div>
 `;
}

function profileReactionMarkup(k,r,preview=false){
 const id=publicKey(k,r);
 const disabled=preview?'disabled':'';

 return `
  <button
   class="public-like profile-inline-like"
   data-public-like="${id}"
   data-kind="${k}"
   data-record="${E(r.id)}"
   aria-label="Thả tim công khai cho ${E(r.name)}"
   aria-pressed="false"
   ${disabled}
  >
   <span class="heart-glyph">♡</span>
   <span data-like-count>${preview?'Tim':'…'}</span>
  </button>

  <button
   class="outline-button profile-comment-button"
   data-action="scroll-comments"
   aria-label="Đọc và viết bình luận"
   title="Bình luận"
   ${disabled}
  >
   ${uiIcon('<path d="M21 11c0 5-4 8-9 8H8l-5 3 1-6c-1-1-1-3-1-5 0-5 4-8 9-8s9 3 9 8Z"/>')}
   <span data-inline-comment-count="${id}">
    ${preview?'Bình luận':'…'}
   </span>
  </button>
 `;
}

function communityMarkup(k,r){
 const id=publicKey(k,r);
 return `
  <section
   class="community-section"
   id="comments"
   data-community-id="${id}"
   data-comments-entity="${id}"
   data-kind="${k}"
   data-record="${E(r.id)}"
   aria-labelledby="community-title"
  >
   <div class="community-heading">
    <span>${flowerMini}</span>
    <div>
     <p class="eyebrow">GÓC CỦA MỌI NGƯỜI</p>
     <h2 id="community-title">Tim & <em>bình luận</em></h2>
    </div>
   </div>

   <div class="community-layout">
    <div>
     <div class="comment-list-heading">
      <span>Bình luận công khai</span>
      <small data-comment-total></small>
     </div>

     <div class="public-comment-list" aria-live="polite">
      <p class="hint">Đang tải bình luận…</p>
     </div>
    </div>

    <form class="public-comment-form">
     <h3>Để lại một lời</h3>
     <p>Mọi người đều có thể đọc tim và bình luận ở đây.</p>

     <label class="field">
      <span>Tên hiển thị</span>
      <input
       name="displayName"
       maxlength="40"
       value="${E(typeof accountName==='function'?accountName().slice(0,40):'Ẩn danh')}"
       readonly
       placeholder="Ẩn danh · không cần đăng nhập"
       autocomplete="nickname"
      >
     </label>

     <label class="field">
      <span>Bình luận</span>
      <textarea
       name="comment"
       rows="4"
       minlength="2"
       maxlength="800"
       required
       placeholder="Bạn muốn nhắn gì về ${E(r.name)}?"
      ></textarea>
     </label>

     <button class="button primary">
      Đăng bình luận ${UI_ICONS.arrow}
     </button>

     <p class="comment-status" role="status"></p>
    </form>
   </div>
  </section>
 `;
}

function paintPublicLikes(id){
 const state=publicState(id);

 document.querySelectorAll(
  `[data-community-id="${id}"]`
 ).forEach(host=>{
  host.querySelectorAll('[data-like-count]').forEach(x=>{
   x.textContent=state.likes===null
    ?'—'
    :state.likes.toLocaleString('vi-VN');
  });

  host.querySelectorAll('[data-public-like]').forEach(b=>{
   b.classList.toggle('is-liked',state.liked);
   b.setAttribute('aria-pressed',String(state.liked));
   b.disabled=publicBusy.has(id);
   b.querySelector('.heart-glyph').textContent=state.liked?'♥':'♡';

   b.title=state.error
    ?'Chưa đọc được tim. Chạm để thử kết nối lại.'
    :'Tim công khai · '+(
      state.liked?'bấm để bỏ tim':'bấm để thả tim'
     );
  });
 });
}

async function optionalAccountConnection(){try{await loadAccountModule();return await getAccountConnection()}catch{return {...await getPublicDatabase(),auth:{currentUser:null}}}}
let commentSessionPromise=null;
async function getCommentConnection(){
 const c=await optionalAccountConnection();if(!c.auth.currentUser&&c.authm?.signInAnonymously){if(!commentSessionPromise)commentSessionPromise=c.authm.signInAnonymously(c.auth).catch(()=>{}).finally(()=>{commentSessionPromise=null});await commentSessionPromise}return c;
}
const COMMENT_ACTION_ICONS={edit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14l-1 7Z"/></svg>',delete:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/></svg>'};
function commentRights(record){const uid=cloud?.auth?.currentUser?.uid,mine=!!uid&&record.ownerUid===uid;return {edit:mine,delete:mine||cloudMode}}
function commentActionButtons(record){const rights=commentRights(record);return ['edit','delete'].filter(action=>rights[action]).map(action=>`<button type="button" data-comment-action="${action}" aria-label="${action==='edit'?'Chỉnh sửa':'Xóa'} bình luận" title="${action==='edit'?'Chỉnh sửa':'Xóa'} bình luận">${COMMENT_ACTION_ICONS[action]}</button>`).join('')}
function commentManageMarkup(scope,entityId,record,parentId=''){return `<span class="comment-actions" data-comment-controls data-comment-scope="${E(scope)}" data-comment-entity="${E(entityId)}" data-comment-id="${E(record.id)}" data-comment-parent="${E(parentId)}" data-comment-owner="${E(record.ownerUid||'')}">${commentActionButtons(record)}</span>`}
function refreshCommentControls(){document.querySelectorAll('[data-comment-controls]').forEach(el=>{const html=commentActionButtons({ownerUid:el.dataset.commentOwner});if(el.innerHTML!==html)el.innerHTML=html})}
document.addEventListener('click',e=>{const button=e.target.closest('[data-comment-action]');if(button){e.preventDefault();loadDiscussionModule().then(()=>openCommentAction(button)).catch(()=>toast('Chưa mở được thao tác. Bạn thử lại nhé.'))}});
let discussionModulePromise=null;
function loadDiscussionModule(){if(typeof syncDiscussions==='function')return Promise.resolve();if(!discussionModulePromise)discussionModulePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/assets/discussion.js?v=20261020-comments2';script.onload=resolve;script.onerror=()=>{script.remove();discussionModulePromise=null;reject(Error('Chưa mở được lời đáp. Thử lại nhé.'))};document.head.append(script)});return discussionModulePromise}
function threadMarkup(scope,entityId,n,targetKind,targetId,targetName){const key=[scope,entityId,n.id].join(':');return `<div class="discussion-thread" data-thread="${E(key)}" data-thread-scope="${scope}" data-thread-entity="${E(entityId)}" data-thread-parent="${E(n.id)}" data-thread-kind="${E(targetKind)}" data-thread-target="${E(targetId)}" data-thread-name="${E(targetName)}" data-thread-author="${E(n.displayName||'Ẩn danh')}" data-thread-author-uid="${E(n.ownerUid||'')}"><div class="comment-thread-tools"><button type="button" data-thread-reply>Trả lời</button><button type="button" data-thread-expand aria-expanded="false" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg><span>Xem câu trả lời</span></button></div><div class="discussion-replies" data-thread-replies hidden></div><div data-thread-composer></div></div>`}
function commentMarkup(n,scope,entityId,kind,targetId,targetName){return `<article class="public-comment" id="comment-${E(n.id)}">${typeof profileAvatar==='function'?profileAvatar(n.ownerUid,n.displayName):`<span class="comment-avatar" aria-hidden="true">${E((n.displayName||'Ẩn danh').slice(0,1))}</span>`}<div><header><b>${actorNameMarkup(n.ownerUid,n.displayName)}</b><span class="comment-meta"><time>${formatPublicTime(n.createdAt)}</time>${n.editedAt?'<small class="comment-edited">Đã sửa</small>':''}${commentManageMarkup(scope,entityId,n)}</span></header><p>${E(n.comment||'').replace(/\n/g,'<br>')}</p>${threadMarkup(scope,entityId,n,kind,targetId,targetName)}</div></article>`}
function paintPublicComments(id){
 const host=Array.from(document.querySelectorAll('[data-comments-entity]')).find(el=>el.dataset.commentsEntity===id);if(!host)return;const state=publicState(id),list=host.querySelector('.public-comment-list');
 if(state.comments===null){list.innerHTML='<p class="hint">Chưa kết nối được bình luận. <button class="underlink" type="button" data-community-retry>Thử lại</button></p>';return}
 const comments=state.comments;paintCommentTotals(id);
 if(list.querySelector('.discussion-reply-form'))return;list.innerHTML=comments.length?comments.slice(-100).reverse().map(n=>commentMarkup(n,'profile',id,host.dataset.kind,host.dataset.record,data[host.dataset.kind]?.[host.dataset.record]?.name||'')).join(''):'<div class="comment-empty">'+flowerMini+'<p>Chưa có bình luận. Bạn có thể viết lời đầu tiên.</p></div>';
 loadDiscussionModule().then(()=>{syncDiscussions();focusCommentFromLink()}).catch(()=>{});
}
function paintCommentTotals(id){
 const comments=publicState(id).comments;if(!comments)return;const count=comments.length+(typeof discussionReplyTotal==='function'?discussionReplyTotal('profile',id):0);
 document.querySelectorAll('[data-inline-comment-count]').forEach(el=>{if(el.dataset.inlineCommentCount===id)el.textContent=String(count)});
 document.querySelectorAll('[data-comments-entity]').forEach(host=>{if(host.dataset.commentsEntity===id){const label=host.querySelector('[data-comment-total]');if(label)label.textContent=count+' bình luận'}});
}
function formatPublicTime(ms){
 if(
  !Number.isFinite(Number(ms))||
  Math.abs(Number(ms))>=8640000000000000
 ){
  return '';
 }

 return new Intl.DateTimeFormat('vi-VN',{
  day:'2-digit',
  month:'2-digit',
  year:'numeric',
  hour:'2-digit',
  minute:'2-digit',
  timeZone:'Asia/Ho_Chi_Minh'
 }).format(new Date(Number(ms)));
}

let rankFrame=0,rankPaintPending=false;

function paintRankings(){
 if(mobileProfileMode&&(!$('.ranking-section')?.dataset.liveVisible||document.body.classList.contains('is-phone-scrolling'))){rankPaintPending=true;return}
 rankPaintPending=false;if(rankFrame)return;

 rankFrame=requestAnimationFrame(()=>{
  rankFrame=0;
  renderRankings();
 });
}

function renderRankings(){
 const counts=Object.fromEntries(
  [...publicStates]
   .filter(([,s])=>s.likes!==null)
   .map(([id,s])=>[id,s.likes])
 );

 for(const k of ['characters','worlds']){
  const host=document.querySelector(`[data-rank="${k}"]`);

  if(!host)continue;

  const list=C.rankRecords(
   live(k),
   k,
   rankStats,
   counts
  ).slice(0,5);

  host.innerHTML=list.map((r,i)=>`
   <a
    class="rank-row ${i===0?'rank-first':''}"
    href="${E(entityHref(k,r))}"
   >
    <span class="rank-number">${num(i+1)}</span>

    <span class="rank-art">
     ${artwork(r)
      ?`
       <img
        ${preparedImageAttrs(k,r,'card',artwork(r))}
        alt=""
        loading="lazy"
        width="46"
        height="56"
       >
      `
      :'✧'
     }
    </span>

    <span class="rank-copy">
     <b>${E(r.name)}</b>
     <small>${E(r.world||r.subtitle||'')}</small>
    </span>

    <span class="rank-counts">
     <b>
      ${rankLoaded?r.score.toLocaleString('vi-VN'):'—'}
      <small>điểm</small>
     </b>

     <span>
      ♡ ${r.likes===null?'—':r.likes}
      <i>·</i>
      ↗ ${rankLoaded?r.launches:'—'}
     </span>
    </span>
   </a>
  `).join('');
 }

 if(typeof syncOptimizedImages==='function')syncOptimizedImages();
 const status=$('#ranking-status');

 if(status){
  const connected=publicConnected&&rankLoaded;

  status.classList.toggle('connected',connected);

  status.innerHTML=`
   <i></i>
   ${connected
    ?'Trực tiếp'
    :rankLoaded
     ?'Đang kết nối lại'
     :'Đang kết nối'
   }
  `;
 }
}

let rankVisibilityObserver=null;
let rankVisibilityTarget=null;

function syncCommunity(){
 const version=++communityVersion;
 const desired=new Map();
 const rank=!!$('[data-rank]');

 // Vẽ lại BXH khi trang chủ được dựng lại.
 // Dùng dữ liệu đã nhận thay vì chờ Firebase phát sự kiện mới.
 if(rank){if(!$('.rank-row'))renderRankings();else paintRankings()}

 if(rank){
  desired.set('stats',{
   type:'stats',
   path:'stats'
  });

  desired.set('connected',{
   type:'connected',
   path:'.info/connected'
  });

  for(const k of ['characters','worlds']){
   for(const r of live(k)){
    const id=publicKey(k,r);

    desired.set('likes:'+id,{
     type:'likes',
     id,
     path:`interactions/${id}/likes`
    });
   }
  }
 }

 document.querySelectorAll('[data-community-id]').forEach(host=>{
  const id=host.dataset.communityId;

  desired.set('likes:'+id,{
   type:'likes',
   id,
   path:`interactions/${id}/likes`
  });

  paintPublicLikes(id);

  if(host.dataset.commentsEntity){
   desired.set('comments:'+id,{
    type:'comments',
    id,
    path:`interactions/${id}/comments`
   });

   if(publicState(id).comments!==null){
    paintPublicComments(id);
   }
  }
 });

 for(const [key,stop] of publicSubscriptions){
  if(!desired.has(key)){
   stop();
   publicSubscriptions.delete(key);
  }
 }

 if(!desired.size){
  rankVisibilityObserver?.disconnect();
  rankVisibilityTarget=null;
  return;
 }

 const section=$('.ranking-section');

 if(
  rank&&
  (mobileProfileMode||!publicDatabasePromise)&&
  section&&
  !section.dataset.liveVisible&&
  'IntersectionObserver' in window
 ){
  if(rankVisibilityTarget!==section){
   rankVisibilityObserver?.disconnect();
   rankVisibilityTarget=section;

   rankVisibilityObserver=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){
     section.dataset.liveVisible='true';
     rankVisibilityObserver.disconnect();
     syncCommunity();
    }
   },{root:mobileProfileMode?document:null,rootMargin:'250px'});

   rankVisibilityObserver.observe(section);
  }

  return;
 }

 if(!rank){
  rankVisibilityObserver?.disconnect();
  rankVisibilityTarget=null;
 }

 getPublicDatabase().then(({dbm,db})=>{
  if(version!==communityVersion)return;

  for(const [key,item] of desired){
   if(publicSubscriptions.has(key))continue;

   let ref=dbm.ref(db,item.path);

   const stop=dbm.onValue(
    ref,
    snap=>{
     if(item.type==='stats'){
      rankStats=snap.val()||{};
      rankLoaded=true;
      paintRankings();
     }else if(item.type==='connected'){
      publicConnected=!!snap.val();
      paintRankings();
     }else if(item.type==='likes'){
      const state=publicState(item.id);
      const value=snap.val()||{};

      state.likes=Object.keys(value).length;
      state.liked=!!value[publicDeviceId];
      state.error=false;

      paintPublicLikes(item.id);

      if(rank)paintRankings();
     }else{
      const state=publicState(item.id);

      state.comments=Object.entries(snap.val()||{})
       .filter(([,v])=>v&&typeof v==='object')
       .map(([id,n])=>({
        id,ownerUid:typeof n.ownerUid==='string'?n.ownerUid:'',editedAt:Number(n.editedAt)||0,
        displayName:typeof n.displayName==='string'
         ?n.displayName.slice(0,40)
         :'Ẩn danh',
        comment:typeof n.comment==='string'
         ?n.comment.slice(0,800)
         :'',
        createdAt:
         Number.isFinite(Number(n.createdAt))&&
         Math.abs(Number(n.createdAt))<8640000000000000
          ?Number(n.createdAt)
          :0
       }))
       .sort((a,b)=>
        Number(a.createdAt||0)-Number(b.createdAt||0)
       );

      paintPublicComments(item.id);
     }
    },
    ()=>{
     if(item.id){
      publicState(item.id).error=true;

      if(item.type==='comments'){
       paintPublicComments(item.id);
      }else{
       paintPublicLikes(item.id);
      }
     }

     if(rank){
      const el=$('#ranking-status');

      if(el){
       el.classList.remove('connected');
       el.innerHTML=`
        <i></i>
        Chưa đọc được dữ liệu
        <button data-community-retry>Thử lại</button>
       `;
      }
     }
    }
   );

   publicSubscriptions.set(key,stop);
  }
 }).catch(()=>{
  for(const item of desired.values()){
   if(item.id){
    publicState(item.id).error=true;
    paintPublicLikes(item.id);

    if(item.type==='comments'){
     paintPublicComments(item.id);
    }
   }
  }

  const el=$('#ranking-status');

  if(el){
   el.innerHTML=`
    <i></i>
    Mất kết nối
    <button data-community-retry>Thử lại</button>
   `;
  }
 });
}

async function togglePublicLike(button){
 const id=button.dataset.publicLike;

 if(publicBusy.has(id))return;

 publicBusy.add(id);
 paintPublicLikes(id);

 try{
  const {dbm,db}=await getPublicDatabase();

  const ref=dbm.ref(
   db,
   `interactions/${id}/likes/${publicDeviceId}`
  );

  const snap=await dbm.get(ref);
  const removing=snap.exists();

  if(removing){
   await dbm.remove(ref);
  }else{
   await dbm.set(ref,true);
   const match=['characters','worlds'].flatMap(k=>Object.values(data[k]||{}).map(r=>({k,r}))).find(x=>publicKey(x.k,x.r)===id);
   if(match)reportActivity('like',{targetKind:match.k,targetId:match.r.id,targetName:match.r.name||'',sourceId:publicDeviceId});
  }

  try{
   await dbm.runTransaction(
    dbm.ref(db,`stats/${id}/likes`),
    n=>Math.max(
     0,
     (Number(n)||0)+(removing?-1:1)
    )
   );
  }catch{
   // BXH vẫn đọc số tim trực tiếp từ danh sách lượt thích.
  }
 }catch{
  toast(
   'Chưa lưu được tim vào kho chung. Kiểm tra kết nối rồi thử lại nhé.'
  );
 }finally{
  publicBusy.delete(id);
  paintPublicLikes(id);
 }
}

async function recordLaunch(k,r){
 const id=publicKey(k,r);
 const now=Date.now();

 if(now-(launchTimes.get(id)||0)<2000)return;

 launchTimes.set(id,now);

 try{
  const {dbm,db}=await getPublicDatabase();

  await dbm.runTransaction(
   dbm.ref(db,`stats/${id}/launches`),
   n=>Math.max(0,Number(n)||0)+1
  );
 }catch{
  // Lỗi đếm lượt không chặn liên kết mở câu chuyện.
 }
}

document.addEventListener('click',e=>{
 const like=e.target.closest('[data-public-like]');

 if(like){
  togglePublicLike(like);
  return;
 }

 if(e.target.closest('[data-community-retry]')){
  for(const stop of publicSubscriptions.values()){
   stop();
  }

  publicSubscriptions.clear();
  syncCommunity();
  return;
 }

 const launch=e.target.closest('[data-count-launch]');

 if(launch){
  const k=launch.dataset.kind;
  const r=data[k]?.[launch.dataset.countLaunch];

  if(r)recordLaunch(k,r);
 }
});

document.addEventListener('submit',async e=>{
 const form=e.target.closest('.public-comment-form');

 if(!form)return;

 e.preventDefault();

 const host=form.closest('[data-comments-entity]');
 const id=host.dataset.commentsEntity;
 const k=host.dataset.kind;
 const r=data[k]?.[host.dataset.record];
 const status=form.querySelector('.comment-status');
 const button=form.querySelector(
  'button[type=submit],button.button'
 );

 if(button.disabled||!r)return;

 const fields=new FormData(form);

 let displayName=typeof accountName==='function'?accountName().slice(0,40):'Ẩn danh';

 const comment=String(fields.get('comment')||'')
  .trim()
  .slice(0,800);

 if(comment.length<2){
  status.textContent='Viết ít nhất 2 ký tự nhé.';
  return;
 }

 button.disabled=true;
 status.textContent='Đang đăng bình luận…';

 try{
  const c=await getCommentConnection();displayName=typeof accountName==='function'?accountName():'Ẩn danh';const {dbm,db}=c;

  await dbm.set(
   dbm.push(dbm.ref(db,`interactions/${id}/comments`)),
   {
    uid:publicDeviceId,
    ...(c.auth.currentUser?.uid?{ownerUid:c.auth.currentUser.uid}:{}),
    displayName,
    comment,
    createdAt:dbm.serverTimestamp(),
    entityType:k==='worlds'?'world':'character',
    entityName:r.systemName||r.name
   }
  );

  reportActivity('comment',{targetKind:k,targetId:r.id,targetName:r.name||'',sourceId:id});
  form.elements.comment.value='';
  status.textContent='Đã đăng công khai ♡';
 }catch{
  status.textContent=
   'Chưa đăng được. Nội dung vẫn ở đây để bạn thử lại.';
 }finally{
  button.disabled=false;
 }
});

window.addEventListener('pagehide',()=>{
 ++communityVersion;if(rankFrame)cancelAnimationFrame(rankFrame);rankFrame=0;
 for(const stop of publicSubscriptions.values()){
  stop();
 }

 publicSubscriptions.clear();
});

window.addEventListener('pageshow',e=>{
 if(e.persisted)resumeCommunity();
});
function resumeCommunity(){if(rankFrame)cancelAnimationFrame(rankFrame);rankFrame=0;syncCommunity()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeCommunity()});
window.addEventListener('focus',()=>{if(!document.hidden)resumeCommunity()});

document.addEventListener('burrow:scroll-state',()=>{if(rankPaintPending&&!document.body.classList.contains('is-phone-scrolling'))paintRankings()});
