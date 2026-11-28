/* SHADOWBORN — Module 05 / Engineering Lab: GitHub REST API discovery, cache, search / filter / sort, language analytics */
(function(){
"use strict";
const GITHUB_CONFIG={username:SB.EXTERNAL.githubUser,profileUrl:SB.EXTERNAL.github,apiBase:"https://api.github.com",perPage:100,excludeForks:true,excludeArchived:true,
 cacheDuration:5*60*1000,           // cached data younger than this is painted instantly; a live fetch ALWAYS runs on open
 staleLimit:24*60*60*1000,          // oldest cache accepted as an "outdated" fallback when a refresh fails
 featuredTopic:"shadowborn-featured",featuredFallback:3,pageSize:9,maxPages:10,cacheKey:"sb05:github"};
const C=GITHUB_CONFIG,MOCK=new URLSearchParams(location.search).get("mock")==="1";
const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const safe=(u,hosts)=>{try{const x=new URL(u);return x.protocol==="https:"&&hosts.some(h=>x.hostname===h||x.hostname.endsWith("."+h))?x.href:null}catch{return null}};
const DF=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}),DT=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short"}),TF=new Intl.DateTimeFormat("en-GB",{timeStyle:"short"});
const fmt=d=>d?DF.format(new Date(d)):"—",T=d=>d?+new Date(d):0;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const CATS={software:"SOFTWARE ENGINEERING",ai:"AI / ML",web:"WEB DEVELOPMENT",game:"GAME DEVELOPMENT",app:"APPLICATIONS",tools:"TOOLS / EXPERIMENTS",other:"OTHER"};

/* Development-only fixtures, used ONLY with ?mock=1 and always flagged on screen. */
const MOCK_DATA={profile:{avatar_url:"",public_repos:4,followers:0,following:0},repos:[
 {id:1,name:"mock-ai-agent",description:"MOCK ENTRY, not from GitHub.",language:"Python",topics:["llm","shadowborn-featured"],stargazers_count:5,forks_count:1,created_at:"2026-01-01T00:00:00Z",updated_at:"2026-11-01T00:00:00Z",html_url:C.profileUrl},
 {id:2,name:"mock-web-portfolio",description:"MOCK ENTRY, not from GitHub.",language:"JavaScript",topics:["frontend"],stargazers_count:2,forks_count:0,created_at:"2026-02-01T00:00:00Z",updated_at:"2026-10-01T00:00:00Z",html_url:C.profileUrl},
 {id:3,name:"mock-unity-game",description:"MOCK ENTRY, not from GitHub.",language:"C#",topics:["unity"],stargazers_count:0,forks_count:0,created_at:"2026-03-01T00:00:00Z",updated_at:"2026-09-01T00:00:00Z",html_url:C.profileUrl},
 {id:4,name:"mock-unclassified",description:null,language:null,topics:[],stargazers_count:0,forks_count:0,created_at:"2026-04-01T00:00:00Z",updated_at:"2026-08-01T00:00:00Z",html_url:C.profileUrl}]};

/* Starter projects: shown at once and used as fallback if the API fails. Live GitHub data replaces them (matched by owner/repo). */
const SEEDS=[
 {name:"File Converter to TXT",url:"https://github.com/SinethWeerasingha/file-converter-to-txt",desc:"A browser-based tool that combines folders or selected files into a single plain-text file, supporting PDF and DOCX text extraction.",cat:"tools",art:"convert"},
 {name:"Grid-Fall",url:"https://github.com/SinethWeerasingha/Grid-Fall",desc:"A grid-based tower defense game where tower placement changes enemy routes, featuring flow-field pathfinding and upgradeable towers.",cat:"game",art:"grid"},
 {name:"Last Signal",url:"https://github.com/SinethWeerasingha/Last-Signal",desc:"A top-down arena survival shooter where players fight through 20 waves of rogue machines, collect upgrades, and reach extraction.",cat:"game",art:"signal"},
 {name:"Iron Front",url:"https://github.com/SinethWeerasingha/Iron-front",desc:"A WWII vehicle combat game featuring tanks, fighter aircraft, supply trucks, and a 12-mission campaign.",cat:"game",art:"front"}];
