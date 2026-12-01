/* SHADOWBORN — Module 01 / About Me: content from data/about.json, image slots, scroll reveals, section rail */
SB.withData(['about'],function(D){
 var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
 var RM=matchMedia('(prefers-reduced-motion: reduce)').matches,pd=SB.pd,root=$('.about-view'),A=D.about||{};
 function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;e.textContent=txt;return e}
 /* editable text */
 SB.bind(root,{about:A});
 var st=A.story||{};
 [['left',st.left],['right',st.right]].forEach(function(p){
  var col=$('[data-story="'+p[0]+'"]',root);if(!col||!Array.isArray(p[1])||!p[1].length)return;
  var keep=$('.mono',col);col.replaceChildren();
  if(p[0]==='left'){if(st.kicker){var k=mk('p','mono',st.kicker);k.style.marginBottom='1rem';col.append(k)}}
  p[1].forEach(function(t,i){col.append(mk('p',p[0]==='left'&&i===0?'lead':'',t))});
 });
 var sk=A.skills||{};
 ['languages','tools'].forEach(function(k){
  var box=$('[data-skills="'+k+'"]',root);if(!box||!Array.isArray(sk[k]))return;
  $$('.tag',box).forEach(function(t){t.remove()});sk[k].forEach(function(t){box.append(mk('span','tag',t))});
 });
 /* image slots: path/alt from SB.IMAGES (config.js), path overridable from about.json "images". Missing files keep the labelled placeholder. */
 $$('.ph[data-img]',root).forEach(function(fig){
  var c=SB.IMAGES[fig.dataset.img];if(!c)return;
  var path=(A.images&&typeof A.images[fig.dataset.img]==='string'&&/^assets\//.test(A.images[fig.dataset.img]))?A.images[fig.dataset.img]:c[0];
  fig.dataset.path=path;
  var i=new Image();i.alt=c[1];i.loading='lazy';i.decoding='async';
  i.onload=function(){fig.classList.add('has')};i.onerror=function(){i.remove()};
  i.src=SB.url(path);fig.append(i);
 });
 /* scroll reveals (content is visible without JS / with reduced motion via CSS) */
 var rv=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var el=e.target;el.classList.add('in');rv.unobserve(el);setTimeout(function(){el.style.transitionDelay=''},900)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
 $$('.rv',root).forEach(function(el,i){el.style.transitionDelay=(el.closest('.ab-grid')?(i%4)*70:0)+'ms';rv.observe(el)});
 /* section rail + compact mobile indicator, synced to the visible section */
 var secs=$$('[data-sec]',root),links=$$('[data-sec-link]',root),n=$('#abn'),l=$('#abl'),p=$('#abp');
 var so=new IntersectionObserver(function(es){es.forEach(function(e){
  if(!e.isIntersecting)return;var id=e.target.id,k=secs.indexOf(e.target);
  links.forEach(function(a){var on=a.dataset.secLink===id;a.classList.toggle('on',on);on?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current')});
  n.textContent=pd(k+1)+' / '+pd(secs.length);l.textContent=e.target.dataset.lbl;p.style.width=((k+1)/secs.length*100)+'%';
 })},{rootMargin:'-40% 0px -55% 0px'});
 secs.forEach(function(s){so.observe(s)});
 links.forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();var t=document.getElementById(a.dataset.secLink);t&&t.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})})});
});
