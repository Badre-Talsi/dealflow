// Usage: same setup as e2e-auth.js, then: node scripts/e2e-modules.js <screenshot-dir>
// Covers assets, confidential layer, mandates, investors + criteria, matching, pipeline and dashboard KPIs. Fictional data only.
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

(async () => {
  const b = await chromium.launch();
  const stamp = Date.now();
  const ana = `ana.m.${stamp}@example.test`, PW = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const a = await ctx.newPage();
  const errs = []; a.on('pageerror', e => errs.push(e.message));
  a.on('dialog', d => d.accept());

  await a.goto(`${APP}/es/signup`);
  await a.fill('input[name=full_name] >> visible=true', 'Ana Martín'); await a.fill('input[name=email] >> visible=true', ana); await a.fill('input[name=password] >> visible=true', PW);
  await a.click('button[type=submit] >> visible=true'); await a.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await a.goto(await mailLink(ana)); await a.waitForURL(/onboarding/, { timeout: 15000 });
  await a.fill('input[name=name] >> visible=true', 'Ibérica Hotel Advisors'); await a.fill('input[name=slug] >> visible=true', `iberica-m-${stamp}`);
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  check('no "próxima versión" on dashboard', !(await a.getByText('Disponible en la próxima versión').count()));
  check('sidebar links enabled', await a.locator('aside a[href="/es/app/assets"]').count() === 1);

  // Assets
  await a.goto(`${APP}/es/app/assets`); await a.getByText('Aún no has registrado ningún activo').waitFor();
  check('assets empty state', true);
  await a.goto(`${APP}/es/app/assets/new`);
  await a.fill('input[name=reference] >> visible=true', 'H-2026-001'); await a.fill('input[name=name] >> visible=true', 'Hotel urbano 4★ Málaga centro');
  await a.selectOption('select[name=status] >> visible=true', 'active'); await a.fill('input[name=units] >> visible=true', '86');
  await a.fill('input[name=city] >> visible=true', 'Málaga'); await a.fill('input[name=region] >> visible=true', 'Andalucía');
  await a.fill('input[name=asking_price] >> visible=true', '24000000'); await a.fill('input[name=yield_pct] >> visible=true', '6.2'); await a.fill('input[name=occupancy_pct] >> visible=true', '81');
  await a.fill('input[name=owner_name] >> visible=true', 'Familia Ejemplo SL'); await a.fill('input[name=exact_address] >> visible=true', 'Calle Ficticia 1, Málaga');
  await a.screenshot({ path: `${OUT}/m01-asset-form.png`, fullPage: true });
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(/\/es\/app\/assets\/[0-9a-f-]{36}$/, { timeout: 15000 });
  const assetUrl = a.url();
  check('asset created → detail', true);
  check('creator sees confidential owner', await seen(a, 'Familia Ejemplo SL'));
  check('no matches yet', await seen(a, 'Ningún inversor registrado encaja'));

  // Duplicate reference
  await a.goto(`${APP}/es/app/assets/new`);
  await a.fill('input[name=reference] >> visible=true', 'H-2026-001'); await a.fill('input[name=name] >> visible=true', 'Duplicado'); await a.click('button[type=submit] >> visible=true');
  await a.getByText('Ya existe un registro').waitFor({ timeout: 10000 }).then(() => check('duplicate reference rejected', true), () => check('duplicate reference rejected', false));

  // Edit
  await a.goto(assetUrl + '/edit');
  check('edit pre-fills confidential', (await a.inputValue('input[name=owner_name] >> visible=true')) === 'Familia Ejemplo SL');
  await a.fill('input[name=asking_price] >> visible=true', '23500000'); await a.click('button[type=submit] >> visible=true');
  await a.waitForURL(assetUrl, { timeout: 15000, waitUntil: 'commit' });
  check('edit saved', await seen(a, '23,5'));

  // Mandate (with end < start error first)
  await a.goto(APP + await a.getAttribute('a:has-text("Registrar mandato")', 'href')); await a.waitForURL(/mandates\/new\?asset=/);
  await a.fill('input[name=reference] >> visible=true', 'M-2026-001'); await a.fill('input[name=client_name] >> visible=true', 'Familia Ejemplo SL');
  await a.fill('input[name=start_date] >> visible=true', '2026-12-01'); await a.fill('input[name=end_date] >> visible=true', '2026-11-01');
  await a.click('button[type=submit] >> visible=true'); await a.getByText('La fecha de fin debe ser posterior').waitFor({ timeout: 10000 });
  check('mandate date validation', true);
  check('input kept after validation error', (await a.inputValue('input[name=reference] >> visible=true')) === 'M-2026-001');
  const soon = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  await a.fill('input[name=end_date] >> visible=true', soon); await a.selectOption('select[name=exclusivity] >> visible=true', 'exclusive'); await a.fill('input[name=commission_pct] >> visible=true', '2');
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(assetUrl, { timeout: 15000, waitUntil: 'commit' });
  check('mandate listed on asset with 30d alert', await seen(a, 'Vence en < 30 días'));
  await a.goto(`${APP}/es/app/mandates`);
  check('mandates page shows disclaimer', await seen(a, 'no acredita por sí mismo'));
  await a.click('text=Marcar como revisado >> visible=true'); await a.getByText('Revisado internamente').waitFor({ timeout: 10000 });
  check('admin marks mandate reviewed', true);
  await a.screenshot({ path: `${OUT}/m02-mandates.png`, fullPage: true });

  // Investors
  await a.goto(`${APP}/es/app/investors/new`);
  await a.fill('input[name=name] >> visible=true', 'Atlántico Family Office'); await a.fill('input[name=company] >> visible=true', 'Atlántico Capital SL');
  await a.fill('input[name=phone_e164] >> visible=true', '600 12'); await a.click('button[type=submit] >> visible=true');
  await a.getByText('formato internacional').waitFor({ timeout: 10000 }).then(() => check('invalid phone rejected', true), () => check('invalid phone rejected', false));
  await a.fill('input[name=phone_e164] >> visible=true', '+34600000000'); await a.fill('input[name=email] >> visible=true', 'contacto@example.test');
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(/\/es\/app\/investors\/[0-9a-f-]{36}$/, { timeout: 15000 });
  check('investor created', await seen(a, 'Sin criterios registrados'));
  await a.click('label:has(input[value=hotel]) >> visible=true'); await a.click('label:has(input[value=ES]) >> visible=true'); await a.click('label:has(input[value=value_add]) >> visible=true');
  await a.fill('input[name=min_ticket] >> visible=true', '15000000'); await a.fill('input[name=max_ticket] >> visible=true', '40000000');
  await a.selectOption('select[name=source] >> visible=true', 'stated_by_investor'); await a.fill('input[name=evidence] >> visible=true', 'Reunión 2 nov. 2026');
  await a.click('button:has-text("Añadir criterio") >> visible=true');
  await a.getByText('Reunión 2 nov. 2026').waitFor({ timeout: 10000 });
  check('criteria added with source + evidence', true);
  await a.screenshot({ path: `${OUT}/m03-investor.png`, fullPage: true });

  // A non-matching investor (wrong country) must not appear
  await a.goto(`${APP}/es/app/investors/new`);
  await a.fill('input[name=name] >> visible=true', 'Lisboa Retail Fund'); await a.click('button[type=submit] >> visible=true');
  await a.waitForURL(/investors\/[0-9a-f-]{36}$/);
  await a.click('label:has(input[value=commercial]) >> visible=true'); await a.click('label:has(input[value=PT]) >> visible=true');
  await a.selectOption('select[name=source] >> visible=true', 'inferred_by_user'); await a.click('button:has-text("Añadir criterio") >> visible=true');
  await a.waitForTimeout(1500);

  await a.goto(assetUrl);
  check('matching shows compatible investor', await seen(a, 'Atlántico Family Office'));
  check('matching excludes incompatible investor', !(await a.getByText('Lisboa Retail Fund').count()));
  check('match explains source', await seen(a, 'Declarado por el inversor'));
  await a.screenshot({ path: `${OUT}/m04-asset-detail.png`, fullPage: true });

  // Pipeline
  await a.fill('input[name=commission_pct] >> visible=true', '2'); await a.click('button:has-text("Nueva operación") >> visible=true');
  await a.waitForURL(`${APP}/es/app/pipeline`, { timeout: 15000 });
  check('deal created in pipeline', await seen(a, 'Hotel urbano 4★ Málaga centro'));
  const card = a.locator('form:has(select[name=stage_id])').first();
  const opts = await card.locator('option').allTextContents();
  await card.locator('select').selectOption({ index: 3 }); await card.locator('button').click();
  await a.waitForTimeout(1500); await a.reload();
  const col = a.locator(`section[aria-label="${opts[3]}"]`);
  check('deal moved to stage 4', (await col.getByText('Hotel urbano 4★ Málaga centro').count()) > 0, opts[3]);
  check('pipeline fees computed', await seen(a, '470.000'));
  await a.screenshot({ path: `${OUT}/m05-pipeline.png`, fullPage: true });

  // Dashboard
  await a.goto(`${APP}/es/app`);
  check('dashboard alert for expiring mandate', await seen(a, 'M-2026-001'));
  await a.screenshot({ path: `${OUT}/m06-dashboard.png`, fullPage: true });

  // Assets list + filter
  await a.goto(`${APP}/es/app/assets?q=Málaga`);
  check('asset search finds it', await seen(a, 'Hotel urbano 4★ Málaga centro'));
  await a.goto(`${APP}/es/app/assets?q=zzz`);
  check('asset search empty result', !(await a.getByText('Hotel urbano 4★ Málaga centro').count()));

  // Mobile
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.context().addCookies(await ctx.cookies());
  await m.goto(`${APP}/es/app/pipeline`); await m.screenshot({ path: `${OUT}/m07-mobile-pipeline.png` });
  check('mobile nav has Activos', await m.locator('nav.lg\\:hidden a[href="/es/app/assets"]').count() === 1);

  // Delete asset (admin)
  await a.goto(assetUrl); await a.click('button:has-text("Eliminar") >> visible=true');
  await a.waitForURL(`${APP}/es/app/assets`, { timeout: 15000 });
  check('asset deleted', await seen(a, 'Aún no has registrado ningún activo'));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
