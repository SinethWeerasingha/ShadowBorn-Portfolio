/* SHADOWBORN — site-wide settings (data/settings.json): titles, description, SEO / Open Graph tags, favicon,
   logo text, home intro, footer tagline and accent colours. Missing or invalid settings are ignored (defaults stay). */
(function(){
 var HEX=/^#[0-9a-f]{6}$/i;
 SB.loadData('settings').then(function(s){
  if(!s||typeof s!=='object')return;
  var head=document.head,isHome=document.body.dataset.nav==='home';
  function meta(attr,key,val){if(!val)return;var m=head.querySelector('meta['+attr+'="'+key+'"]');if(!m){m=document.createElement('meta');m.setAttribute(attr,key);head.appendChild(m)}m.setAttribute('content',val)}
  if(isHome&&s.siteTitle)document.title=s.siteTitle;
  meta('name','description',s.description);
  meta('property','og:title',s.ogTitle||s.siteTitle);meta('property','og:description',s.description);
  if(s.ogImage)meta('property','og:image',/^https?:/i.test(s.ogImage)?s.ogImage:new URL(SB.url(s.ogImage),location.href).href);
  if(s.favicon){var l=head.querySelector('link[rel~="icon"]');if(!l){l=document.createElement('link');l.rel='icon';head.appendChild(l)}l.href=SB.url(s.favicon)}
  var lb=document.querySelector('#hd .logo b'),ls=document.querySelector('#hd .logo small');
  if(lb&&s.logoText)lb.textContent=s.logoText;if(ls&&s.logoSubtext)ls.textContent=s.logoSubtext;
  var d=document.querySelector('.desc');if(d&&s.homeIntro&&document.body.dataset.nav==='home')d.textContent=s.homeIntro;
  var f=document.querySelector('.sb-footer span:last-child');if(f&&s.footerTagline)f.textContent=s.footerTagline;
  var t=s.theme||{},css='';
  if(HEX.test(t.darkAccentRed))css+=':root{--accent-red:'+t.darkAccentRed+'}';
  if(HEX.test(t.darkAccentOlive))css+=':root{--accent-olive:'+t.darkAccentOlive+'}';
  if(HEX.test(t.lightAccentRed))css+=':root[data-theme=light]{--accent-red:'+t.lightAccentRed+'}';
  if(HEX.test(t.lightAccentOlive))css+=':root[data-theme=light]{--accent-olive:'+t.lightAccentOlive+'}';
  if(css){var st=document.createElement('style');st.id='sb-settings-theme';st.textContent=css;head.appendChild(st)}
 }).catch(function(e){console.warn('[SHADOWBORN] settings.json unavailable',e&&e.message)});
})();
