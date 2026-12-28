// Usage: same setup as e2e-auth.js (local Supabase in Docker + app on :3100), then: node scripts/e2e-home.js [screenshot-dir]
// Public home page (levels, matching, languages, phone, demo form) and the Today screen, including a read-only member.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324', OUT = process.argv[2], DB = process.env.DB_CONTAINER || 'supabase_db_dealflow';
const sql = (q) => execFileSync('docker', ['exec', DB, 'psql', '-U', 'postgres', '-Atqc', q]).toString().trim();
let bad = 0; const check = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : x); };
const iso = (n) => new Date(Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())) + n * 864e5).toISOString().slice(0, 10);

async function home(b) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${APP}/es`);
  const sheet = p.locator('.sheet'), level = (n) => sheet.getByRole('button', { name: n }).click();
  check('owner hidden at first, and not present in the text', !(await sheet.innerText()).includes('Inversiones Ejemplo'));
  await level('NDA firmado'); check('price opens with the NDA', (await sheet.innerText()).includes('38 M€') && !(await sheet.innerText()).includes('Inversiones Ejemplo'));
  await level('Due diligence'); check('seal breaks and owner appears', await p.getByRole('img', { name: 'Sello de lacre abierto' }).count() === 1 && (await sheet.innerText()).includes('Inversiones Ejemplo'));
  await level('Mercado'); check('going back hides everything again', !(await sheet.innerText()).includes('38 M€') && !(await sheet.innerText()).includes('112'));
  const m = p.getByTestId('sample-match'); check('matching explains a failed criterion', /Casi encaja/.test((await m.allInnerTexts()).join()) );
  const before = await m.first().innerText(); await p.getByRole('button', { name: /Castellana/ }).click(); check('another asset, other investors', await m.first().innerText() !== before);
  await p.getByRole('tab', { name: /Operaciones/ }).click(); check('screens change with the tab', await p.getByRole('tabpanel').getByRole('img').getAttribute('alt') === 'Tablero de operaciones por fase');
  check('each plan and the box for groups lead to the form', await p.locator('.prices a[href="#demo"]').count() === 3 && /A medida/.test(await p.getByTestId('institutional').innerText()));
  const ids = await p.evaluate(() => [...document.querySelectorAll('a[href*="#"]')].map((a) => a.getAttribute('href').split('#')[1]).filter((id) => !document.getElementById(id)));
  check('every section link has its section', ids.length === 0, ids.join());
  await p.route('**/api/demo', (r) => { p.lead = r.request().postDataJSON(); r.fulfill({ json: { ok: true } }); });
  await p.fill('[name=name]', 'Ana Prueba'); await p.fill('[name=email]', 'ana@example.test'); await p.fill('[name=company]', 'Hoteles Ejemplo'); await p.selectOption('[name=role]', 'Grupo de inversión');
  await p.locator('#demo button').click(); await p.getByText('Gracias. Te responderemos').waitFor(); check('demo form sends the new profile', p.lead.role === 'Grupo de inversión');
  await p.goto(`${APP}/en`); const en = await p.locator('main').innerText(); check('English has no Spanish left', !/En preparación|Encaja|Expediente|Propietario u/.test(en));
  check('no errors in the page', errs.length === 0, errs.join());
  for (const [w, l] of [[320, 'es'], [390, 'es'], [390, 'en'], [820, 'es']]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.goto(`${APP}/${l}`);
    const cut = await p.evaluate(() => [...document.querySelectorAll('main :is(h1,h2,h3,p,li,dd,td,button,input,select,.sheet,article)')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck-tabs'); }).map((e) => e.textContent.slice(0, 40)));
    check(`nothing is cut at ${w} px (${l})`, cut.length === 0, cut.join(' | '));
  }
  await p.getByRole('button', { name: 'Menú' }).click(); check('phone menu has sign-in and language', await p.locator('.site-menu').getByText('Acceder').isVisible() && await p.locator('.site-menu').getByText('English').isVisible());
}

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
  return { ctx, p, email, id: sql(`select id from auth.users where email='${email}'`) };
}

async function today(b) {
  const stamp = Date.now();
  const [O, V] = await Promise.all([person(b, 'td-o', 'Olga Propietaria', stamp), person(b, 'td-v', 'Vera Lectora', stamp, false)]), p = O.p;
  const h1 = (x = p) => x.locator('h1').innerText(), kinds = () => p.getByTestId('agenda').locator('li').evaluateAll((l) => l.map((e) => e.dataset.kind).join());
  await p.goto(`${APP}/es/app`); await p.getByText('Registra tu primer activo').waitFor();
  check('empty workspace: first step instead of alerts', (await h1()) === 'Empieza por tu primer activo.' && await p.locator('main ol a').count() === 4);
  const org = sql(`select org_id from memberships where user_id='${O.id}'`);
  sql(`update subscriptions set plan='agency' where org_id='${org}'; insert into memberships(org_id,user_id,role) values ('${org}','${V.id}','viewer')`);
  const asset = (ref, status = 'active') => sql(`insert into assets(org_id,reference,name,category,country_code,status) values ('${org}','${ref}','Activo ${ref}','hotel','ES','${status}') returning id`);
  const mandate = (id, ref, end) => sql(`insert into mandates(org_id,asset_id,reference,client_name,intermediary_name,mandate_type,end_date) values ('${org}','${id}','${ref}','C','I','sell_side',${end === null ? 'null' : `'${iso(end)}'`})`);
  const ok = asset('A-OK'); mandate(ok, 'M-OK', 200); mandate(ok, 'M-VIEJO', -100);
  const sold = asset('A-VENDIDO', 'sold'); mandate(sold, 'M-VENDIDO', -5);
  await p.goto(`${APP}/es/app`); check('all in order: says so', (await h1()) === 'Nada urgente hoy.' && !(await p.locator('main').innerText()).includes('M-VIEJO'));
  const paused = asset('A-PAUSA', 'on_hold'), draft = asset('A-BORRADOR', 'draft'); await p.reload(); check('a draft or paused asset without mandate is not an alert', (await h1()) === 'Nada urgente hoy.');
  mandate(paused, 'M-PAUSA', 12); mandate(draft, 'M-BORRADOR', -3); await p.reload(); const early = await p.getByTestId('agenda').innerText(); check('but its mandate does warn before expiring', early.includes('A-PAUSA') && early.includes('A-BORRADOR') && await kinds() === 'expired,soon', early);
  sql(`delete from assets where id in ('${paused}','${draft}')`);
  const none = asset('A-SIN'); await p.reload(); check('missing mandate', (await h1()) === 'Un activo está a la venta sin mandato.');
  await p.getByRole('link', { name: /Registrar mandato/ }).click(); await p.waitForURL(/mandates\/new/); await p.locator('select[name=asset_id]').waitFor(); check('the form opens with that asset chosen', await p.locator('select[name=asset_id]').inputValue() === none);
  mandate(asset('A-45'), 'M-45', 45); mandate(asset('A-0'), 'M-0', 0); mandate(asset('A-30'), 'M-30', 30);
  await p.goto(`${APP}/es/app`); check('expiring first, with days', (await h1()) === '2 mandatos vencen en menos de 30 días.' && await kinds() === 'soon,soon,missing,later', await kinds());
  const rows = await p.getByTestId('agenda').innerText(); check('day counts match the dates', /Hoy\s*Renovar el mandato de Activo A-0/.test(rows) && /30 días\s*Renovar el mandato de Activo A-30/.test(rows) && /45 días/.test(rows), rows);
  mandate(asset('A-FUERA'), 'M-FUERA', -1); for (let i = 0; i < 3; i++) asset(`A-X${i}`);
  await p.reload(); check('expired goes on top', (await h1()) === 'Un mandato ha vencido.' && (await kinds()).startsWith('expired,soon,soon')); check('long lists are cut and say how many are left', (await kinds()).split(',').length === 6 && await p.locator('summary').innerText() === 'Ver 2 más' && await p.locator('details li').count() === 2);
  if (OUT) await p.screenshot({ path: `${OUT}/home01-today.png`, fullPage: true });
  await V.p.goto(`${APP}/es/app`); await V.p.locator('h1').waitFor(); const v = await V.p.locator('main').innerText(); check('read-only member: no false alerts and no mandate data', (await h1(V.p)) === 'Hoy' && v.includes('Tu rol no incluye los mandatos') && !/sin mandato|M-0|Mandatos vigentes/.test(v), v.slice(0, 200));
  await p.goto(`${APP}/en/app`); check('English', (await h1()) === 'One mandate has expired.');
}

(async () => {
  const b = await chromium.launch();
  for (const r of await Promise.allSettled([home(b), today(b)])) if (r.status === 'rejected') check('test run', false, String(r.reason).slice(0, 400));
  await b.close(); process.exitCode = bad ? 1 : 0;
})();
