/* SHADOWBORN — Module 02 / Journey Log: milestone data, timeline rendering, selection, staggered reveal */
SB.withData(['journey'],function(D){
/* ---- Centralised data: add a milestone here and the layout updates itself ---- */
const LOG=D.journey.entries;

const $=s=>document.querySelector(s);

/* ---- Rendering ---- */
const fmt=r=>r.g.map(([l,c])=>c+l).join(' / ');
const res=m=>{const r=m.result;if(!r)return'';
  return'<div class="res">'+(r.type==='marks'?`<div class="rl">RESULT</div><div class="marks"><b>${r.value}</b><span>MARKS</span></div>`
  :r.type==='grades'?`<div class="rl">RESULTS</div><div class="gr">${r.g.map(([l,c])=>`<div class="gg"><i>${l}</i><b>${c}</b></div>`).join('')}</div><div class="gd">${fmt(r)}</div>`
  :`<div class="rl">CURRENTLY PURSUING</div><dl class="kv">${r.rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`)+'</div>'};
$('#log').innerHTML=LOG.map((m,i)=>`<li class="ms ${m.big?'big ':''}${m.current?'cur ':''}${m.kind||''}" data-i="${i}">
<div class="meta"><time class="date">${m.date}</time><span class="mono">${m.category}</span><span class="mono num">MILESTONE ${m.number}</span>${m.current?'<span class="badge">CURRENT</span>':''}</div>
<div class="rail"><span class="seg"></span><button class="node" aria-pressed="false" aria-label="Milestone ${m.number}: ${m.title}">${m.number}</button></div>
<article class="card"><h3><span>${m.number} //</span>${m.title}</h3><p>${m.description}</p>${res(m)}
<footer><span>${m.id}</span>${m.status?`<span>STATUS: ${m.status}</span>`:''}<span class="stl">▌SELECTED</span></footer></article></li>`).join('');

$('#rec').innerHTML=LOG.filter(m=>m.record).map((m,i)=>{const r=m.result;
  const out=!r?'':r.type==='marks'?r.value+' marks.':fmt(r)+'.';
  return`<li class="rv" style="--d:${i*80}ms"><span class="rn">0${i+1}</span><h3>${m.record.stage}</h3><time>${m.date}</time>${m.record.lines.map(l=>`<p>${l}</p>`).join('')}${out?`<p class="ro">${out}</p>`:''}</li>`}).join('');

const cur=LOG.find(m=>m.current);
$('#sp').innerHTML=`<span class="ind"><i></i>ACTIVE · ${cur.status}</span><dl class="kv">${cur.result.rows.map(([k,v])=>`<div class="${k==='CURRENT GPA'?'gpa':''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}<div><dt>STATUS</dt><dd>UNDERGRADUATE</dd></div></dl>`;

/* ---- Selection ---- */
const items=[...document.querySelectorAll('.ms')];
function select(i){items.forEach((li,k)=>{li.classList.toggle('sel',k===i);li.classList.toggle('done',k<i);li.querySelector('.node').setAttribute('aria-pressed',k===i)});
  const m=LOG[i];$('#act').innerHTML=`ACTIVE MILESTONE <b>${m.number} // ${m.title}</b> <span>${m.date}</span>${m.status?` <span>STATUS: ${m.status}</span>`:''}`}
$('#log').addEventListener('click',e=>{const li=e.target.closest('.ms');if(li)select(+li.dataset.i)});
select(LOG.length-1);

/* ---- Reveal on scroll ---- */
const targets=[...items,...document.querySelectorAll('.rv')];
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>{let k=0;es.forEach(en=>{if(en.isIntersecting){en.target.style.setProperty('--d',(en.target.classList.contains('ms')?k++*90:parseInt(en.target.style.getPropertyValue('--d'))||0)+'ms');en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.15});
  targets.forEach(t=>io.observe(t))}else targets.forEach(t=>t.classList.add('in'));
});
