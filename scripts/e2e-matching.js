// Usage: same setup as e2e-auth.js, then: node scripts/e2e-matching.js <screenshot-dir>
// Loads demo data and checks the investor matching views and their plain-language reasons.
const { chromium } = require('playwright');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324';
const OUT = process.argv[2];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };
const seen = (pg, txt) => pg.getByText(txt).locator('visible=true').first().waitFor({ timeout: 10000 }).then(() => true, () => false);
async function mailLink(to) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(to)}`)).json();
    if (list.messages?.length) { const msg = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json(); return (msg.HTML || msg.Text).match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&'); }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email');
}
(async () => {
  const b = await chromium.launch(); const stamp = Date.now();
  const user = `match.${stamp}@example.test`, PW = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const a = await ctx.newPage();
  const errs = []; a.on('pageerror', e => errs.push(e.message)); a.on('dialog', d => d.accept());
  await a.goto(`${APP}/es/signup`);
  await a.fill('input[name=full_name] >> visible=true', 'Laura Cruce'); await a.fill('input[name=email] >> visible=true', user); await a.fill('input[name=password] >> visible=true', PW);
  await a.click('button[type=submit] >> visible=true'); await a.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await a.goto(await mailLink(user)); await a.waitForURL(/onboarding/, { timeout: 15000 });
  await a.fill('input[name=name] >> visible=true', 'Cruce Advisors'); await a.fill('input[name=slug] >> visible=true', `cruce-${stamp}`);
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });

  await a.goto(`${APP}/es/app/matching`);
  check('empty state without investors', await seen(a, 'No hay activos en comercialización') || await seen(a, 'Ningún inversor tiene criterios'));
  await a.goto(`${APP}/es/app`);
  await a.getByRole('button', { name: 'Cargar datos de demostración' }).click();
  await seen(a, 'Datos de demostración cargados.');
  await a.goto(`${APP}/es/app`);
  check('dashboard top matches', await seen(a, 'Mejores cruces'));

  await a.goto(`${APP}/es/app/matching`);
  check('matching page', await seen(a, 'Cruce de inversores'));
  await seen(a, 'Encaje según criterios');
  const rows = await a.locator('[data-testid=match-row]').count();
  check('match rows listed', rows >= 5, String(rows));
  await a.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  const txt = await a.locator('body').innerText();
  check('category reason in words', /Busca activos de tipo hotel o resort, y este es hotel\./.test(txt));
  check('ticket reason with real figures', /Su ticket es 20,0\sM\s€ – 60,0\sM\s€ y el precio pedido \(38,0\sM\s€\) está dentro/.test(txt));
  check('yield reason', /rentabilidad de al menos 5,5 %/.test(txt));
  check('region reason', /Prefiere Andalucía o Illes Balears, y el activo está en Andalucía/.test(txt));
  check('strategy reason (common strategy)', /Busca estrategia value-add o core\+, y el activo encaja como value-add o core\+\./.test(txt));
  check('strategy mismatch goes to near matches', /Busca estrategia core, pero el activo es value-add o core\+\./.test(txt));
  check('criteria source shown', txt.includes('Declarado por el inversor'));
  check('disclaimer shown', txt.includes('No significa que el inversor haya mostrado interés'));
  // Family office Madrid: hotels+resorts, ES/PT, 20–60 M€ → must match Costa del Sol (38 M€) and not Ibiza (112 M€, >50% above).
  const h01 = a.locator('.grid > div').filter({ hasText: 'DEMO-H01' }).first();
  check('family office matches DEMO-H01', (await h01.innerText()).includes('Family office ejemplo · Madrid'));
  if (OUT) await a.screenshot({ path: `${OUT}/m01-by-asset.png`, fullPage: true });

  await a.goto(`${APP}/es/app/matching?view=investor`);
  check('investor view', await seen(a, 'Family office ejemplo · Madrid'));
  if (OUT) await a.screenshot({ path: `${OUT}/m02-by-investor.png`, fullPage: true });

  // do-not-contact investors disappear from recommendations
  await a.goto(`${APP}/es/app/investors`);
  await a.getByText('Family office ejemplo · Madrid').locator('visible=true').first().click();
  check('investor page lists fitting assets', await seen(a, 'Activos que le encajan') && await seen(a, 'Hotel Ejemplo Costa del Sol'));
  if (OUT) await a.screenshot({ path: `${OUT}/m03-investor.png`, fullPage: true });

  await a.goto(`${APP}/es/app/assets`);
  await a.getByText('Hotel Ejemplo Costa del Sol').locator('visible=true').first().click();
  check('asset shows its strategies', await seen(a, 'Value-add'));
  await a.getByRole('link', { name: 'Editar' }).first().click();
  await a.getByText('Estrategia de inversión').waitFor({ timeout: 10000 });
  check('edit form keeps strategies', await a.locator('input[name=strategies][value=value_add]').isChecked());
  await a.locator('input[name=strategies][value=core] + span').click();
  await a.click('button[type=submit] >> visible=true');
  await a.waitForURL(/\/assets\/[0-9a-f-]{36}$/, { timeout: 15000 });
  check('saved strategy shown', await seen(a, 'Core'));
  await a.goto(`${APP}/es/app/matching`); await seen(a, 'Encaje según criterios');
  const txt2 = await a.locator('body').innerText();
  check('new strategy changes matching (Dubai core now fits H01)', /Busca estrategia core, y el activo encaja como core\./.test(txt2));
  await a.goto(`${APP}/es/app/assets`);
  await a.getByText('Hotel Ejemplo Costa del Sol').locator('visible=true').first().click();
  check('asset page explains match', await seen(a, 'y el precio pedido (38'));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await a.goto(`${APP}/es/app`); await a.getByRole('button', { name: 'Borrar datos de demostración' }).click(); await seen(a, 'Datos de demostración borrados.');
  await b.close();
  const failed = results.filter(r => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
