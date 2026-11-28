/* SHADOWBORN — Module 07 / Game Studio: game library, embedded player (reload, fullscreen, new tab, failure handling) */
(function(){
"use strict";
/* ---------- Central configuration: add new games here only ---------- */
const GAMES=[
 {id:"grid-fall",title:"GRID-FALL",category:"STRATEGY / TOWER DEFENSE",description:"An interactive strategy game focused on tactical decisions, positioning, and defending against incoming threats.",playUrl:"https://sinethweerasingha.github.io/Grid-Fall/",repositoryUrl:"https://github.com/SinethWeerasingha/Grid-Fall",featured:true,initial:true,art:"grid",playLabel:"PLAY GRID-FALL"},
 {id:"last-signal",title:"LAST SIGNAL",category:"ACTION / SURVIVAL",description:"An interactive survival experience where atmosphere, gameplay, and player decisions come together.",playUrl:"https://sinethweerasingha.github.io/Last-Signal/",repositoryUrl:"https://github.com/SinethWeerasingha/Last-Signal",featured:true,art:"signal",playLabel:"PLAY LAST SIGNAL"},
 {id:"iron-front",title:"IRON FRONT",category:"WWII / MILITARY GAME",description:"A military-themed game project exploring battlefield gameplay and combat-oriented experiences.",playUrl:"https://sinethweerasingha.github.io/Iron-front/",repositoryUrl:"https://github.com/SinethWeerasingha/Iron-front",featured:true,art:"front",playLabel:"PLAY IRON FRONT"}
];
const DEBUG_MODE=false; /* set to true to log player state to the console */
const LOAD_TIMEOUT=15000;
const log=(...a)=>{if(DEBUG_MODE)console.log("[GAME STUDIO]",...a)};
const $=s=>document.querySelector(s);
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(props)){if(k==="class")e.className=v;else if(k==="text")e.textContent=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v)}kids.forEach(c=>e.append(c));return e};
const NS="http://www.w3.org/2000/svg";
const sv=(tag,a,p)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);p&&p.append(e);return e};

/* ---------- GameManager: state ---------- */
class GameManager{
 constructor(games){this.games=games;this.activeId=(games.find(g=>g.initial)||games[0]).id;this.subs=[]}
 get active(){return this.games.find(g=>g.id===this.activeId)}
 onChange(fn){this.subs.push(fn)}
 select(id,force){if(!this.games.some(g=>g.id===id))return;if(id===this.activeId&&!force)return;this.activeId=id;this.subs.forEach(f=>f(this.active))}
}

