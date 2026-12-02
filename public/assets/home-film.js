/* The small home animation owns no audio and never delays the catalogue. */
(() => {
 'use strict';
 if(customElements.get('burrow-home-film'))return;
 const icon=paused=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused?'m9 5 11 7-11 7Z':'M8 5v14M16 5v14'}"/></svg>`;
 class HomeFilm extends HTMLElement {
  connectedCallback(){
   if(this.active){this.sync();return}
   this.active=true;this.visible=false;this.userPaused=false;this.manualPlay=false;
   this.video=this.querySelector('video');this.button=this.querySelector('button');this.video.muted=true;
   this.motion=matchMedia('(prefers-reduced-motion: reduce)');
   this.change=()=>this.sync();this.paint=()=>{const paused=this.video.paused;this.button.innerHTML=icon(paused);this.button.setAttribute('aria-label',paused?'Phát hình động trang chủ':'Tạm dừng hình động trang chủ')};
   this.toggle=()=>{this.userPaused=!this.video.paused;this.manualPlay=!this.userPaused;this.sync()};
   this.button.addEventListener('click',this.toggle);
   this.video.addEventListener('play',this.paint);this.video.addEventListener('pause',this.paint);
   document.addEventListener('visibilitychange',this.change);this.motion.addEventListener('change',this.change);
   this.settingsObserver=new MutationObserver(this.change);this.settingsObserver.observe(document.body,{attributes:true,attributeFilter:['data-motion','class']});
   if('IntersectionObserver'in window){
    const phone=typeof mobileProfileMode!=='undefined'&&mobileProfileMode;this.viewObserver=new IntersectionObserver(entries=>{this.visible=entries.at(-1).isIntersecting;this.sync()},{root:phone?document:null,rootMargin:phone?'0px':'80px',threshold:.01});this.viewObserver.observe(this);
   }else this.visible=true;
   this.paint();this.sync();
  }
  wantsPlayback(){return this.isConnected&&this.visible&&!document.hidden&&!document.body.classList.contains('is-phone-scrolling')&&!this.userPaused&&(this.manualPlay||(!this.motion.matches&&document.body.dataset.motion!=='off'))}
  sync(){
   if(!this.active)return;
   if(this.wantsPlayback()){
    if(!this.video.hasAttribute('src'))this.video.src=this.video.dataset.filmSrc;
    if(this.video.paused)this.video.play().then(()=>{if(!this.wantsPlayback())this.video.pause()}).catch(this.paint);
   }else this.video.pause();
  }
  disconnectedCallback(){
   // A catalogue refresh moves the same element in the same task. Keep its time.
   queueMicrotask(()=>{
    if(this.isConnected||!this.active)return;
    this.active=false;this.viewObserver?.disconnect();this.settingsObserver.disconnect();
    document.removeEventListener('visibilitychange',this.change);this.motion.removeEventListener('change',this.change);
    this.button.removeEventListener('click',this.toggle);this.video.removeEventListener('play',this.paint);this.video.removeEventListener('pause',this.paint);
    this.video.pause();this.video.removeAttribute('src');this.video.load();
   });
  }
 }
 customElements.define('burrow-home-film',HomeFilm);
})();
