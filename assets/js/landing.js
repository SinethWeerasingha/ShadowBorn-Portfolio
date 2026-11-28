/* SHADOWBORN — landing page interactions: neural-network canvas, boot sequence, hand-off to Explore */
(function(){
 var $=function(s,r){return (r||document).querySelector(s)};
 var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

 /* ---------- background: neural canvas ---------- */
 var BG=(function(){
  var cv=$('#nn'),cx=cv.getContext('2d'),W=0,H=0,ps=[],want=false,raf=0,boosted=false,mx=-999,my=-999,col={};
  function recolor(){var s=getComputedStyle(document.documentElement);col={r:s.getPropertyValue('--red').trim(),o:s.getPropertyValue('--olive').trim(),m:s.getPropertyValue('--mut').trim()}}
  function size(){
   var b=cv.parentElement.getBoundingClientRect();if(!b.width)return;
   var d=Math.min(devicePixelRatio||1,2);W=b.width;H=b.height;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
   var n=W>1000?45:W>640?25:12;
   while(ps.length<n)ps.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,c:['m','m','o','r'][Math.random()*4|0]});
   ps.length=n;ps.forEach(function(p){p.x=Math.min(p.x,W);p.y=Math.min(p.y,H)});
   if(!raf)draw();
  }
  function draw(){
   cx.clearRect(0,0,W,H);var L=boosted?200:135;
   ps.forEach(function(p){
    p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
    p.vx=Math.max(-.5,Math.min(.5,p.vx+(Math.random()-.5)*.02));p.vy=Math.max(-.5,Math.min(.5,p.vy+(Math.random()-.5)*.02));
    var dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);if(d<110&&d>0){p.x+=dx/d*.7;p.y+=dy/d*.7}
   });
   cx.lineWidth=1;
   for(var i=0;i<ps.length;i++)for(var j=i+1;j<ps.length;j++){
    var a=ps[i],b=ps[j],d=Math.hypot(a.x-b.x,a.y-b.y);
    if(d<L){cx.globalAlpha=(1-d/L)*(boosted?.75:.32);cx.strokeStyle=boosted?col.r:col.m;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
   }
   ps.forEach(function(p){cx.globalAlpha=.8;cx.fillStyle=col[p.c];cx.beginPath();cx.arc(p.x,p.y,2,0,6.3);cx.fill()});
   raf=0;if(want&&!document.hidden&&!RM)raf=requestAnimationFrame(draw);
  }
  function go(){if(!raf&&want&&!document.hidden){size();raf=requestAnimationFrame(draw)}}
  document.addEventListener('visibilitychange',function(){if(document.hidden){cancelAnimationFrame(raf);raf=0}else go()});
  new ResizeObserver(function(){want&&size()}).observe($('#app'));
  var L=$('#landing');
  L.addEventListener('pointermove',function(e){if(e.pointerType!=='mouse')return;var r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});
  L.addEventListener('pointerleave',function(){mx=my=-999});
  document.addEventListener('sb:themechange',recolor);
  return{recolor:recolor,start:function(){want=true;recolor();go()},boost:function(v){boosted=v}};
 })();

 /* ---------- boot sequence: CTA -> diagnostics -> hand-off to explore.html (which plays the reveal) ---------- */
 var Boot=(function(){
  var main=$('#main'),bt=$('#bt'),cta=$('#cta'),T=[],busy=false;
  function at(ms,f){T.push(setTimeout(f,ms))}
  function reset(){T.forEach(clearTimeout);T=[];busy=false;delete main.dataset.phase;cta.disabled=false;cta.removeAttribute('aria-busy');BG.boost(false)}
  function run(){
   if(busy)return;busy=true;cta.disabled=true;cta.setAttribute('aria-busy','true');
   bt.textContent='INITIALIZING SHADOWBORN...';main.dataset.phase=1;                                   /* 1 activation */
   at(250,function(){main.dataset.phase=2});                                                          /* 2 diagnostics */
   at(700,function(){main.dataset.phase=3;bt.textContent='LOADING SHADOWBORN INTERFACE...';BG.boost(true)}); /* 3 initialisation */
   at(1100,function(){                                                                                 /* 4 hand-off */
    try{sessionStorage.setItem('sb-reveal','1')}catch(e){}
    location.href=SB.link(SB.ROUTES.explore);
   });
  }
  /* returning with the Back button restores this page from the cache: leave the boot overlay behind */
  addEventListener('pageshow',function(e){if(e.persisted)reset()});
  cta.addEventListener('click',run);
  return{run:run,reset:reset};
 })();

 BG.start();
})();
