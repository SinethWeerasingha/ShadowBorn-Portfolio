/* SHADOWBORN — Module 03 / Education: academic data, tables, semester accordion */
(function(){
/* ===== CENTRALIZED DATA: edit here only ===== */
const educationOverview={programme:'COMPUTER SCIENCE',major:'SOFTWARE ENGINEERING',gpa:'3.038',status:'UNDERGRADUATE / IN PROGRESS',institution:'ECU COLLEGE'};
const schoolRecords=[['2013','STARTED GRADE 1.'],['2018','GRADE 5 SCHOLARSHIP EXAMINATION.'],['2024','GCE ORDINARY LEVELS COMPLETED.'],['2024','END OF SCHOOL LIFE.']];
const scholarship={year:'2018',title:'GRADE 5 SCHOLARSHIP EXAMINATION',marks:147};
const olResults={year:'2024',school:'PANNIPITIYA DHARMAPALA VIDYALAYA',technical:['Mathematics','Science','ICT'],
 subjects:[['Mathematics','A'],['Science','A'],['ICT','A'],['Commerce','A'],['Buddhism','A'],['History','A'],['Sinhala','B'],['English','B'],['Drama','C']]};
const foundationProgrammes=[
 {title:'UNIVERSITY FOUNDATION OF SCIENCE (COMPUTING / IT)',code:'UFCN',period:'TRIMESTER 2, 2024',periodCode:'202402',modules:[
  ['Communication Skills','COM210A','64.00','CR'],['Introductory Computing','CPT107A','82.00','HD'],['Introductory Mathematics','MTH104A','82.00','HD'],['Project Management','PMG100A','78.00','D']]},
 {title:'DIPLOMA OF SCIENCE (COMPUTING / IT)',code:'2CIT',period:'TRIMESTER 3, 2024',periodCode:'202403',modules:[
  ['Workplace Communication - Employability','COM220','80.00','HD'],['Information Design','CPT100','88.00','HD'],['Introductory Programming','CPT101','91.00','HD'],['English Language Enhancement','ELE100','74.00','D']]}];
const featuredModule='CPT101';
/* degree module: [code, name, status, mark, grade, credits]; use null for missing values */
const degreeSemesters=[
 {label:'2025 / SEMESTER 1',modules:[['CSG1105','Applied Communications','Completed',62,'CR',15],['CSG1207','Systems and Database Design','Completed',72,'D',15],['CSI1101','Computer Security','Completed',54,'P',15],['MAT1252','Mathematics for Computing','Completed',74,'D',15]]},
 {label:'2025 / SEMESTER 2',modules:[['CSP1150','Programming Principles','Completed',71,'FI',0],['ENS1161','Computer Fundamentals','Completed',60,'CR',15],['GDI3202','Game Development','Completed',83,'HD',15],['SCI1125','Professional Science Essentials','Completed',65,'CR',15]]},
 {label:'2026 / SEMESTER 1',modules:[['CSI1241','Systems Analysis','Completed',66,'CR',15],['CSI2441','Applications Development','Completed',78,'D',15],['CSP1150','Programming Principles','Completed',88,'HD',15],['CSP2108','Introduction to Mobile Applications Development','Completed',85,'HD',15]]},
 {label:'2026 / SEMESTER 2',open:true,modules:[['CSI2312','Foundations of Software Engineering','Enrolled',86,'HD',15],['CSI2343','Object-oriented Analysis and Design','Enrolled',79,'D',15],['CSI3344','Distributed Systems','Enrolled',69,'CR',15],['CSP2104','Object-oriented Programming with C++','Enrolled',86,'HD',15]]},
 {label:'2026 / SUMMER SCHOOL',open:true,modules:[['GDI3300','Advanced Game Design','Completed',68,'CR',15]]},
 {label:'2027 / SUMMER SCHOOL',open:true,modules:[['CSG2341','Artificial Intelligence Techniques','Enrolled',null,null,null],['CSG2344','Project Methods and Professionalism','Enrolled',null,null,null]]}];
/* Add courses here. certificate = image URL, link = certificate URL, date = completion date. Leave null until provided. */
const additionalLearning=[
 {platform:'Udemy',title:'INTRO TO C PROGRAMMING FOR ASPIRING EMBEDDED DEVELOPERS',certificate:'assets/certificates/udemy-c-embedded-developers.jpg',date:null,link:null},
 {platform:'Udemy',title:'MASTERING MICROCONTROLLER: TIMERS, PWM, CAN, LOW POWER (MCU2)',certificate:'assets/certificates/udemy-microcontroller-mcu2.jpg',date:null,link:null}];
/* Grade / status display config (text always shown; style differs by border pattern as well as colour) */
const GRADE={HD:'hd',D:'d',CR:'cr',P:'p',FI:'fi',A:'a',B:'b',C:'c'};
const STATUS={Completed:['co','✓ COMPLETED'],Enrolled:['en','◆ ENROLLED']};

/* ===== RENDERING ===== */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D='—',pad=n=>String(n).padStart(2,'0');
const gb=g=>g==null?D:`<span class="g g-${GRADE[g]||'p'}">${esc(g)}</span>`;
const sb=s=>{const[c,t]=STATUS[s]||['co',esc(s)];return `<span class="st st-${c}">${t}</span>`};
const tally=(arr,order)=>order.map(k=>[k,arr.filter(x=>x===k).length]).filter(x=>x[1]);
const fmt=(t,sep)=>t.map(([k,n])=>sep?`${n}${k}`:`${n}${k}`).join(' / ');
const val=v=>v==null?D:v;

const olGrades=olResults.subjects.map(s=>s[1]),olT=tally(olGrades,['A','B','C']);
const fndAll=foundationProgrammes.flatMap(p=>p.modules),fndT=tally(fndAll.map(m=>m[3]),['HD','D','CR','P','FI']);
const e=educationOverview;

$('#overview').innerHTML=`<p class="lb">ACADEMIC OVERVIEW</p><div class="gpa"><span class="lb">CURRENT GPA</span><b>${e.gpa}</b></div>
<dl><div><dt class="lb">PROGRAMME</dt><dd>${e.programme}</dd></div><div><dt class="lb">MAJOR</dt><dd>${e.major}</dd></div><div><dt class="lb">STATUS</dt><dd>${e.status}</dd></div><div><dt class="lb">INSTITUTION</dt><dd>${e.institution}</dd></div></dl>`;

$('#summary').innerHTML=[['SCHOOL',fmt(olT)],['FOUNDATION',fmt(fndT)],['DEGREE',`${e.programme.replace(/^./,c=>c)} — ${e.major}`.replace(/COMPUTER SCIENCE — SOFTWARE ENGINEERING/,'Computer Science — Software Engineering')],['CURRENT GPA',e.gpa]]
 .map(([a,b],i)=>`<div class="panel rv" style="--i:${i}"><span class="lb">${a}</span><b${a==='CURRENT GPA'?' class="red"':''}>${b}</b></div>`).join('');

$('#path').innerHTML=['PANNIPITIYA DHARMAPALA VIDYALAYA','GCE ORDINARY LEVELS — 2024','UNIVERSITY FOUNDATION OF SCIENCE / DIPLOMA OF SCIENCE','COMPUTER SCIENCE','SOFTWARE ENGINEERING MAJOR']
 .map((t,i)=>`<li class="pn rv${i>=2?' hot':''}" style="--i:${i}"><b>${t}</b><span class="lb">STAGE ${pad(i+1)}</span></li>`).join('');

$('#school').innerHTML=schoolRecords.map(([y,t],i)=>`<li class="rv" style="--i:${i}"><b>${y}</b><span class="lb">${t}</span></li>`).join('');
$('#sch').innerHTML=`<b aria-label="${scholarship.marks} marks">${scholarship.marks}</b><div><p class="lb">${scholarship.year}</p><h3>${scholarship.title}</h3><p class="lb red">RESULT: ${scholarship.marks} MARKS</p></div>`;

$('#olcount').innerHTML=olT.map(([k,n],i)=>`<div class="panel rv" style="--i:${i}"><span class="lb">${k} GRADES</span><b>${pad(n)}</b></div>`).join('')+`<div class="panel rv" style="--i:3"><span class="lb">OVERALL RESULT</span><b class="red">${fmt(olT)}</b></div>`;
const cell=([s,g])=>`<div class="sj"><span>${s}</span>${gb(g)}</div>`;
$('#ol').innerHTML=`<div class="panel tech rv"><p class="lb">TECHNICAL INTERESTS</p><div class="cells" style="margin-top:.8rem">${olResults.subjects.filter(s=>olResults.technical.includes(s[0])).map(cell).join('')}</div></div>
<div class="panel oth rv" style="--i:2"><p class="lb">OTHER SUBJECTS</p><div class="cells" style="margin-top:.8rem">${olResults.subjects.filter(s=>!olResults.technical.includes(s[0])).map(cell).join('')}</div></div>
<p class="lb" style="grid-column:1/-1">GROUPING IS A PERSONAL VIEW, NOT AN OFFICIAL EXAMINATION CATEGORY.</p>`;

const tbl=(head,rows,cls=[])=>`<table class="t"><thead><tr>${head.map(([h,n])=>`<th scope="col"${n?' class="n"':''}>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
$('#fnd').innerHTML=foundationProgrammes.map((p,i)=>`<article class="panel rv" style="--i:${i}"><p class="lb red">PROGRAMME ${'AB'[i]}</p><h3 style="margin-top:.4rem">${p.title}</h3>
<div class="meta lb"><span>CODE: ${p.code}</span><span>${p.period}</span><span>PERIOD: ${p.periodCode}</span></div>
${tbl([['Module'],['Code'],['Mark',1],['Grade']],p.modules.map(([n,c,m,g])=>`<tr${c===featuredModule?' class="hl"':''}><td class="c2">${n}</td><td class="cd c1">${c}</td><td class="n" data-l="Mark">${m}</td><td data-l="Grade">${gb(g)}</td></tr>`).join(''))}</article>`).join('');
const feat=fndAll.find(m=>m[1]===featuredModule);
$('#fsum').innerHTML=`<div class="cnt" style="margin-top:1.2rem">${fndT.map(([k,n])=>`<div class="panel rv"><span class="lb">${k} GRADES</span><b>${pad(n)}</b></div>`).join('')}<div class="panel rv"><span class="lb">TOTAL</span><b>${pad(fndAll.length)} MODULES</b></div></div>`+
(feat?`<div class="panel cpt rv"><div><p class="lb">${feat[0]}</p><b>${feat[1]} — ${feat[2]} — ${feat[3]}</b></div></div>`:'');

const semRows=m=>m.map(([c,n,s,mk,g,cr])=>`<tr><td class="cd c1">${c}</td><td class="c2">${n}</td><td data-l="Status">${sb(s)}</td><td class="n" data-l="Mark">${val(mk)}</td><td data-l="Grade">${gb(g)}</td><td class="n" data-l="Credits">${val(cr)}</td></tr>`).join('');
$('#degov').innerHTML=`<p class="lb">UNDERGRADUATE OVERVIEW</p><dl style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1rem;margin-top:.8rem">${[['PROGRAMME',e.programme],['MAJOR',e.major],['INSTITUTION',e.institution],['STATUS','IN PROGRESS'],['CURRENT GPA',e.gpa]].map(([a,b])=>`<div><dt class="lb">${a}</dt><dd style="font:700 1.05rem var(--hf)">${b}</dd></div>`).join('')}</dl>`;
$('#sems').innerHTML=degreeSemesters.map((s,i)=>`<div class="acc rv${s.open?' open':''}" style="--i:${i}"><h3><button class="ab" id="b${i}" aria-expanded="${!!s.open}" aria-controls="p${i}"><span class="ttl">${s.label}</span><span class="lb">MODULES: ${pad(s.modules.length)}</span><span class="ic" aria-hidden="true">+</span></button></h3>
<div class="body" id="p${i}" role="region" aria-labelledby="b${i}"><div><div class="in-pad">${tbl([['Code'],['Module'],['Status'],['Mark',1],['Grade'],['Credits',1]],semRows(s.modules))}</div></div></div></div>`).join('');

/* certificate slot: shows the image when the file exists, otherwise a labelled placeholder (layout never breaks) */
const certPh=c=>`<b>CERTIFICATE IMAGE</b><code>${esc(c.certificate||'assets/certificates/<file>')}</code><small>Location: assets/certificates/ · 4:3</small>`;
const certImg=c=>c.certificate?`<img src="${esc(SB.url(c.certificate))}" alt="Certificate for ${esc(c.title)}" data-ph="${esc(certPh(c))}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'sb-ph',innerHTML:this.dataset.ph}))">`:`<div class="sb-ph">${certPh(c)}</div>`;
$('#learn').innerHTML=additionalLearning.map((c,i)=>`<article class="panel rv" style="--i:${i}"><p class="lb">${pad(i+1)} / ${c.platform.toUpperCase()}</p><h3>${c.title}</h3>
${certImg(c)}
<p class="lb">COMPLETION DATE: ${c.date?esc(c.date):D}</p>${c.link?`<a class="nb" href="${esc(c.link)}" rel="noopener" target="_blank">VIEW CERTIFICATE</a>`:`<p class="lb">CERTIFICATE LINK: ${D}</p>`}</article>`).join('');

/* ===== BEHAVIOUR ===== */
const setAcc=(el,open)=>{el.classList.toggle('open',open);el.querySelector('.ab').setAttribute('aria-expanded',open)};
$('#sems').addEventListener('click',ev=>{const b=ev.target.closest('.ab');if(b){const a=b.closest('.acc');setAcc(a,!a.classList.contains('open'))}});
$('#openall').onclick=()=>document.querySelectorAll('.acc').forEach(a=>setAcc(a,true));
$('#closeall').onclick=()=>document.querySelectorAll('.acc').forEach(a=>setAcc(a,false));
})();
