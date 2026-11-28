/* SHADOWBORN — shared interactions
   • SB.reveal(elements, options): scroll-reveal helper (adds .in when an element enters the viewport)
   • automatically reveals every .rv on the page unless <body data-reveal="manual"> (modules that stagger
     their own reveals, such as About Me and Journey Log, opt out).
   Content stays visible without JavaScript or with reduced motion (the module CSS only hides .rv under .js). */
(function(){
 var SB=window.SB=window.SB||{};
 SB.reveal=function(els,o){
  o=o||{};els=[].slice.call(els);
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return null}
  var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:o.threshold==null?.12:o.threshold,rootMargin:o.rootMargin||'0px'});
  els.forEach(function(e){io.observe(e)});return io;
 };
 function init(){
  if(document.body.dataset.reveal==='manual')return;
  SB.reveal(document.querySelectorAll('.rv'));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
