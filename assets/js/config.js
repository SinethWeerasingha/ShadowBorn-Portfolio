/* =====================================================================
   SHADOWBORN â€” shared configuration (edit freely; no build step)
   â€¢ SB.MODULES   the nine modules in fixed order: titles, numbers, routes, Explore copy
   â€¢ SB.ROUTES    top-level pages
   â€¢ SB.EXTERNAL  external account URLs
   â€¢ SB.ASSETS    asset folders       â€¢ SB.IMAGES   About Me image slots
   All paths are written relative to the SITE ROOT. SB.url() turns them into paths that work from
   index.html (root) and from modules/ (set via <html data-root="" | "../">).
   ===================================================================== */
(function(){
 var SB=window.SB=window.SB||{};
 SB.root=document.documentElement.getAttribute('data-root')||'';
 SB.url=function(p){return /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(p)?p:SB.root+p};
 /* link from the current page to a site-root-relative page (shorter sibling link inside modules/) */
 SB.link=function(p){return SB.root==='../'&&p.indexOf('modules/')===0?p.slice(8):SB.root+p};
 SB.pd=function(n){return String(n).padStart(2,'0')};
 /* Admin API (Cloudflare Worker). Fill in once after deploying the worker, e.g. https://shadowborn-admin.<account>.workers.dev (no trailing slash).
    Used by /admin/ and by ?preview=1 draft previews. Leave empty to disable both. See docs/ADMIN_PANEL_SETUP.md. */
 SB.API='https://shadowborn-admin.shadowborn-admin.workers.dev';

 SB.ROUTES={home:'index.html',explore:'explore.html',contact:'modules/module-08-contact.html'};

 /* s = short name (navigation) Â· t = checkpoint title Â· i = short label Â· loc = circuit location Â· d = Explore panel copy */
 SB.MODULES=[
  {n:1,s:'ABOUT ME',slug:'about',file:'modules/module-01-about.html',t:'ABOUT ME',i:'IDENTITY',loc:'START / FINISH Â· HAMILTON STRAIGHT',d:'A space for who I am, how I think and what drives my approach to engineering and creativity.'},
  {n:2,s:'JOURNEY LOG',slug:'journey',file:'modules/module-02-journey.html',t:'JOURNEY LOG',i:'TIMELINE',loc:'ABBEY Â· OPENING SECTION',d:'A chronological journey through my education, engineering development, creative pursuits, projects and personal milestones.'},
  {n:3,s:'EDUCATION',slug:'education',file:'modules/module-03-education.html',t:'EDUCATION',i:'ACADEMIC RECORD',loc:'FARM Â· VILLAGE',d:'My academic journey and the foundations behind my software engineering studies.'},
  {n:4,s:'WORK',slug:'work',file:'modules/module-04-work.html',t:'WORK',i:'EXPERIENCE',loc:'THE LOOP Â· AINTREE',d:'Career status, practical experience and the creative venture I am building.'},
  {n:5,s:'ENGINEERING LAB',slug:'engineering-lab',file:'modules/module-05-engineering-lab.html',t:'SOFTWARE / AI ENGINEERING PROJECTS',i:'ENGINEERING LAB',loc:'BROOKLANDS Â· LUFFIELD',d:'Software applications, engineering experiments, AI projects and technical explorations, synced live from GitHub.'},
  {n:6,s:'PHOTOGRAPHY',slug:'photography',file:'modules/module-06-photography.html',t:'PHOTOGRAPHY',i:'VISUAL ARCHIVE',loc:'WOODCOTE Â· COPSE',d:'Photographic work, certificates and recognition, visual storytelling and the way I see the world.'},
  {n:7,s:'GAME STUDIO',slug:'game-studio',file:'modules/module-07-game-studio.html',t:'GAME DEVELOPMENT',i:'GAME STUDIO',loc:'MAGGOTTS Â· BECKETTS',d:'Game projects, prototypes and interactive experiments you can play right here.'},
  {n:8,s:'CONTACT',slug:'contact',file:'modules/module-08-contact.html',t:'CONTACT | PROJECTS OPEN TO',i:'MISSIONS AVAILABLE',loc:'CHAPEL Â· HANGAR STRAIGHT',d:'Ways to get in touch, the kinds of projects I am open to, and my social profiles.'},
  {n:9,s:'HOBBIES',slug:'hobbies',file:'modules/module-09-hobbies.html',t:'HOBBIES',i:'OFF DUTY',loc:'VALE Â· CLUB',d:'The interests and pursuits beyond engineering: Formula 1 and PUBG Mobile.'}
 ];
 SB.module=function(n){return SB.MODULES[n-1]};

 /* external accounts (Contact, Engineering Lab and Game Studio read from here where they can) */
 SB.EXTERNAL={
  githubUser:'SinethWeerasingha',
  github:'https://github.com/SinethWeerasingha',
  instagram:'https://www.instagram.com/scw_photography_sineth/',
  instagramLensLines:'https://www.instagram.com/lens.line_creations/',
  linkedin:'https://www.linkedin.com/in/sineth-weerasingha-9333993b9/',
  email:'sinethweerasingha2007@gmail.com'
 };

 /* asset folders (site-root relative) */
 SB.ASSETS={img:'assets/img/',certificates:'assets/certificates/',photography:'assets/photography/',hobbies:'assets/hobbies/',games:'assets/games/'};

 /* About Me image slots: key -> [site-root path, alt text]. A missing file keeps its labelled placeholder. */
 SB.IMAGES={
  portrait:['assets/img/portrait.jpg','Portrait of M. Sineth Chanthula Weerasingha'],
  software:['assets/img/software.jpg','Code editor and backend system diagram'],
  ai:      ['assets/img/ai.jpg','Abstract neural network visual'],
  game:    ['assets/img/game.jpg','Game development workstation'],
  photo:   ['assets/img/photography.jpg','Photograph by Sineth'],
  ll1:     ['assets/img/lens-lines-1.jpg','Lens & Lines featured photograph'],
  ll2:     ['assets/img/lens-lines-2.jpg','Lens & Lines event photograph'],
  ll3:     ['assets/img/lens-lines-3.jpg','Lens & Lines portrait photograph'],
  f1:      ['assets/img/f1.jpg','Formula 1 car on track'],
  ambAI:   ['assets/img/ai.jpg','Abstract neural network visual'],
  ambF1:   ['assets/img/automotive.jpg','Automotive and motorsport photograph']
 };
})();
