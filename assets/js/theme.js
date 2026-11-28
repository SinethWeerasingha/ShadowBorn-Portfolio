/* SHADOWBORN — theme (dark / light). Loaded in <head> so the saved theme applies before first paint.
   One storage key (sb-theme) is shared by every page, so the choice follows you between pages. */
(function(){
 var root=document.documentElement,KEY='sb-theme';
 root.classList.add('js');
 /* owner mode: ?admin=1 turns on local management tools on this device, ?admin=0 turns them off (nothing is shown to visitors) */
 try{var q=new URLSearchParams(location.search).get('admin');if(q==='1')localStorage.setItem('sb-admin','1');else if(q==='0')localStorage.removeItem('sb-admin');if(localStorage.getItem('sb-admin')==='1')root.classList.add('sb-admin')}catch(e){}
 function read(){try{var t=localStorage.getItem(KEY);return t==='light'||t==='dark'?t:null}catch(e){return null}}
 function mark(){var t=root.dataset.theme;[].forEach.call(document.querySelectorAll('[data-th]'),function(b){b.setAttribute('aria-pressed',String(b.dataset.th===t))})}
 function set(t,save){
  if(t!=='light'&&t!=='dark')return;
  root.dataset.theme=t;
  if(save){try{localStorage.setItem(KEY,t)}catch(e){}}
  mark();
  document.dispatchEvent(new CustomEvent('sb:themechange',{detail:{theme:t}}));
 }
 root.dataset.theme=read()||'dark';
 window.SBTheme={set:set,get:function(){return root.dataset.theme}};
 document.addEventListener('DOMContentLoaded',function(){
  mark();
  [].forEach.call(document.querySelectorAll('[data-th]'),function(b){b.addEventListener('click',function(){set(b.dataset.th,true)})});
 });
 /* keep several open tabs and back/forward-cache restores in sync */
 addEventListener('storage',function(e){if(e.key===KEY&&(e.newValue==='light'||e.newValue==='dark'))set(e.newValue,false)});
 addEventListener('pageshow',function(e){if(e.persisted){var t=read();if(t&&t!==root.dataset.theme)set(t,false)}});
})();