/* ---------- GameRenderer: DOM from config ---------- */
class GameRenderer{
 constructor(mgr){this.m=mgr}
 art(type){
  const s=sv("svg",{viewBox:"0 0 320 180","aria-hidden":"true",preserveAspectRatio:"xMidYMid slice"});
  const line=(x1,y1,x2,y2,o=.25,extra={})=>sv("line",{x1,y1,x2,y2,stroke:"currentColor","stroke-opacity":o,...extra},s);
  if(type==="grid"){
   for(let i=0;i<=8;i++)line(i*40,0,i*40,180);for(let j=0;j<=4;j++)line(0,j*45,320,j*45);
   [[40,45],[160,90],[200,0],[80,135]].forEach(([x,y])=>sv("rect",{x:x+1,y:y+1,width:38,height:43,fill:"var(--olive)","fill-opacity":.35},s));
   sv("polyline",{points:"0,112 100,112 100,67 220,67 220,157 320,157",fill:"none",stroke:"var(--red)","stroke-width":3,"stroke-dasharray":"8 6"},s);
   [[60,67],[160,22],[260,112]].forEach(([x,y])=>sv("circle",{cx:x,cy:y,r:9,fill:"var(--red)"},s));
  }else if(type==="signal"){
   sv("circle",{cx:230,cy:110,r:90,fill:"var(--red)","fill-opacity":.08},s);
   [18,42,68,98].forEach((r,i)=>sv("circle",{cx:230,cy:110,r,fill:"none",stroke:"var(--red)","stroke-opacity":.8-i*.17,"stroke-width":1.5},s));
   sv("circle",{cx:230,cy:110,r:5,fill:"var(--red)"},s);
   sv("polyline",{points:"0,140 40,140 52,100 66,160 80,125 96,140 140,140 150,128 160,140 320,140",fill:"none",stroke:"currentColor","stroke-opacity":.7,"stroke-width":1.5},s);
   for(let i=0;i<14;i++)line(16+i*8,20,16+i*8,20+((i*7)%5+1)*6,.45,{"stroke-width":3});
  }else{
   for(let i=0;i<=8;i++)line(i*40,0,i*40,180,.12);for(let j=0;j<=4;j++)line(0,j*45,320,j*45,.12);
   ["M0 130 C60 90 100 140 160 100 S260 60 320 90","M0 160 C70 120 110 165 170 130 S270 100 320 125","M20 50 C70 20 120 60 170 35 S270 20 300 40"].forEach(d=>sv("path",{d,fill:"none",stroke:"var(--olive)","stroke-width":1.6},s));
   sv("polyline",{points:"30,170 90,110 150,125 210,60 290,70",fill:"none",stroke:"var(--red)","stroke-width":2.5,"stroke-dasharray":"10 6"},s);
   [[90,110],[150,125],[210,60]].forEach(([x,y])=>sv("path",{d:`M${x-8} ${y+7} L${x} ${y-9} L${x+8} ${y+7} Z`,fill:"var(--olive)"},s));
   sv("rect",{x:278,y:58,width:12,height:12,fill:"var(--red)"},s);
  }
  return s;
 }
 cards(){
  const box=$("#cards");box.replaceChildren();
  this.m.games.forEach(g=>{
   box.append(h("article",{class:"card","data-id":g.id},
    h("div",{class:"art"},this.art(g.art)),
    h("div",{class:"cb"},
     h("div",{class:"mono",text:g.category}),h("h3",{text:g.title}),h("p",{text:g.description}),
     h("span",{class:"mono live",text:"LIVE GAME"}),
     h("div",{class:"row"},
      h("button",{class:"btn primary",type:"button","data-play":g.id,text:g.playLabel||("PLAY "+g.title)}),
      h("a",{class:"src",href:g.repositoryUrl,target:"_blank",rel:"noopener noreferrer","aria-label":"GitHub source for "+g.title,text:"GITHUB SOURCE"})))));
  });
 }
 picker(){
  const l=$("#pickerList");l.replaceChildren();
  this.m.games.forEach(g=>l.append(h("button",{type:"button","data-pick":g.id},h("b",{text:g.title}),h("div",{class:"mono",text:g.category}))));
 }
 update(g){
  document.querySelectorAll(".card").forEach(c=>c.setAttribute("aria-current",String(c.dataset.id===g.id)));
  document.querySelectorAll("[data-pick]").forEach(b=>b.setAttribute("aria-current",String(b.dataset.pick===g.id)));
  $("#iCat").textContent=g.category;$("#iTitle").textContent=g.title;$("#iDesc").textContent=g.description;
  $("#iSrc").href=g.repositoryUrl;
  const p=$("#iPlay");p.href=g.playUrl;p.textContent=g.playUrl;
  const r=$("#iRepo");r.href=g.repositoryUrl;r.textContent=g.repositoryUrl;
 }
}

/* ---------- PlayerController: iframe lifecycle ----------
   States: IDLE, LOADING, LOADED, READY, TIMEOUT, EMBED_UNAVAILABLE, ERROR.
   Cross-origin pages are never inspected. LOADED only means the iframe fired "load" (not proof the game rendered).
   READY is set only if the game itself posts {type:"gamestudio:ready"} to this page.
   Each navigation uses a brand-new iframe, so events from earlier games or reloads can never reach the current one. */
