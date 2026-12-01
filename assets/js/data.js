/* SHADOWBORN — content loader
   Editable content lives in data/*.json (managed from /admin/). SB.withData() loads the files a module needs and runs
   the module once they are ready. A missing or invalid file shows a short notice in that module instead of breaking the page.
   Preview: opening a page with ?preview=1 asks the admin API for DRAFT content. The API only answers a fully
   authenticated admin session; anyone else silently gets the published files. */
(function(){
 var SB=window.SB=window.SB||{},cache={};
 var wantPreview=/[?&]preview=1(&|$)/.test(location.search)&&!!SB.API;
 SB.previewActive=false;
 function getJSON(u,o){return fetch(u,o).then(function(r){if(!r.ok)throw new Error(u+' → '+r.status);return r.json()})}
 function banner(){
  if(document.getElementById('sb-preview-banner'))return;
  var b=document.createElement('div');b.id='sb-preview-banner';b.setAttribute('role','status');
  b.textContent='PREVIEW — DRAFT CONTENT (not published)';
  b.style.cssText='position:fixed;right:12px;bottom:12px;z-index:90;background:var(--red);color:#fff;font:600 11px var(--mf);letter-spacing:.14em;padding:8px 12px;border-radius:3px';
  document.body.appendChild(b);
 }
 SB.loadData=function(name){
  if(cache[name])return cache[name];
  var pub=function(){return getJSON(SB.url('data/'+name+'.json'),{cache:'no-cache'})};
  return cache[name]=wantPreview
   ?getJSON(SB.API+'/api/preview/'+name,{credentials:'include'}).then(function(d){SB.previewActive=true;banner();return d},pub)
   :pub();
 };
 function fail(err,names){
  console.warn('[SHADOWBORN] content unavailable:',names.join(', '),err&&err.message||err);
  var host=document.querySelector('.module')||document.querySelector('main')||document.body;
  if(host.querySelector('.sb-data-error'))return;
  var n=document.createElement('div');n.className='sb-data-error';n.setAttribute('role','alert');
  n.style.cssText='margin:24px auto;max-width:640px;padding:16px 20px;border:1px solid var(--line);border-left:3px solid var(--red);background:var(--surf);color:var(--mut);font:500 12px/1.6 var(--mf);letter-spacing:.06em';
  n.textContent='This section’s content could not be loaded right now ('+names.join(', ')+'). Please refresh the page or try again later.';
  host.prepend(n);
 }
 SB.withData=function(names,cb){
  Promise.all(names.map(SB.loadData)).then(function(arr){
   var D={};names.forEach(function(n,i){D[n]=arr[i]});
   cb(D);
   if(document.body.dataset.reveal!=='manual'&&SB.reveal)SB.reveal(document.querySelectorAll('.rv:not(.in)'));
  }).catch(function(e){fail(e,names)});
 };
 /* data-bind="file.path" → text · data-bind-href="file.path" (+ data-href-prefix) → link (http, https, mailto only) */
 SB.get=function(obj,path){return path.split('.').reduce(function(o,k){return o==null?o:o[k]},obj)};
 SB.bind=function(root,D){
  [].forEach.call((root||document).querySelectorAll('[data-bind]'),function(el){var v=SB.get(D,el.getAttribute('data-bind'));if(typeof v==='string'&&v)el.textContent=v});
  [].forEach.call((root||document).querySelectorAll('[data-bind-href]'),function(el){
   var v=SB.get(D,el.getAttribute('data-bind-href'));if(typeof v!=='string'||!v)return;
   var u=(el.getAttribute('data-href-prefix')||'')+v;if(/^(https?:|mailto:)/i.test(u))el.setAttribute('href',u);
  });
 };
})();
