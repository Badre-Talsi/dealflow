// Usage: same setup as e2e-auth.js (local Supabase in Docker + app on :3100), then:
//   node scripts/e2e-map.js <screenshot-dir>
// Matching map: compares it with the list and the database, checks what is really drawn, the panel,
// the way to the deal, roles, many investors, and computers without 3D.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324';
const OUT = process.argv[2], DB = process.env.DB_CONTAINER || 'supabase_db_dealflow';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };
const sql = (q) => execFileSync('docker', ['exec', DB, 'psql', '-U', 'postgres', '-Atqc', q]).toString().trim();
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

(async () => {
  const b = await chromium.launch(); const stamp = Date.now();
  const [O, V, X] = await Promise.all([person(b, 'mp-o', 'Olga Mapa', stamp), person(b, 'mp-v', 'Vera Lectora', stamp, false), person(b, 'mp-x', 'Otra Empresa', stamp)]);
  const orgOf = (u) => sql(`select org_id from memberships where user_id='${u.id}'`), org = orgOf(O), orgX = orgOf(X);
  sql(`update subscriptions set plan='agency' where org_id in ('${org}','${orgX}')`);
  sql(`insert into memberships(org_id,user_id,role) values ('${org}','${V.id}','viewer')`);
  const asset = (o, ref, cat, strat = "array['value_add']") => sql(`insert into assets(org_id,reference,name,category,country_code,region,city,status,asking_price,yield_pct,strategies) values ('${o}','${ref}','Activo ${ref}','${cat}','ES','Madrid','Madrid','active',10000000,6,${strat}) returning id`);
  const inv = (o, name, cat, lo, hi, strat, rel = 'contacted') => sql(`with i as (insert into investors(org_id,name,investor_type,country_code,relationship_status) values ('${o}','${name}','family_office','ES','${rel}') returning id)
    insert into investor_criteria(org_id,investor_id,categories,countries,regions,strategies,min_ticket,max_ticket,min_yield_pct,source) select '${o}',id,array['${cat}']::asset_category[],array['ES'],array['Madrid'],array['${strat}'],${lo},${hi},5,'stated_by_investor' from i`);
  const A1 = asset(org, 'M1', 'hotel'), A2 = asset(org, 'M2', 'office'), A3 = asset(org, 'M3', 'land'), AX = asset(orgX, 'X1', 'hotel');
  inv(org, 'Fondo Alfa', 'hotel', 5e6, 2e7, 'value_add'); inv(org, 'Fondo Beta', 'hotel', 11e6, 2e7, 'value_add'); // 100 and 85
  inv(org, 'Fondo Gamma', 'hotel', 5e6, 2e7, 'core'); inv(org, 'Fondo Delta', 'hotel', 14e6, 2e7, 'value_add'); // near: strategy, ticket
  inv(org, 'Fondo Prohibido', 'hotel', 5e6, 2e7, 'value_add', 'do_not_contact'); inv(orgX, 'Fondo Ajeno', 'hotel', 5e6, 2e7, 'value_add');
  sql(`insert into investors(org_id,name,investor_type,country_code) select '${org}','Masivo '||lpad(g::text,2,'0'),'family_office','ES' from generate_series(1,35) g;
    insert into investor_criteria(org_id,investor_id,categories,countries,min_ticket,max_ticket,source) select '${org}',id,array['office']::asset_category[],array['ES'],1000000,90000000,'stated_by_investor' from investors where org_id='${org}' and name like 'Masivo%'`);
  const deal = (a, title, pos) => sql(`insert into deals(org_id,asset_id,title,stage_id,deal_value) select '${org}','${a}','${title}',id,10000000 from deal_stages where org_id='${org}' order by position offset ${pos} limit 1 returning id`);
  const D1 = deal(A1, 'Venta Uno', 6); deal(A2, 'Venta Dos A', 0); deal(A2, 'Venta Dos B', 1);

  const p = O.p, errs = [], js = []; p.on('pageerror', e => errs.push(e.message));
  p.on('response', r => { if (/\.js(\?|$)/.test(r.url())) js.push(r.text().then(t => ({ url: r.url(), three: /WebGLRenderer/.test(t), kb: Math.round(t.length / 1024) }), () => null)); });
  const three = async () => (await Promise.all(js)).filter(x => x && x.three);
  const nodes = p.getByTestId('map-node'), panel = p.getByTestId('map-panel');
  const open = async (pg, a, l = 'es') => { await pg.goto(`${APP}/${l}/app/matching?view=map&asset=${a}`); await pg.getByText(l === 'es' ? 'Cargando mapa…' : 'Loading map…').waitFor({ state: 'detached', timeout: 20000 }); };

  // The list is still what opens first, and it brings no 3D
  await p.goto(`${APP}/es/app/matching`); await p.waitForLoadState('networkidle');
  const cur = () => p.locator('main a[aria-current="page"]').innerText();
  check('the list is the default view', await cur() === 'Por activo' && await p.locator('[data-testid=match-row]').count() > 0 && await p.locator('canvas').count() === 0);
  const card = p.locator('.grid > div').filter({ has: p.getByRole('link', { name: 'Activo M1', exact: true }) }).last();
  await card.locator('summary').click();
  const list = await card.locator('[data-testid=match-row]').evaluateAll(rs => rs.map(r => ({ name: r.querySelector('a').textContent, score: +r.querySelector('span').textContent, near: !!r.closest('details'), why: [...r.querySelectorAll(':scope ul li span')].map(x => x.textContent).join('|') })));
  await p.getByRole('link', { name: 'Por inversor' }).click(); await p.waitForURL(/view=investor/); await p.getByRole('link', { name: 'Mapa', exact: true }).hover(); await p.waitForTimeout(800);
  check('neither list view downloads 3D', (await three()).length === 0, `${js.length} files`);

  await p.getByRole('link', { name: 'Mapa', exact: true }).click(); await p.waitForURL(/view=map/); await p.locator('canvas').waitFor({ timeout: 20000 });
  const t3 = await three(); check('3D arrives when the map opens', t3.length > 0, t3.map(x => `${x.kb} KB`).join(', '));

  // Same investors, scores, kinds and reasons as the list
  await open(p, A1);
  const at = () => nodes.evaluateAll(ns => { const c = ns[0].closest('.absolute.left-1\\/2').getBoundingClientRect(); return ns.map(n => { const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { label: n.getAttribute('aria-label'), score: +n.dataset.score, near: n.dataset.near === 'true', x, y, d: Math.hypot(x - c.x, y - c.y) }; }); });
  const N = await at(), key = (x) => `${x.name}:${x.score}:${x.near}`;
  check('same investors, scores and kinds as the list', list.length === 4 && N.map(n => key({ ...n, name: n.label.split('.')[0] })).sort().join() === list.map(key).sort().join(), N.map(n => n.label).join(' / '));
  check('"do not contact" is not on the map', !(await p.content()).includes('Fondo Prohibido'));
  const k = (N[0].d - N[N.length - 1].d) / (N[0].score - N[N.length - 1].score);
  check('distance is exactly proportional to the score', k < 0 && N.every(n => Math.abs(n.d - (N[0].d + (n.score - N[0].score) * k)) < 0.6), N.map(n => `${n.score}→${n.d.toFixed(0)}px`).join(' '));
  let same = true;
  for (const l of list) { await p.locator(`[data-testid=map-node][aria-label^="${l.name}."]`).click(); const why = await panel.locator('ul li span').allInnerTexts(); if (why.join('|') !== l.why || !(await panel.innerText()).includes(l.near ? 'Por qué casi encaja' : 'Por qué encaja')) { same = false; console.log(JSON.stringify([l.why, why.join('|')])); } }
  check('the panel gives the same reasons as the list', same);

  // What the canvas really paints: a filled disc and a hollow diamond
  await p.mouse.move(5, 5);
  const shot = (await p.screenshot()).toString('base64');
  const px = await p.evaluate(async ({ shot, N }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const light = (x, y) => { const d = g.getImageData(Math.round(x), Math.round(y), 1, 1).data; return (d[0] + d[1] + d[2]) / 3; };
    return N.map(n => ({ near: n.near, inside: light(n.x + 12, n.y - 0), corner: Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => light(n.x + a * 10.5, n.y + b * 10.5))), tip: light(n.x + 17, n.y) }));
  }, { shot, N });
  const fit = px.filter(x => !x.near), nr = px.filter(x => x.near);
  check('fits are filled discs and near matches hollow diamonds', fit.length === 2 && nr.length === 2 && fit.every(x => x.corner < 110 && x.inside < 110) && nr.every(x => x.inside > 200 && x.tip < 200), JSON.stringify(px.map(x => Object.values(x).map(v => typeof v === 'number' ? Math.round(v) : v))));
  if (OUT) await p.screenshot({ path: `${OUT}/mp01-map.png`, fullPage: true });

  // Keyboard, and the way to the deal
  await nodes.first().focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
  check('works with the keyboard', await nodes.nth(1).getAttribute('aria-pressed') === 'true' && (await panel.locator('h2').innerText()) === N[1].label.split('.')[0]);
  await panel.getByRole('link', { name: 'Abrir operación' }).click(); await p.waitForURL(`**/pipeline?deal=${D1}`); await p.locator('#deal-focus').waitFor();
  await p.waitForTimeout(300);
  const f = await p.locator('#deal-focus').boundingBox();
  check('"Abrir operación" opens and shows the deal of that asset', f.x > 212 && f.x + f.width < 1400 && f.y > 0 && f.y < 900 && (await p.locator('#deal-focus').locator('..').innerText()).includes('Venta Uno'), JSON.stringify(f));
  if (OUT) await p.screenshot({ path: `${OUT}/mp02-pipeline.png` });
  await p.goBack(); await p.waitForTimeout(1500); // longer than the time the 3D library takes to release the graphics card
  const dark = await p.locator('canvas:visible').count() ? await p.locator('canvas:visible').evaluate(c => { const r = c.getBoundingClientRect(); return r.width > 300 && !c.getContext('webgl2').isContextLost(); }) : false;
  check('"Back" returns to a live map', dark && await nodes.first().isVisible() && await p.getByText('Este navegador no puede').count() === 0);
  if (OUT) await p.screenshot({ path: `${OUT}/mp05-back.png` });
  await p.goto(`${APP}/es/app/pipeline`); await p.locator('section').first().waitFor(); check('Pipeline alone highlights nothing', await p.locator('#deal-focus').count() === 0);

  // Many investors with the same score; several deals; another asset through the selector
  await open(p, A1); await p.getByLabel('Activo', { exact: true }).selectOption({ label: 'Activo M2' }); await p.waitForURL(new RegExp(A2)); await p.waitForFunction(() => document.querySelectorAll('[data-testid=map-node]').length > 10);
  const M = await at(); let gap = 1e9; M.forEach((a, i) => M.slice(i + 1).forEach(c => { gap = Math.min(gap, Math.hypot(a.x - c.x, a.y - c.y)); }));
  check('35 investors: 30 on the map, none overlapping, the rest counted', M.length === 30 && gap >= 26 && /30 con más puntuación; faltan 5/.test(await p.getByTestId('map-left').innerText()), `${M.length}, ${gap.toFixed(1)}px`);
  check('several deals: one button each', await panel.getByRole('link', { name: /Abrir operación/ }).count() === 2);
  if (OUT) await p.screenshot({ path: `${OUT}/mp03-many.png`, fullPage: true });
  await open(p, A3); check('asset without matches or deals', (await panel.innerText()).includes('Ningún inversor encaja') && await panel.getByRole('link', { name: 'Crear operación' }).count() === 1);
  await panel.getByRole('link', { name: 'Crear operación' }).click(); await p.waitForURL(new RegExp(A3)); check('"Crear operación" leads to the form', await p.locator('#operacion input[name=title]').waitFor({ timeout: 10000 }).then(() => true, () => false));

  // Roles and other organisations
  await open(V.p, A3); check('read-only: no "Crear operación"', await V.p.getByRole('link', { name: 'Crear operación' }).count() === 0 && (await V.p.getByTestId('map-panel').innerText()).includes('no tiene ninguna operación'));
  await open(X.p, A1); const xh = await X.p.content();
  check('another organisation only sees its own', !/Activo M1|Fondo Alfa|Venta Uno/.test(xh) && xh.includes('Fondo Ajeno'));

  // Phone, English, no motion
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.setViewportSize({ width: 390, height: 844 }); await open(p, A1, 'en');
  check('phone, in English, without motion', await nodes.count() === 4 && (await panel.innerText()).includes('Why it fits') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await nodes.last().click(); await p.waitForTimeout(200); check('on a phone the explanation comes into view', await panel.evaluate(e => e.getBoundingClientRect().top < innerHeight - 120));
  if (OUT) await p.screenshot({ path: `${OUT}/mp04-mobile.png`, fullPage: true });
  await open(p, A2, 'en'); const Q = await at(); gap = 1e9; Q.forEach((a, i) => Q.slice(i + 1).forEach(c => { gap = Math.min(gap, Math.hypot(a.x - c.x, a.y - c.y)); }));
  check('many investors on a phone do not overlap and the rest are counted', gap >= 24 && (await p.getByTestId('map-left').innerText()).includes(`${35 - Q.length} more`), `${Q.length}, ${gap.toFixed(1)}px`);
  check('no page errors', errs.length === 0, errs.join(' | '));

  // Computers where 3D is not possible, or the file does not arrive
  const state = await O.p.context().storageState();
  for (const [what, prep] of [['without WebGL', c => c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; })],
    ['when the 3D file fails', c => c.route(u => t3.some(x => u.href.split('?')[0] === x.url.split('?')[0]), r => r.abort())]]) {
    const c = await b.newContext({ storageState: state }); await prep(c); const q = await c.newPage(); await q.goto(`${APP}/es/app/matching?view=map&asset=${A1}`);
    const ok = await q.getByText('Este navegador no puede mostrar el mapa').waitFor({ timeout: 15000 }).then(() => true, () => false);
    if (ok) await q.getByRole('link', { name: 'Ver la lista' }).click(); await q.locator('[data-testid=match-row]').first().waitFor({ timeout: 10000 }).catch(() => {});
    check(`${what}: notice and way back to the list`, ok && await q.locator('[data-testid=match-row]').count() > 0); await c.close();
  }
  await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
