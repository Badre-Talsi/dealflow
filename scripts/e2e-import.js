// Usage: same setup as e2e-auth.js, then: node scripts/e2e-import.js [fixtures-dir] [screenshot-dir]
// Imports investors from Excel and a Windows-1252 CSV, checks preview, validation, duplicates and matching.
const { chromium } = require('playwright');
const path = require('path');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324';
const FIX = process.argv[2] || path.join(__dirname, 'fixtures'), OUT = process.argv[3];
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
  const user = `import.${stamp}@example.test`, PW = 'Correct-Horse-42';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const a = await ctx.newPage();
  const errs = []; a.on('pageerror', e => errs.push(e.message)); a.on('dialog', d => d.accept());
  await a.goto(`${APP}/es/signup`);
  await a.fill('input[name=full_name] >> visible=true', 'Laura Import'); await a.fill('input[name=email] >> visible=true', user); await a.fill('input[name=password] >> visible=true', PW);
  await a.click('button[type=submit] >> visible=true'); await a.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await a.goto(await mailLink(user)); await a.waitForURL(/onboarding/, { timeout: 15000 });
  await a.fill('input[name=name] >> visible=true', 'Import Advisors'); await a.fill('input[name=slug] >> visible=true', `import-${stamp}`);
  await a.click('button[type=submit] >> visible=true'); await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });

  await a.goto(`${APP}/es/app/investors`);
  await a.getByRole('link', { name: /Importar desde Excel/ }).click();
  check('import page', await seen(a, 'Arrastra aquí tu Excel o CSV'));
  const tpl = await a.request.get(`${APP}/plantillas/inversores-dealflow.xlsx`);
  check('template downloadable', tpl.ok() && (await tpl.body()).length > 3000);

  await a.setInputFiles('input[type=file]', path.join(FIX, 'inversores-prueba.xlsx'));
  await a.getByTestId('import-preview').waitFor({ timeout: 15000 });
  const prev = await a.getByTestId('import-preview').innerText();
  check('preview counts ready=2', /Listos para importar\s*2/i.test(prev), prev.slice(0, 200).replace(/\n/g, ' '));
  check('preview counts errors=1 and repeated=1', /Con errores \(no se importan\)\s*1/i.test(prev) && /Repetidos en el archivo\s*1/i.test(prev));
  check('invalid email explained', prev.includes('Email: email no válido («correo-malo@»)'));
  check('unknown column reported', prev.includes('Color favorito'));
  check('criteria understood', prev.includes('Hotel, Resort') && prev.includes('20 M€ – 60 M€') && prev.includes('Value-add, Core+') && prev.includes('≥ 5,5 %'));
  const btn = a.getByRole('button', { name: /Importar 2 inversores/ });
  check('import blocked until confirmation', await btn.isDisabled());
  if (OUT) await a.screenshot({ path: `${OUT}/i01-preview.png`, fullPage: true });
  await a.getByText('Confirmo que puedo tratar').click();
  await btn.click();
  check('import done', await seen(a, '2 inversores importados, 2 con criterios.'));
  check('skipped explained', await seen(a, '1 repetidos y 1 con errores no se han importado.'));

  await a.goto(`${APP}/es/app/investors`);
  check('imported investors listed', await seen(a, 'Family office Norte') && await seen(a, 'Fondo Atlántico'));
  await a.getByText('Family office Norte').locator('visible=true').first().click();
  check('criteria stored with source', await seen(a, 'Value-add') && await seen(a, 'Declarado por el inversor'));
  check('phone normalised', await seen(a, '+34600123456'));

  // Same file again: nothing new.
  await a.goto(`${APP}/es/app/investors/import`);
  await a.setInputFiles('input[type=file]', path.join(FIX, 'inversores-prueba.xlsx'));
  await a.getByTestId('import-preview').waitFor({ timeout: 15000 });
  await a.getByText('Confirmo que puedo tratar').click();
  await a.getByRole('button', { name: /Importar 2 inversores/ }).click();
  check('re-import creates no duplicates', await seen(a, 'No hay inversores nuevos'));

  // CSV saved by Excel in Spain: semicolons + Windows-1252.
  await a.getByRole('button', { name: 'Elegir otro archivo' }).click();
  await a.setInputFiles('input[type=file]', path.join(FIX, 'inversores-excel-es.csv'));
  await a.getByTestId('import-preview').waitFor({ timeout: 15000 });
  const prev2 = await a.getByTestId('import-preview').innerText();
  check('CSV accents decoded', prev2.includes('SOCIMI Ibérica') && prev2.includes('Ibérica Rentas'));
  await a.getByText('Confirmo que puedo tratar').click();
  await a.getByRole('button', { name: /Importar 1 inversor/ }).click();
  check('CSV imported', await seen(a, '1 inversor importado, 1 con criterios.'));

  // Imported criteria feed matching.
  await a.goto(`${APP}/es/app`);
  await a.getByRole('button', { name: 'Cargar datos de demostración' }).click(); await seen(a, 'Datos de demostración cargados.');
  await a.goto(`${APP}/es/app/matching`); await seen(a, 'Encaje según criterios');
  const txt = await a.locator('body').innerText();
  check('imported investor appears in matching', txt.includes('Family office Norte') && txt.includes('SOCIMI Ibérica'));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  const failed = results.filter(r => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
