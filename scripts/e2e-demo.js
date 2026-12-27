// Usage: node scripts/e2e-demo.js  (app on :3100 with local Supabase). Fictional data only.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const q = (sql) => execSync(`docker exec supabase_db_dealflow psql -U postgres -tAc "${sql}"`).toString().trim();
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const email = `lead.${Date.now()}@example.test`; let ok = 0, total = 0;
  const check = (n, c) => { total++; if (c) ok++; console.log(c ? 'PASS' : 'FAIL', n); };
  const submit = async () => {
    await p.goto('http://localhost:3100/es?r=' + Math.random() + '#demo');
    await p.fill('#demo input[name=name]', 'Lucía Prueba'); await p.fill('#demo input[name=email]', email);
    await p.fill('#demo input[name=company]', 'Boutique Ficticia SL'); await p.selectOption('#demo select[name=role]', 'Broker hotelero'); await p.click('#demo button');
  };
  await submit();
  check('visitor sees confirmation', await p.getByText('Gracias. Te responderemos').waitFor({ timeout: 10000 }).then(() => true, () => false));
  check('lead stored in database', q(`select count(*) from demo_requests where email='${email}'`) === '1');
  check('company and role stored', q(`select company||'|'||role||'|'||lang from demo_requests where email='${email}'`) === 'Boutique Ficticia SL|Broker hotelero|es');
  await submit();
  check('repeat submission still confirmed', await p.getByText('Gracias. Te responderemos').waitFor({ timeout: 10000 }).then(() => true, () => false));
  check('repeat submission not duplicated', q(`select count(*) from demo_requests where email='${email}'`) === '1');
  const bot = await p.request.post('http://localhost:3100/api/demo', { data: { name: 'Bot', email: 'bot@example.test', company: 'X', website: 'spam' } });
  check('honeypot accepted silently', bot.ok() && q(`select count(*) from demo_requests where email='bot@example.test'`) === '0');
  const bad = await p.request.post('http://localhost:3100/api/demo', { data: { name: 'X', email: 'nope', company: 'Y' } });
  check('invalid email rejected (422)', bad.status() === 422);
  const anon = await p.request.get('http://127.0.0.1:54321/rest/v1/demo_requests?select=*', { headers: { apikey: process.env.PUB_KEY } });
  check('leads not readable through public API', anon.status() >= 400 || (await anon.json()).length === 0);
  console.log(`${ok}/${total} passed`); await b.close(); process.exit(ok === total ? 0 : 1);
})();
