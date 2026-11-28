/* SHADOWBORN — Module 06 / Photography: certificate archive, gallery, IndexedDB uploads, lightbox, edit / delete / reorder */
(function(){
/* ===== CONFIGURATION — edit these for the published portfolio ===== */
/* Paths below are SITE-ROOT relative; SB.url() makes them work from modules/. */
const CERT_ROOT='assets/certificates/',PHOTO_ROOT='assets/photography/';
const CERT_DIR=SB.url(CERT_ROOT);
const CERT_AUTO=false; // true = assume CERT_DIR + each record's filename exists for every certificate (skips detection)
const CERT_PROBE=['pdf']; // extensions looked for automatically in assets/certificates/ (e.g. ['pdf','jpg'])
const CERT_ASSETS={ /* '35awards_751_en.pdf':'assets/certificates/35awards_751_en.pdf', */ };
/* Published photographs live in assets/photography/<category-folder>/ */
const CAT_DIR={'PORTRAITS':'portraits','EVENTS':'events','BIRTHDAYS':'birthdays','AUTOMOTIVE':'automotive','WILDLIFE & NATURE':'wildlife','CONCEPTUAL':'conceptual','OTHER':'other'};
const GALLERY_DATA=[ /* {src:'assets/photography/portraits/portrait-01.jpg',title:'Title',cat:'PORTRAITS',cap:'',date:'2025-01-31',loc:''}, */ ];
const CATS=['PORTRAITS','EVENTS','BIRTHDAYS','AUTOMOTIVE','WILDLIFE & NATURE','CONCEPTUAL','OTHER'];

/* ===== CERTIFICATE DATA (metadata only; attachments live in CERT_ASSETS / IndexedDB) ===== */
const IND=[[1,751,'Conceptual Minimalism',[[11]],'01.12.2023'],[2,761,'Children Emotional Portrait',[[20]],'04.12.2023'],[3,771,'Active Sports',[[29]],'13.01.2024'],[4,770,'Art Photography',[[17]],'31.01.2024'],[5,780,'Concert Photography',[[17]],'18.03.2024'],[6,794,'Symmetry',[[31]],'12.07.2024'],[7,797,'Cats',[[23]],'31.07.2024'],[8,721,'Wild Animals and Birds in the City',[[9,'contest'],[22,'photographer']],'20.08.2024'],[9,810,'Macroworld of Flowers',[[17]],'30.09.2024'],[10,813,'World of Shadows',[[23]],'08.10.2024'],[11,923,'Cats (Express Thematic Photo Contest)',[[25]],''],[12,811,'Wildlife: Birds',[[13,'contest'],[24,'photographer']],'15.11.2024'],[13,829,'Conceptual Minimalism',[[20]],''],[14,838,'Cultural Events',[[18]],'24.04.2025'],[15,918,'Cars',[[11]],'12.08.2025'],[16,933,'Industrial Landscape',[[29]],'21.09.2025'],[17,952,'Miniature World',[[6]],'21.11.2025'],[18,979,'Pink + Blue (Express Thematic Photo Contest)',[[23]],'10.12.2025'],[19,983,'Conceptual Shot – No Compositing',[[29]],'30.01.2026'],[20,994,'Surrealism',[[20]],'19.02.2026']];
const CERTIFICATE_DATA=[...IND.map(([no,id,title,ranks,d])=>({no,file:`35awards_${id}_en.pdf`,title,ranks,date:d,type:'ind',y:d?[+d.slice(6)]:[],ts:d?Date.UTC(+d.slice(6),+d.slice(3,5)-1,+d.slice(0,2)):null})),
{no:21,file:'35awards2023_en.pdf',title:'9th Annual International Photography Contest 35AWARDS (2023)',rec:'Certificate of Participation & TOP 150 Sri Lanka Photographers',date:'2023',type:'ann',y:[2023],ts:Date.UTC(2023,0,1)},
{no:22,file:'35awards2024_en.pdf',title:'10th Annual International Photography Contest 35AWARDS (2024)',rec:'Certificate of Participation',date:'2024 — Certificate dated 1 June 2025',type:'ann',y:[2024,2025],ts:Date.UTC(2025,5,1)},
{no:23,file:'35awards_custom_910_en.pdf',title:'11th Annual International Photography Contest 35AWARDS (2025)',rec:'Certificate of Participation & TOP 150 Sri Lanka Photographers',date:'1 June 2026',type:'ann',y:[2025,2026],ts:Date.UTC(2026,5,1)}];

/* ===== HELPERS ===== */
const $=s=>document.querySelector(s);
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a){const v=a[x];if(v==null||v===false)continue;x.startsWith('on')?e.addEventListener(x.slice(2),v):e.setAttribute(x,v===true?'':v)}e.append(...k.flat().filter(v=>v!=null&&v!==false));return e};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),4500)};
const MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf'},IMG=['jpg','jpeg','png','webp'],ALL=[...IMG,'pdf'];
const ext=n=>(n.split('.').pop()||'').toLowerCase();
const chk=(f,ok,mb)=>!ok.includes(ext(f.name))?`unsupported type (.${ext(f.name)}); use ${ok.join(', ').toUpperCase()}`:f.size>mb*1048576?`larger than ${mb} MB`:'';
const retype=f=>f.slice(0,f.size,MIME[ext(f.name)]);
const fmt=d=>/^\d{4}-\d\d-\d\d$/.test(d)?d.split('-').reverse().join('.'):d;
const pick=(ok,multi,cb)=>{const i=$('#fi');i.accept=ok.map(x=>'.'+x).join(',');i.multiple=!!multi;i.value='';i.onchange=()=>i.files.length&&cb([...i.files]);i.click()};
const drop=(el,cb)=>{['dragenter','dragover'].forEach(n=>el.addEventListener(n,e=>{if(!M.classList.contains('mg'))return;e.preventDefault();el.classList.add('over')}));['dragleave','drop'].forEach(n=>el.addEventListener(n,()=>el.classList.remove('over')));el.addEventListener('drop',e=>{if(!M.classList.contains('mg'))return;e.preventDefault();cb([...e.dataTransfer.files])})};
const ph=(t,r)=>h('div',{class:'p0'},h('svg',{viewBox:'-50 -50 100 100',fill:'none',stroke:'currentColor','stroke-width':'3'}),t);

