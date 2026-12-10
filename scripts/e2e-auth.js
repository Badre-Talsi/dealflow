// Usage: start local Supabase (npx supabase start) and the app on :3100 with .env.local pointing to it, then:
//   node scripts/e2e-auth.js <screenshot-dir>
// End-to-end test against local Supabase + Mailpit. Fictional users only.
const { chromium } = require('playwright');
const APP = 'http://localhost:3100', MAIL = 'http://127.0.0.1:54324';
const OUT = process.argv[2];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

async function mailLink(to, tries = 20) {
  for (let i = 0; i < tries; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(to)}`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      const m = (msg.HTML || msg.Text).match(/href="([^"]+)"/) || msg.Text.match(/(http\S+verify\S+)/);
      await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ IDs: [list.messages[0].ID] }) });
      return m[1].replace(/&amp;/g, '&');
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email for ' + to);
}

(async () => {
  const b = await chromium.launch();
  const stamp = Date.now();
  const ana = `ana.${stamp}@example.test`, bob = `bob.${stamp}@example.test`;
  const PW = 'Correct-Horse-42';

  // 1. Signup + confirmation
  const ctxA = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const a = await ctxA.newPage();
  const errs = []; a.on('pageerror', e => errs.push(e.message));
  await a.goto(`${APP}/es/app`);
  check('unauthenticated /app redirects to login', a.url().includes('/es/login?next='));
  await a.screenshot({ path: `${OUT}/01-login.png` });
  await a.goto(`${APP}/es/signup`);
  await a.fill('input[name=full_name]', 'Ana Martín');
  await a.fill('input[name=email]', ana);
  await a.fill('input[name=password]', 'short');
  await a.click('button[type=submit]');
  check('short password blocked by browser', a.url().endsWith('/es/signup'));
  await a.fill('input[name=password]', PW);
  await a.click('button[type=submit]');
  await a.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  check('signup asks to confirm email', true);
  await a.goto(`${APP}/es/login`);
  await a.fill('input[name=email]', ana); await a.fill('input[name=password]', PW); await a.click('button[type=submit]');
  await a.getByText('Confirma primero').waitFor({ timeout: 10000 }).then(() => check('unconfirmed user cannot sign in', true), () => check('unconfirmed user cannot sign in', false));
  const confirm = await mailLink(ana);
  await a.goto(confirm);
  await a.waitForURL(/\/es\/app\/onboarding/, { timeout: 15000 });
  check('email link confirms and lands on onboarding', true);
  await a.screenshot({ path: `${OUT}/02-onboarding.png` });

  // 2. Organization
  await a.fill('input[name=name]', 'Ibérica Hotel Advisors');
  check('slug auto-generated', (await a.inputValue('input[name=slug]')) === 'iberica-hotel-advisors');
  await a.fill('input[name=slug]', `iberica-${stamp}`);
  await a.click('button[type=submit]');
  await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  await a.getByText('Hola, Ana').waitFor();
  check('dashboard greets user after org creation', true);
  check('trial badge shown', await a.getByText(/Prueba: 14 días/).isVisible());
  await a.screenshot({ path: `${OUT}/03-dashboard.png` });

  // 3. Invite Bob
  await a.goto(`${APP}/es/app/settings/team`);
  await a.fill('input[name=email]', bob);
  await a.selectOption('select[name=role]', 'member');
  await a.click('text=Enviar invitación');
  const linkInput = a.locator('input[readonly]');
  await linkInput.waitFor({ timeout: 10000 });
  const invite = await linkInput.inputValue();
  check('invite link shown when email not configured', /\/es\/invite\/[a-f0-9]{64}$/.test(invite), invite.slice(0, 50));
  await a.reload();
  check('pending invitation listed', await a.getByText(bob).waitFor({ timeout: 10000 }).then(() => true, () => false));
  await a.screenshot({ path: `${OUT}/04-team.png`, fullPage: true });

  // 4. Bob accepts
  const ctxB = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctxB.newPage();
  await p.goto(invite);
  await p.click('text=Crear cuenta');
  await p.fill('input[name=full_name]', 'Bob Ruiz'); await p.fill('input[name=email]', bob); await p.fill('input[name=password]', PW);
  await p.click('button[type=submit]');
  await p.getByText('Revisa tu correo').waitFor({ timeout: 10000 });
  await p.goto(await mailLink(bob));
  await p.waitForURL(/\/es\/invite\//, { timeout: 15000 });
  check('after confirmation invitee returns to invitation', true);
  await p.click('text=Aceptar invitación');
  await p.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  check('invitee joins organization', await p.getByText('Ibérica Hotel Advisors').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
  await p.screenshot({ path: `${OUT}/05-mobile-dashboard.png` });
  await p.goto(`${APP}/es/app/settings/team`);
  const notice = await p.getByText('Solo los administradores').waitFor({ timeout: 10000 }).then(() => true, () => false);
  check('member sees admin-only notice, no invite form', notice && !(await p.locator('input[name=email]').count()));
  await p.screenshot({ path: `${OUT}/06-mobile-team.png`, fullPage: true });
  check('team shows both members', await p.getByText('Ana Martín').isVisible() && await p.getByText('Bob Ruiz').isVisible());
  await p.goto(invite);
  await p.click('text=Aceptar invitación');
  await p.getByText('no es válida').waitFor({ timeout: 10000 }).then(() => check('invitation cannot be reused', true), () => check('invitation cannot be reused', false));

  // 5. Logout / wrong password / password reset
  await a.goto(`${APP}/es/app`);
  await a.click('text=Cerrar sesión');
  await a.waitForURL(/\/es\/login/);
  await a.goto(`${APP}/es/app`);
  check('after sign-out app is protected', a.url().includes('/es/login'));
  await a.fill('input[name=email]', ana); await a.fill('input[name=password]', 'Wrong-password-1'); await a.click('button[type=submit]');
  await a.getByText('no son correctos').waitFor({ timeout: 10000 }).then(() => check('wrong password rejected', true), () => check('wrong password rejected', false));
  await a.goto(`${APP}/es/reset-password`);
  await a.fill('input[name=email]', ana); await a.click('button[type=submit]');
  await a.getByText('Si existe una cuenta').waitFor({ timeout: 10000 });
  await a.goto(await mailLink(ana));
  await a.waitForURL(/\/es\/update-password/, { timeout: 15000 });
  await a.fill('input[name=password]', 'New-Secure-Pass-77'); await a.click('button[type=submit]');
  await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  check('password reset flow completes', true);
  await a.click('text=Cerrar sesión'); await a.waitForURL(/login/);
  await a.fill('input[name=email]', ana); await a.fill('input[name=password]', 'New-Secure-Pass-77'); await a.click('button[type=submit]');
  await a.waitForURL(`${APP}/es/app`, { timeout: 15000 });
  check('login with new password works', true);

  // 6. Open redirect guard
  await a.goto(`${APP}/api/auth/callback?next=//evil.example`);
  check('callback refuses external redirect', a.url().startsWith(APP));
  check('no client-side errors', errs.length === 0, errs.join(' | '));

  await b.close();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('E2E ERROR', e.message); process.exit(2); });