const STATE_UI={IDLE:["idle","IDLE"],LOADING:["loading","LOADING"],LOADED:["loaded","PAGE LOADED"],READY:["ready","READY TO PLAY"],TIMEOUT:["tab","LAUNCH IN NEW TAB"],EMBED_UNAVAILABLE:["tab","LAUNCH IN NEW TAB"],ERROR:["error","CONNECTION ERROR"]};
class PlayerController{
 constructor(mgr){this.m=mgr;this.f=null;this.t=null;this.ac=null;this.token=0;this.state="IDLE";this.probeOk=null;this.focused=false;this.set("IDLE");
  window.addEventListener("message",e=>this.onMessage(e));
  window.addEventListener("blur",()=>{this.focused=document.activeElement===this.f});
  window.addEventListener("focus",()=>{this.focused=false});}
 get active(){return this.focused||(!!this.f&&document.activeElement===this.f)}
 set(s){this.state=s;const[k,t]=STATE_UI[s],e=$("#status");e.dataset.s=k;e.textContent=t;log("State:",s)}
 load(g){
  const tk=++this.token;clearTimeout(this.t);this.ac&&this.ac.abort();this.probeOk=null;
  $("#notice").hidden=true;$("#lTitle").textContent="LOADING "+g.title+"…";$("#lMsg").textContent="Connecting to the hosted game.";$("#loading").hidden=false;
  document.querySelectorAll('[data-act="tab"]').forEach(a=>{a.href=g.playUrl});
  this.set("LOADING");log("Selected:",g.title);log("Loading:",g.playUrl);
  const f=document.createElement("iframe");
  f.id="game";f.title=g.title+" — playable game";f.setAttribute("allow","fullscreen; autoplay; gamepad");f.setAttribute("allowfullscreen","");f.tabIndex=0;f.setAttribute("referrerpolicy","no-referrer-when-downgrade");
  f.addEventListener("load",()=>{if(tk!==this.token){log("Ignored stale iframe load event");return}log("Iframe load event received");this.onLoad()});
  this.f?this.f.replaceWith(f):$("#stage").prepend(f);
  this.f=f;f.src=g.playUrl;log("Iframe navigation started");
  this.probe(g,tk);
  this.t=setTimeout(()=>this.onTimeout(g,tk),LOAD_TIMEOUT);
 }
 /* Opaque reachability check only: it can tell "host answered" from "network failed", never whether embedding is allowed. */
 async probe(g,tk){
  const ac=this.ac=new AbortController(),to=setTimeout(()=>ac.abort(),10000);
  try{await fetch(g.playUrl,{mode:"no-cors",cache:"no-store",signal:ac.signal});if(tk!==this.token)return;this.probeOk=true;log("Host responded (opaque; headers are not readable)")}
  catch(e){if(tk!==this.token||e.name==="AbortError")return;this.probeOk=false;log("Host unreachable:",e.message);
   if(this.state==="LOADING")this.fail("ERROR","Could not reach the hosted game","The connection to "+new URL(g.playUrl).host+" failed. Check your network, then try again or open the game in a new tab.")}
  finally{clearTimeout(to)}
 }
 onLoad(){clearTimeout(this.t);$("#loading").hidden=true;$("#notice").hidden=true;if(this.state!=="READY")this.set("LOADED")}
 onTimeout(g,tk){
  if(tk!==this.token||this.state!=="LOADING")return;log("Loading timeout reached");
  if(this.probeOk)this.fail("EMBED_UNAVAILABLE","The host responded, but the game has not finished loading here.","Your browser may be unable to display this game inside the portfolio. If it is still loading you can keep waiting; otherwise open it in a new tab.");
  else this.fail("TIMEOUT","THE GAME IS TAKING LONGER THAN EXPECTED.","Your browser may be unable to display this game inside the portfolio. Open it in a new tab, or try again.");
 }
 /* The notice is a banner, so a game that is already visible stays usable underneath it. */
 fail(s,title,msg){$("#loading").hidden=true;$("#nTitle").textContent=title;$("#nMsg").textContent=msg;$("#notice").hidden=false;this.set(s)}
 onMessage(e){
  if(!this.f||e.source!==this.f.contentWindow||e.origin!==new URL(this.m.active.playUrl).origin)return;
  if(e.data&&e.data.type==="gamestudio:ready"){log("Ready message received from game");$("#loading").hidden=true;$("#notice").hidden=true;this.set("READY")}
 }
 reload(){log("Reload requested:",this.m.active.title);this.load(this.m.active)}
 togglePicker(on){const p=$("#picker");p.hidden=on===undefined?!p.hidden:!on}
 focus(){this.f&&this.f.focus({preventScroll:true})}
}