SEEDS.forEach(x=>x.key=new URL(x.url).pathname.slice(1).toLowerCase());
/* Static, trusted artwork (no GitHub data inside). */
const ART={
 convert:`<svg viewBox="0 0 300 96" preserveAspectRatio="xMidYMid slice"><g class="o"><rect x="34" y="22" width="34" height="44"/><rect class="b" x="52" y="30" width="34" height="44"/><path d="M60 44h18M60 52h18M60 60h12"/></g><path class="r" d="M112 48h72m-10-8 10 8-10 8"/><g class="o"><rect x="214" y="20" width="44" height="52"/><path d="M222 34h28M222 44h28M222 54h28M222 64h16"/></g><text x="34" y="88">PDF / DOCX</text><text x="214" y="88">TXT</text></svg>`,
 grid:`<svg viewBox="0 0 300 96" preserveAspectRatio="xMidYMid slice"><path class="g" d="M20 0V96M40 0V96M60 0V96M80 0V96M100 0V96M120 0V96M140 0V96M160 0V96M180 0V96M200 0V96M220 0V96M240 0V96M260 0V96M280 0V96M0 12H300M0 32H300M0 52H300M0 72H300M0 92H300"/><path class="r" d="M0 42H110V62H190V22H300"/><circle class="o" cx="150" cy="42" r="26"/><g class="fo"><rect x="62" y="54" width="16" height="16"/><rect x="142" y="34" width="16" height="16"/><rect x="202" y="54" width="16" height="16"/></g></svg>`,
 signal:`<svg viewBox="0 0 300 96" preserveAspectRatio="xMidYMid slice"><g class="o"><circle cx="150" cy="48" r="14"/><circle cx="150" cy="48" r="28"/><circle cx="150" cy="48" r="42"/><path d="M60 48H240M150 6V90"/></g><path class="r" d="M150 48L204 22"/><g class="fr"><circle cx="196" cy="30" r="3"/><circle cx="108" cy="64" r="3"/><circle cx="176" cy="74" r="3"/></g><text x="12" y="14">SIGNAL</text></svg>`,
 front:`<svg viewBox="0 0 300 96" preserveAspectRatio="xMidYMid slice"><path class="g" d="M0 78H300M40 0V96M120 0V96M200 0V96M280 0V96"/><g class="fo"><rect x="96" y="58" width="108" height="16" rx="8"/><path d="M106 58l10-12h68l10 12z"/><rect x="132" y="36" width="40" height="12"/><rect x="170" y="39" width="56" height="4"/></g><path class="r" d="M240 22l16 16m0-16l-16 16"/></svg>`};
