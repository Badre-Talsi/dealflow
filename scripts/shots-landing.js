// Usage: node scripts/shots-landing.js <dir>  (app running on :3100)
const { chromium } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, vp, reduced] of [['desk', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, false], ['reduced', { width: 1440, height: 900 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto('http://localhost:3100/es'); await p.waitForTimeout(2500);
    await p.mouse.move(vp.width * 0.8, vp.height * 0.3); await p.waitForTimeout(800);
    await p.screenshot({ path: `${OUT}/${name}-hero.png` });
    if (name !== 'reduced') {
      for (const id of ['product', 'process']) { await p.locator('#' + id).scrollIntoViewIfNeeded(); await p.evaluate(id => window.scrollBy(0, id === 'process' ? 250 : 0), id); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${name}-${id}.png` }); }
      await p.evaluate(() => window.scrollTo(0, 980)); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${name}-tilt.png` });
    }
    // Frame-rate sample
    const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
    console.log(name, 'fps', fps);
    await ctx.close();
  }
  console.log('errors', errs);
  await b.close();
})();