/* ===== LOCAL FILE STORAGE (IndexedDB) ===== */
const LocalFileStorage={db:null,
open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open('sb06',1);r.onupgradeneeded=()=>{r.result.createObjectStore('cert',{keyPath:'id'});r.result.createObjectStore('photo',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
async tx(s,m,f){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})},
put(s,v){return this.tx(s,'readwrite',o=>o.put(v))},del(s,k){return this.tx(s,'readwrite',o=>o.delete(k))},all(s){return this.tx(s,'readonly',o=>o.getAll())}};
const L={cert:{},photo:[]};
async function loadLocal(){try{(await LocalFileStorage.all('cert')).forEach(r=>L.cert[r.id]={...r,url:URL.createObjectURL(r.blob),pdf:r.type==='application/pdf'});L.photo=(await LocalFileStorage.all('photo')).sort((a,b)=>a.ord-b.ord).map(r=>({...r,url:URL.createObjectURL(r.blob)}))}catch(e){toast('Local storage unavailable — uploads will not persist.')}}

/* ===== LIGHTBOX / VIEWER ===== */
const LightboxManager={i:0,items:[],
open(items,i){this.items=items;this.i=i;this.last=document.activeElement;$('#ov').hidden=false;document.body.style.overflow='hidden';this.show();$('#lx').focus()},
show(){const it=this.items[this.i],many=this.items.length>1;$('#stage').replaceChildren(it.pdf?h('iframe',{src:it.url,title:it.t}):h('img',{src:it.url,alt:it.t}));$('#lt').textContent=it.t;$('#ls').textContent=it.s||'';$('#lbp').hidden=$('#lbn').hidden=!many;const o=$('#lo');o.hidden=!it.pdf;o.href=it.url},
move(d){this.i=(this.i+d+this.items.length)%this.items.length;this.show()},
close(){$('#ov').hidden=true;document.body.style.overflow='';this.last&&this.last.focus()}};
$('#lx').onclick=()=>LightboxManager.close();$('#lbp').onclick=()=>LightboxManager.move(-1);$('#lbn').onclick=()=>LightboxManager.move(1);
document.addEventListener('keydown',e=>{if($('#ov').hidden)return;if(e.key==='Escape')LightboxManager.close();else if(e.key==='ArrowRight')LightboxManager.move(1);else if(e.key==='ArrowLeft')LightboxManager.move(-1);else if(e.key==='Tab'){const f=[...$('#ov').querySelectorAll('button:not([hidden]),a[href]:not([hidden])')],a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});

/* ===== FILTERS ===== */
const FilterManager={s:{cf:'all',gf:'ALL WORK'},chips(el,opts,key,cb){el.replaceChildren(...opts.map(([k,l])=>h('button',{'aria-pressed':String(this.s[key]===k),onclick:()=>{this.s[key]=k;this.chips(el,opts,key,cb);cb()}},l)))}};

/* ===== CERTIFICATES ===== */
const best=c=>c.ranks?Math.min(...c.ranks.map(r=>r[0])):Infinity;
const rankTxt=c=>c.ranks?c.ranks.map(([p,l])=>`TOP ${p}%`+(l?` (${l})`:'')).join(' / '):c.rec;
const media=c=>{const l=L.cert[c.file];if(l)return{url:l.url,pdf:l.pdf,src:'local'};const p=CERT_ASSETS[c.file]?SB.url(CERT_ASSETS[c.file]):(CERT_AUTO?CERT_DIR+c.file:'');return p?{url:p,pdf:/\.pdf$/i.test(p),src:'pub'}:null};
const assetName=(f,r)=>f.replace(/\.pdf$/i,'')+'.'+ext(r.name);
const cmp=s=>(a,b)=>{if(s==='best'&&best(a)!==best(b))return best(a)<best(b)?-1:1;if(a.ts===b.ts)return a.no-b.no;if(a.ts==null)return 1;if(b.ts==null)return -1;return s==='old'?a.ts-b.ts:b.ts-a.ts};
const CertificateManager={
async attach(c,f){const v=chk(f,ALL,25);if(v)return toast(`${f.name}: ${v}`);const old=L.cert[c.file],e=ext(f.name),rec={id:c.file,blob:retype(f),name:f.name,type:MIME[e]};
 if(old)URL.revokeObjectURL(old.url);L.cert[c.file]={...rec,url:URL.createObjectURL(rec.blob),pdf:e==='pdf'};
 try{await LocalFileStorage.put('cert',rec);toast('Certificate attached — stored locally in this browser only.')}catch{toast('Attached for this session only — browser storage failed.')}this.render()},
async remove(c){const l=L.cert[c.file];if(!l||!confirm('Remove the locally stored file for this certificate?'))return;URL.revokeObjectURL(l.url);delete L.cert[c.file];try{await LocalFileStorage.del('cert',c.file)}catch{}this.render()},
card(c,list){const m=media(c),ann=c.type==='ann',th=h('div',{class:'th'}),loc=m&&m.src==='local';
 if(!m)th.append(ph('CERTIFICATE IMAGE NOT ADDED'));else if(m.pdf)th.append(h('iframe',{src:m.url+'#toolbar=0&navpanes=0&view=FitH',loading:'lazy',tabindex:'-1',title:c.title}));else th.append(h('img',{src:m.url,alt:'Certificate: '+c.title,loading:'lazy',onerror:()=>th.replaceChildren(ph('CERTIFICATE IMAGE NOT ADDED'))}));
 if(m)th.append(h('span',{class:'tag'+(loc?' loc':'')},loc?'LOCAL ONLY — NOT PUBLISHED':'PUBLISHED'));
 drop(th,fs=>fs[0]&&this.attach(c,fs[0]));
 const vis=list.filter(media),ranks=c.ranks?c.ranks.map(([p,l])=>h('div',{class:'rk'},`TOP ${p}%`,l?h('small',{},' '+l.toUpperCase()):null)):[h('div',{class:'rk sm'},c.rec)];
 return h('article',{class:'card'+(ann?' ann':'')},th,h('div',{class:'bd'},
  h('span',{class:'mono'},`35AWARDS · ${ann?'ANNUAL':'NO.'} ${String(c.no).padStart(2,'0')}`),h('h4',{},c.title),...ranks,h('div',{class:'dt'},c.date||'Date not specified'),
  h('div',{class:'ac'},h('button',{disabled:!m,onclick:()=>LightboxManager.open(vis.map(x=>({...media(x),t:x.title,s:rankTxt(x)+' · '+(x.date||'Date not specified')})),vis.indexOf(c))},m?'VIEW CERTIFICATE':'VIEW CERTIFICATE'),
   h('div',{class:'mc'},h('button',{onclick:()=>pick(ALL,false,f=>this.attach(c,f[0]))},loc?'REPLACE':'ATTACH'),loc?h('button',{onclick:()=>this.remove(c)},'REMOVE'):null,loc?h('a',{class:'btn',href:L.cert[c.file].url,download:assetName(c.file,L.cert[c.file])},'SAVE FILE'):null))))},
render(){const f=FilterManager.s.cf,list=CERTIFICATE_DATA.filter(c=>f==='all'||(f==='ind'||f==='ann'?c.type===f:c.y.includes(+f))).sort(cmp($('#cs').value));
 for(const[t,id,n]of[['ind','#gA','#cA'],['ann','#gB','#cB']]){const a=list.filter(c=>c.type===t);$(id).replaceChildren(...(a.length?a.map(c=>this.card(c,a)):[h('p',{class:'mut'},'No records in this filter.')]));$(n).textContent=`(${a.length})`}}};

/* ===== GALLERY ===== */
const meta=p=>[fmt(p.date),p.loc].filter(Boolean).join(' · ');
const GalleryManager={cur:null,
items(){return[...GALLERY_DATA.map((g,i)=>({...g,id:'p'+i,url:SB.url(g.src),pub:1})),...L.photo]},
save(p){const{url,pub,...r}=p;return LocalFileStorage.put('photo',r).catch(()=>toast('Could not persist change.'))},
async add(files){const cat=$('#uc').value;let n=0;for(const f of files){const v=chk(f,IMG,25);if(v){toast(`${f.name}: ${v}`);continue}
 const r={id:(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+n),blob:retype(f),name:f.name,title:f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '),cat,cap:'',date:'',loc:'',ord:Date.now()+n++};
 L.photo.push({...r,url:URL.createObjectURL(r.blob)});await this.save(r)}
 this.render();if(n)toast(`${n} photograph(s) added locally (this browser only). Use EDIT to add details.`)},
edit(p){this.cur=p;$('#e1').value=p.title;$('#e2').value=p.cat;$('#e3').value=p.cap||'';$('#e4').value=p.date||'';$('#e5').value=p.loc||'';$('#ed').showModal()},
async remove(p){if(!confirm('Remove this photograph from local storage?'))return;URL.revokeObjectURL(p.url);L.photo=L.photo.filter(x=>x!==p);try{await LocalFileStorage.del('photo',p.id)}catch{}this.render()},
async move(p,d){const a=L.photo,i=a.indexOf(p),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];[a[i].ord,a[j].ord]=[a[j].ord,a[i].ord];await this.save(a[i]);await this.save(a[j]);this.render()},
fig(p,i,list){const lb=()=>LightboxManager.open(list.map(g=>({url:g.url,t:g.title,s:[g.cat,g.cap,meta(g)].filter(Boolean).join(' · ')})),i);
 return h('figure',{class:'fg'},h('button',{class:'ph',onclick:lb,'aria-label':'Open '+p.title},
  h('img',{src:p.url,alt:p.title+(p.cap?'. '+p.cap:''),loading:'lazy',onerror:e=>e.target.replaceWith(h('div',{class:'pl',style:'--r:4/3'},'PHOTOGRAPH NOT ADDED'))}),
  h('span',{class:'cp'},h('i',{},p.cat),h('b',{},p.title),meta(p)?h('em',{},meta(p)):null)),
  p.pub?null:h('div',{class:'mc'},h('span',{class:'tag loc',style:'position:static;display:block;width:100%'},'LOCAL ONLY'),h('button',{onclick:()=>this.edit(p)},'EDIT'),h('button',{'aria-label':'Move earlier',onclick:()=>this.move(p,-1)},'◀'),h('button',{'aria-label':'Move later',onclick:()=>this.move(p,1)},'▶'),h('a',{class:'btn',href:p.url,download:p.name},'SAVE FILE'),h('button',{onclick:()=>this.remove(p)},'REMOVE')))},
render(){const f=FilterManager.s.gf,all=this.items(),list=f==='ALL WORK'?all:all.filter(p=>p.cat===f);
 $('#mas').replaceChildren(...(list.length?list.map((p,i)=>this.fig(p,i,list)):['4/5','3/2','1/1'].map(r=>h('div',{class:'pl',style:'--r:'+r},'PHOTOGRAPH NOT ADDED'))))}};

/* ===== MANAGE MODE (toggles upload / edit / reorder tools; scoped to the module wrapper) ===== */
const M=document.getElementById('content');
$('#mg').onclick=()=>{const o=M.classList.toggle('mg');$('#mg').setAttribute('aria-pressed',o)};

/* ===== PUBLISHED CERTIFICATE DETECTION: any assets/certificates/<name>.pdf that exists is used automatically ===== */
async function probeCerts(){
 if(CERT_AUTO||location.protocol==='file:')return;
 await Promise.all(CERTIFICATE_DATA.map(async c=>{
  if(CERT_ASSETS[c.file])return;const base=c.file.replace(/\.pdf$/i,'');
  for(const e of CERT_PROBE){const p=CERT_ROOT+base+'.'+e;
   try{const r=await fetch(SB.url(p),{method:'HEAD'});if(r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')){CERT_ASSETS[c.file]=p;break}}catch{}}
 }));
}

/* ===== WIRING ===== */
$('#cs').onchange=()=>CertificateManager.render();
const dz=$('#dz');drop(dz,fs=>GalleryManager.add(fs));$('#up').onclick=()=>pick(IMG,true,fs=>GalleryManager.add(fs));
[$('#uc'),$('#e2')].forEach(s=>CATS.forEach(c=>s.append(h('option',{value:c},c))));
$('#ed').onclose=async()=>{const g=GalleryManager,p=g.cur,e=n=>$('#e'+n).value;if($('#ed').returnValue!=='save'||!p)return;Object.assign(p,{title:e(1).trim()||p.title,cat:e(2),cap:e(3).trim(),date:e(4),loc:e(5).trim()});await g.save(p);g.render()};
$('#gen').onclick=()=>{const c=Object.entries(L.cert).map(([f,r])=>`  '${f}':'${CERT_ROOT}${assetName(f,r)}',`).join('\n'),g=L.photo.map(p=>'  '+JSON.stringify({src:PHOTO_ROOT+(CAT_DIR[p.cat]||'other')+'/'+p.name,title:p.title,cat:p.cat,cap:p.cap,date:p.date,loc:p.loc})+',').join('\n');
 $('#cfg').value=`const CERT_ASSETS={\n${c}\n};\n\nconst GALLERY_DATA=[\n${g}\n];`;if(!c&&!g)toast('No local files to export yet.')};
(async()=>{await loadLocal();await probeCerts();
 const ind=CERTIFICATE_DATA.filter(c=>c.type==='ind'),bp=Math.min(...ind.map(best));
 $('#stats').replaceChildren(...[[CERTIFICATE_DATA.length,'CERTIFICATE RECORDS'],[ind.length,'INDIVIDUAL CONTEST AWARDS'],[CERTIFICATE_DATA.length-ind.length,'ANNUAL PARTICIPATION CERTIFICATES'],['TOP '+bp+'%','BEST INDIVIDUAL CONTEST RANKING']].map(([n,l])=>h('div',{},h('b',{},String(n)),l)));
 FilterManager.chips($('#cc'),[['all','All'],['2023','2023'],['2024','2024'],['2025','2025'],['2026','2026'],['ind','Individual Awards'],['ann','Annual Certificates']],'cf',()=>CertificateManager.render());
 FilterManager.chips($('#gc'),[['ALL WORK','ALL WORK'],...CATS.map(c=>[c,c])],'gf',()=>GalleryManager.render());
 CertificateManager.render();GalleryManager.render();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}})();
})();
