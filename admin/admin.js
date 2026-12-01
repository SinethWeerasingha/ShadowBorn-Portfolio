/* SHADOWBORN admin console. All authorisation happens in the API: this file only renders data the API returns and sends
   changes back. It never holds GitHub tokens or secrets, and builds the page with textContent (no HTML injection). */
(function () {
  'use strict';
  var API = SB.API, $ = function (s, r) { return (r || document).querySelector(s); };
  var S = { csrf: null, schemas: {}, names: [], user: '', loaded: {}, work: {}, base: {}, failed: {}, mediaCache: null, drafts: [] };
  var LABEL = { about: 'About Me', journey: 'Journey', education: 'Education', work: 'Work Experience', 'engineering-lab': 'Engineering Lab', photography: 'Photography', games: 'Game Studio', contact: 'Contact', hobbies: 'Hobbies', settings: 'Site Settings' };
  var UPFOLDER = { about: 'profile', journey: 'img', education: 'certificates', work: 'img', 'engineering-lab': 'projects', photography: 'photography/other', games: 'games/grid-fall', hobbies: 'hobbies/f1', settings: 'img', contact: 'img' };
  var FOLDERS = ['profile', 'projects', 'img', 'certificates', 'photography/portraits', 'photography/events', 'photography/birthdays', 'photography/automotive', 'photography/wildlife', 'photography/conceptual', 'photography/other', 'games/grid-fall', 'games/last-signal', 'games/iron-front', 'hobbies/f1', 'hobbies/pubg', 'hobbies/other'];

  /* ---------- small helpers ---------- */
  function h(tag, props) {
    var e = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k === 'on') Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); }); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null || c === false) continue; if (Array.isArray(c)) c.forEach(function (x) { if (x) e.append(x); }); else e.append(c); }
    return e;
  }
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  function toast(msg, bad) { var t = h('div', { class: 'toast' + (bad ? ' err' : ''), role: bad ? 'alert' : 'status', text: msg }); $('#toasts').append(t); setTimeout(function () { t.remove(); }, bad ? 9000 : 4500); }
  function bytes(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }

  function api(method, path, data) {
    return fetch(API + path, { method: method, credentials: 'include', headers: Object.assign({ 'Content-Type': 'application/json' }, S.csrf ? { 'X-CSRF-Token': S.csrf } : {}), body: data !== undefined ? JSON.stringify(data) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) { sessionLost(); throw { status: 401, message: 'Your session has ended.' }; }
        if (!r.ok) throw { status: r.status, message: j.error || ('Request failed (' + r.status + ')'), errors: j.errors, extra: j };
        return j; }); }, function () { throw { status: 0, message: 'Cannot reach the admin API.' }; });
  }
  var lostShown = false;
  function sessionLost() {
    if (lostShown) return; lostShown = true;
    dialog(h('div', {}, h('h3', { text: 'Session ended' }), h('p', { text: 'Your session expired or was revoked. Unsaved edits are still on this page. Sign in again in a new tab, then come back and press Save.' }),
      h('div', { class: 'dlg-acts' }, h('a', { class: 'btn pri', href: 'login.html', target: '_blank', rel: 'noopener', text: 'Sign in again' }), h('button', { class: 'btn', type: 'button', on: { click: function () { lostShown = false; closeDialog(); } }, text: 'Dismiss' }))));
  }
  var dlg = $('#dlg');
  function dialog(content) { dlg.replaceChildren(content); if (!dlg.open) dlg.showModal(); }
  function closeDialog() { if (dlg.open) dlg.close(); }
  function confirmBox(title, msg, okLabel, danger) {
    return new Promise(function (res) {
      var done = function (v) { closeDialog(); res(v); };
      dialog(h('div', {}, h('h3', { text: title }), h('p', { text: msg }), h('div', { class: 'dlg-acts' },
        h('button', { class: 'btn', type: 'button', on: { click: function () { done(false); } }, text: 'Cancel' }),
        h('button', { class: 'btn ' + (danger ? 'dng' : 'pri'), type: 'button', on: { click: function () { done(true); } }, text: okLabel || 'Confirm' }))));
      dlg.addEventListener('cancel', function () { res(false); }, { once: true });
    });
  }

  /* ---------- schema-driven form renderer ---------- */
  function defaultFor(s) {
    switch (s.type) {
      case 'text': case 'textarea': case 'url': case 'email': case 'image': case 'color': return '';
      case 'number': return 0; case 'boolean': return false; case 'select': return s.options[0];
      case 'tags': case 'paragraphs': case 'images': case 'rows': case 'list': return [];
      case 'json': return null;
      case 'object': { var o = {}; Object.keys(s.fields).forEach(function (k) { var f = s.fields[k]; if (f.type !== 'json' && !f.hidden) o[k] = defaultFor(f); }); return o; }
    }
  }
  var rowLen = new WeakMap();
  function fld(label, path, control, extraClass) { var w = h('div', { class: 'f ' + (extraClass || ''), 'data-path': path }, h('label', { text: label }), control); return w; }

  function render(s, parent, key, path, onChange) {
    var present = parent[key] !== undefined, val = present ? parent[key] : defaultFor(s);
    var set = function (v) { parent[key] = v; onChange(); };
    switch (s.type) {
      case 'text': case 'url': case 'email': {
        var i = h('input', { type: s.type === 'text' ? 'text' : s.type, value: val == null ? '' : val, maxlength: s.max || (s.type === 'text' ? 300 : 500), autocomplete: 'off', on: { input: function () { set(i.value); } } });
        var wrap = fld(s.label + (s.required ? ' *' : ''), path, i); i.id = 'f-' + path; wrap.firstChild.setAttribute('for', i.id); return wrap; }
      case 'textarea': { var t = h('textarea', { maxlength: s.max || 5000, on: { input: function () { set(t.value); } } }); t.value = val || ''; t.id = 'f-' + path; var w = fld(s.label, path, t); w.firstChild.setAttribute('for', t.id); return w; }
      case 'number': { var n = h('input', { type: 'number', step: 'any', value: val == null ? '' : val, on: { input: function () { set(n.value === '' ? null : Number(n.value)); } } }); n.id = 'f-' + path; var wn = fld(s.label, path, n); wn.firstChild.setAttribute('for', n.id); return wn; }
      case 'boolean': { var c = h('input', { type: 'checkbox', checked: !!val, on: { change: function () { set(c.checked); } } }); return h('div', { class: 'f', 'data-path': path }, h('label', { class: 'chk' }, c, document.createTextNode(s.label))); }
      case 'select': { var sel = h('select', { on: { change: function () { set(sel.value); } } }); s.options.forEach(function (o) { sel.append(h('option', { value: o, text: o === '' ? '(none)' : o })); }); sel.value = val; sel.id = 'f-' + path; var ws = fld(s.label, path, sel); ws.firstChild.setAttribute('for', sel.id); return ws; }
      case 'color': { var ci = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val) ? val : '#e34234', on: { input: function () { set(ci.value); } } }), cl = h('button', { class: 'btn sm', type: 'button', text: 'Use default', on: { click: function () { set(''); ci.value = '#e34234'; st.textContent = '(default)'; } } }), st = h('span', { class: 'muted mono', text: val || '(default)' });
        ci.addEventListener('input', function () { st.textContent = ci.value; }); return h('div', { class: 'f', 'data-path': path }, h('span', { class: 'lab', text: s.label }), h('div', { style: 'display:flex;gap:10px;align-items:center' }, ci, st, cl)); }
      case 'image': return imageField(s, val, set, path);
      case 'tags': return tagsField(s, val, set, path);
      case 'paragraphs': case 'images': return stackField(s, parent, key, path, onChange);
      case 'rows': return rowsField(s, parent, key, path, onChange);
      case 'json': return jsonField(s, val, set, path);
      case 'object': {
        if (!present && key !== 'v') parent[key] = {}; var obj = parent[key] === undefined ? (parent[key] = {}) : parent[key];
        var fs = h('fieldset', { 'data-path': path }, h('legend', { text: s.label || key }));
        Object.keys(s.fields).forEach(function (k) { var f = s.fields[k]; if (f.hidden) return; fs.append(render(f, obj, k, path ? path + '.' + k : k, onChange)); });
        return fs; }
      case 'list': return listField(s, parent, key, path, onChange);
    }
    return h('p', { text: 'Unsupported field' });
  }

  function imageField(s, val, set, path) {
    var inp = h('input', { type: 'text', value: val || '', placeholder: 'assets/…', 'aria-label': s.label, on: { input: function () { set(inp.value); upd(); } } });
    var th = h('div', { class: 'th', text: 'NO IMAGE' });
    function upd() { th.replaceChildren(); var v = inp.value; if (/^assets\/.+\.(jpe?g|png|webp|gif)$/i.test(v)) { var im = h('img', { alt: '', src: '../' + v, on: { error: function () { th.textContent = 'NOT LIVE YET'; } } }); th.append(im); } else th.textContent = v ? 'FILE' : 'NO IMAGE'; }
    upd();
    var acts = h('div', { class: 'acts' }, h('button', { class: 'btn sm', type: 'button', text: 'Choose / upload', on: { click: function () { openPicker(function (p) { inp.value = p; set(p); upd(); }); } } }), h('button', { class: 'btn sm', type: 'button', text: 'Clear', on: { click: function () { inp.value = ''; set(''); upd(); } } }));
    return h('div', { class: 'f', 'data-path': path }, h('label', { text: s.label + (s.required ? ' *' : '') }), h('div', { class: 'img' }, th, h('div', {}, inp, acts)));
  }
  function tagsField(s, val, set, path) {
    var list = Array.isArray(val) ? val.slice() : [], box = h('div', { class: 'chips' }), inp = h('input', { type: 'text', 'aria-label': 'Add ' + s.label, placeholder: 'Type and press Enter' });
    function draw() { box.replaceChildren(); list.forEach(function (t, i) { box.append(h('span', { class: 'chip' }, document.createTextNode(t), h('button', { type: 'button', 'aria-label': 'Remove ' + t, text: '✕', on: { click: function () { list.splice(i, 1); set(list.slice()); draw(); } } }))); }); box.append(inp); }
    function add() { var v = inp.value.replace(/,$/, '').trim(); if (v && list.indexOf(v) < 0) { list.push(v); set(list.slice()); } inp.value = ''; draw(); inp.focus(); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !inp.value && list.length) { list.pop(); set(list.slice()); draw(); inp.focus(); } });
    inp.addEventListener('blur', function () { if (inp.value.trim()) add(); });
    draw(); return h('div', { class: 'f', 'data-path': path }, h('span', { class: 'lab', text: s.label }), box);
  }
  function stackField(s, parent, key, path, onChange) {
    if (!Array.isArray(parent[key])) parent[key] = [];
    var arr = parent[key], box = h('div', {}), isImg = s.type === 'images';
    function draw() {
      box.replaceChildren();
      arr.forEach(function (v, i) {
        var row;
        if (isImg) { var holder = { v: v }; row = imageField({ label: s.label + ' ' + (i + 1) }, v, function (nv) { arr[i] = nv; onChange(); }, path + '[' + i + ']'); }
        else { var ta = h('textarea', { 'aria-label': s.label + ' ' + (i + 1), maxlength: 2000, on: { input: function () { arr[i] = ta.value; onChange(); } } }); ta.value = v; ta.style.minHeight = '64px'; row = h('div', { class: 'f', 'data-path': path + '[' + i + ']' }, ta); }
        box.append(h('div', { style: 'display:grid;grid-template-columns:1fr auto;gap:8px;align-items:start' }, row, h('div', { class: 'tools' },
          h('button', { type: 'button', 'aria-label': 'Move up', text: '▲', on: { click: function () { if (i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); onChange(); draw(); } } } }),
          h('button', { type: 'button', 'aria-label': 'Move down', text: '▼', on: { click: function () { if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); onChange(); draw(); } } } }),
          h('button', { type: 'button', 'aria-label': 'Remove', text: '✕', on: { click: function () { arr.splice(i, 1); onChange(); draw(); } } }))));
      });
      box.append(h('button', { class: 'btn sm', type: 'button', text: '+ Add', on: { click: function () { arr.push(''); onChange(); draw(); } } }));
    }
    draw(); return h('div', { class: 'f', 'data-path': path }, h('span', { class: 'lab', text: s.label }), box);
  }
  function rowsField(s, parent, key, path, onChange) {
    if (!Array.isArray(parent[key])) parent[key] = [];
    var arr = parent[key], wrap = h('div', { class: 'rows' }), cols = s.cols;
    var numeric = cols.map(function (_, j) { return arr.some(function (r) { return r && (typeof r[j] === 'number' || (r[j] === null && j > 0)); }); });
    arr.forEach(function (r) { if (!rowLen.has(r)) rowLen.set(r, r.length); });
    function draw() {
      var tb = h('tbody', {});
      arr.forEach(function (r, i) {
        var tr = h('tr', {});
        cols.forEach(function (_, j) {
          var inp = h('input', { type: 'text', 'aria-label': cols[j] + ' row ' + (i + 1), value: r[j] == null ? '' : r[j], on: { input: function () {
            var v = inp.value; while (r.length <= j) r.push('');
            r[j] = numeric[j] ? (v.trim() === '' ? null : (/^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v)) : v;
            var min = rowLen.get(r) || 1; while (r.length > min && (r[r.length - 1] === '' || r[r.length - 1] === null) && r.length > j + 1) r.pop(); onChange(); } } });
          tr.append(h('td', {}, inp));
        });
        tr.append(h('td', {}, h('button', { class: 'btn sm', type: 'button', 'aria-label': 'Delete row ' + (i + 1), text: '✕', on: { click: function () { arr.splice(i, 1); onChange(); draw(); } } })));
        tb.append(tr);
      });
      wrap.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, cols.map(function (c) { return h('th', { text: c }); }), h('th', { text: '' }))), tb));
    }
    draw();
    return h('div', { class: 'f', 'data-path': path }, h('span', { class: 'lab', text: s.label }), wrap, h('button', { class: 'btn sm', type: 'button', style: 'margin-top:8px', text: '+ Add row', on: { click: function () { var r = cols.map(function () { return ''; }); rowLen.set(r, cols.length); arr.push(r); onChange(); draw(); } } }));
  }
  function jsonField(s, val, set, path) {
    var ta = h('textarea', { class: 'js', spellcheck: 'false', 'aria-label': s.label }); ta.value = val === undefined || val === null ? '' : JSON.stringify(val, null, 2);
    var msg = h('span', { class: 'muted mono' });
    ta.addEventListener('input', function () { var v = ta.value.trim(); if (!v) { set(null); msg.textContent = ''; return; } try { set(JSON.parse(v)); msg.textContent = ''; } catch (e) { msg.textContent = 'Invalid JSON — not applied yet'; } });
    return h('div', { class: 'f', 'data-path': path }, h('label', { text: s.label }), ta, msg);
  }
  function listField(s, parent, key, path, onChange) {
    if (!Array.isArray(parent[key])) parent[key] = [];
    var arr = parent[key], box = h('div', {}), item = s.item, hasOrder = item.fields && item.fields.order;
    function renumber() { if (hasOrder) arr.forEach(function (it, i) { it.order = i + 1; }); }
    function draw() {
      box.replaceChildren();
      arr.forEach(function (it, i) {
        var title = (it && it[s.titleField]) || '', d = h('details', { class: 'item', 'data-path': path + '[' + i + ']' });
        var sum = h('summary', {}, h('span', { class: 'n', text: String(i + 1).padStart(2, '0') }), h('span', { class: 't', text: title || '(untitled ' + s.itemLabel + ')' }), h('span', { class: 'tools' },
          h('button', { type: 'button', 'aria-label': 'Move up', text: '▲', on: { click: function (e) { e.preventDefault(); if (i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); renumber(); onChange(); draw(); } } } }),
          h('button', { type: 'button', 'aria-label': 'Move down', text: '▼', on: { click: function (e) { e.preventDefault(); if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); renumber(); onChange(); draw(); } } } }),
          h('button', { type: 'button', 'aria-label': 'Duplicate', text: '⧉', on: { click: function (e) { e.preventDefault(); arr.splice(i + 1, 0, clone(it)); renumber(); onChange(); draw(); } } }),
          h('button', { type: 'button', 'aria-label': 'Delete', text: '✕', on: { click: function (e) { e.preventDefault(); confirmBox('Delete ' + s.itemLabel + '?', '“' + (title || 'Untitled') + '” will be removed from this list. You can still discard all unsaved changes before publishing.', 'Delete', true).then(function (ok) { if (ok) { arr.splice(i, 1); renumber(); onChange(); draw(); } }); } } })));
        var body = h('div', { class: 'body' });
        Object.keys(item.fields).forEach(function (k) { var f = item.fields[k]; if (f.hidden) return; body.append(render(f, it, k, path + '[' + i + '].' + k, function () { var t = it[s.titleField]; sum.querySelector('.t').textContent = t || '(untitled ' + s.itemLabel + ')'; onChange(); })); });
        d.append(sum, body); box.append(d);
      });
      box.append(h('button', { class: 'btn', type: 'button', text: '+ Add ' + s.itemLabel, on: { click: function () { var n = defaultFor(item); arr.push(n); renumber(); onChange(); draw(); var all = box.querySelectorAll('details'); var last = all[all.length - 1]; if (last) { last.open = true; last.scrollIntoView({ block: 'center' }); } } } }));
    }
    draw(); return h('div', { class: 'f', 'data-path': path }, h('h2', { class: 'sec', text: s.label }), box);
  }

  /* ---------- media picker + upload ---------- */
  function loadMedia(force) { if (S.mediaCache && !force) return Promise.resolve(S.mediaCache); return api('GET', '/api/media').then(function (r) { S.mediaCache = r.files; return r.files; }); }
  function optimise(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return resolve({ blob: file, name: file.name });
      createImageBitmap(file).then(function (bm) {
        var max = 2400, sc = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * sc); c.height = Math.round(bm.height * sc);
        c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
        c.toBlob(function (b) { if (b && b.size < file.size) resolve({ blob: b, name: file.name.replace(/\.[^.]+$/, '') + '.webp' }); else resolve({ blob: file, name: file.name }); }, 'image/webp', 0.85);
      }, function () { resolve({ blob: file, name: file.name }); });
    });
  }
  function toB64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(blob); }); }
  function upload(file, folder, overwrite) {
    return optimise(file).then(function (o) { return toB64(o.blob).then(function (b64) { return api('POST', '/api/media', { folder: folder, filename: o.name, dataBase64: b64, overwrite: !!overwrite }); }); });
  }
  function uploadControls(defaultFolder, after) {
    var folder = h('select', { 'aria-label': 'Upload folder' }); FOLDERS.forEach(function (f) { folder.append(h('option', { value: f, text: 'assets/' + f })); }); folder.value = defaultFolder || 'img';
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,application/pdf', multiple: true, 'aria-label': 'Files to upload' });
    var btn = h('button', { class: 'btn pri', type: 'button', text: 'Upload & commit', on: { click: function () {
      var files = [].slice.call(file.files); if (!files.length) { toast('Choose a file first.', true); return; }
      btn.disabled = true; var n = 0;
      files.reduce(function (p, f) { return p.then(function () { return upload(f, folder.value).then(function (r) { n++; toast('Uploaded ' + r.path + ' (' + bytes(r.size) + ') — commit ' + r.commit.sha.slice(0, 7)); S.lastUploaded = r.path; }, function (e) { toast(f.name + ': ' + e.message, true); }); }); }, Promise.resolve())
        .then(function () { btn.disabled = false; file.value = ''; S.mediaCache = null; if (n && after) after(); });
    } } });
    return h('div', { class: 'up' }, h('div', {}, h('div', { class: 'f' }, h('label', { text: 'Folder' }), folder), h('div', { class: 'f', style: 'margin:0' }, h('label', { text: 'Image (optimised to WebP ≤ 2400 px automatically) — max 6 MB' }), file)), btn);
  }
  function openPicker(onPick) {
    var grid = h('div', { class: 'media' }), q = h('input', { type: 'text', placeholder: 'Filter by name…', 'aria-label': 'Filter images' });
    function draw(files) { grid.replaceChildren(); var f = q.value.toLowerCase(); files.filter(function (x) { return /\.(jpe?g|png|webp|gif)$/i.test(x.path) && x.path.toLowerCase().indexOf(f) >= 0; }).forEach(function (x) {
      grid.append(h('div', { class: 'm' }, h('div', { class: 'pv' }, h('img', { alt: '', src: '../' + x.path, loading: 'lazy', on: { error: function (e) { e.target.replaceWith(document.createTextNode('NOT LIVE YET')); } } })), h('div', { class: 'i' }, document.createTextNode(x.path), h('div', { class: 'a' }, h('button', { class: 'btn sm pri', type: 'button', text: 'Select', on: { click: function () { closeDialog(); onPick(x.path); } } })))));
    }); if (!grid.children.length) grid.append(h('p', { class: 'muted', text: 'No images match. Upload one above.' })); }
    var files = [];
    q.addEventListener('input', function () { draw(files); });
    var pick = h('div', { class: 'pick' }, h('h3', { text: 'Choose an image' }), uploadControls(UPFOLDER[currentId] || 'img', function () { refresh(true); }), h('div', { class: 'pick' }, q), grid, h('div', { class: 'dlg-acts' }, h('button', { class: 'btn', type: 'button', text: 'Close', on: { click: closeDialog } })));
    function refresh(force) { loadMedia(force).then(function (f) { files = f; draw(f); }, function (e) { grid.textContent = e.message; }); }
    dialog(pick); refresh(false);
  }

  /* ---------- editors ---------- */
  var currentId = 'dashboard';
  function isDirty(n) { return S.work[n] !== undefined && !same(S.work[n], S.base[n]); }
  function anyDirty() { return S.names.some(isDirty); }
  function refreshChrome() {
    var dirty = S.names.filter(isDirty).length, server = S.drafts.length, p = $('#pend');
    var total = new Set(S.names.filter(isDirty).concat(S.drafts.map(function (d) { return d.name; }))).size;
    p.hidden = !total; p.textContent = total + ' pending change' + (total === 1 ? '' : 's');
    document.querySelectorAll('.side a[data-id]').forEach(function (a) { var n = a.dataset.id, dot = a.querySelector('.dot'); if (dot) dot.remove(); if (S.names.indexOf(n) < 0) return; if (isDirty(n)) a.append(h('span', { class: 'dot', title: 'Unsaved changes' })); else if (S.drafts.some(function (d) { return d.name === n; })) a.append(h('span', { class: 'dot draft', title: 'Saved draft' })); });
  }
  function loadContent(name) {
    if (S.loaded[name]) return Promise.resolve(S.loaded[name]);
    return api('GET', '/api/content/' + name).then(function (r) {
      S.loaded[name] = r; var src = (r.draft && r.draft.data) || (r.published && r.published.data) || defaultFor(S.schemas[name].root);
      S.work[name] = clone(src); S.base[name] = clone(src); return r;
    });
  }
  function badge(name) {
    var st = isDirty(name) ? ['unsaved', 'Unsaved changes'] : S.failed[name] ? ['failed', 'Publishing failed'] : (S.loaded[name] && S.loaded[name].draft) ? ['draft', 'Saved draft — not published'] : ['published', 'Published'];
    return h('span', { class: 'badge ' + st[0], text: st[1] });
  }
  function showErrors(host, errors, msg) {
    var old = host.querySelector('.errs'); if (old) old.remove(); document.querySelectorAll('.err').forEach(function (e) { e.classList.remove('err'); });
    if (!errors || !errors.length) return;
    var ul = h('ul', {}); errors.forEach(function (e) { ul.append(h('li', { text: e.path + ': ' + e.message })); });
    host.prepend(h('div', { class: 'errs', role: 'alert' }, h('strong', { text: msg || 'Please fix these fields:' }), ul));
    errors.forEach(function (e) { var el = host.querySelector('[data-path="' + e.path.replace(/"/g, '') + '"]'); if (el) { el.classList.add('err'); var d = el.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); } } });
  }
  function editor(name) {
    var view = $('#view'); view.replaceChildren(h('p', { class: 'muted', text: 'Loading…' }));
    return loadContent(name).then(function () {
      var sch = S.schemas[name], root = { v: S.work[name] }, form = h('div', {}), st = h('span', {}), host = h('div', {});
      function paint() { st.replaceChildren(badge(name)); refreshChrome(); }
      function changed() { paint(); }
      function save() { return api('PUT', '/api/draft/' + name, { data: S.work[name] }).then(function (r) { S.loaded[name].draft = { data: clone(S.work[name]), savedAt: r.savedAt }; S.base[name] = clone(S.work[name]); delete S.failed[name]; return api('GET', '/api/drafts').then(function (d) { S.drafts = d.drafts; }); }).then(function () { showErrors(host, []); paint(); toast('Draft saved.'); }, function (e) { if (e.errors) showErrors(host, e.errors, e.message + ':'); toast(e.message, true); throw e; }); }
      function publish() { return save().then(function () { return confirmBox('Publish “' + LABEL[name] + '”?', 'This commits data/' + name + '.json to the repository and updates the live site after GitHub Pages rebuilds (usually within a minute).', 'Publish now'); }).then(function (ok) { if (!ok) return; return publishNames([name]); }, function () { }); }
      var bar = h('div', { class: 'bar' }, st, h('span', { class: 'sp' }),
        h('button', { class: 'btn', type: 'button', text: 'Discard changes', on: { click: function () { confirmBox('Discard changes?', 'Unsaved edits' + (S.loaded[name].draft ? ' and the saved draft' : '') + ' will be thrown away and the published content restored.', 'Discard', true).then(function (ok) { if (!ok) return; (S.loaded[name].draft ? api('DELETE', '/api/draft/' + name) : Promise.resolve()).then(function () { delete S.loaded[name]; delete S.work[name]; delete S.base[name]; return api('GET', '/api/drafts'); }).then(function (d) { S.drafts = d.drafts; refreshChrome(); toast('Changes discarded.'); editor(name); }, function (e) { toast(e.message, true); }); }); } } }),
        h('button', { class: 'btn', type: 'button', text: 'Preview', on: { click: function () { (isDirty(name) ? save() : Promise.resolve()).then(function () { if (!S.loaded[name].draft) { toast('Nothing to preview: no draft differs from the published content.'); return; } window.open('../' + (S.schemas[name].module === 'index.html' ? 'index.html' : 'modules/' + S.schemas[name].module) + '?preview=1', '_blank', 'noopener'); }, function () { }); } } }),
        h('button', { class: 'btn', type: 'button', text: 'Save draft', on: { click: function () { save().catch(function () { }); } } }),
        h('button', { class: 'btn pri', type: 'button', text: 'Publish changes', on: { click: function () { publish(); } } }));
      form.append(render(sch.root, root, 'v', '', changed)); paint();
      view.replaceChildren(h('h1', { text: LABEL[name] }), h('p', { class: 'lead', text: 'Edit the content below. “Save draft” stores it privately; “Publish changes” commits it to the repository. Nothing goes live until you publish.' }), bar, host, form);
    }, function (e) { view.replaceChildren(h('h1', { text: LABEL[name] }), h('div', { class: 'errs', role: 'alert', text: e.message })); });
  }
  function publishNames(names) {
    return api('POST', '/api/publish', { names: names }).then(function (r) {
      names.forEach(function (n) { delete S.failed[n]; if (S.loaded[n]) { S.loaded[n].draft = null; S.loaded[n].published = { data: clone(S.work[n]) }; } });
      return api('GET', '/api/drafts').then(function (d) { S.drafts = d.drafts; refreshChrome(); toast('Published. Commit ' + r.commit.sha.slice(0, 7) + ' created on GitHub.'); if (currentId) route(); return r; });
    }, function (e) { names.forEach(function (n) { S.failed[n] = true; }); toast('Publishing failed: ' + e.message + '. Your draft is preserved.', true); if (e.errors) toast(e.errors.map(function (x) { return x.path + ': ' + x.message; }).slice(0, 3).join(' · '), true); refreshChrome(); throw e; });
  }

  /* ---------- other views ---------- */
  var TYPE = { login_success: 'Signed in', login_rejected: 'Rejected sign-in (unauthorised GitHub account)', github_verified: 'GitHub verified', verification_failed: 'Failed verification', totp_enrolled: 'Authenticator enrolled', email_code_sent: 'E-mail code sent', logout: 'Signed out', draft_saved: 'Draft saved', draft_discarded: 'Draft discarded', published: 'Published', publish_failed: 'Publishing failed', media_uploaded: 'Image uploaded', media_deleted: 'Image deleted', sessions_revoked: 'All sessions revoked' };
  function describe(a) { var d = a.detail || {}, bits = []; if (d.content) bits.push([].concat(d.content).join(', ')); if (d.step) bits.push(d.step); if (d.path) bits.push(d.path); if (d.commit) bits.push('commit ' + d.commit); if (d.error) bits.push(d.error); return (TYPE[a.type] || a.type) + (bits.length ? ' — ' + bits.join(' · ') : ''); }
  function actTable(entries) { var tb = h('tbody', {}); entries.forEach(function (a) { tb.append(h('tr', {}, h('td', { text: new Date(a.at).toLocaleString() }), h('td', { text: describe(a) }))); }); if (!entries.length) tb.append(h('tr', {}, h('td', { colspan: 2, text: 'No activity yet.' }))); return h('table', { class: 'log' }, h('thead', {}, h('tr', {}, h('th', { text: 'When' }), h('th', { text: 'Event' }))), tb); }
  function card(k, v, s, sm) { return h('div', { class: 'card' }, h('div', { class: 'k', text: k }), h('div', { class: 'v' + (sm ? ' sm' : ''), text: v == null ? '—' : String(v) }), s ? h('div', { class: 's', text: s }) : null); }
  function dashboard() {
    var view = $('#view'); view.replaceChildren(h('p', { class: 'muted', text: 'Loading…' }));
    return api('GET', '/api/dashboard').then(function (d) {
      var pub = d.publishing, local = S.names.filter(isDirty), pending = new Set(d.pendingDrafts.concat(local));
      var status = !pub ? 'No publishing yet' : pub.ok ? 'Published' : 'Last publish failed';
      view.replaceChildren(h('h1', { text: 'Dashboard' }), h('p', { class: 'lead', text: 'Live data from your repository and this admin API.' }),
        h('div', { class: 'grid' }, card('Website', d.site.name, d.site.repository + ' · ' + d.site.branch, true), card('Publishing status', status, pub ? new Date(pub.at).toLocaleString() + (pub.ok && pub.commit ? ' · ' + pub.commit.sha.slice(0, 7) : pub.error ? ' · ' + pub.error : '') : '', true),
          card('Last successful update', d.lastUpdate ? new Date(d.lastUpdate.date).toLocaleString() : '—', d.lastUpdate ? d.lastUpdate.message : '', true), card('Projects', d.counts.projects), card('Photography items', d.counts.photos), card('Games', d.counts.games), card('Journey entries', d.counts.journey), card('Managed sections', d.counts.sections), card('Pending changes', pending.size, pending.size ? Array.from(pending).map(function (n) { return LABEL[n]; }).join(', ') : 'none', false)),
        h('div', { class: 'panel', style: 'margin-top:18px' }, h('h2', { class: 'sec', text: 'Recent admin activity' }), actTable(d.recent), h('p', {}, h('a', { class: 'btn sm', href: '#/security', text: 'Full activity log' }))));
    }, function (e) { view.replaceChildren(h('h1', { text: 'Dashboard' }), h('div', { class: 'errs', role: 'alert', text: e.message })); });
  }
  function mediaView() {
    var view = $('#view'); view.replaceChildren(h('p', { class: 'muted', text: 'Loading…' }));
    return loadMedia(true).then(function (files) {
      var grid = h('div', { class: 'media' });
      files.forEach(function (f) {
        var used = f.usedBy.length ? h('div', { class: 'u', text: 'Used by: ' + f.usedBy.map(function (n) { return LABEL[n]; }).join(', ') }) : h('div', { class: 'un', text: 'Not used by any content' });
        grid.append(h('div', { class: 'm' }, h('div', { class: 'pv' }, /\.pdf$/i.test(f.path) ? document.createTextNode('PDF') : h('img', { alt: '', src: '../' + f.path, loading: 'lazy', on: { error: function (e) { e.target.replaceWith(document.createTextNode('NOT LIVE YET')); } } })),
          h('div', { class: 'i' }, document.createTextNode(f.path), h('div', { class: 'mono muted', text: bytes(f.size) }), used, h('div', { class: 'a' },
            h('button', { class: 'btn sm', type: 'button', text: 'Copy path', on: { click: function () { (navigator.clipboard ? navigator.clipboard.writeText(f.path) : Promise.reject()).then(function () { toast('Copied ' + f.path); }, function () { toast(f.path); }); } } }),
            h('button', { class: 'btn sm dng', type: 'button', text: 'Delete', on: { click: function () { deleteMedia(f); } } })))));
      });
      if (!files.length) grid.append(h('p', { class: 'muted', text: 'No images yet.' }));
      view.replaceChildren(h('h1', { text: 'Media Library' }), h('p', { class: 'lead', text: 'Images are committed to the repository under assets/. Thumbnails of just-uploaded files appear after GitHub Pages finishes rebuilding.' }),
        h('div', { class: 'panel' }, uploadControls('img', mediaView)), grid);
    }, function (e) { view.replaceChildren(h('h1', { text: 'Media Library' }), h('div', { class: 'errs', role: 'alert', text: e.message })); });
  }
  function deleteMedia(f, force) {
    var msg = f.usedBy && f.usedBy.length && !force ? 'This file is used by: ' + f.usedBy.map(function (n) { return LABEL[n]; }).join(', ') + '. Deleting it will leave broken images until you change that content.' : 'This commits the deletion to the repository.';
    confirmBox('Delete ' + f.path + '?', msg, 'Delete', true).then(function (ok) {
      if (!ok) return; api('DELETE', '/api/media', { path: f.path, force: !!(f.usedBy && f.usedBy.length) }).then(function (r) { toast('Deleted — commit ' + r.commit.sha.slice(0, 7)); S.mediaCache = null; mediaView(); }, function (e) { toast(e.message, true); });
    });
  }
  function securityView() {
    var view = $('#view'); view.replaceChildren(h('p', { class: 'muted', text: 'Loading…' }));
    return Promise.all([api('GET', '/api/security'), api('GET', '/api/activity')]).then(function (a) {
      var s = a[0];
      view.replaceChildren(h('h1', { text: 'Security Settings' }), h('p', { class: 'lead', text: 'Three-step verification is enforced by the API: GitHub account, authenticator code, then an e-mail code.' }),
        h('div', { class: 'panel' }, h('dl', { class: 'kv' }, h('dt', { text: 'GitHub account' }), h('dd', { text: s.githubUser }), h('dt', { text: 'Authenticator' }), h('dd', { text: s.totpEnrolled ? 'Enrolled ' + (s.totpEnrolledAt ? new Date(s.totpEnrolledAt).toLocaleDateString() : '') : 'Not enrolled' }), h('dt', { text: 'E-mail codes sent to' }), h('dd', { text: s.emailMasked }),
          h('dt', { text: 'Session expires' }), h('dd', { text: new Date(s.sessionExpiresAt).toLocaleString() + ' (idle timeout ' + s.idleTimeoutMinutes + ' min)' }), h('dt', { text: 'Failed attempts (24 h)' }), h('dd', { text: String(s.failedAttempts24h) })),
          h('p', {}, h('button', { class: 'btn dng', type: 'button', text: 'Sign out everywhere', on: { click: function () { confirmBox('Sign out everywhere?', 'Every admin session, including this one, will be revoked immediately.', 'Revoke all', true).then(function (ok) { if (ok) api('POST', '/api/security/revoke-sessions', {}).then(function () { location.replace('login.html'); }, function (e) { toast(e.message, true); }); }); } } })),
          h('p', { class: 'muted', text: 'To re-enrol the authenticator (lost phone), delete the "totp" key from the Worker KV namespace — see docs/ADMIN_PANEL_SETUP.md.' })),
        h('div', { class: 'panel' }, h('h2', { class: 'sec', text: 'Activity log (last 100 events, private)' }), actTable(a[1].entries)));
    }, function (e) { view.replaceChildren(h('h1', { text: 'Security Settings' }), h('div', { class: 'errs', role: 'alert', text: e.message })); });
  }
  function publishingView() {
    var view = $('#view'); view.replaceChildren(h('p', { class: 'muted', text: 'Loading…' }));
    return Promise.all([api('GET', '/api/drafts'), api('GET', '/api/dashboard')]).then(function (a) {
      S.drafts = a[0].drafts; var pub = a[1].publishing, dirty = S.names.filter(isDirty);
      var names = Array.from(new Set(S.drafts.map(function (d) { return d.name; }).concat(dirty))), boxes = {};
      var list = h('div', {}); names.forEach(function (n) { var c = h('input', { type: 'checkbox', checked: true }); boxes[n] = c; list.append(h('label', { class: 'chk', style: 'padding:6px 0' }, c, document.createTextNode(LABEL[n] + (isDirty(n) ? ' — unsaved edits will be saved first' : ' — saved draft')))); });
      var out = h('div', {});
      var go = h('button', { class: 'btn pri', type: 'button', text: 'Publish selected', on: { click: function () {
        var sel = names.filter(function (n) { return boxes[n].checked; }); if (!sel.length) { toast('Select something to publish.', true); return; }
        confirmBox('Publish ' + sel.length + ' section(s)?', sel.map(function (n) { return LABEL[n]; }).join(', ') + ' — one commit will be created on GitHub.', 'Publish now').then(function (ok) { if (!ok) return; go.disabled = true;
          sel.reduce(function (p, n) { return p.then(function () { return isDirty(n) ? api('PUT', '/api/draft/' + n, { data: S.work[n] }).then(function () { S.base[n] = clone(S.work[n]); }) : null; }); }, Promise.resolve())
            .then(function () { return publishNames(sel); }).then(function (r) { out.replaceChildren(h('div', { class: 'toast' }, document.createTextNode('Commit '), h('a', { href: r.commit.url, target: '_blank', rel: 'noopener', text: r.commit.sha.slice(0, 7) }), document.createTextNode(' — ' + r.commit.message))); }, function (e) { out.replaceChildren(h('div', { class: 'errs', role: 'alert', text: 'Publishing failed: ' + e.message + '. Drafts were preserved.' })); }).then(function () { go.disabled = false; });
        }); } } });
      view.replaceChildren(h('h1', { text: 'GitHub Publishing' }), h('p', { class: 'lead', text: 'Publishing creates a real Git commit in ' + a[1].site.repository + ' (' + a[1].site.branch + '). GitHub Pages then deploys it automatically.' }),
        h('div', { class: 'panel' }, h('h2', { class: 'sec', text: 'Last publish' }), pub ? h('p', {}, h('span', { class: 'badge ' + (pub.ok ? 'published' : 'failed'), text: pub.ok ? 'Succeeded' : 'Failed' }), document.createTextNode('  ' + new Date(pub.at).toLocaleString() + ' · ' + pub.names.join(', ')), pub.ok && pub.commit ? h('span', {}, document.createTextNode(' · '), h('a', { href: pub.commit.url, target: '_blank', rel: 'noopener', text: pub.commit.sha.slice(0, 7) })) : h('span', { class: 'muted', text: pub.error ? ' · ' + pub.error : '' })) : h('p', { class: 'muted', text: 'Nothing published from this console yet.' })),
        h('div', { class: 'panel' }, h('h2', { class: 'sec', text: 'Ready to publish' }), names.length ? [list, go, out] : h('p', { class: 'muted', text: 'No drafts or unsaved edits. Edit a section and press “Save draft”.' })));
    }, function (e) { view.replaceChildren(h('h1', { text: 'GitHub Publishing' }), h('div', { class: 'errs', role: 'alert', text: e.message })); });
  }

  /* ---------- navigation ---------- */
  function buildNav() {
    var nav = $('#nav'); nav.replaceChildren();
    function a(id, label) { return h('a', { href: '#/' + id, 'data-id': id, text: label }); }
    nav.append(h('h2', { text: 'Overview' }), a('dashboard', 'Dashboard Overview'), h('h2', { text: 'Content' }));
    ['about', 'journey', 'education', 'work', 'engineering-lab', 'photography', 'games', 'contact', 'hobbies'].forEach(function (n) { if (S.names.indexOf(n) >= 0) nav.append(a(n, LABEL[n])); });
    nav.append(h('h2', { text: 'Site' }), a('settings', 'Site Settings'), a('media', 'Media Library'), h('h2', { text: 'System' }), a('security', 'Security Settings'), a('publishing', 'GitHub Publishing'),
      h('button', { class: 'nav-btn', type: 'button', text: 'Logout', on: { click: logout } }));
  }
  function logout() { var go = function () { location.replace('login.html'); }; if (anyDirty() && !confirm('You have unsaved changes. Sign out anyway?')) return; api('POST', '/auth/logout', {}).then(go, go); }
  function route() {
    var id = (location.hash.replace(/^#\//, '') || 'dashboard'); currentId = id;
    document.querySelectorAll('.side a').forEach(function (a) { if (a.dataset.id === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
    var f = id === 'dashboard' ? dashboard : id === 'media' ? mediaView : id === 'security' ? securityView : id === 'publishing' ? publishingView : S.names.indexOf(id) >= 0 ? function () { return editor(id); } : null;
    if (!f) { location.hash = '#/dashboard'; return; }
    f().then(function () { var v = $('#view'); v.focus({ preventScroll: true }); refreshChrome(); });
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('beforeunload', function (e) { if (anyDirty()) { e.preventDefault(); e.returnValue = ''; } });
  $('#burger').addEventListener('click', function () { var o = $('#nav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', String(o)); });

  /* ---------- start: nothing renders without a verified session ---------- */
  function init() {
    if (!API) { location.replace('login.html'); return; }
    api('GET', '/api/session').then(function (s) {
      S.csrf = s.csrf; S.user = s.user; $('#who').textContent = '@' + s.user;
      return Promise.all([api('GET', '/api/schemas'), api('GET', '/api/drafts')]);
    }).then(function (r) { S.schemas = r[0].schemas; S.names = r[0].names; S.drafts = r[1].drafts; buildNav(); route(); }, function (e) { if (e.status === 401 || e.status === 403) location.replace('login.html'); else $('#view').textContent = e.message; });
  }
  init();
})();
