# REMOVED PUBLIC INSTRUCTIONS (kept for reference)

These owner/developer blocks were removed from the public pages. Their logic still exists (Photography manage mode, Hobbies local preview). They are revealed only in owner mode: open any page once with `?admin=1` (turn off with `?admin=0`).

## Module 01 old top row

```html
<div class="wrap ctx">
  <div><p class="mono">SHADOWBORN / COMMAND ROUTE / MODULE 01 / IDENTITY</p>
  <a class="lnk" href="../explore.html#module-01">[ ← BACK TO SILVERSTONE CIRCUIT ]</a></div>
  <a class="lnk" href="module-02-journey.html">[ NEXT MODULE: 02 / JOURNEY LOG → ]</a>
</div>
```

## Module 06 deployment guide (details#dep)

```html
<details id="dep"><summary>DEPLOYMENT GUIDE — LOCAL UPLOADS VS PUBLISHED FILES</summary>
<ol><li>The folders <code>assets/certificates/</code> and <code>assets/photography/&lt;category&gt;/</code> already exist in the project (portraits, events, birthdays, automotive, wildlife, conceptual, other).</li>
<li>Turn on MANAGE, then use SAVE FILE on each local certificate or photograph. Certificates download with their final asset name.</li>
<li>Move the saved files into those folders, press GENERATE CONFIG, and paste the output over <code>CERT_ASSETS</code> and <code>GALLERY_DATA</code> in <code>assets/js/modules/photography.js</code>. Certificate PDFs named exactly as listed (for example <code>35awards_751_en.pdf</code>) are detected automatically when they sit in <code>assets/certificates/</code>.</li>
<li>Commit and push the HTML file and the assets folder to GitHub Pages. Check it in a private window: visitors see only published files.</li>
<li>Local uploads are never visible to other visitors. Embedded PDF previews depend on the browser, so each viewer also offers an open-in-new-tab link.</li></ol>
<button id="gen">GENERATE CONFIG</button><textarea id="cfg" readonly placeholder="Generated configuration appears here"></textarea></details>
```

## Module 07 hero metadata row

```html
<div class="mono ident"><span>MODULE <b>07</b></span><span>PLAYABLE ARCHIVE</span><span>GAME DEVELOPMENT / INTERACTIVE EXPERIENCES</span></div>
```

## Module 09 top jump navigation

```html
<nav class="jump" aria-label="Sections"><span>MODULE 09 / HOBBIES &amp; INTERESTS</span><a href="#f1">FORMULA 1</a><a href="#pubg">PUBG MOBILE</a></nav>
```

## Module 09 IMAGE SETUP / PUBLISHING (details.how)

```html
<details class="how"><summary>IMAGE SETUP / PUBLISHING</summary>
<ol>
<li>Copy your image files into <code>assets/hobbies/f1/</code> and <code>assets/hobbies/pubg/</code>, using the file name shown on each placeholder.</li>
<li>Reload the page: files with the exact names are detected automatically and the badge changes to PUBLISHED ASSET. (Paths and captions are listed in <code>HOBBY_IMAGES</code> in <code>assets/js/modules/hobbies.js</code>.)</li>
<li>“Preview image” buttons only show a temporary LOCAL PREVIEW in your browser. It is not saved, disappears on reload, and is never published.</li>
<li>To hide the UID or birthday info, set <code>PUBG_PRIVACY.uid</code> or <code>PUBG_PRIVACY.birthday</code> to <code>false</code>.</li>
</ol></details>
```

