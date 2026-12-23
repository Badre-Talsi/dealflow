// Usage: same setup as e2e-auth.js (local Supabase in Docker + app on :3100), then:
//   PUB_KEY=<publishable key> node scripts/e2e-integrity.js <screenshot-dir>
// Who uploaded each document, when, its fingerprint, and the integrity check. Tries to cheat the way
// a signed-in user could: rewriting the record through the API and swapping the stored file.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { createHash } = require('crypto');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324', API = 'http://127.0.0.1:54321';
const OUT = process.argv[2], KEY = process.env.PUB_KEY, DB = process.env.DB_CONTAINER || 'supabase_db_dealflow';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };
const sql = (q) => execFileSync('docker', ['exec', DB, 'psql', '-U', 'postgres', '-Atqc', q]).toString().trim();
const pdf = (n) => Buffer.from(`%PDF-1.4\n% ${n}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`);
async function mailLink(to) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(to)}`)).json();
    if (list.messages?.length) { const msg = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json(); return (msg.HTML || msg.Text).match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&'); }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email');
}
async function person(b, label, full, stamp, withOrg = true) {
  const email = `${label}.${stamp}@example.test`, password = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } }), p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  await p.goto(`${APP}/es/signup`);
  await p.fill('input[name=full_name] >> visible=true', full); await p.fill('input[name=email] >> visible=true', email); await p.fill('input[name=password] >> visible=true', password);
  await p.click('button[type=submit] >> visible=true'); await p.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await p.goto(await mailLink(email)); await p.waitForURL(/onboarding/, { timeout: 15000 });
  if (withOrg) {
    await p.fill('input[name=name] >> visible=true', `Org ${label}`); await p.fill('input[name=slug] >> visible=true', `${label}-${stamp}`);
    await p.click('button[type=submit] >> visible=true'); await p.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  }
  const { access_token } = await (await fetch(`${API}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).json();
  return { ctx, p, email, id: sql(`select id from auth.users where email='${email}'`), api: { apikey: KEY, Authorization: `Bearer ${access_token}` } };
}