/* Extractive README summary (first prose paragraph, max 35 words). Nothing is invented. */
const summarize=t=>{const p=t.replace(/<!--[\s\S]*?-->/g,"").split(/\n\s*\n/).map(x=>x.trim()).find(x=>x&&!/^(#|!\[|\[!\[|<|```|\||[-*+>]\s|[-*>=]{3,})/.test(x)&&x.replace(/[^A-Za-z]/g,"").length>25);
 if(!p)return null;const w=p.replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/[`*_>#]/g,"").replace(/\s+/g," ").trim().split(" ");
 return w.slice(0,35).join(" ")+(w.length>35?"…":"")};

const GitHubService={
 async get(path){
  let r;try{r=await fetch(C.apiBase+path,{headers:{Accept:"application/vnd.github+json"}})}catch{throw{type:"network"}}
  if((r.status===403||r.status===429)&&(r.status===429||r.headers.get("x-ratelimit-remaining")==="0"||r.headers.get("retry-after"))){const t=+r.headers.get("x-ratelimit-reset");throw{type:"rate",reset:t?t*1000:null}}
  if(r.status===404)throw{type:"http",status:404,msg:"GitHub user not found."};
  if(!r.ok)throw{type:"http",status:r.status};
  return r.json()},
 profile(){return this.get(`/users/${C.username}`)},
 async readme(r){ /* raw.githubusercontent.com is not counted against the API rate limit */
  if(!/^[\w.-]+\/[\w.-]+$/.test(r.full_name||"")||!/^[\w./-]+$/.test(r.default_branch||""))return null;
  try{const x=await fetch(`https://raw.githubusercontent.com/${r.full_name}/${r.default_branch}/README.md`);return x.ok?summarize(await x.text()):null}catch{return null}},
 async repos(){const m=new Map();
  for(let p=1;p<=C.maxPages;p++){const b=await this.get(`/users/${C.username}/repos?per_page=${C.perPage}&sort=updated&page=${p}`);b.forEach(r=>m.set(r.id,r));if(b.length<C.perPage)break}
  return[...m.values()]}};

const ProjectClassifier={
 rules:[["ai",/\b(ai|ml|machine learning|deep learning|llm|llms|neural network|neural networks|ollama|nlp|pytorch|tensorflow|openai|chatbot|rag)\b/],
  ["game",/\b(unity|game|games|gamedev|godot|unreal)\b/],
  ["web",/\b(html|css|javascript|typescript|frontend|front end|backend|back end|web|website|react|vue|angular|nodejs|fastapi|flask|django)\b/],
  ["app",/\b(android|ios|mobile|flutter|application|applications)\b/],
  ["tools",/\b(tool|tools|script|scripts|utility|automation|cli|experiment|experiments|playground)\b/],
  ["software",/\b(software engineering|distributed|algorithm|algorithms|compiler)\b/]],
 langs:{web:["HTML","CSS","JavaScript","TypeScript","Vue","SCSS"],software:["Python","C++","C","Java","C#","Go","Rust"]},
 classify(r){const t=[...(r.topics||[]),r.name,r.description||""].join(" ").toLowerCase().replace(/[^a-z0-9]+/g," ");
  for(const[k,re]of this.rules)if(re.test(t))return k;
  for(const k in this.langs)if(this.langs[k].includes(r.language))return k;
  return"other"}};

const RepositoryManager={
 profile:null,raw:null,list:[],fallback:true,sums:{},fb:null,syncedAt:null,status:"sync",stale:false,error:null,busy:false,
 key:r=>(r.full_name||`${C.username}/${r.name}`).toLowerCase(),
 norm(r,s){
  if(!r)return{title:s.name,name:s.name,key:s.key,html_url:s.url,description:s.desc,topics:[],language:null,stargazers_count:null,forks_count:null,updated_at:null,created_at:null,cat:s.cat,art:s.art,seed:true};
  const key=this.key(r);
  return{...r,key,title:s?s.name:r.name,description:r.description||(s&&s.desc)||this.sums[key]||null,topics:r.topics||[],cat:s?s.cat:ProjectClassifier.classify(r),art:s&&s.art}},
 build(){const u=C.username.toLowerCase(),sd=r=>SEEDS.find(x=>x.key===this.key(r));
  this.fallback=!this.raw;
  this.list=this.raw?this.raw.filter(r=>!r.private&&r.name.toLowerCase()!==u&&(sd(r)||!(C.excludeForks&&r.fork)&&!(C.excludeArchived&&r.archived))).map(r=>this.norm(r,sd(r))):SEEDS.map(x=>this.norm(null,x))},
 async enrich(){
  if(MOCK)return;const need=this.list.filter(r=>!r.description&&!(r.key in this.sums)).slice(0,6);if(!need.length)return;
  await Promise.all(need.map(async r=>{this.sums[r.key]=await GitHubService.readme(r)}));
  this.build();ProjectRenderer.feat();ProjectRenderer.all()},
 setStatus(s){this.status=s;ProjectRenderer.status()},
 init(){const c=MOCK?null:store.get(C.cacheKey);
  if(c&&c.raw){const a=Date.now()-c.t;if(a<C.staleLimit){if(a<C.cacheDuration){this.profile=c.profile;this.raw=c.raw;this.syncedAt=c.t;this.build()}else this.fb=c}}
  this.build();ProjectRenderer.render();this.sync()},
 async sync(){
  if(this.busy)return;this.busy=true;this.setStatus("sync");
  try{
   const[profile,repos]=MOCK?[MOCK_DATA.profile,MOCK_DATA.repos]:await Promise.all([GitHubService.profile(),GitHubService.repos()]);
   Object.assign(this,{profile,raw:repos,syncedAt:Date.now(),stale:false,error:null});this.build();
   if(!MOCK)store.set(C.cacheKey,{t:this.syncedAt,profile,raw:repos});
   this.setStatus(MOCK?"mock":"ok");this.enrich().catch(()=>{});
  }catch(e){
   this.error=e;
   if(!this.raw&&this.fb){Object.assign(this,{profile:this.fb.profile,raw:this.fb.raw,syncedAt:this.fb.t});this.build()}
   this.stale=!!this.raw;this.setStatus(!navigator.onLine?"off":e.type==="rate"?"rate":"err");
  }finally{this.busy=false;ProjectRenderer.render()}},
 message(){const e=this.error;
  if(!e)return this.raw&&!MOCK?`${this.list.length} of ${this.raw.length} public repositories are eligible. Forks, archived repositories and the profile README are excluded.`:"";
  const why=!navigator.onLine?"You appear to be offline.":e.type==="rate"?"GitHub's unauthenticated rate limit was reached"+(e.reset?`; it resets around ${TF.format(e.reset)}.`:"."):e.msg||("GitHub could not be reached"+(e.status?` (HTTP ${e.status})`:"")+".");
  return this.raw?`${why} Refresh failed. Showing data from ${DT.format(this.syncedAt)}, which may be outdated.`:`${why} Showing the built-in starter projects; stars, languages, dates and newly published repositories need live GitHub data.`}};
const RM=RepositoryManager;

const FilterManager={q:"",cat:"all",sort:"updated",limit:C.pageSize,
 apply(L){const q=this.q.trim().toLowerCase();
  const s={updated:(a,b)=>T(b.updated_at)-T(a.updated_at),created:(a,b)=>T(b.created_at)-T(a.created_at),stars:(a,b)=>(b.stargazers_count||0)-(a.stargazers_count||0),forks:(a,b)=>(b.forks_count||0)-(a.forks_count||0),alpha:(a,b)=>a.title.localeCompare(b.title)}[this.sort];
  return L.filter(r=>(this.cat==="all"||r.cat===this.cat)&&(!q||[r.title,r.name,r.description,r.language,...r.topics].join(" ").toLowerCase().includes(q))).sort(s)}};
const FM=FilterManager;

const LanguageAnalytics={render(){
 const box=$("#langs");box.replaceChildren();const n={};
 if(RM.fallback){box.append(ProjectRenderer.note("Language data unavailable","Languages are calculated from live GitHub data, which has not loaded."));return}
 RM.list.forEach(r=>{const k=r.language||"Unspecified";n[k]=(n[k]||0)+1});
 const rows=Object.entries(n).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 if(!rows.length){box.append(ProjectRenderer.placeholder());return}
 rows.forEach(([k,c])=>{const p=c/RM.list.length*100,r=el("div","lr"),b=el("div","bar"),f=el("i");f.style.width=p+"%";b.append(f);
  r.append(el("span",null,k),b,el("span",null,`${c} repo${c>1?"s":""} (${p.toFixed(1)}%)`));box.append(r)})}};

const ProjectRenderer={
 placeholder(){return this.note("No eligible repositories yet","New public, non-fork repositories appear here automatically after you publish them on GitHub.")},
 note(t,s,b){const d=el("div","note");d.append(el("strong",null,t),el("span",null,s));if(b){const x=el("button","btn",b[0]);x.onclick=b[1];d.append(x)}return d},
 art(r,big){const d=el("div","art"+(big?" big":""));d.setAttribute("aria-hidden","true");
  if(ART[r.art])d.innerHTML=ART[r.art];else{d.classList.add("st");d.dataset.cat=r.cat}return d},
 card(r,big,tag){ /* the whole card is ONE link; it contains no other interactive element */
  const u=safe(r.html_url,["github.com"]),a=el(u?"a":"div","card"+(big?" big":""));
  if(u){a.href=u;a.target="_blank";a.rel="noopener noreferrer"}
  const top=el("div","row");top.append(el("span","cat",CATS[r.cat]),el("span","st","PUBLIC"+(tag?" / "+tag:"")));
  const h=el("h3");h.append(el("span",null,r.title));if(u){const x=el("span","ext","↗");x.setAttribute("aria-hidden","true");h.append(x)}
  const d=el("p","desc"+(r.description?"":" none"),r.description||"Explore the source code and development details on GitHub.");
  const m=el("div","meta");
  if(r.language||!r.seed)m.append(el("span","dot",r.language||"Unspecified"));
  if(r.stargazers_count!=null)m.append(el("span",null,r.stargazers_count+" stars"),el("span",null,r.forks_count+" forks"));
  if(r.updated_at)m.append(el("span",null,"Updated "+fmt(r.updated_at)));
  if(r.seed)m.append(el("span",null,"Live stats unavailable"));
  a.append(this.art(r,big),top,h,d);
  if(r.topics.length){const tg=el("div","tags");r.topics.slice(0,5).forEach(t=>tg.append(el("span",null,t)));if(r.topics.length>5)tg.append(el("span",null,"+"+(r.topics.length-5)));a.append(tg)}
  a.append(m);
  if(u)a.append(el("span","sr","Opens "+r.title+" on GitHub in a new tab"));
  return a},
 status(){
  const S={sync:"SYNCHRONIZING",ok:"CONNECTED",off:"OFFLINE",rate:"RATE LIMITED",err:"CONNECTION ERROR",mock:"MOCK DATA"};
  $("#pill").dataset.s=RM.status;$("#pl").textContent=S[RM.status];
  const b=$("#rf");b.disabled=RM.busy;b.textContent=RM.busy?"SYNCHRONIZING…":"REFRESH REPOSITORIES";
  $("#msg").textContent=RM.message();
  $("#s-sync").textContent=RM.syncedAt?DT.format(RM.syncedAt)+(RM.stale?" (outdated)":""):"Not yet"},
 profile(){const p=RM.profile||{},av=safe(p.avatar_url,["githubusercontent.com"]),i=$("#av");
  if(av){i.src=av;i.alt="GitHub avatar of "+C.username;i.hidden=false}else i.hidden=true;
  $("#s-pub").textContent=p.public_repos??"—";$("#s-fo").textContent=p.followers??"—";$("#s-fg").textContent=p.following??"—";
  $("#s-el").textContent=RM.raw?RM.list.length:"—"},
 feat(){
  const g=$("#fgrid"),L=RM.list,k=C.featuredTopic,fb=RM.fallback;g.replaceChildren();
  if(!L.length){g.append(this.placeholder());$("#fnote").textContent="";return}
  const m=L.filter(r=>r.topics.includes(k)),manual=m.length>0;
  const items=(manual?m:L).slice().sort((a,b)=>T(b.updated_at)-T(a.updated_at)).slice(0,manual||fb?Infinity:C.featuredFallback);
  $("#fnote").textContent=fb?(RM.busy?"Loading live data from GitHub. The starter projects are shown meanwhile.":"GitHub data could not be loaded, so the four starter projects are shown. They switch to live data as soon as a refresh succeeds."):manual?`Repositories marked with the "${k}" topic on GitHub.`:`No repository has the "${k}" topic yet, so the most recently updated repositories are shown. This is an automatic selection, not GitHub pinned repositories.`;
  items.forEach(r=>g.append(this.card(r,true,fb?"STARTER":manual?"TOPIC-MARKED":"AUTO-SELECTED")))},
 chips(){
  const c=$("#chips"),n={};c.replaceChildren();RM.list.forEach(r=>n[r.cat]=(n[r.cat]||0)+1);
  if(FM.cat!=="all"&&!n[FM.cat])FM.cat="all";
  if(!RM.list.length)return;
  [["all","ALL",RM.list.length],...Object.keys(CATS).filter(k=>n[k]).map(k=>[k,CATS[k],n[k]])].forEach(([k,l,x])=>{
   const b=el("button","chip",`${l} (${x})`);b.setAttribute("aria-pressed",String(FM.cat===k));b.onclick=()=>{FM.cat=k;FM.limit=C.pageSize;this.chips();this.all()};c.append(b)})},
 all(){
  const g=$("#grid"),L=FM.apply(RM.list);g.replaceChildren();
  if(!RM.list.length){g.append(this.placeholder());$("#count").textContent="";$("#more").hidden=true;return}
  L.slice(0,FM.limit).forEach(r=>g.append(this.card(r)));
  $("#count").textContent=`Showing ${Math.min(FM.limit,L.length)} of ${L.length} matching (${RM.list.length} eligible)`;
  $("#more").hidden=L.length<=FM.limit;
  if(!L.length)g.append(this.note("No projects match","Try a different search term or category.",["CLEAR FILTERS",()=>{FM.q="";FM.cat="all";$("#q").value="";this.chips();this.all()}]))},
 render(){this.status();this.profile();this.feat();this.chips();this.all();LanguageAnalytics.render()}};

/* Boot */
$("#mock").hidden=!MOCK;
$("#who").href=safe(C.profileUrl,["github.com"])||"#";$("#un").textContent=C.username;
$("#rf").onclick=()=>RM.sync();
$("#q").oninput=e=>{FM.q=e.target.value;FM.limit=C.pageSize;ProjectRenderer.all()};
$("#so").onchange=e=>{FM.sort=e.target.value;ProjectRenderer.all()};
$("#more").onclick=()=>{FM.limit+=C.pageSize;ProjectRenderer.all()};
addEventListener("online",()=>{RM.sync()});
addEventListener("offline",()=>{RM.error={type:"network"};RM.setStatus("off");ProjectRenderer.status()});
RM.init();
})();
