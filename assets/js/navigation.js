/* SHADOWBORN — global navigation
   • marks the current top-level link (HOME / EXPLORE / CONTACT) from <body data-nav>
   • mobile menu (burger)
   • renders the previous / explore / home / next bar on module pages from SB.MODULES (<body data-module="N">)
   Static fallback links are already present in the HTML, so navigation works even without JavaScript. */
(function(){
 var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

 function routes(){
  $$('[data-nav]').forEach(function(a){var k=a.dataset.nav;if(SB.ROUTES[k])a.setAttribute('href',SB.link(SB.ROUTES[k]))});
  var cur=document.body.dataset.nav;
  $$('[data-nav]').forEach(function(a){if(a.dataset.nav===cur)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 }

 function menu(){
  var b=$('#burger'),m=$('#mnav');if(!b||!m)return;
  function close(){b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open navigation menu');m.hidden=true}
  b.addEventListener('click',function(){
   if(b.getAttribute('aria-expanded')==='true')close();
   else{b.setAttribute('aria-expanded','true');b.setAttribute('aria-label','Close navigation menu');m.hidden=false}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden){close();b.focus()}});
  document.addEventListener('click',function(e){if(!m.hidden&&!e.target.closest('#hd'))close()});
  m.addEventListener('click',function(e){if(e.target.closest('a'))close()});
 }

 function modnav(){
  var host=$('[data-modnav]'),n=parseInt(document.body.dataset.module,10);
  if(!host||!n)return;
  var N=SB.MODULES.length,prev=SB.module(n===1?N:n-1),next=SB.module(n===N?1:n+1),pd=SB.pd;
  function a(cls,href,rel,small,big){return '<a class="'+cls+'" href="'+href+'"'+(rel?' rel="'+rel+'"':'')+'><small>'+small+'</small><b>'+big+'</b></a>'}
  host.innerHTML=
   a('mn-prev',SB.link(prev.file),'prev','← Previous module',pd(prev.n)+' / '+prev.s)+
   a('mn-explore',SB.url('explore.html')+'#module-'+pd(n),'','Explore','Silverstone circuit')+
   a('mn-home',SB.url('index.html'),'','Home','Landing page')+
   a('mn-next',SB.link(next.file),'next','Next module →',pd(next.n)+' / '+next.s);
 }

 function init(){routes();menu();modnav();try{if(document.body.dataset.module)sessionStorage.setItem('sb-last',SB.pd(+document.body.dataset.module))}catch(e){}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
