/* SHADOWBORN — Module 08 / Contact: enquiry form validation, mailto fallback, optional Formspree, copy-to-clipboard */
SB.withData(['contact'],function(D){
SB.bind(document,D);
'use strict';
const FORM_CONFIG = {
  recipient: (D.contact&&D.contact.email)||SB.EXTERNAL.email,
  submissionMode: "mailto",   // set to "formspree" AND fill formspreeEndpoint to use a backend
  formspreeEndpoint: ""       // e.g. "https://formspree.io/f/yourFormId" (never invent one)
};
const $ = (s, r = document) => r.querySelector(s);
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); };

class FormValidator {
  static RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  static check(field, v) {
    switch (field) {
      case 'name': return v.length < 2 ? 'Enter your name so I know who to reply to.' : '';
      case 'email': return !v ? 'Enter your email address so I can reply.' : !FormValidator.RE.test(v) ? 'Enter a valid email address, like you@example.com.' : '';
      case 'topic': return v ? '' : 'Choose what you are contacting me about.';
      case 'description': return v.length < 10 ? 'Describe your idea or opportunity in a sentence or two.' : '';
      default: return '';
    }
  }
}

class EmailComposer {
  static LABELS = { name: 'Name', email: 'Email', org: 'Organization', topic: 'Topic', title: 'Project title', timeline: 'Timeline', budget: 'Budget', source: 'Found me via' };
  static subject(d) { return `[Portfolio Enquiry] ${d.topic}${d.title ? ' - ' + d.title : ''} (${d.name})`; }
  static body(d) {
    const L = EmailComposer.LABELS;
    const details = Object.keys(L).filter(k => d[k]).map(k => `${L[k]}: ${d[k]}`).join('\n');
    return `Hi Sineth,\n\nI'm contacting you about: ${d.topic}\n\nPROJECT DESCRIPTION\n${d.description}\n\nDETAILS\n${details}` +
      (d.extra ? `\n\nADDITIONAL INFORMATION\n${d.extra}` : '') + `\n\n(Prepared with the SHADOWBORN project enquiry form)`;
  }
  static text(d) { return `To: ${FORM_CONFIG.recipient}\nSubject: ${EmailComposer.subject(d)}\n\n${EmailComposer.body(d)}`; }
  static href(d) {
    const nl = s => encodeURIComponent(s.replace(/\n/g, '\r\n'));
    return `mailto:${FORM_CONFIG.recipient}?subject=${encodeURIComponent(EmailComposer.subject(d))}&body=${nl(EmailComposer.body(d))}`;
  }
}

class ContactManager {
  constructor() { $('#copy').addEventListener('click', e => ContactManager.copy(FORM_CONFIG.recipient, e.currentTarget, 'EMAIL COPIED ✓', 'Email address copied.')); }
  static async copy(text, btn, okLabel, okMsg) {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (_) { ok = false; }
    toast(ok ? okMsg : 'Copy failed. Please select and copy it manually.');
    const o = btn.textContent; btn.textContent = ok ? okLabel : 'COPY FAILED';
    setTimeout(() => { btn.textContent = o; }, 2000);
  }
}

class FormManager {
  constructor() {
    this.f = $('#enq'); this.btn = $('#send'); this.busy = false; this.last = null;
    this.f.addEventListener('submit', e => { e.preventDefault(); this.submit(); });
    this.f.addEventListener('blur', e => { if (e.target.required && e.target.value) this.validateField(e.target); }, true);
    this.f.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') this.validateField(e.target); });
    $('#again').addEventListener('click', () => this.last && (location.href = EmailComposer.href(this.last)));
    $('#copydraft').addEventListener('click', e => this.last && ContactManager.copy(EmailComposer.text(this.last), e.currentTarget, 'DRAFT COPIED ✓', 'Draft text copied.'));
  }
  static get useBackend() { return FORM_CONFIG.submissionMode === 'formspree' && /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(FORM_CONFIG.formspreeEndpoint); }
  data() { const d = {}; new FormData(this.f).forEach((v, k) => { d[k] = String(v).trim(); }); return d; }
  validateField(el) {
    const msg = FormValidator.check(el.name, el.value.trim());
    $('#e-' + el.name).textContent = msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  validate() {
    let first = null;
    ['name', 'email', 'topic', 'description'].forEach(n => { const el = this.f.elements[n]; if (!this.validateField(el) && !first) first = el; });
    if (first) first.focus();
    return !first;
  }
  show(type, title, msg, acts) {
    const s = $('#status'); s.className = 'status ' + type; s.hidden = false;
    $('#st-t').textContent = title; $('#st-m').textContent = msg; $('#st-a').hidden = !acts;
    s.focus();
  }
  setBusy(b, backend) {
    this.busy = b; this.btn.disabled = b; this.btn.setAttribute('aria-busy', String(b));
    this.btn.firstElementChild.textContent = b ? (backend ? 'SENDING…' : 'PREPARING DRAFT…') : 'SEND PROJECT ENQUIRY';
  }
  async submit() {
    if (this.busy || this.f.elements._gotcha.value) return;
    if (!this.validate()) { this.show('bad', 'Fix the highlighted fields', 'Some required details are missing or invalid. Everything you entered has been kept.', false); return; }
    const d = this.data(), backend = FormManager.useBackend; this.last = d; this.setBusy(true, backend);
    if (backend) {
      try {
        const r = await fetch(FORM_CONFIG.formspreeEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...d, _subject: EmailComposer.subject(d) }) });
        let j = {}; try { j = await r.json(); } catch (_) {}
        if (!r.ok) throw new Error((j.errors || []).map(x => x.message).join(', ') || 'The form service returned an error (' + r.status + ').');
        this.f.reset(); this.f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
        this.show('ok', 'Enquiry delivered', 'The form service confirmed it received your enquiry. I’ll reply by email.', false);
      } catch (err) {
        this.show('bad', 'Your enquiry was not delivered', (err.message || 'Network error') + ' Your entries are still here. You can retry, or use an email draft instead.', true);
      }
      this.setBusy(false, true);
    } else {
      const href = EmailComposer.href(this.last);
      this.show('info', 'Your email draft is ready', 'Please send it from your email application to complete the enquiry. Nothing has been sent yet.' + (href.length > 1900 ? ' The draft is long, so if your email app trims it, use COPY DRAFT TEXT.' : ''), true);
      location.href = href;
      setTimeout(() => this.setBusy(false, false), 1500);
    }
  }
}

new FormManager(); new ContactManager();
});