/* ---------- FullscreenManager ---------- */
class FullscreenManager{
 constructor(el,btn,onFallback){this.el=el;this.btn=btn;this.fallback=onFallback;
  this.api=!!(el.requestFullscreen||el.webkitRequestFullscreen);
  const sync=()=>{const on=this.isOn();btn.textContent=on?"EXIT FULLSCREEN":"FULLSCREEN";log("Fullscreen:",on?"on":"off");
   try{if(on)screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{});else screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch(e){}};
  document.addEventListener("fullscreenchange",sync);document.addEventListener("webkitfullscreenchange",sync);
  document.addEventListener("fullscreenerror",()=>log("Fullscreen request was denied by the browser"));}
 isOn(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
 async toggle(){
  try{
   if(this.isOn()){await(document.exitFullscreen||document.webkitExitFullscreen).call(document)}
   else if(this.api){await(this.el.requestFullscreen||this.el.webkitRequestFullscreen).call(this.el)}
   else{log("Fullscreen API unsupported; using immersive mode");this.fallback()}
  }catch(e){log("Fullscreen failed; using immersive mode:",e.message);this.fallback()}
 }
}

/* ---------- App wiring ---------- */
const mgr=new GameManager(GAMES),rend=new GameRenderer(mgr),player=new PlayerController(mgr),frame=$("#frame");
const setImmersive=on=>{frame.classList.toggle("immersive",on);const b=$("#im");b.setAttribute("aria-pressed",String(on));b.textContent=on?"EXIT IMMERSIVE":"IMMERSIVE MODE";if(on)$("#stage").scrollIntoView({block:"start"})};
const fsm=new FullscreenManager($("#stage"),$("#fs"),()=>setImmersive(!frame.classList.contains("immersive")));
rend.cards();rend.picker();
mgr.onChange(g=>{log("Selected game ID:",g.id);rend.update(g);player.togglePicker(false);player.load(g)});
rend.update(mgr.active);player.load(mgr.active);

/* PLAY on the game that is already running just focuses it; it only restarts a game that failed to load. */
const playGame=id=>{
 if(id!==mgr.activeId)mgr.select(id);
 else if(["TIMEOUT","EMBED_UNAVAILABLE","ERROR"].includes(player.state))player.reload();
 $("#stage").scrollIntoView({behavior:"smooth",block:"center"});player.focus();
};
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-act],[data-play],[data-pick]");
 if(!t)return;
 if(t.dataset.play)return playGame(t.dataset.play);
 if(t.dataset.pick)return mgr.select(t.dataset.pick);
 /* "tab" is a real <a target="_blank" rel="noopener noreferrer">: the browser opens it, so it cannot be popup-blocked and works as its own fallback link. */
 ({fs:()=>fsm.toggle(),tab:()=>log("Open in new tab:",mgr.active.playUrl),reload:()=>player.reload(),picker:()=>player.togglePicker(),closepicker:()=>player.togglePicker(false),dismiss:()=>{$("#notice").hidden=true},
   immersive:()=>setImmersive(!frame.classList.contains("immersive")),playnow:()=>{$("#stage").scrollIntoView({behavior:"smooth",block:"center"});player.focus()}})[t.dataset.act]?.();
});
/* Portfolio shortcuts (keys 1–9 select a game, Esc leaves immersive) never fire while the game has focus */
document.addEventListener("keydown",e=>{
 if(player.active||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==="Escape"){player.togglePicker(false);if(frame.classList.contains("immersive"))setImmersive(false);return}
 const n=parseInt(e.key,10);if(n>=1&&n<=mgr.games.length&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))mgr.select(mgr.games[n-1].id);
});
})();
