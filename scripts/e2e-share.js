// Usage: same setup as e2e-auth.js (local Supabase in Docker + app on :3100), then:
//   node scripts/e2e-share.js <screenshot-dir>
// Asset page, internal and shareable views. Fills an asset with recognisable confidential values and
// searches for them in every response the browser receives in the shareable view, with each role.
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

// Text values that must never reach the shareable view, and exact figures (searched as whole numbers).
const SECRET = ['CanarioNombre', 'CanarioRef', 'CanarioCiudad', 'CanarioRegion', 'CanarioTipo', 'CanarioNota', 'CanarioDueno', 'CanarioVendedor', 'CanarioCalle', 'CanarioMandato', 'CanarioCliente', 'CanarioInversor', 'CanarioOperacion', 'CanarioDocumento'];
const FIGURES = /(?<![\w.,-])(38123456|38\.123\.456|38,1|38\.1|6[.,]13|113|8437|8[.,]437|78[.,]9|2[.,]75)(?![\w-])/;
const leaks = (s) => [...SECRET.filter((x) => s.includes(x)), ...(s.match(FIGURES) ? [s.match(FIGURES)[0]] : [])];

(async () => {
  const b = await chromium.launch(); const stamp = Date.now();
  const [O, M, N, V, X] = await Promise.all([person(b, 'sh-o', 'Olga Propietaria', stamp), person(b, 'sh-m', 'Marta Asignada', stamp, false), person(b, 'sh-n', 'Nico Miembro', stamp, false), person(b, 'sh-v', 'Vera Lectora', stamp, false), person(b, 'sh-x', 'Otra Empresa', stamp)]);
  const org = sql(`select org_id from memberships where user_id='${O.id}'`);
  sql(`update subscriptions set plan='agency' where org_id='${org}'`); // room for four people
  sql(`insert into memberships(org_id,user_id,role) values ('${org}','${M.id}','member'),('${org}','${N.id}','member'),('${org}','${V.id}','viewer')`);
  const asset = (ref, region, price) => sql(`insert into assets(org_id,reference,name,category,country_code,region,city,property_type,status,asking_price,yield_pct,occupancy_pct,units,surface_sqm,strategies,internal_notes)
    values ('${org}','${ref}','CanarioNombre ${ref}','hotel','ES','${region}','CanarioCiudad','CanarioTipo','active',${price},6.13,78.9,113,8437,array['value_add','core_plus'],'CanarioNota') returning id`);
  const id = asset('CanarioRef1', 'Málaga', 38123456), odd = asset('CanarioRef2', 'CanarioRegion, calle 9', 38123456);
  sql(`insert into asset_confidential(asset_id,org_id,exact_address,owner_name,seller_name) values ('${id}','${org}','CanarioCalle 1','CanarioDueno','CanarioVendedor');
    insert into asset_assignments(asset_id,org_id,user_id) values ('${id}','${org}','${M.id}') on conflict do nothing;
    insert into mandates(org_id,asset_id,reference,client_name,intermediary_name,mandate_type) values ('${org}','${id}','CanarioMandato','CanarioCliente','Org','sell_side');
    insert into deals(org_id,asset_id,title,stage_id,deal_value,commission_pct) select '${org}','${id}','CanarioOperacion',id,38123456,2.75 from deal_stages where org_id='${org}' order by position limit 1;
    insert into investors(org_id,name,investor_type,country_code) values ('${org}','CanarioInversor','family_office','ES');
    insert into investor_criteria(org_id,investor_id,categories,countries,min_ticket,max_ticket,source) select '${org}',id,array['hotel']::asset_category[],array['ES'],1000000,90000000,'stated_by_investor' from investors where org_id='${org}';
    insert into documents(org_id,asset_id,name,storage_path,mime_type,size_bytes) values ('${org}','${id}','CanarioDocumento.pdf','${org}/z/c.pdf','application/pdf',9)`);

  const internal = `${APP}/es/app/assets/${id}`, share = `${internal}/share`;
  const roles = [['owner', O, true], ['assigned member', M, true], ['unassigned member', N, false], ['read-only', V, false]];
  await Promise.all(roles.map(async ([role, who, sees]) => {
    const p = who.p, errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`${APP}/es/app/assets`); await p.goto(internal); await p.waitForLoadState('networkidle');
    const html = await p.content();
    check(`${role}: internal view ${sees ? 'shows' : 'does not receive'} the confidential layer`, ['CanarioDueno', 'CanarioVendedor', 'CanarioCalle'].every(x => html.includes(x) === sees));
    check(`${role}: ${role === 'read-only' ? 'no edit or create actions' : 'can edit and create'}`, (await p.getByRole('link', { name: 'Editar' }).count() > 0 && await p.locator('input[name=title]').count() > 0) === (role !== 'read-only'));

    if (sees) check(`${role}: the detector does find them in the internal view`, SECRET.filter(x => !html.includes(x)).join() === 'CanarioRegion,CanarioCliente,CanarioDocumento' && FIGURES.test(html), SECRET.filter(x => !html.includes(x)).join());

    // Everything that arrives from the click on, whatever it is
    const got = []; const pending = [];
    p.on('response', r => pending.push(r.body().then(x => got.push([r.url(), x.toString('utf8')]), () => {})));
    await p.getByRole('link', { name: 'Compartible' }).click();
    await p.getByTestId('share-sheet').waitFor({ timeout: 15000 }); await p.waitForLoadState('networkidle');
    for (const l of await p.locator('a').all()) await l.hover();
    await p.waitForTimeout(500); await Promise.all(pending);
    const text = await p.locator('body').innerText();
    const bad = got.flatMap(([u, s]) => (/\.(js|css|woff2)(\?|$)/.test(u) ? SECRET.filter(x => s.includes(x)) : leaks(s)).map(x => `${x} en ${u.replace(APP, '')}`));
    check(`${role}: no confidential value in ${got.length} responses`, got.length > 1 && got.some(([u]) => u === share) && bad.length === 0, bad.join(' | '));
    check(`${role}: nor in the page, its title or its memory`, leaks(text).length === 0 && leaks(await p.content()).length === 0 && !/Canario/.test(await p.title()));
    check(`${role}: shows ranges and area`, /Hotel en Andalucía, España/.test(text) && /35 – 40\sM\s€/.test(text) && /6 – 7 %/.test(text) && /100 – 150/.test(text) && /7\.500 – 10\.000 m²/.test(text) && text.includes('Value-add, Core+'), text.replace(/\s+/g, ' ').slice(0, 260));
    await p.goBack(); await p.waitForLoadState('networkidle');
    check(`${role}: "Back" does not return to the internal view`, p.url() === `${APP}/es/app/assets`, p.url());
    check(`${role}: no page errors`, errs.length === 0, errs.join(' | '));
  }));

  // The transition: values are deleted before anything moves, and it lasts under 250 ms
  const p = O.p; await p.goto(internal); await p.waitForLoadState('networkidle');
  if (OUT) await p.screenshot({ path: `${OUT}/sh01-internal.png`, fullPage: true });
  const step = await p.evaluate(() => new Promise((done) => {
    const root = document.querySelector('[data-internal-view]'), secrets = [...document.querySelectorAll('[data-secret]')];
    const filled = secrets.filter(e => e.textContent.trim().length > 1).length;
    [...document.querySelectorAll('a')].find(a => a.textContent === 'Compartible').click();
    const layer = document.querySelector('[data-layer]'), cs = getComputedStyle(layer);
    const first = { filled, left: secrets.map(e => e.textContent).join(''), layer: layer.textContent, opacity: cs.opacity, ms: cs.animationDuration };
    setTimeout(() => done({ ...first, mid: getComputedStyle(layer).transform, still: root.childElementCount }), 120);
  }));
  check('values are deleted before the layer moves', step.filled >= 4 && step.left === '' && !/Canario/.test(step.layer) && step.opacity === '1', JSON.stringify(step));
  check('the empty layer lifts in depth', /matrix3d/.test(step.mid)); check('it lasts under 250 ms', parseFloat(step.ms) < 0.25, step.ms);
  await p.waitForURL(share);

  // Free text typed as a region, another organisation, no session, no motion
  const o = await p.request.get(`${APP}/es/app/assets/${odd}/share`), oh = await o.text();
  check('free text in the region field is not published', o.ok() && leaks(oh).length === 0 && oh.includes('Hotel en España'));
  const x = await X.p.request.get(share), xh = await x.text();
  check('another organisation sees nothing', leaks(xh).length === 0 && xh.includes('Este activo no existe') && !xh.includes('Andalucía, España'));
  const anon = await (await b.newContext()).request.get(share, { maxRedirects: 0 });
  check('without a session it goes to sign-in', (anon.headers().location || '').includes('/login'), String(anon.status()));
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(internal); await p.waitForLoadState('networkidle');
  await p.getByRole('link', { name: 'Compartible' }).click(); await p.waitForURL(share);
  check('works with reduced motion', await p.getByTestId('share-sheet').waitFor({ timeout: 10000 }).then(() => true, () => false));
  if (OUT) await p.screenshot({ path: `${OUT}/sh02-share.png`, fullPage: true });
  await p.goto(`${APP}/en/app/assets/${id}/share`); await p.getByTestId('share-sheet').waitFor();
  check('English', (await p.locator('h1').innerText()) === 'Hotel in Andalucía, Spain', await p.locator('h1').innerText());
  await p.setViewportSize({ width: 390, height: 844 }); await p.goto(share); await p.getByTestId('share-sheet').waitFor();
  check('no horizontal scrolling on a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (OUT) await p.screenshot({ path: `${OUT}/sh03-mobile.png`, fullPage: true });
  await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
