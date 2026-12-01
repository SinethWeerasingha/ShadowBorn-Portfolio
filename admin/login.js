/* SHADOWBORN admin — sign-in. This page only displays what the server decides: every verification is enforced by the API. */
(function(){
 var $=function(s){return document.querySelector(s)},api=SB.API,csrf=null;
 var body=$('#lg-body'),sub=$('#lg-sub'),msg=$('#lg-msg'),title=$('#lg-title');
 function say(t,ok){if(!t){msg.hidden=true;return}msg.textContent=t;msg.className='msg'+(ok?' ok':'');msg.hidden=false}
 function mk(tag,props,kids){var e=document.createElement(tag);Object.keys(props||{}).forEach(function(k){if(k==='text')e.textContent=props[k];else if(k==='class')e.className=props[k];else e.setAttribute(k,props[k])});(kids||[]).forEach(function(c){e.append(c)});return e}
 function steps(n){[1,2,3].forEach(function(i){var li=$('#s'+i);li.className=i<n?'done':i===n?'on':''})}
 function call(method,path,data){
  return fetch(api+path,{method:method,credentials:'include',headers:Object.assign({'Content-Type':'application/json'},csrf?{'X-CSRF-Token':csrf}:{}),body:data?JSON.stringify(data):undefined})
   .then(function(r){return r.json().catch(function(){return {}}).then(function(j){return {ok:r.ok,status:r.status,data:j}})});
 }
 function codeForm(label,onSubmit,extra){
  var inp=mk('input',{type:'text',inputmode:'numeric',autocomplete:'one-time-code',maxlength:'6',pattern:'[0-9]{6}','aria-label':label,placeholder:'••••••'});
  var btn=mk('button',{class:'btn',type:'submit',text:'Verify'});
  var f=mk('form',{class:'row',novalidate:''},[mk('label',{text:label},[inp]),btn].concat(extra||[]));
  f.addEventListener('submit',function(e){e.preventDefault();var v=inp.value.replace(/\s/g,'');if(!/^\d{6}$/.test(v)){say('Enter the 6-digit code.');return}btn.disabled=true;say('');onSubmit(v).then(function(){btn.disabled=false;inp.value='';inp.focus()})});
  setTimeout(function(){inp.focus()},50);return f;
 }
 function show(){
  body.replaceChildren();say('');
  if(!api){title.textContent='Not configured';sub.textContent='';steps(0);say('The admin API address is not set. Open assets/js/config.js and set SB.API to your Worker URL (see docs/ADMIN_PANEL_SETUP.md).');return}
  var q=new URLSearchParams(location.search).get('error');
  fetch(api+'/auth/status',{credentials:'include'}).then(function(r){return r.json()}).then(function(s){
   csrf=s.csrf||null;
   if(s.stage==='full'){location.replace('index.html');return}
   if(s.stage==='none'||!s.stage){
    steps(1);title.textContent='Sign in';sub.textContent='Step 1 of 3 — verify your GitHub account.';
    if(q==='unauthorized')say('This GitHub account is not authorised for the admin console.');else if(q==='oauth')say('GitHub sign-in could not be completed. Please try again.');
    body.append(mk('a',{class:'btn',href:api+'/auth/github/start',text:'Continue with GitHub'}));return;
   }
   if(s.stage==='github'&&!s.totpEnrolled){return enroll()}
   if(s.stage==='github'){
    steps(2);title.textContent='Authenticator';sub.textContent='Step 2 of 3 — enter the 6-digit code from your authenticator app.';
    body.append(codeForm('Authenticator code',function(code){return call('POST','/auth/totp/verify',{code:code}).then(function(r){if(r.ok)return show();say(r.data.error||'Verification failed.');if(r.status===429)setTimeout(show,1500)})}));return;
   }
   if(s.stage==='totp'){return emailStep(s)}
  }).catch(function(){steps(0);title.textContent='Unavailable';sub.textContent='';say('The admin API could not be reached. Check that the Worker is deployed and SB.API is correct.')});
 }
 function enroll(){
  steps(2);title.textContent='Set up authenticator';sub.textContent='Step 2 of 3 — first-time setup. Scan the QR code with Google Authenticator, Microsoft Authenticator or Authy, then enter the code it shows.';
  call('POST','/auth/totp/enroll/start',{}).then(function(r){
   if(!r.ok){say(r.data.error||'Could not start enrolment.');return}
   var img=mk('img',{alt:'QR code for your authenticator app',src:'data:image/svg+xml;base64,'+btoa(r.data.qrSvg)});
   body.append(mk('div',{class:'qr'},[img]),mk('p',{class:'small',text:'Cannot scan? Enter this key manually (shown once):'}),mk('div',{class:'key',text:r.data.manualKey}),
    codeForm('Code from the app',function(code){return call('POST','/auth/totp/enroll/confirm',{code:code}).then(function(x){if(x.ok)return show();say(x.data.error||'Incorrect code.');if(x.status===429)setTimeout(show,1500)})}));
  });
 }
 function emailStep(s){
  steps(3);title.textContent='E-mail code';sub.textContent='Step 3 of 3 — we send a one-time code to the administrator e-mail address. It expires in 5 minutes and works once.';
  var sendBtn=mk('button',{class:'btn ghost',type:'button',text:'Send code'});
  function send(){sendBtn.disabled=true;say('');return call('POST','/auth/email/send',{}).then(function(r){
   if(r.ok){say('Code sent to '+r.data.to+'.',true);sendBtn.textContent='Resend code';setTimeout(function(){sendBtn.disabled=false},30000)}
   else{say(r.data.error||'Could not send the code.');sendBtn.disabled=false}})}
  sendBtn.addEventListener('click',send);
  var f=codeForm('E-mail code',function(code){return call('POST','/auth/email/verify',{code:code}).then(function(r){if(r.ok){location.replace('index.html');return}say(r.data.error||'Verification failed.');if(r.status===429)setTimeout(show,1800)})},[sendBtn]);
  body.append(f);if(!s.emailSent)send();else sendBtn.textContent='Resend code';
 }
 show();
})();
