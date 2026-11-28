/* SHADOWBORN — Desktop / Mobile preview switch.
   Mobile preview constrains #app to a 390px column (see global.css). Layouts use container queries,
   so the constrained column behaves exactly like a real phone. The choice persists across pages. */
(function(){
 var KEY='sb-preview';
 function read(){try{return localStorage.getItem(KEY)==='m'}catch(e){return false}}
 function apply(m){
  document.body.classList.toggle('pv-m',m);
  [].forEach.call(document.querySelectorAll('[data-pv]'),function(b){b.setAttribute('aria-pressed',String((b.dataset.pv==='m')===m))});
  document.dispatchEvent(new CustomEvent('sb:previewchange',{detail:{mobile:m}}));
 }
 function init(){
  apply(read());
  [].forEach.call(document.querySelectorAll('[data-pv]'),function(b){
   b.addEventListener('click',function(){var m=b.dataset.pv==='m';try{localStorage.setItem(KEY,m?'m':'d')}catch(e){}apply(m)});
  });
 }
 window.SBPreview={apply:apply};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 addEventListener('storage',function(e){if(e.key===KEY)apply(e.newValue==='m')});
 addEventListener('pageshow',function(e){if(e.persisted)apply(read())});
})();
