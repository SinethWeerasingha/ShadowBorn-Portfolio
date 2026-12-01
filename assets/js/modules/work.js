/* SHADOWBORN — Module 04 / Work: status fields and (optional) experience entries from data/work.json */
SB.withData(['work'],function(D){
 var W=D.work||{},S=W.status||{};
 SB.bind(document.querySelector('.m04'),{work:W});
 var ex=Array.isArray(W.experience)?W.experience.slice().sort(function(a,b){return (a.order||0)-(b.order||0)}):[];
 if(!ex.length)return;
 var host=document.querySelector('.m04 .page'),anchor=document.querySelector('.m04 .closing-note');if(!host)return;
 function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
 var sec=mk('section','sec wrap');sec.id='experience';
 sec.append(mk('p','mono','Experience'),mk('h2',null,'Professional experience'));
 var list=mk('div','xp-list');
 ex.forEach(function(x){
  var c=mk('article','xp');
  c.append(mk('p','mono',[x.start,x.end||'Present'].filter(Boolean).join(' — ')),mk('h3',null,x.jobTitle||''),mk('p','mono',x.organization||''));
  if(x.description)c.append(mk('p',null,x.description));
  if(Array.isArray(x.responsibilities)&&x.responsibilities.length){var ul=mk('ul');x.responsibilities.forEach(function(r){ul.append(mk('li',null,r))});c.append(ul)}
  if(Array.isArray(x.skills)&&x.skills.length){var t=mk('p','mono','Skills: '+x.skills.join(' · '));c.append(t)}
  if(Array.isArray(x.links))x.links.forEach(function(u){if(/^https?:\/\//i.test(u)){var a=mk('a','btn',u.replace(/^https?:\/\//,'').slice(0,40));a.href=u;a.target='_blank';a.rel='noopener noreferrer';c.append(a)}});
  list.append(c);
 });
 sec.append(list);
 anchor?host.insertBefore(sec,anchor):host.append(sec);
});
