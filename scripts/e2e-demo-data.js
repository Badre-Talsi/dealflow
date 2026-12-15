// Usage: same setup as e2e-auth.js, then: node scripts/e2e-demo-data.js <screenshot-dir>
// Loads the fictional demo dataset from the dashboard, checks it across modules, then removes it.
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
  const user = `demo.owner.${stamp}@example.test`, PW = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const a = await ctx.newPage();
  const errs = []; a.on('pageerror', e => errs.push(e.message));
  a.on('dialog', d => d.accept());

  await a.goto(`${APP}/es/signup`);
  await a.fill('input[name=full_name] >> visible=true', 'Laura Demo'); await a.fill('input[name=email] >> visible=true', user); await a.fill('input[name=password] >> visible=true', PW);
  await a.click('button[type=submit] >> visible=true'); await a.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await a.goto(await mailLink(user)); await a.waitForURL(/onboarding/, { timeout: 15000 });
  await a.fill('input[name=name] >> visible=true', 'Demo Advisors'); await a.fill('input[name=slug] >> visible=true', `demo-adv-${stamp}`);
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });

  check('demo card visible for owner', await seen(a, 'Datos de demostración'));
  await a.getByRole('button', { name: 'Cargar datos de demostración' }).click();
  check('load confirmed', await seen(a, 'Datos de demostración cargados.'));
  await a.goto(`${APP}/es/app`);
  check('dashboard shows pipeline value (304 M€)', await seen(a, '304,0'));
  if (OUT) await a.screenshot({ path: `${OUT}/d01-dashboard.png`, fullPage: true });

  await a.goto(`${APP}/es/app/assets`);
  await seen(a, 'DEMO-H01');
  const refs = await a.locator('td').filter({ hasText: /^DEMO-[HROL]0\d$/ }).allInnerTexts();
  check('6 demo assets listed', new Set(refs).size === 6, refs.join(','));
  await a.goto(`${APP}/es/app/investors`);
  check('demo investors listed', await seen(a, 'Family office ejemplo · Madrid'));
  await a.goto(`${APP}/es/app/pipeline`);
  check('demo deals in pipeline', await seen(a, 'Venta Hotel Ejemplo Ibiza'));
  if (OUT) await a.screenshot({ path: `${OUT}/d02-pipeline.png`, fullPage: true });
  await a.goto(`${APP}/es/app/mandates`);
  check('demo mandates listed', await seen(a, 'DEMO-M01'));

  await a.goto(`${APP}/es/app/assets`);
  await a.getByText('Hotel Ejemplo Costa del Sol').locator('visible=true').first().click();
  check('confidential layer visible to owner', await seen(a, 'Propietario Ficticio 1 S.L.'));
  check('matching shows demo family office', await seen(a, 'Family office ejemplo · Madrid'));
  if (OUT) await a.screenshot({ path: `${OUT}/d03-asset.png`, fullPage: true });

  await a.goto(`${APP}/es/app`);
  await a.getByRole('button', { name: 'Cargar datos de demostración' }).click();
  check('second load is idempotent', await seen(a, 'ya están cargados'));
  await a.getByRole('button', { name: 'Borrar datos de demostración' }).click();
  check('clear confirmed', await seen(a, 'Datos de demostración borrados.'));
  await a.goto(`${APP}/es/app/assets`);
  check('assets removed', (await a.getByText(/DEMO-/).count()) === 0);
  await a.goto(`${APP}/es/app/investors`);
  check('investors removed', (await a.getByText('ejemplo ·').count()) === 0);
  check('no page errors', errs.length === 0, errs.join(' | '));

  await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
