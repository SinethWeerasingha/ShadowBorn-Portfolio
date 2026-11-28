/* SHADOWBORN — Module 09 / Hobbies: Formula 1 + PUBG Mobile content, image slots with local preview, lightbox */
(function(){
/* ===== CENTRAL CONTENT CONFIG ===== */
const im=(path,alt,cap,fit="cover",pos="50% 50%")=>({src:"",path,alt,cap,fit,pos,local:false});
/* Set src to a published path or an image URL you may use. Empty src shows a placeholder. */
const HOBBY_IMAGES={
hamilton:im("assets/hobbies/f1/hamilton.jpg","Lewis Hamilton in a Mercedes Formula 1 setting","Lewis Hamilton / Mercedes era","cover","50% 25%"),
mercedes:im("assets/hobbies/f1/mercedes-team.jpg","Mercedes-AMG Petronas F1 team car or garage","Mercedes-AMG Petronas F1 Team"),
toto:im("assets/hobbies/f1/toto-wolff.jpg","Toto Wolff in a Mercedes team environment","Toto Wolff / Mercedes team environment","cover","50% 20%"),
w11:im("assets/hobbies/f1/mercedes-w11.jpg","The 2020 Mercedes-AMG W11 Formula 1 car","Mercedes-AMG W11"),
livery:im("assets/hobbies/f1/german-gp-2019-livery.jpg","Mercedes special livery at the 2019 German Grand Prix","2019 German Grand Prix special livery"),
bgp2020:im("assets/hobbies/f1/british-gp-2020.jpg","Lewis Hamilton at the 2020 British Grand Prix","2020 British Grand Prix / final lap"),
bgp2008:im("assets/hobbies/f1/british-gp-2008.jpg","Lewis Hamilton driving in the wet at the 2008 British Grand Prix","2008 British Grand Prix / wet conditions"),
eng:im("assets/hobbies/f1/engineering.jpg","Technical detail of a Formula 1 car","F1 engineering / technology"),
reg:im("assets/hobbies/f1/regulations.jpg","Close-up of an F1 engineering detail","Regulations / technical creativity"),
race:im("assets/hobbies/f1/racecraft.jpg","Formula 1 cars racing through a corner","Driving styles / racecraft"),
career:im("assets/hobbies/pubg/career-stats.png","PUBG Mobile career statistics screenshot","Career statistics screenshot","contain"),
profile:im("assets/hobbies/pubg/profile.png","PUBG Mobile player profile screenshot","Player profile screenshot","contain"),
gameplay1:im("assets/hobbies/pubg/gameplay-01.jpg","PUBG Mobile gameplay screenshot","Gameplay screenshot","contain")
};
const F1_INTRO={eb:"01 / MOTORSPORT",h:"FORMULA 1. ENGINEERING AT 300 KM/H.",p:[
"Formula 1 is more than watching cars race. What fascinates me is the engineering, strategy, creativity, and decision-making behind every result.",
"I enjoy understanding why something happened: why a team won, why another lost, how a driver managed a situation, or how a small technical interpretation of the regulations can create a significant competitive advantage.",
"I especially enjoy how teams find opportunities within the regulations and turn them into new technologies, clever designs, or performance gains.",
"The driving styles are another major part of what makes the sport interesting. Different drivers approach the same corners, conditions, and situations differently.",
"Most of the time, there is a technical, strategic, or human explanation behind what happens on track. That is what keeps me interested."]};
const F1_FAVOURITES=[
{img:"hamilton",cat:"FAVOURITE DRIVER",title:"Lewis Hamilton",s:7,r:"7/5",d:"Lewis Hamilton is my favourite driver because of his driving style, his journey through the sport, and his personality. I appreciate the way he approaches racing, the story behind his career, and how he carries himself both on and off the track."},
{img:"mercedes",cat:"FAVOURITE TEAM",title:"Mercedes-AMG Petronas Formula One Team",s:5,r:"1/1",d:"Mercedes is my favourite team because I appreciate how the organisation operates, how it approaches competition, and the engineering and teamwork behind its success. I find the way a Formula 1 team functions as a complete organisation just as interesting as what happens on track."},
{img:"toto",cat:"FAVOURITE TEAM PRINCIPAL",title:"Toto Wolff",s:5,r:"1/1",d:"I admire Toto Wolff for his personality, the respect he commands, and his business background. I find his leadership approach and the way he manages a highly competitive organisation particularly interesting."},
{img:"w11",cat:"FAVOURITE F1 CAR",title:"Mercedes-AMG W11",s:7,r:"7/5",tag:"2020 / MERCEDES-AMG / W11",d:"The Mercedes W11 is my favourite Formula 1 car in history. My appreciation comes mainly from its technology and engineering. It represents the level of technical development, integration, and performance that makes Formula 1 so fascinating to me."},
{img:"livery",cat:"FAVOURITE LIVERY",title:"2019 Mercedes German Grand Prix Special Livery",s:12,r:"4/3",wide:1,tag:"2019 / GERMAN GRAND PRIX / SPECIAL LIVERY",d:"This is my favourite F1 livery, not necessarily because I consider it the most beautiful, but because I like the story behind it. The meaning and context behind the design make it memorable to me."},
{img:"bgp2020",cat:"FAVOURITE RACES",title:"2020 British Grand Prix",s:6,r:"3/2",tag:"2020 / BRITISH GRAND PRIX",d:"The 2020 British Grand Prix is one of my favourite races because of its dramatic final lap. Lewis Hamilton managed to bring the car home on three wheels after a late tyre failure, turning the final moments into an unforgettable finish. His drive and control under those circumstances are what make this race so memorable to me."},
{img:"bgp2008",cat:"FAVOURITE RACES",title:"2008 British Grand Prix",s:6,r:"3/2",tag:"2008 / BRITISH GRAND PRIX",d:"The 2008 British Grand Prix is another favourite because of Lewis Hamilton’s masterclass in wet conditions. His performance in extremely difficult weather and the enormous gap he built over much of the field made it an exceptional drive."}];
const F1_INTERESTS={head:"THE REAL RACE IS HAPPENING BEHIND THE SCENES.",items:[
{img:"eng",t:"Engineering & Innovation",d:"Small engineering decisions can create major differences in performance. I enjoy seeing how teams develop technologies, refine their cars, and find creative solutions within the regulations."},
{img:"reg",t:"Regulations & Technical Creativity",d:"One of the most interesting parts of Formula 1 is how teams interpret the regulations. Sometimes a small opening in the rules can lead to a clever engineering solution that changes the competitive picture."},
{img:"race",t:"Driving Styles & Racecraft",d:"Different drivers have different approaches to braking, cornering, overtaking, tyre management, and race situations. I enjoy comparing these approaches and understanding why a particular driver succeeds in a particular situation."}]};
const PUBG_INTRO={eb:"02 / GAMING",h:"DROP IN. ADAPT. SURVIVE.",p:"PUBG Mobile is one of the games I enjoy playing. I like the combination of positioning, awareness, weapon selection, teamwork, and decision-making. Every match can develop differently, and adapting to the situation is part of the experience."};
const PUBG_CAREER={name:"GraveWhisper",game:"PUBG Mobile",tier:"Conqueror",cycles:3,
stats:[["Matches Played","1,052"],["Wins","335"],["Top 10","890"],["K/D Ratio","5.20"],["Eliminations","5,469"],["Headshot Rate","15.5%"]]};
const PUBG_PROFILE={fields:[["Player Name","GraveWhisperl"],["UID","52225490557","uid"],["Level","63"],["Profile Badge","Lv.3"],["Clan / Crew","TRKARAKURT"],["Membership","Member"]],sections:["Season","History"],tags:["Rank Up","Squad","Lone Wolf","Casual"]};
const PUBG_PREFERENCES=[["Seeking","Friends"],["Availability","Every Day – All Day"],["Usual Server","Asia"],["Birthday Info","11/21","birthday"],["Voice Chat Preference","Not specified"],["Role","Commander – Gunslinger"],["Preferred Firearms","M249"],["Preferred Modes","Ranked Classic"]];
const PUBG_PRIVACY={uid:true,birthday:true}; /* set to false to hide */

/* ===== RENDER ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const slot=(k,r)=>{const i=HOBBY_IMAGES[k],st=i.src?(i.local?"LOCAL PREVIEW":"PUBLISHED ASSET"):"PLACEHOLDER";
return `<figure class="fig" data-slot="${k}" data-r="${r}" style="aspect-ratio:${r}">${i.src?`<button type="button" class="zoom" data-lb aria-label="Enlarge image: ${i.alt}"><img src="${i.src}" alt="${i.alt}" data-cap="${i.cap}" style="object-fit:${i.fit};object-position:${i.pos}" onerror="bad('${k}')"></button>`:`<div class="ph"><b>IMAGE</b><span>${i.alt}</span><code>${i.path}</code></div>`}<span class="st">${st}</span><figcaption>${i.cap}</figcaption><label class="up">Preview image<input class="vh" type="file" accept="image/*" data-k="${k}"></label></figure>`};
const refresh=k=>$$(`[data-slot="${k}"]`).forEach(f=>f.outerHTML=slot(k,f.dataset.r));
function bad(k){HOBBY_IMAGES[k].src="";HOBBY_IMAGES[k].local=false;refresh(k)}
window.bad=bad; /* used by the inline onerror handler on image slots */
const kv=(rows,priv)=>`<dl class="kv">${rows.filter(r=>!r[2]||PUBG_PRIVACY[r[2]]).map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join("")}</dl>`;
$("#f1head").innerHTML=`<div class="intro"><div><p class="eb">${F1_INTRO.eb}</p><h2>${F1_INTRO.h}</h2></div><div class="prose">${F1_INTRO.p.map(t=>`<p>${t}</p>`).join("")}</div></div>`;
$("#f1fav").innerHTML=F1_FAVOURITES.map(c=>`<article class="card${c.wide?" wide":""}" style="--s:${c.s}">${slot(c.img,c.r)}<div class="body"><p class="eb">${c.cat}</p><h3>${c.title}</h3><p class="d">${c.d}</p>${c.tag?`<p class="tg">${c.tag}</p>`:""}</div></article>`).join("");
$("#f1why").textContent=F1_INTERESTS.head;
$("#f1int").innerHTML=F1_INTERESTS.items.map(x=>`<article class="pan">${slot(x.img,"16/10")}<div><h3>${x.t}</h3><p>${x.d}</p></div></article>`).join("");
$("#pubghead").innerHTML=`<div><p class="eb">${PUBG_INTRO.eb}</p><h2>${PUBG_INTRO.h}</h2></div><div class="prose"><p>${PUBG_INTRO.p}</p><p class="tg">GAME / ${PUBG_CAREER.game.toUpperCase()}</p></div>`;
const C=PUBG_CAREER;
$("#career").innerHTML=`<h3>Career statistics</h3><div class="car"><div class="tier"><div><small>HIGHEST TIER REACHED</small><strong>${C.tier}</strong></div><div><div class="hxs" role="img" aria-label="${C.cycles} cycle badges">${'<i class="hx"></i>'.repeat(C.cycles)}</div><p class="note">${C.cycles} cycle badges</p><p class="note">Player: ${C.name} (as shown in the career screenshot)</p></div></div><dl class="stats">${C.stats.map(s=>`<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join("")}</dl></div><p class="note">Manually supplied career-profile figures. Not live data.</p>`;
$("#profile").innerHTML=`<h3>Player profile</h3>${kv(PUBG_PROFILE.fields)}<p class="lab">Profile sections</p><div class="chips">${PUBG_PROFILE.sections.map(t=>`<span class="chip">${t}</span>`).join("")}</div><p class="lab" style="margin-top:0">Custom tags</p><div class="chips">${PUBG_PROFILE.tags.map(t=>`<span class="chip">${t}</span>`).join("")}</div><p class="note">Name spelling is kept as shown in the profile screenshot.</p>`;
$("#prefs").innerHTML=`<h3>Playing preferences</h3>${kv(PUBG_PREFERENCES)}`;
$("#shotsbox").innerHTML=`<h3>PUBG imagery</h3><div class="shots">${slot("career","16/9")}${slot("profile","16/9")}${slot("gameplay1","16/9")}<label class="add" id="add">+ Add gameplay screenshot<input class="vh" type="file" accept="image/*" data-k="new"></label></div><p class="note">Supply your real screenshots. Nothing here is a mock-up of an account record.</p>`;

/* ===== BEHAVIOUR ===== */
const rm=matchMedia("(prefers-reduced-motion:reduce)");let gn=1;
$$('a[href^="#"]:not([href="#"])').forEach(a=>a.onclick=e=>{const t=$(a.getAttribute("href"));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:rm.matches?"auto":"smooth"})});
const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting)$$(".jump a").forEach(a=>a.setAttribute("aria-current",String(a.hash==="#"+en.target.id)))}),{rootMargin:"-40% 0px -55% 0px"});
$$("#f1,#pubg").forEach(s=>io.observe(s));
document.addEventListener("change",e=>{const t=e.target,f=t.files&&t.files[0];if(!t.matches("input[data-k]")||!f||!f.type.startsWith("image/"))return;
let k=t.dataset.k;
if(k==="new"){gn++;k="gameplay"+gn;HOBBY_IMAGES[k]=im("assets/hobbies/pubg/gameplay-"+String(gn).padStart(2,"0")+".jpg","Gameplay screenshot "+gn,"Gameplay screenshot "+gn,"contain");$("#add").insertAdjacentHTML("beforebegin",slot(k,"16/9"))}
const o=HOBBY_IMAGES[k];if(o.local)URL.revokeObjectURL(o.src);o.src=URL.createObjectURL(f);o.local=true;refresh(k);t.value=""});
/* Lightbox */
const lb=$("#lb"),lbi=$("img",lb),lbc=$("figcaption",lb);let list=[],ix=0;
function show(i){ix=(i+list.length)%list.length;const m=$("img",list[ix]);lbi.src=m.src;lbi.alt=m.alt;lbc.textContent=m.dataset.cap+" ("+(ix+1)+"/"+list.length+")";$$("[data-a=prev],[data-a=next]",lb).forEach(b=>b.hidden=list.length<2)}
document.addEventListener("click",e=>{const z=e.target.closest("[data-lb]");if(z){list=$$("[data-lb]");lb.showModal();show(list.indexOf(z))}});
lb.addEventListener("click",e=>{const a=e.target.dataset.a;if(e.target===lb||a==="close")lb.close();else if(a)show(ix+(a==="next"?1:-1))});
lb.addEventListener("keydown",e=>{if(e.key==="ArrowRight")show(ix+1);if(e.key==="ArrowLeft")show(ix-1)});

/* Published images: files placed at the listed paths are detected automatically (no code edit needed). */
Object.keys(HOBBY_IMAGES).forEach(k=>{const i=HOBBY_IMAGES[k],t=new Image();t.onload=()=>{if(!i.local&&!i.src){i.src=SB.url(i.path);refresh(k)}};t.src=SB.url(i.path)});
})();