(async () => {
  if (!KEY) throw new Error('PUB_KEY is required');
  const b = await chromium.launch(); const stamp = Date.now();
  const [A, V, X] = await Promise.all([person(b, 'int-a', 'Laura Integridad', stamp), person(b, 'int-v', 'Vera Lectora', stamp, false), person(b, 'int-x', 'Otra Empresa', stamp)]);
  const errs = []; A.p.on('pageerror', e => errs.push(e.message));
  const a = A.p, file = pdf('original');
  await a.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP });
  await a.goto(`${APP}/es/app/documents`); await a.waitForLoadState('networkidle');
  await a.setInputFiles('input[type=file]', ['uno', 'dos', 'tres'].map((n) => ({ name: `${n}.pdf`, mimeType: 'application/pdf', buffer: n === 'uno' ? file : pdf(n) })));
  const row = (n) => a.locator('[data-testid=doc-row]').filter({ hasText: `${n}.pdf` });
  await row('tres').waitFor({ timeout: 15000 }).catch(async (e) => { console.log(await a.locator('main').innerText()); throw e; }); await row('uno').waitFor(); await row('dos').waitFor();
  const org = sql(`select org_id from memberships where user_id='${A.id}'`);
  const doc = (n) => { const [id, path, sha, by] = sql(`select id, storage_path, sha256, uploaded_by from documents where org_id='${org}' and name='${n}.pdf'`).split('|'); return { id, path, sha, by }; };
  const uno = doc('uno'), dos = doc('dos'), tres = doc('tres');
  const verdict = async (n, pg = a) => {
    const r = pg.locator('[data-testid=doc-row]').filter({ hasText: `${n}.pdf` });
    await r.getByTestId('verify').click(); await r.getByTestId('verdict').waitFor({ timeout: 15000 });
    return { kind: await r.getByTestId('verdict').getAttribute('data-result'), text: await r.getByTestId('verdict').innerText() };
  };

  // What is shown
  const sha = createHash('sha256').update(file).digest('hex'), txt = await row('uno').innerText();
  check('author shown by name', /Subido por\s+Laura Integridad/.test(txt));
  check('date and time shown', new RegExp(`Fecha de registro\\s+\\d{1,2} \\S+ ${new Date().getFullYear()}, \\d{1,2}:\\d{2}`).test(txt), txt.replace(/\n/g, ' '));
  check('fingerprint registered is the real one', uno.sha === sha);
  await row('uno').getByRole('button', { name: 'Copiar' }).click();
  await row('uno').getByRole('button', { name: 'Copiada' }).waitFor();
  check('copy button copies the whole fingerprint', await a.evaluate(() => navigator.clipboard.readText()) === sha);

  // An untouched file
  const ok = await verdict('uno');
  check('untouched file matches', ok.kind === 'match' && ok.text.includes('Coincide con la huella registrada'));

  // Cheating through the API as the owner of the organisation
  const patch = (body) => fetch(`${API}/rest/v1/documents?id=eq.${uno.id}`, { method: 'PATCH', headers: { ...A.api, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.status);
  check('owner cannot rewrite the fingerprint', await patch({ sha256: 'b'.repeat(64) }) === 403);
  check('owner cannot rewrite the date', await patch({ created_at: '2020-01-01' }) === 403);
  check('owner cannot rewrite the author', await patch({ uploaded_by: null }) === 403);
  check('renaming is still allowed', await patch({ name: 'uno.pdf' }) === 204);
  const put = (path, buf, method, extra = {}) => fetch(`${API}/storage/v1/object/documents/${path}`, { method, headers: { ...A.api, 'Content-Type': 'application/pdf', ...extra }, body: buf }).then(r => r.ok);
  check('owner cannot overwrite the stored file', !(await put(uno.path, pdf('cambiado'), 'PUT')) && !(await put(uno.path, pdf('cambiado'), 'POST', { 'x-upsert': 'true' })));
  check('and the file is still intact', (await verdict('uno')).kind === 'match');
  const forged = await fetch(`${API}/rest/v1/documents`, { method: 'POST', headers: { ...A.api, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ org_id: org, name: 'falso.pdf', storage_path: `${org}/x/falso.pdf`, mime_type: 'application/pdf', size_bytes: 5, sha256: 'c'.repeat(64), uploaded_by: X.id, created_at: '2020-01-01' }) }).then(r => r.json());
  check('a forged author and date are replaced by the real ones', forged[0]?.uploaded_by === A.id && forged[0]?.created_at.startsWith(String(new Date().getFullYear())), JSON.stringify(forged).slice(0, 160));

  // An administrator can delete a file and upload another at the same address: the check must notice.
  await fetch(`${API}/storage/v1/object/documents/${dos.path}`, { method: 'DELETE', headers: A.api });
  await a.reload(); await row('dos').waitFor();
  check('missing file is reported as missing', (await verdict('dos')).kind === 'missing');
  check('another file placed at the same address', await put(dos.path, pdf('otro'), 'POST'));
  const bad = await verdict('dos');
  check('swapped file does not match', bad.kind === 'mismatch' && bad.text.includes('No coincide con la huella registrada'));
  if (OUT) await a.screenshot({ path: `${OUT}/int01-owner.png`, fullPage: true });

  // Old documents without a fingerprint, and authors who left
  sql(`update documents set sha256=null, uploaded_by='${X.id}' where id='${tres.id}'`);
  await a.reload(); await row('tres').waitFor(); const old = await row('tres').innerText();
  check('document without fingerprint says so and offers no check', old.includes('Sin huella registrada') && await row('tres').getByTestId('verify').count() === 0);
  check('author no longer on the team is not named', old.includes('Persona que ya no está en el equipo') && !old.includes('Otra Empresa'));
  const page = await a.locator('main').innerText();
  check('limits are visible', ['idéntico, byte a byte', 'No demuestra que el contenido sea verdadero', 'No es una firma electrónica'].every(x => page.includes(x)));
  check('no promise beyond what is checked', !/auténtic|inalterabl|certificad|garantiz|blockchain/i.test(page));

  // Who may check
  sql(`insert into memberships(org_id, user_id, role) values ('${org}', '${V.id}', 'viewer')`);
  await V.p.goto(`${APP}/es/app/documents`); await V.p.locator('[data-testid=doc-row]').first().waitFor();
  check('read-only role can check but not upload or delete', (await verdict('uno', V.p)).kind === 'match' && await V.p.locator('input[type=file]').count() === 0 && await V.p.getByRole('button', { name: 'Eliminar' }).count() === 0);
  const url = `${APP}/es/app/documents/${uno.id}/verify`;
  check('another organisation gets 404', (await X.p.request.post(url)).status() === 404);
  const anon = await (await b.newContext()).request.post(url, { maxRedirects: 0 });
  check('without a session it is refused', anon.status() === 401 || (anon.headers().location || '').includes('/login'), String(anon.status()));
  await a.goto(`${APP}/en/app/documents`); await row('uno').waitFor();
  check('English', (await verdict('uno')).text.includes('Matches the registered fingerprint'));
  if (OUT) { await a.setViewportSize({ width: 390, height: 844 }); await a.screenshot({ path: `${OUT}/int02-mobile-en.png`, fullPage: true }); }
  check('no horizontal scrolling on a phone', await a.evaluate(() => { return document.documentElement.scrollWidth <= innerWidth; }));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
