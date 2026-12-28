// Usage: same setup as e2e-auth.js (local Supabase in Docker + app on :3100, plus pdftotext), then: node scripts/e2e-blind.js [screenshot-dir]
// Blind sheet: write, get warned, approve, download. Each role, the database rules behind the screen, and what the PDF contains.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324', OUT = process.argv[2], DB = process.env.DB_CONTAINER || 'supabase_db_dealflow';
const sql = (q) => execFileSync('docker', ['exec', DB, 'psql', '-U', 'postgres', '-Atqc', q]).toString().trim();
let bad = 0, n = 0; const check = (name, ok, x = '') => { n++; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : x); };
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
  const b = await chromium.launch(), stamp = Date.now();
  const [O, N, V, X] = await Promise.all([person(b, 'bl-o', 'Olga Propietaria', stamp), person(b, 'bl-n', 'Nico Miembro', stamp, false), person(b, 'bl-v', 'Vera Lectora', stamp, false), person(b, 'bl-x', 'Otra Empresa', stamp)]);
  const org = sql(`select org_id from memberships where user_id='${O.id}'`);
  sql(`update subscriptions set plan='agency' where org_id='${org}'`);
  sql(`insert into memberships(org_id,user_id,role) values ('${org}','${N.id}','member'),('${org}','${V.id}','viewer')`);
  const id = sql(`insert into assets(org_id,reference,name,category,country_code,region,city,status,asking_price,yield_pct,units,surface_sqm,strategies)
    values ('${org}','TB-014','Hotel Torre Bermeja','hotel','ES','Málaga','Marbella','active',38123456,6.13,113,8437,array['value_add']) returning id`);
  sql(`insert into asset_confidential(asset_id,org_id,exact_address,owner_name,seller_name) values ('${id}','${org}','Calle de la Almudaina 14','Inversiones Peñalba, S.L.','Marta Quirós');
    insert into mandates(org_id,asset_id,reference,client_name,intermediary_name,mandate_type) values ('${org}','${id}','MND-77','Grupo Zahorí','Org','sell_side')`);
  const share = `${APP}/es/app/assets/${id}/share`, pdf = `${share}/pdf`, state = (p) => p.getByTestId('sheet-state').innerText();
  const errs = []; for (const w of [O, N, V, X]) w.p.on('pageerror', (e) => errs.push(e.message));
  const open = async (p, l = 'es') => { await p.goto(share.replace('/es/', `/${l}/`)); await p.getByTestId('sheet-state').waitFor(); await p.waitForLoadState('networkidle'); };
  const saveText = async (p, text) => { await p.fill('[name=summary]', text); await p.getByRole('button', { name: 'Guardar borrador' }).click(); };
  const row = () => sql(`select status||'|'||summary||'|'||(facts is not null) from blind_sheets where asset_id='${id}'`);

  // The member who cannot see the owner writes a first draft
  const m = N.p; await open(m);
  check('starts from a clean text', /Se vende, de forma confidencial, un activo de tipo hotel en Andalucía, España/.test(await m.inputValue('[name=summary]')));
  await saveText(m, 'Hotel de la referencia TB-014'); await m.getByText('No se ha guardado').waitFor();
  check('reserved data is not saved, not even as a draft', row() === '' && (await m.getByRole('alert').first().innerText()).includes('Referencia interna'), row());
  check('the text written is kept after the error', await m.inputValue('[name=summary]') === 'Hotel de la referencia TB-014');
  await saveText(m, 'Vende Inversiones Penalba el inmueble'); await m.getByTestId('sheet-check').waitFor();
  const seen = await m.content();
  check('a member without access is told the check is partial and does not learn the owner', (await m.getByTestId('sheet-check').innerText()).includes('Tu rol no ve la capa confidencial') && !/Peñalba|Almudaina|Quirós/.test(seen));
  check('a member cannot approve on screen', await m.getByRole('button', { name: 'Aprobar ficha' }).count() === 0 && (await m.innerText('body')).includes('Solo un administrador'));

  // The administrator reviews it
  const p = O.p; await open(p); await p.getByLabel('He leído la ficha').check(); await p.getByRole('button', { name: 'Aprobar ficha' }).click();
  await p.getByText('No se puede aprobar').waitFor();
  check('approval is refused when the text names the owner', row().startsWith('draft') && (await p.getByRole('alert').first().innerText()).includes('Propietario'));
  const text = 'Hotel de cuatro estrellas a pie de playa cerca de Marbella, con 113 habitaciones.';
  await p.fill('[name=highlights]', '- Terraza renovada\n\n• Venta libre de contrato'); await p.fill('[name=contact]', 'Ana Ruiz, +34 600 111 222'); await saveText(p, text); await p.getByText('Borrador guardado').waitFor();
  const warn = await p.getByTestId('sheet-check').innerText();
  check('town and exact figure are pointed out without blocking', warn.includes('«Marbella»') && warn.includes('Municipio') && warn.includes('«113»') && warn.includes('Cifra exacta'), warn);
  if (OUT) await p.screenshot({ path: `${OUT}/bl01-draft.png`, fullPage: true });
  await p.fill('[name=summary]', 'x'); check('approval is put away while there are unsaved changes', await p.getByRole('button', { name: 'Aprobar ficha' }).count() === 0);
  await saveText(p, 'Hotel de cuatro estrellas a pie de playa. Se vende con el negocio en marcha.'); await p.getByText('No se ha encontrado ningún dato').waitFor();
  await p.getByRole('button', { name: 'Aprobar ficha' }).click(); await p.getByText('Marca la casilla').waitFor(); check('approval needs the confirmation', row().startsWith('draft'));
  const early = await p.request.get(pdf, { maxRedirects: 0 }); check('a draft has no PDF', early.status() === 303, String(early.status()));

  // Someone changes it while the administrator is reading
  await open(m); await saveText(m, 'Hotel vacacional a pie de playa.'); await m.getByText('Borrador guardado').waitFor();
  await p.getByLabel('He leído la ficha').check(); await p.getByRole('button', { name: 'Aprobar ficha' }).click(); await p.getByText('ha cambiado mientras').waitFor();
  check('only the version on screen can be approved', row().startsWith('draft'));
  await open(p); await p.getByLabel('He leído la ficha').check(); await p.getByRole('button', { name: 'Aprobar ficha' }).click(); await p.getByText('Ya puedes descargar').waitFor();
  check('approved, with its figures frozen', row() === 'approved|Hotel vacacional a pie de playa.|true' && /^Aprobada el /.test(await state(p)), row());
  if (OUT) await p.screenshot({ path: `${OUT}/bl02-approved.png`, fullPage: true });

  // The PDF
  const read = async (who) => {
    const r = await who.request.get(pdf), body = await r.body(), f = path.join(os.tmpdir(), `bl-${stamp}.pdf`); fs.writeFileSync(f, body);
    const out = { r, text: execFileSync('pdftotext', ['-layout', f, '-']).toString(), info: execFileSync('pdfinfo', [f]).toString() }; if (OUT) fs.copyFileSync(f, `${OUT}/ficha.pdf`); fs.unlinkSync(f); return out;
  };
  const d = await read(p), code = sql(`select code from blind_sheets where asset_id='${id}'`), all = d.text + d.info + JSON.stringify(d.r.headers());
  check('PDF has the text, the ranges and the code', d.r.headers()['content-type'] === 'application/pdf' && ['Hotel en Andalucía, España', 'Hotel vacacional a pie de playa', 'Terraza renovada', 'Ana Ruiz', code].every((x) => d.text.includes(x)) && /35 – 40\sM\s€/.test(d.text) && /100 – 150/.test(d.text), d.text);
  check('PDF, its metadata and its file name carry nothing reserved', !/Torre|Bermeja|TB-014|Marbella|Málaga|Almudaina|Peñalba|Quirós|Zahor|MND|38\.123|8437|8\.437|6,13|113|example\.test/.test(all) && !all.includes(id), all);
  check('one page, A4', /Pages:\s+1\n/.test(d.info) && /A4/.test(d.info), d.info);
  check('a read-only person can download the approved PDF', (await V.p.request.get(pdf)).headers()['content-type'] === 'application/pdf');
  await open(V.p); check('a read-only person has no form', await V.p.getByTestId('sheet-form').count() === 0 && await V.p.getByRole('link', { name: 'Descargar PDF' }).count() === 1);
  check('another organisation gets nothing', (await X.p.request.get(pdf, { maxRedirects: 0 })).status() === 404);
  const anon = await (await b.newContext()).request.get(pdf, { maxRedirects: 0 }); check('without a session it goes to sign-in', (anon.headers().location || '').includes('/login'), String(anon.status()));

  // Changes after the approval
  sql(`update assets set asking_price=52000000 where id='${id}'`); await open(p);
  check('if the price changes, the approval no longer counts', (await state(p)).includes('han cambiado') && (await p.request.get(pdf, { maxRedirects: 0 })).status() === 303 && await p.getByRole('link', { name: 'Descargar PDF' }).count() === 0);
  await p.getByLabel('He leído la ficha').check(); await p.getByRole('button', { name: 'Aprobar ficha' }).click(); await p.getByText('Ya puedes descargar').waitFor();
  check('it can be approved again with the new figures', /50 – 75\sM\s€|50 – 60\sM\s€|50 – 55\sM\s€/.test((await read(p)).text), (await read(p)).text.slice(0, 400));
  await open(m); await saveText(m, 'Otro texto del equipo.'); await m.getByText('Borrador guardado').waitFor();
  check('any edit undoes the approval', row() === 'draft|Otro texto del equipo.|false' && (await m.request.get(pdf, { maxRedirects: 0 })).status() === 303, row());

  // Long text, the list, English, phone
  await open(p); await p.fill('[name=highlights]', Array.from({ length: 6 }, (_, i) => `Punto ${i + 1} ` + 'con bastante texto para ocupar sitio '.repeat(3)).join('\n')); await saveText(p, ('Texto largo que describe el activo sin dar pistas sobre su identidad. '.repeat(12)).slice(0, 880)); await p.getByText('Borrador guardado').waitFor();
  await p.getByLabel('He leído la ficha').check(); await p.getByRole('button', { name: 'Aprobar ficha' }).click(); await p.getByText('Ya puedes descargar').waitFor();
  const long = await read(p); check('the longest text still fits and is complete', /Pages:\s+[12]\n/.test(long.info) && long.text.includes('Punto 6') && long.text.includes('sin verificar'), long.info);
  await p.goto(`${APP}/es/app/blind`); await p.getByRole('cell', { name: 'Aprobada' }).waitFor(); check('the list shows the state', (await p.innerText('table')).includes(code));
  if (OUT) await p.screenshot({ path: `${OUT}/bl03-list.png` });
  await open(p, 'en'); check('English screen', (await p.innerText('body')).includes('Approved on') && await p.getByRole('link', { name: 'Download PDF' }).count() === 1);
  await p.selectOption('[name=lang]', 'en'); await p.fill('[name=summary]', 'Beachfront hotel.'); await p.getByRole('button', { name: 'Save draft' }).click(); await p.getByText('Draft saved').waitFor(); await p.getByLabel('I have read').check(); await p.getByRole('button', { name: 'Approve sheet' }).click(); await p.getByText('You can now download').waitFor();
  check('English PDF', /Hotel in Andalucía, Spain/.test((await read(p)).text));
  await p.setViewportSize({ width: 390, height: 844 }); await open(p); check('nothing overflows on a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (OUT) await p.screenshot({ path: `${OUT}/bl04-mobile.png`, fullPage: true });
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(`\n${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
