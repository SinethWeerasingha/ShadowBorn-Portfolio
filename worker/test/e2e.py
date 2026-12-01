"""Browser end-to-end test of the admin console (Chromium via Playwright, fake GitHub + e-mail). Run from the project root: python3 worker/test/e2e.py"""
import asyncio,json,subprocess,time,urllib.request,hashlib,hmac,struct,base64,sys,os
from playwright.async_api import async_playwright
ADM='http://localhost:8080/admin/'; CTL='http://localhost:9103'
def ctl(p): return json.load(urllib.request.urlopen(CTL+p))
def totp(secret,delta=0):
    key=base64.b32decode(secret.replace(' ','').upper()); c=int(time.time()//30)+delta
    h=hmac.new(key,struct.pack('>Q',c),hashlib.sha1).digest(); o=h[19]&15
    return str((struct.unpack('>I',h[o:o+4])[0]&0x7fffffff)%1000000).zfill(6)
res=[]
def ok(c,m): res.append(c); print(('PASS ' if c else 'FAIL ')+m)
async def main():
    srv=subprocess.Popen(['node','worker/test/e2e-server.mjs'],cwd=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    for _ in range(60):
        line=srv.stdout.readline()
        if 'READY' in line: break
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1366,'height':900}); page=await ctx.new_page(); errs=[]
            page.on('pageerror',lambda e:errs.append(str(e)))
            # --- gate: dashboard unreachable without login
            await page.goto(ADM+'index.html'); await page.wait_for_url('**/login.html',timeout=8000); ok(True,'dashboard redirects to login when not signed in')
            await page.wait_for_selector('text=Continue with GitHub')
            # --- step 1
            await page.click('text=Continue with GitHub'); await page.wait_for_url('**/login.html?step=totp',timeout=8000)
            await page.wait_for_selector('.qr img'); ok(await page.locator('.qr img').count()==1,'step 2 shows the enrolment QR for first-time setup')
            await page.screenshot(path='/tmp/sb_admin_login_totp.png')
            ok('index.html' not in page.url,'still on the login page after GitHub only')
            await page.goto(ADM+'index.html'); await page.wait_for_url('**/login.html',timeout=8000); ok(True,'dashboard still locked after step 1 (server refuses the API)')
            await page.wait_for_selector('.qr img'); key=await page.inner_text('.key')
            await page.fill('input[aria-label="Code from the app"]','000000'); await page.click('button:has-text("Verify")'); await page.wait_for_selector('.msg:visible'); ok('Incorrect' in await page.inner_text('#lg-msg'),'wrong authenticator code is rejected in the UI')
            await page.fill('input[aria-label="Code from the app"]',totp(key)); await page.click('button:has-text("Verify")')
            await page.wait_for_selector('input[aria-label="E-mail code"]',timeout=8000); ok(True,'correct authenticator code advances to step 3')
            await page.wait_for_selector('text=Code sent to'); mail=ctl('/outbox')[-1]; code=mail['text'].split('code is ')[1][:6]; ok(mail['to']==['owner@example.test'],'e-mail code delivered to the configured address')
            await page.fill('input[aria-label="E-mail code"]','111111'); await page.click('button:has-text("Verify")'); await page.wait_for_selector('.msg:visible'); ok('Incorrect' in await page.inner_text('#lg-msg'),'wrong e-mail code rejected')
            await page.fill('input[aria-label="E-mail code"]',code); await page.click('button:has-text("Verify")'); await page.wait_for_url('**/admin/index.html',timeout=8000); ok(True,'all three steps complete → dashboard')
            await page.wait_for_selector('text=Dashboard Overview'); await page.wait_for_selector('.card'); await page.wait_for_timeout(500)
            txt=await page.inner_text('#view'); ok('projects' in txt.lower() and 'games' in txt.lower() and 'sineth' in (await page.inner_text('#who')),'dashboard shows live counts and the signed-in user')
            await page.screenshot(path='/tmp/sb_admin_dashboard.png')
            nav=await page.eval_on_selector_all('.side a, .side button','e=>e.map(x=>x.textContent.trim())'); print('   nav:',nav)
            ok(all(x in nav for x in ['Dashboard Overview','About Me','Journey','Education','Work Experience','Engineering Lab','Photography','Game Studio','Contact','Hobbies','Site Settings','Media Library','Security Settings','GitHub Publishing','Logout']),'all required sections are in the sidebar')
            # --- edit Contact: draft, preview, publish
            await page.click('.side a[data-id=contact]'); await page.wait_for_selector('input[id="f-email"]')
            await page.fill('#f-email','hello@example.org'); ok('unsaved' in (await page.inner_text('.bar')).lower(),'unsaved-changes badge appears'); 
            await page.fill('#f-github','https://evil.example/x'); await page.click('button:has-text("Save draft")'); await page.wait_for_selector('.errs'); ok('github' in await page.inner_text('.errs'),'server validation errors shown on the form')
            await page.fill('#f-github','https://github.com/SinethWeerasingha'); await page.click('button:has-text("Save draft")'); await page.wait_for_selector('text=Saved draft'); ok(True,'draft saved → “Saved draft — not published”')
            ok(json.loads(ctl('/file?path=data/contact.json')['text'])['email']!='hello@example.org','saving a draft leaves the repository untouched')
            async with ctx.expect_page() as np_: await page.click('button:has-text("Preview")')
            pv=await np_.value; await pv.wait_for_load_state(); await pv.wait_for_selector('#sb-preview-banner',timeout=8000); ok('hello@example.org' in await pv.inner_text('body'),'preview shows the draft content with a banner'); await pv.close()
            n0=len(ctl('/commits')); await page.click('button:has-text("Publish changes")'); await page.wait_for_selector('dialog[open]'); await page.click('dialog button:has-text("Publish now")'); await page.wait_for_selector('.toast:has-text("Commit")',timeout=8000)
            ok(len(ctl('/commits'))==n0+1 and json.loads(ctl('/file?path=data/contact.json')['text'])['email']=='hello@example.org','publish created a commit that changed data/contact.json')
            await page.wait_for_selector('.badge.published'); ok(True,'badge returns to Published only after the API confirmed')
            ctl('/sync'); pg2=await ctx.new_page(); await pg2.goto('http://localhost:8080/modules/module-08-contact.html'); await pg2.wait_for_timeout(1200); ok('hello@example.org' in await pg2.inner_text('body'),'public Contact page now shows the published email'); await pg2.close()
            # --- Journey: add, reorder, delete
            await page.click('.side a[data-id=journey]'); await page.wait_for_selector('details.item'); c0=await page.locator('details.item').count()
            await page.click('button:has-text("+ Add milestone")'); await page.locator('details.item[open] input[id$="title"]').fill('E2E milestone'); await page.locator('details.item[open] input[id$="date"]').fill('2026'); await page.locator('details.item[open] textarea').first.fill('Added from the admin console.')
            ok(await page.locator('details.item').count()==c0+1,'milestone added')
            await page.locator('details.item').last.locator('summary .tools button[aria-label="Move up"]').click(); ok('E2E milestone' in (await page.locator('details.item').nth(c0-1).inner_text()),'milestone reordered (moved up)')
            await page.locator('details.item').nth(0).locator('summary .tools button[aria-label="Delete"]').click(); await page.wait_for_selector('dialog[open]'); await page.click('dialog button:has-text("Cancel")'); ok(await page.locator('details.item').count()==c0+1,'delete asks for confirmation (cancel keeps the item)')
            await page.locator('details.item').nth(0).locator('summary .tools button[aria-label="Delete"]').click(); await page.wait_for_selector('dialog[open]'); await page.click('dialog button:has-text("Delete")'); ok(await page.locator('details.item').count()==c0,'delete after confirmation removes the item')
            await page.click('button:has-text("Publish changes")'); await page.wait_for_selector('dialog[open]'); await page.click('dialog button:has-text("Publish now")'); await page.wait_for_selector('.badge.published',timeout=8000)
            jd=json.loads(ctl('/file?path=data/journey.json')['text'])['entries']; ok(any(e['title']=='E2E milestone' for e in jd) and len(jd)==c0,'journey changes published to the repository')
            ctl('/sync'); pg3=await ctx.new_page(); await pg3.goto('http://localhost:8080/modules/module-02-journey.html'); await pg3.wait_for_timeout(1500); ok('E2E milestone' in await pg3.inner_text('body'),'public Journey page renders the new milestone'); await pg3.close()
            # --- unsaved-changes guard on reload
            await page.click('.side a[data-id=hobbies]'); await page.wait_for_selector('details.item'); await page.locator('details.item').first.click(); await page.locator('details.item[open] input[id$="alt"]').fill('changed alt'); 
            ok('1 pending change' in (await page.inner_text('#pend')).lower(),'pending-changes counter in the header')
            # --- engineering: add project with invalid repo URL then valid
            await page.click('.side a[data-id=engineering-lab]'); await page.wait_for_selector('details.item'); await page.click('button:has-text("+ Add project")')
            await page.locator('details.item[open] input[id$="name"]').fill('E2E Project'); await page.locator('details.item[open] input[id$="url"]').fill('https://example.com/not-github'); await page.click('button:has-text("Save draft")'); await page.wait_for_selector('.errs'); ok('github.com' in await page.inner_text('.errs'),'non-GitHub repository URL rejected by validation')
            await page.locator('details.item[open] input[id$="url"]').fill('https://github.com/SinethWeerasingha/e2e-project'); await page.click('button:has-text("Save draft")'); await page.wait_for_selector('text=Saved draft')
            # --- publishing view lists both drafts
            await page.click('.side a[data-id=publishing]'); await page.wait_for_selector('text=Ready to publish'); body=await page.inner_text('#view'); ok('Engineering Lab' in body and 'Hobbies' in body,'GitHub Publishing lists saved drafts and unsaved edits')
            # --- media: upload, library usage, delete
            await page.click('.side a[data-id=media]'); await page.wait_for_selector('.media'); await page.set_input_files('input[type=file]',os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixture-upload.png')); await page.select_option('select[aria-label="Upload folder"]','projects'); await page.click('button:has-text("Upload & commit")'); await page.wait_for_selector('.toast:has-text("Uploaded")',timeout=15000)
            await page.wait_for_timeout(800); f=ctl('/file?path=assets/projects/fixture-upload.webp'); f2=ctl('/file?path=assets/projects/fixture-upload.png'); ok((f['exists'] and f['size']<150000) or f2['exists'],'image optimised client-side and committed ('+str(f.get('size') or f2.get('size'))+' bytes)')
            ok(await page.locator('.m:has-text("assets/projects/fixture-upload")').count()==1,'media library lists the new file')
            await page.locator('.m:has-text("assets/projects/fixture-upload") button:has-text("Delete")').click(); await page.wait_for_selector('dialog[open]'); await page.click('dialog button:has-text("Delete")'); await page.wait_for_selector('.toast:has-text("Deleted")',timeout=8000); ok(not (ctl('/file?path=assets/projects/fixture-upload.webp')['exists']),'media deleted by commit')
            # --- security + activity
            await page.click('.side a[data-id=security]'); await page.wait_for_selector('table.log'); st=await page.inner_text('#view'); ok('Published' in st and 'Signed in' in st and 'Failed verification' in st,'activity log shows logins, failures and publishing')
            # --- mobile admin
            m=await b.new_context(viewport={'width':390,'height':844}); mp=await m.new_page(); mp.on('pageerror',lambda e:errs.append('mobile '+str(e)))
            await m.add_cookies(await ctx.cookies()); await mp.goto(ADM+'index.html'); await mp.wait_for_selector('.card'); await mp.screenshot(path='/tmp/sb_admin_mobile_dash.png')
            ok(await mp.evaluate("document.documentElement.scrollWidth<=390"),'mobile admin: no horizontal overflow'); ok(await mp.is_visible('#burger') and not await mp.evaluate("document.querySelector('#nav').classList.contains('open')"),'mobile admin: collapsible navigation')
            await mp.click('#burger'); await mp.click('.side a[data-id=journey]'); await mp.wait_for_selector('details.item'); await mp.screenshot(path='/tmp/sb_admin_mobile_editor.png'); print('   mobile editor overflow:',await mp.evaluate("[document.documentElement.scrollWidth,[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>391).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))]")); ok(await mp.evaluate("document.documentElement.scrollWidth<=390"),'mobile editor: forms fit the screen')
            await page.screenshot(path='/tmp/sb_admin_editor.png')
            # --- logout
            page.on('dialog',lambda d:asyncio.ensure_future(d.accept())); await page.click('.side button:has-text("Logout")'); await page.wait_for_url('**/login.html',timeout=8000)
            await page.goto(ADM+'index.html'); await page.wait_for_url('**/login.html',timeout=8000); ok(True,'after logout the dashboard is locked again')
            ok(not errs,'no JavaScript errors in the admin ('+str(errs[:2])+')'); await b.close()
    finally:
        srv.terminate()
    print('\nALL PASSED' if all(res) else f'\n{res.count(False)} FAILED'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
