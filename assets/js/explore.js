/* =====================================================================
   SHADOWBORN — Explore page: interactive Silverstone circuit with nine module checkpoints.
   Content comes from SB.MODULES (config.js). Each checkpoint is a real link to its module page.
   TRACK DATA (T): Silverstone path D, corner list `cor`, checkpoint anchors `cps` (one per module).
   Camera: a single viewBox-based camera constrained inside the circuit viewport.
   ===================================================================== */
(function(){
 var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
 var RM=matchMedia('(prefers-reduced-motion: reduce)').matches,pd=SB.pd,MODS=SB.MODULES;
 var state={sel:null,hov:null,ov:true};

 var T={"D":"M241.2 318.0C234.6 314.6 230.2 312.4 224.8 309.7C219.4 306.9 214.2 304.3 208.8 301.6C203.5 298.8 198.2 296.1 192.8 293.4C187.5 290.6 182.2 287.8 176.9 285.0C171.6 282.2 166.3 279.3 161.2 276.3C156.0 273.3 150.9 270.3 145.9 267.0C141.0 263.8 135.7 260.0 131.5 256.8C127.2 253.5 123.8 250.6 120.5 247.4C117.1 244.1 113.4 239.8 111.5 237.3C109.6 234.8 109.7 234.0 109.1 232.4C108.6 230.7 108.4 229.4 108.2 227.6C108.1 225.8 108.0 223.9 108.2 221.7C108.4 219.5 108.6 217.3 109.2 214.4C109.9 211.5 111.1 206.8 112.1 204.2C113.1 201.6 114.0 200.4 115.1 198.9C116.3 197.3 117.4 196.1 118.8 194.8C120.3 193.5 121.8 192.2 123.9 190.8C126.0 189.3 128.3 187.8 131.6 186.0C134.8 184.2 138.7 182.2 143.3 179.8C147.9 177.3 155.0 173.6 159.2 171.1C163.4 168.6 165.3 167.1 168.6 164.7C171.8 162.2 175.2 159.5 178.7 156.4C182.2 153.3 185.8 149.7 189.4 146.0C193.0 142.3 196.6 138.2 200.5 134.0C204.4 129.8 209.2 124.7 213.0 121.1C216.9 117.5 220.0 115.0 223.4 112.3C226.8 109.6 230.4 107.5 233.4 105.0C236.4 102.5 239.8 99.2 241.4 97.3C243.0 95.4 242.7 94.7 242.8 93.6C243.0 92.4 242.7 91.4 242.3 90.3C241.9 89.2 241.3 88.2 240.5 86.9C239.6 85.6 239.0 85.9 237.1 82.5C235.1 79.1 230.3 69.8 229.0 66.5C227.8 63.3 229.3 64.2 229.7 63.1C230.1 61.9 230.6 60.9 231.4 59.7C232.3 58.4 233.3 57.2 234.7 55.7C236.1 54.3 237.2 53.1 239.9 50.9C242.6 48.7 247.8 44.5 250.9 42.3C254.1 40.2 255.9 39.3 258.6 38.0C261.4 36.7 264.2 35.5 267.4 34.4C270.6 33.3 274.9 32.0 277.8 31.4C280.8 30.9 283.0 30.8 285.0 30.9C287.0 31.0 288.3 31.3 289.8 31.9C291.4 32.4 292.7 33.0 294.4 34.0C296.1 35.0 296.8 35.4 300.2 37.7C303.6 40.1 309.9 44.7 314.8 48.2C319.7 51.7 324.4 55.1 329.3 58.7C334.2 62.2 339.2 65.9 344.0 69.4C348.9 73.0 353.6 76.4 358.4 79.9C363.3 83.5 368.3 87.1 373.1 90.7C378.0 94.2 382.7 97.7 387.6 101.2C392.4 104.6 397.2 108.1 402.1 111.6C407.0 115.0 411.8 118.5 416.8 121.9C421.7 125.4 426.7 128.7 431.6 132.2C436.4 135.7 441.9 139.6 446.0 142.9C450.0 146.2 453.3 149.2 456.0 152.1C458.8 154.9 460.9 157.8 462.4 160.0C463.9 162.3 464.5 163.9 465.1 165.7C465.7 167.5 465.9 168.8 466.2 170.8C466.4 172.8 466.5 174.9 466.5 177.6C466.4 180.3 466.3 183.0 465.9 186.8C465.5 190.7 464.8 195.5 464.2 200.8C463.5 206.1 462.3 213.5 461.9 218.7C461.4 224.0 461.3 228.3 461.4 232.3C461.5 236.2 462.0 239.3 462.5 242.3C463.1 245.3 463.7 247.7 464.7 250.4C465.6 253.0 466.7 255.7 468.0 258.4C469.4 261.1 470.9 263.9 472.8 266.8C474.7 269.7 476.7 272.5 479.2 275.8C481.7 279.0 484.5 282.3 488.0 286.3C491.4 290.2 495.9 294.9 499.9 299.4C503.8 303.9 508.3 308.9 511.7 313.3C515.2 317.7 518.5 322.2 520.6 325.6C522.7 329.0 523.8 331.6 524.4 333.6C525.1 335.6 524.8 336.6 524.7 337.8C524.5 339.1 523.9 340.0 523.3 341.0C522.7 341.9 522.0 342.6 520.9 343.4C519.9 344.2 518.7 345.1 517.1 345.9C515.5 346.8 513.9 347.5 511.6 348.4C509.2 349.2 506.7 350.0 503.2 351.0C499.7 351.9 493.7 353.1 490.5 354.2C487.3 355.2 485.7 356.0 483.8 357.1C482.0 358.2 480.6 359.3 479.4 360.6C478.1 361.9 476.8 363.5 476.1 364.8C475.4 366.1 475.0 367.4 475.1 368.4C475.3 369.5 476.2 370.4 477.0 371.0C477.9 371.7 478.7 371.9 480.2 372.3C481.7 372.7 482.1 372.7 486.0 373.6C489.9 374.4 498.9 376.3 503.4 377.5C508.0 378.8 509.0 379.5 513.1 381.1C517.2 382.7 524.1 385.8 528.3 387.3C532.5 388.8 535.5 389.5 538.2 389.9C540.9 390.3 542.6 390.2 544.5 390.0C546.3 389.8 547.8 389.3 549.3 388.7C550.7 388.1 551.7 387.4 553.0 386.4C554.4 385.4 555.6 384.4 557.2 382.8C558.8 381.2 559.9 379.9 562.8 376.7C565.7 373.4 570.6 367.7 574.5 363.2C578.4 358.6 582.3 354.0 586.2 349.4C590.1 344.8 593.8 340.3 597.7 335.7C601.6 331.1 605.6 326.3 609.5 321.7C613.3 317.1 617.1 312.7 621.0 308.1C624.9 303.6 628.9 298.8 632.9 294.3C636.8 289.7 640.6 285.3 644.5 280.7C648.4 276.2 652.3 271.8 656.2 267.2C660.2 262.7 664.2 257.9 668.2 253.4C672.1 248.8 676.0 244.3 679.9 239.8C683.8 235.2 687.7 230.7 691.5 226.1C695.4 221.6 699.3 217.0 703.1 212.4C707.0 207.8 710.9 203.2 714.7 198.6C718.5 193.9 723.1 188.4 726.0 184.6C728.8 180.7 730.3 178.1 731.6 175.5C732.8 173.0 733.2 171.4 733.7 169.4C734.1 167.5 734.3 165.5 734.3 163.7C734.2 161.8 734.0 160.1 733.6 158.3C733.1 156.5 732.5 154.7 731.7 152.9C730.9 151.0 729.7 149.0 728.6 147.5C727.5 145.9 726.2 144.6 725.0 143.5C723.7 142.5 722.4 141.8 721.1 141.3C719.7 140.7 718.5 140.3 716.8 140.0C715.1 139.7 713.6 139.6 710.9 139.5C708.3 139.3 705.3 139.7 700.8 139.3C696.4 138.9 688.0 137.9 684.4 137.1C680.9 136.4 681.0 135.7 679.6 134.8C678.1 133.8 676.8 132.7 675.7 131.5C674.6 130.3 673.8 129.1 672.9 127.6C672.1 126.2 671.2 124.3 670.6 122.5C670.1 120.7 669.7 118.8 669.6 117.0C669.4 115.2 669.5 113.4 669.8 111.8C670.1 110.2 670.5 108.7 671.2 107.3C671.9 105.8 672.7 104.4 673.8 103.1C674.8 101.9 676.0 100.7 677.4 99.6C678.7 98.6 680.4 97.5 682.0 96.7C683.6 95.9 685.4 95.3 687.1 94.9C688.8 94.5 690.5 94.4 692.2 94.4C693.9 94.4 695.4 94.6 697.3 95.0C699.1 95.4 700.9 96.0 703.0 96.8C705.1 97.6 706.7 98.4 709.8 99.9C713.0 101.4 718.2 104.3 721.9 106.0C725.7 107.8 728.6 108.6 732.5 110.4C736.4 112.1 741.5 114.4 745.6 116.6C749.8 118.8 753.7 121.1 757.4 123.5C761.1 125.9 764.5 128.4 767.8 131.1C771.1 133.7 774.3 136.6 777.0 139.4C779.8 142.1 782.1 144.8 784.3 147.6C786.5 150.4 788.5 153.3 790.2 156.1C791.9 159.0 793.3 161.6 794.6 164.6C795.9 167.6 797.0 170.5 798.1 173.9C799.2 177.3 800.1 180.8 801.0 184.8C801.8 188.8 802.6 192.9 803.3 198.0C804.1 203.1 804.8 209.7 805.5 215.6C806.2 221.4 806.8 227.4 807.5 233.3C808.2 239.3 808.9 245.3 809.6 251.3C810.4 257.2 811.1 263.2 811.8 269.2C812.5 275.2 813.1 281.4 813.7 287.4C814.3 293.3 814.8 299.0 815.5 304.9C816.1 310.8 817.0 316.8 817.8 322.8C818.6 328.8 819.8 335.9 820.2 340.9C820.7 345.9 820.7 349.3 820.6 353.0C820.4 356.7 820.0 360.1 819.5 363.2C819.0 366.2 818.3 368.7 817.4 371.1C816.5 373.5 815.4 375.6 814.3 377.4C813.2 379.2 812.1 380.5 810.8 381.9C809.4 383.3 807.9 384.5 806.1 385.8C804.3 387.1 802.3 388.3 800.0 389.5C797.7 390.7 795.4 391.7 792.1 393.0C788.8 394.2 785.1 395.6 780.3 397.2C775.5 398.8 769.0 400.9 763.3 402.6C757.5 404.3 751.7 405.9 745.9 407.3C740.0 408.8 734.3 410.1 728.4 411.3C722.5 412.6 716.4 413.7 710.5 414.6C704.6 415.6 698.9 416.4 693.0 417.1C687.0 417.7 680.8 418.3 674.8 418.7C668.9 419.1 662.9 419.3 657.0 419.5C651.0 419.8 644.9 419.7 639.1 420.1C633.2 420.5 626.6 421.2 621.9 421.9C617.1 422.6 614.0 423.5 610.5 424.5C607.1 425.5 604.0 426.8 601.1 428.1C598.2 429.3 597.0 430.1 593.0 432.2C588.9 434.3 580.7 438.7 576.8 440.4C572.9 442.1 571.7 442.0 569.6 442.4C567.5 442.7 566.1 442.7 564.1 442.6C562.1 442.5 560.0 442.2 557.7 441.6C555.5 441.1 553.5 440.6 550.5 439.5C547.5 438.5 544.4 437.1 539.8 435.5C535.2 433.9 527.2 431.0 522.8 429.8C518.5 428.6 516.2 428.5 513.6 428.3C510.9 428.1 509.1 428.3 507.1 428.6C505.1 428.9 503.5 429.4 501.8 430.1C500.0 430.8 498.4 431.6 496.4 432.8C494.3 434.0 493.1 435.0 489.5 437.4C485.8 439.8 478.2 445.0 474.3 447.2C470.4 449.5 468.7 449.9 466.0 450.8C463.4 451.7 460.8 452.3 458.5 452.6C456.2 452.9 454.3 453.0 452.3 452.9C450.4 452.7 448.6 452.3 446.9 451.8C445.3 451.2 443.8 450.5 442.4 449.6C440.9 448.6 439.7 447.6 438.2 446.2C436.8 444.9 435.5 443.4 434.0 441.4C432.4 439.4 431.3 437.8 429.0 434.4C426.8 431.1 423.2 425.1 420.5 421.3C417.7 417.5 415.3 414.3 412.7 411.4C410.1 408.4 407.7 406.0 405.0 403.6C402.4 401.2 399.7 399.1 396.9 397.1C394.1 395.1 391.6 393.6 388.2 391.7C384.9 389.8 381.4 388.0 376.8 385.7C372.1 383.4 365.9 380.6 360.5 378.0C355.0 375.4 349.6 372.8 344.3 370.2C338.9 367.6 333.5 364.9 328.2 362.3C322.9 359.6 317.6 357.0 312.3 354.3C306.9 351.6 301.4 348.7 296.0 346.0C290.6 343.3 285.5 340.6 280.1 337.9C274.8 335.2 270.4 332.9 263.9 329.6C257.4 326.3 247.7 321.3 241.2 318.0Z","L":2425,"vb":[30,-50,960,600],"t12":0.5223,"t23":0.9413,"t31":0.2193,"cor":[[1,485.8,157.9,"Abbey"],[2,441.8,251.1,"Farm"],[3,500.0,334.4,"Village"],[4,453.0,368.0,"The Loop"],[5,541.1,367.6,"Aintree"],[6,711.6,162.0,"Brooklands"],[7,651.7,96.8,"Luffield"],[8,802.4,134.8,"Woodcote"],[9,840.9,369.2,"Copse"],[10,601.5,404.0,"Maggotts"],[11,570.0,464.6,"Becketts"],[12,510.6,450.4,"Becketts"],[13,451.4,474.9,"Chapel"],[14,391.0,420.7,"Hangar Straight"],[15,86.1,228.3,"Stowe"],[16,219.0,88.2,"Vale"],[17,206.5,62.9,"Club"],[18,291.6,9.5,"Club"]],
  "cps":[{"ax":327.8,"ay":57.6,"t":0.2193,"x":376,"y":8,"above":1},{"ax":464.2,"ay":200.4,"t":0.2986,"x":392,"y":184,"above":0},{"ax":486.5,"ay":284.6,"t":0.3363,"x":412,"y":300,"above":0},{"ax":502.7,"ay":377.4,"t":0.4014,"x":568,"y":260,"above":1},{"ax":683.0,"ay":96.3,"t":0.5909,"x":684,"y":24,"above":0},{"ax":808.3,"ay":240.0,"t":0.6793,"x":880,"y":232,"above":0},{"ax":570.9,"ay":442.2,"t":0.8424,"x":636,"y":492,"above":0},{"ax":383.3,"ay":389.0,"t":0.9345,"x":388,"y":488,"above":0},{"ax":231.3,"ay":59.9,"t":0.1648,"x":180,"y":16,"above":1}],
  "pit":"M262.2 36.4L265.9 35.4L270.2 35.2L275.0 35.8L279.2 37.2L282.0 39.5L283.9 42.4L284.5 45.4L284.0 48.3L283.3 50.9L282.6 53.2L282.0 55.0L282.2 56.5L282.7 57.3L285.3 59.0L290.3 62.6L296.6 67.1L302.5 71.4L308.2 75.5L314.0 79.7L319.9 84.0L325.8 88.3L331.6 92.5L337.3 96.7L343.1 100.9L349.0 105.2L354.9 109.6L360.7 113.8L366.5 118.0L372.3 122.2L378.2 126.4L384.1 130.7L389.6 134.6L395.5 138.8L401.5 143.0L407.5 147.2L413.3 151.2L419.0 155.2L424.6 159.3L429.4 163.0L433.0 166.0L435.9 168.7L438.1 170.9L439.7 172.8L440.6 174.1L440.6 174.1L489.0 155.3L489.9 159.5L489.8 164.0L488.5 168.1L486.5 171.9L483.9 175.7L481.0 179.5L477.8 183.2L474.5 187.4L471.2 192.3L468.2 197.4L465.5 203.5L463.2 210.8L461.9 217.9","sl":{"x":327.8,"y":57.6,"a":36.0},"pitl":{"x":378.2,"y":126.4}};
 var f=function(n){return n.toFixed(1)},D=T.D;
 var trk=$('#trk'),mini=$('#mini'),mlist=$('#mlist'),panel=$('#panel'),trkwrap=$('.trkwrap'),trkstage=$('.trkstage');
 var cps,items,wsel,whov,mdots;
 var cnavCount=$('#cnavcount'),cnavName=$('#cnavname'),cnavBar=$('#cnavbar'),cnavSegs=[],prevBtn=null,nextBtn=null;
 var hintEl=$('#trkhint'),hintTimer=0,introTimer=0;
 var baseVB=T.vb.slice(),camCur=baseVB.slice(),camRAF=0;
 var pointerIn=false,wheelAcc=0,wheelLast=0,wheelLock=0;
 var visited={};try{visited=JSON.parse(sessionStorage.getItem('sb-vis')||'{}')||{}}catch(e){}

 /* ---- small helpers ---- */
 function isDesktopCircuit(){
  if(!trkwrap)return false;
  var cs=getComputedStyle(trkwrap);
  return cs.display!=='none'&&trkwrap.getBoundingClientRect().width>40;
 }
 function saveVisited(){try{sessionStorage.setItem('sb-vis',JSON.stringify(visited))}catch(e){}}
 function showHint(ms){
  if(!hintEl)return;
  clearTimeout(hintTimer);hintEl.classList.add('show');
  if(ms)hintTimer=setTimeout(hideHint,ms);
 }
 function hideHint(){
  if(!hintEl)return;
  hintEl.classList.remove('show');clearTimeout(hintTimer);
 }
 function cancelIntro(){
  if(introTimer){clearTimeout(introTimer);introTimer=0}
  if(cps&&cps[0])cps[0].classList.remove('intro');
 }

 /* ---- camera ---- */
 var ZOOM=0.72;      /* fraction of the base viewBox visible when focused; smaller = more zoom */
 var SOFT_PAD=20;    /* coordinate units of soft padding allowed outside the base viewBox */

 function setVB(v){
  camCur=v.slice();
  trk.setAttribute('viewBox',v.map(function(n){return Math.round(n*100)/100}).join(' '));
 }
 function animVB(to,dur){
  cancelAnimationFrame(camRAF);
  if(RM||!dur){setVB(to);return}
  var from=camCur.slice(),t0=performance.now();
  function step(now){
   var p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);
   setVB(from.map(function(v,i){return v+(to[i]-v)*e}));
   if(p<1)camRAF=requestAnimationFrame(step);
  }
  camRAF=requestAnimationFrame(step);
 }
 /* single unified target calculation; centre on (c.x, c.y) then clamp inside base viewBox with soft padding */
 function camTarget(n){
  var c=T.cps[n-1],b=baseVB;
  var w=b[2]*ZOOM,h=b[3]*ZOOM;
  var x=c.x-w/2,y=c.y-h/2;
  var minX=b[0]-SOFT_PAD,maxX=b[0]+b[2]-w+SOFT_PAD;
  var minY=b[1]-SOFT_PAD,maxY=b[1]+b[3]-h+SOFT_PAD;
  if(minX>maxX)minX=maxX;
  if(minY>maxY)minY=maxY;
  x=Math.max(minX,Math.min(maxX,x));
  y=Math.max(minY,Math.min(maxY,y));
  return [x,y,w,h];
 }
 function focusCP(n,dur){
  state.ov=false;
  if(isDesktopCircuit())animVB(camTarget(n),dur==null?900:dur);
  updateNav();
 }
 function overview(){
  cancelIntro();
  state.ov=true;state.hov=null;render();
  animVB(baseVB.slice(),RM?0:900);
  hideHint();
 }
 function updateNav(){
  if(!cnavCount)return;
  var n=state.ov?null:state.sel;
  cnavCount.textContent=(n?pd(n):'00')+' / '+pd(MODS.length);
  cnavName.textContent=n?MODS[n-1].t:'FULL CIRCUIT';
  cnavSegs.forEach(function(s,i){
   s.classList.toggle('on',n===i+1);
   s.classList.toggle('pv',n?i+1<n:false);
  });
  cnavBar.setAttribute('aria-valuenow',String(n||0));
  cnavBar.setAttribute('aria-valuetext',(n?pd(n)+' / '+pd(MODS.length)+' '+MODS[n-1].t:'Full circuit overview'));
  if(prevBtn)prevBtn.disabled=!!n&&n<=1;
  if(nextBtn)nextBtn.disabled=!!n&&n>=MODS.length;
 }

 /* ---- sector helper (unchanged) ---- */
 function win(el,t){
  if(t==null){el.style.opacity=0;return}
  el.style.opacity='';var w=.045,a=Math.max(0,t-w),l=Math.min(1,t+w)-a;
  el.setAttribute('stroke-dasharray',l+' '+(2-l));el.setAttribute('stroke-dashoffset',-a);
 }
 function sx(){
  var a=T.t12-T.t31,b=T.t23-T.t12;
  return '<path class="sx s1" pathLength="1" stroke-dasharray="'+a+' '+(2-a)+'" stroke-dashoffset="'+(-T.t31)+'" d="'+D+'"/>'+
   '<path class="sx s2" pathLength="1" stroke-dasharray="'+b+' '+(2-b)+'" stroke-dashoffset="'+(-T.t12)+'" d="'+D+'"/>'+
   '<path class="sx s3" pathLength="1" stroke-dasharray="'+T.t31+' '+(T.t23-T.t31)+' '+(1-T.t23)+' 0" d="'+D+'"/>';
 }
 var KEY=[1,7,9,10,13,15,18];

 function build(){
  var chq='';for(var r=0;r<6;r++)for(var c=0;c<2;c++)chq+='<rect class="'+((r+c)%2?'cq0':'cq1')+'" x="'+(c*4-4)+'" y="'+(r*4-12)+'" width="4" height="4"/>';
  var inf=['SILVERSTONE GRAND PRIX CIRCUIT','LOCATION: NORTHAMPTONSHIRE, UK','LENGTH: 5.891 KM','CORNERS: 18','SECTORS: 03','MODE: INTERACTIVE NAVIGATION'];
  trk.innerHTML='<path class="t-sh" d="'+D+'"/><path class="pit-o" d="'+T.pit+'"/><path class="pit-i" d="'+T.pit+'"/><path class="t-out" pathLength="1" d="'+D+'"/><path class="t-in" pathLength="1" d="'+D+'"/>'+sx()+
   '<path class="seg hv" pathLength="1" style="opacity:0" d="'+D+'"/><path class="seg hi" pathLength="1" style="opacity:0" d="'+D+'"/>'+
   '<g transform="translate('+T.sl.x+' '+T.sl.y+') rotate('+T.sl.a+')">'+chq+'</g>'+
   '<text class="sec s3" transform="translate(215 118) rotate(-35)">SECTOR 03</text><text class="sec s1" transform="translate(512 389) rotate(8)">SECTOR 01</text><text class="sec s2" transform="translate(733 411) rotate(-6)">SECTOR 02</text>'+
   '<text class="sn" transform="translate(449 103) rotate(36)">HAMILTON STRAIGHT</text><text class="sn" transform="translate(650 318) rotate(-49)">WELLINGTON STRAIGHT</text><text class="sn" transform="translate(224 345) rotate(29)">HANGAR STRAIGHT</text>'+
   '<text class="pl" x="'+(T.pitl.x-30)+'" y="'+(T.pitl.y+14)+'">PIT LANE</text>'+
   T.cor.map(function(c){return '<g class="cn'+(KEY.indexOf(c[0])>-1?' k':'')+'" transform="translate('+c[1]+' '+c[2]+')"><title>T'+c[0]+' '+c[3]+'</title><circle r="8"/><text y="2.9">'+pd(c[0])+'</text></g>'}).join('')+
   '<g class="inf" transform="translate(36 436)"><rect x="0" y="-8" width="2" height="94"/>'+inf.map(function(s,k){return '<text class="'+(k?'':'h')+'" x="10" y="'+(k*14+2)+'">'+s+'</text>'}).join('')+'<circle cx="14" cy="'+(6*14+2)+'" r="2.5"/><text x="22" y="'+(6*14+5)+'">TELEMETRY: LIVE</text></g>'+
   (RM?'':'<circle class="tdot" r="3.6"><animateMotion dur="16s" repeatCount="indefinite" path="'+D+'"/></circle>')+
   MODS.map(function(m,i){var c=T.cps[i],dx=c.ax-c.x,dy=c.ay-c.y;
    var labelY=c.above?-32:44;
    return '<g class="cp" role="button" tabindex="0" aria-pressed="false" data-n="'+(i+1)+'" aria-label="Module '+pd(i+1)+': '+m.t+', '+m.i+'. Select to preview, then use the Open Module button." transform="translate('+c.x+' '+c.y+')" style="--i:'+i+'"><line class="ld" x1="0" y1="0" x2="'+dx+'" y2="'+dy+'"/><circle class="ad" cx="'+dx+'" cy="'+dy+'" r="3"/><g class="cin"><circle class="pulse" r="17"/><circle class="halo" r="23"/><circle class="bd" r="17"/><text class="n" y="4.2">'+pd(i+1)+'</text></g><text class="lb" y="'+labelY+'">'+m.i+'</text></g>'}).join('');

  /* start/finish chevrons */
  var el=trk.querySelector('.t-out'),L=el.getTotalLength(),at=function(t){return el.getPointAtLength(((t%1)+1)%1*L)},a=at(T.t31+.022),b=at(T.t31+.026),dx=b.x-a.x,dy=b.y-a.y,mm=Math.hypot(dx,dy);
  trk.querySelector('.cn').insertAdjacentHTML('beforebegin','<path class="chv" transform="translate('+f(a.x+dy/mm*25)+' '+f(a.y-dx/mm*25)+') rotate('+f(Math.atan2(dy,dx)*180/Math.PI)+')" d="M-6 -5l5 5-5 5M0 -5l5 5-5 5M6 -5l5 5-5 5"/>');

  mini.innerHTML='<path class="t-out" d="'+D+'"/><path class="t-in" d="'+D+'"/>'+sx()+T.cps.map(function(c){return '<circle class="md" cx="'+c.ax+'" cy="'+c.ay+'" r="11"/>'}).join('');
  mlist.innerHTML=MODS.map(function(m,i){return '<li class="mi" style="--i:'+i+'"><button type="button" class="mcp" aria-pressed="false" data-n="'+(i+1)+'" aria-label="Module '+pd(i+1)+': '+m.t+'. Select to show details."><b>'+pd(i+1)+'</b><span><strong>'+m.t+'</strong><small>'+m.i+'</small><small class="loc">'+m.loc+'</small></span></button><div class="mpanel"><p class="mono k">'+pd(i+1)+' // '+m.i+'</p><p>'+m.d+'</p><p class="mono st">MODULE STATUS: <b>SELECTED</b></p><a class="open-link" href="'+SB.url(m.file)+'">OPEN MODULE '+pd(i+1)+' \u2192</a></div></li>'}).join('');

  cnavBar.innerHTML=MODS.map(function(){return '<i></i>'}).join('');
  cnavSegs=$$('i',cnavBar);
  prevBtn=$('[data-cnav="prev"]',trkwrap);
  nextBtn=$('[data-cnav="next"]',trkwrap);

  cps=$$('.cp',trk);items=$$('.mi',mlist);mdots=$$('.md',mini);var segs=$$('.seg',trk);whov=segs[0];wsel=segs[1];
  cps.forEach(function(g,k){var n=k+1;
   g.addEventListener('mouseenter',function(){state.hov=n;render()});
   g.addEventListener('focus',function(){state.hov=n;render()});
   g.addEventListener('mouseleave',function(){state.hov=null;render()});
   g.addEventListener('blur',function(){state.hov=null;render()});
   g.addEventListener('click',function(e){e.preventDefault();go(n)});
   g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '||e.key==='Spacebar'){e.preventDefault();go(n)}});
  });
  $$('.mcp',mlist).forEach(function(b,k){b.addEventListener('click',function(){go(k+1)})});
  $$('[data-cnav]',trkwrap).forEach(function(b){
   b.addEventListener('click',function(){
    var a=b.getAttribute('data-cnav');
    if(a==='prev')navigate(-1);
    else if(a==='next')navigate(1);
    else overview();
   });
  });
  render();
 }

 function go(n){
  n=Math.max(1,Math.min(MODS.length,n));
  cancelIntro();
  state.sel=n;state.hov=null;state.ov=false;
  visited[n]=1;saveVisited();
  try{sessionStorage.setItem('sb-last',pd(n))}catch(e){}
  render();
  focusCP(n,RM?0:900);
  hideHint();
 }
 function navigate(dir){
  var n;
  if(state.ov||!state.sel){
   n=dir>0?1:MODS.length;
  }else{
   n=state.sel+dir;
   n=Math.max(1,Math.min(MODS.length,n));
   if(state.sel===n){hideHint();return}
  }
  go(n);
 }

 function render(){
  var cur=state.hov||state.sel;
  cps.forEach(function(g,k){
   g.classList.toggle('sel',k+1===state.sel);
   g.classList.toggle('hov',k+1===state.hov);
   g.classList.toggle('vis',!!visited[k+1]&&k+1!==state.sel);
   g.setAttribute('aria-pressed',String(k+1===state.sel));
  });
  win(wsel,state.sel?T.cps[state.sel-1].t:null);
  win(whov,state.hov&&state.hov!==state.sel?T.cps[state.hov-1].t:null);
  mdots.forEach(function(d,k){d.classList.toggle('sel',k+1===state.sel)});
  items.forEach(function(li,k){li.classList.toggle('sel',k+1===state.sel);$('.mcp',li).setAttribute('aria-pressed',String(k+1===state.sel))});
  updateNav();
  var html;
  if(!cur){html='<p class="mono k">SHADOWBORN // STANDBY</p><h2>SELECT A CHECKPOINT</h2><p>Hover a checkpoint to preview its module, click to select it, then use the Open Module button.</p><p class="mono st">MODULE STATUS: <b>AWAITING INPUT</b></p>';setPanel(html);return}
  var m=MODS[cur-1];
  html='<p class="mono k">'+pd(cur)+' // '+m.i+'</p><h2>'+m.t+'</h2><p>'+m.d+'</p><p class="mono st">MODULE STATUS: <b>'+(state.sel===cur?'SELECTED':'PREVIEW')+'</b></p><a class="open-link" href="'+SB.url(m.file)+'">OPEN MODULE '+pd(cur)+' \u2192</a>';
  setPanel(html);
 }
 function setPanel(html){if(panel.__html!==html){panel.innerHTML=html;panel.__html=html}}

 build();

 /* preselect: #module-NN in the URL (coming back from a module) or the last visited module */
 var h=/^#module-(0[1-9])$/.exec(location.hash),last=null;try{last=sessionStorage.getItem('sb-last')}catch(e){}
 var pre=h?+h[1]:last?+last:null;
 if(pre&&pre>=1&&pre<=MODS.length){
  state.sel=pre;state.ov=false;visited[pre]=1;saveVisited();render();
  setTimeout(function(){focusCP(pre,RM?0:900)},60);
 }

 /* arrival from the landing-page boot sequence: play circuit reveal + "system online" toast */
 var fromBoot=false;try{fromBoot=sessionStorage.getItem('sb-reveal')==='1';sessionStorage.removeItem('sb-reveal')}catch(e){}
 if(fromBoot&&!RM){
  var menu=$('#menu');menu.classList.add('reveal');menu.inert=true;
  var r=$('#ready');r.innerHTML='SHADOWBORN SYSTEM ONLINE<br>ALL MODULES READY';r.classList.add('show');
  setTimeout(function(){menu.inert=false},380);
 }

 /* first-time entrance: keep the reveal, then guide camera to checkpoint 01 */
 if(!(pre&&pre>=1&&pre<=MODS.length)){
  if(!RM&&!fromBoot){var m0=$('#menu');if(m0)m0.classList.add('reveal')}
  introTimer=setTimeout(function(){
   introTimer=0;
   go(1);
   if(cps&&cps[0]){
    cps[0].classList.add('intro');
    setTimeout(function(){if(cps&&cps[0])cps[0].classList.remove('intro')},7000);
   }
   showHint(RM?0:10000);
  },RM?0:(fromBoot?2150:2350));
 }

 /* mouse-wheel navigation only inside the desktop circuit interaction area */
 if(trkwrap){
  trkwrap.addEventListener('wheel',function(e){
   if(!isDesktopCircuit()||e.ctrlKey)return;
   e.preventDefault();
   var d=e.deltaY;if(e.deltaMode===1)d*=16;else if(e.deltaMode===2)d*=400;
   if(!d)return;
   var now=performance.now();
   if(now-wheelLock<550){wheelAcc=0;return}
   if(now-wheelLast>200)wheelAcc=0;
   wheelLast=now;wheelAcc+=d;
   if(Math.abs(wheelAcc)>=40){
    var dir=wheelAcc>0?1:-1;wheelAcc=0;wheelLock=now;
    navigate(dir);
   }
  },{passive:false});
  trkwrap.addEventListener('mouseenter',function(){pointerIn=true});
  trkwrap.addEventListener('mouseleave',function(){pointerIn=false});
 }

 /* keyboard navigation while interacting with the circuit */
 document.addEventListener('keydown',function(e){
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!isDesktopCircuit())return;
  var t=e.target;
  if(t&&t.nodeType===1&&t.closest&&t.closest('input,textarea,select,button,a,[contenteditable="true"],[contenteditable=""]'))return;
  var focused=document.activeElement&&trkwrap.contains(document.activeElement);
  if(!pointerIn&&!focused)return;
  if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();navigate(1)}
  else if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();navigate(-1)}
  else if(e.key==='Home'){e.preventDefault();overview()}
 });

 /* keep the camera correct if the circuit re-appears after a preview-mode switch */
 addEventListener('resize',function(){
  if(!isDesktopCircuit())return;
  if(state.ov){setVB(baseVB.slice())}
  else if(state.sel){cancelAnimationFrame(camRAF);setVB(camTarget(state.sel))}
 });

 /* hash anchors still reach the mobile list */
 addEventListener('hashchange',function(){var m=/^#module-(0[1-9])$/.exec(location.hash);if(m){go(+m[1])}});
})();
