/* SHADOWBORN — Module 02 / Journey Log: milestone data, timeline rendering, selection, staggered reveal */
(function(){
/* ---- Centralised data: add a milestone here and the layout updates itself ---- */
const LOG=[
{number:'01',date:'21 NOVEMBER 2007',category:'PERSONAL / ORIGIN',title:'THE BEGINNING',description:'Born on 21 November 2007.',id:'ORIGIN / 001',kind:'origin'},
{number:'02',date:'2013',category:'ACADEMIC / SCHOOL',title:'THE FIRST STEPS',description:'Started Grade 1 at Pannipitiya Dharmapala Vidyalaya.',id:'EDUCATION / 002',record:{stage:'SCHOOL FOUNDATION',lines:['Pannipitiya Dharmapala Vidyalaya','Started Grade 1 in 2013.']}},
{number:'03',date:'2018',category:'ACADEMIC / ACHIEVEMENT',title:'GRADE 5 SCHOLARSHIP EXAMINATION',description:'Scored 147 marks in the Grade 5 Scholarship Examination.',id:'ACHIEVEMENT / 003',big:true,result:{type:'marks',value:'147'},record:{stage:'GRADE 5 SCHOLARSHIP',lines:[]}},
{number:'04',date:'2024',category:'ACADEMIC / ACHIEVEMENT',title:'GCE ORDINARY LEVELS',description:'Completed the GCE Ordinary Level examination with the following results:',id:'ACADEMIC MILESTONE / 004',big:true,result:{type:'grades',g:[['A',6],['B',2],['C',1]]},record:{stage:'GCE ORDINARY LEVELS',lines:[]}},
{number:'05',date:'2024',category:'PERSONAL / TRANSITION',title:'THE END OF A CHAPTER.',description:'Completed my school journey, marking the transition from school life towards higher education.',id:'TRANSITION / 005',kind:'transition'},
{number:'06',date:'2024',category:'ACADEMIC / HIGHER EDUCATION',title:'A NEW CHAPTER BEGINS.',description:'Joined ECU College, beginning a new chapter in my academic journey.',id:'HIGHER EDUCATION / 006'},
{number:'07',date:'2025',category:'ACADEMIC / ACHIEVEMENT',title:'FOUNDATION IN SCIENCE COMPLETED',description:'Completed the Foundation in Science programme in Computing / IT.',id:'ACADEMIC ACHIEVEMENT / 007',big:true,result:{type:'grades',g:[['HD',5],['D',2],['CR',1]]},record:{stage:'FOUNDATION IN SCIENCE',lines:['Computing / IT.']}},
{number:'08',date:'PRESENT',category:'ACADEMIC / UNDERGRADUATE',title:'THE DEGREE JOURNEY.',description:'Currently pursuing a degree in Computer Science, majoring in Software Engineering.',id:'CURRENT STATUS / 008',big:true,current:true,status:'IN PROGRESS',result:{type:'degree',rows:[['PROGRAMME','COMPUTER SCIENCE'],['MAJOR','SOFTWARE ENGINEERING'],['CURRENT GPA','3.038']]}}
];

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
})();
