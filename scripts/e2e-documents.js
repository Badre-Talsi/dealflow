// Usage: same setup as e2e-auth.js, then: node scripts/e2e-documents.js <screenshot-dir>
// Uploads PDFs, rejects non-PDFs, opens through a signed link, checks tenant isolation, deletes.
const { chromium } = require('playwright');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324';
const OUT = process.argv[2];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };
const seen = (pg, txt) => pg.getByText(txt).locator('visible=true').first().waitFor({ timeout: 10000 }).then(() => true, () => false);

async function mailLink(to) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(to)}`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      return (msg.HTML || msg.Text).match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&');
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email');
}


const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

async function signupOrg(b, label, stamp) {
  const user = `${label}.${stamp}@example.test`, PW = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  await p.goto(`${APP}/es/signup`);
  await p.fill('input[name=full_name] >> visible=true', 'Laura Docs'); await p.fill('input[name=email] >> visible=true', user); await p.fill('input[name=password] >> visible=true', PW);
  await p.click('button[type=submit] >> visible=true'); await p.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await p.goto(await mailLink(user)); await p.waitForURL(/onboarding/, { timeout: 15000 });
  await p.fill('input[name=name] >> visible=true', `Org ${label}`); await p.fill('input[name=slug] >> visible=true', `${label}-${stamp}`);
  await p.click('button[type=submit] >> visible=true'); await p.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  return { ctx, p };
}

(async () => {
  const b = await chromium.launch();
  const stamp = Date.now();
  const { ctx, p: a } = await signupOrg(b, 'docs-a', stamp);
  const errs = []; a.on('pageerror', e => errs.push(e.message));

  await a.getByRole('button', { name: 'Cargar datos de demostración' }).click();
  await seen(a, 'Datos de demostración cargados.');

  await a.goto(`${APP}/es/app/documents`);
  check('documents page + dropzone', await seen(a, 'Arrastra aquí tus PDF'));
  check('empty state', await seen(a, 'Todavía no hay documentos'));
  await a.selectOption('#doc-asset', { label: 'DEMO-H01 · Hotel Ejemplo Costa del Sol' });
  await a.setInputFiles('input[type=file]', [
    { name: 'Dossier Hotel Málaga.pdf', mimeType: 'application/pdf', buffer: PDF },
    { name: 'falso.pdf', mimeType: 'application/pdf', buffer: Buffer.from('hola, no soy un pdf') },
  ]);
  check('fake PDF rejected', await seen(a, 'Solo se admiten archivos PDF'));
  check('real PDF uploaded', await seen(a, 'Subido'));
  const row = a.locator('[data-testid=doc-row]').filter({ hasText: 'Dossier Hotel Málaga.pdf' });
  await row.waitFor({ timeout: 10000 }).catch(() => {});
  check('listed with original name', await row.count() === 1);
  check('linked to asset', (await row.innerText()).includes('DEMO-H01'));
  check('only one row (fake not stored)', await a.locator('[data-testid=doc-row]').count() === 1);
  check('sha256 fingerprint shown', (await row.innerText()).includes('SHA-256'));
  if (OUT) await a.screenshot({ path: `${OUT}/doc01-list.png`, fullPage: true });

  const href = await row.locator('a', { hasText: 'Abrir' }).getAttribute('href');
  const id = href.split('/')[4];
  const r1 = await a.request.get(`${APP}${href}`, { maxRedirects: 0 });
  check('open redirects to signed link', r1.status() === 307 || r1.status() === 302, String(r1.status()));
  const signed = r1.headers()['location'] || '';
  check('signed link is short-lived token URL', /\/object\/sign\/documents\/.+token=/.test(signed), signed.slice(0, 80));
  const r2 = await a.request.get(signed);
  const body = await r2.body();
  check('signed link serves the same PDF', r2.ok() && body.equals(PDF));

  await a.goto(`${APP}/es/app`);
  check('dashboard recent documents', await seen(a, 'Dossier Hotel Málaga.pdf'));
  await a.waitForTimeout(1800);
  if (OUT) await a.screenshot({ path: `${OUT}/doc02-dashboard.png`, clip: { x: 236, y: 60, width: 1204, height: 840 } });

  // Another organisation must not reach it.
  const { ctx: ctxB, p: bp } = await signupOrg(b, 'docs-b', stamp);
  const r3 = await bp.request.get(`${APP}/es/app/documents/${id}/open`, { maxRedirects: 0 });
  check('other org gets 404 on open', r3.status() === 404, String(r3.status()));
  await bp.goto(`${APP}/es/app/documents`);
  check('other org sees empty list', await seen(bp, 'Todavía no hay documentos'));
  const anon = await b.newContext();
  const r4 = await anon.request.get(`${APP}/es/app/documents/${id}/open`, { maxRedirects: 0 });
  check('anonymous is sent to login', [302, 307].includes(r4.status()) && (r4.headers()['location'] || '').includes('/login'), String(r4.status()));

  await a.goto(`${APP}/es/app/documents`);
  await a.locator('[data-testid=doc-row]').first().getByRole('button', { name: 'Eliminar' }).click();
  await a.getByText('Todavía no hay documentos').waitFor({ timeout: 10000 }).catch(() => {});
  check('deleted', await a.locator('[data-testid=doc-row]').count() === 0);
  const r5 = await a.request.get(signed);
  check('storage object removed', !r5.ok(), String(r5.status()));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await ctxB.close(); await ctx.close(); await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
