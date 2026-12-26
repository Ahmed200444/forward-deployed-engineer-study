// Run against the local HTTPS fixture with no GitHub writes: node nav-layout.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const B = process.env.FDE_TEST_URL || 'https://localhost:8820/';
const groups = ['portfolio', 'phase', 'local'];
(async () => {
  const b = await chromium.launch();
  try {
    for (const colorScheme of ['light', 'dark']) {
      const context = await b.newContext({ ignoreHTTPSErrors: true, colorScheme });
      try {
        const p = await context.newPage();
        const errors = [];
        p.on('pageerror', e => errors.push(String(e)));
        for (const width of [320, 390, 768, 1024, 1440]) {
          await p.setViewportSize({ width, height: 800 });
          await p.goto(B + '#/home');
          const practice = p.getByRole('region', { name: 'Try it now' });
          await practice.waitFor();
          assert.ok(await p.locator('.sheet').isVisible(), 'pilot decision sheet is shown at every width');
          assert.ok(await p.locator('.sheet table').evaluate(t => t.scrollWidth <= t.closest('.sheet').clientWidth), colorScheme + ' ' + width + ' decision sheet results are cut off');
          const m = await practice.evaluate(section => {
            const buttons = [...section.querySelectorAll('a.btn')].map(el => {
              const r = el.getBoundingClientRect();
              return { x: r.left, right: r.right, height: r.height, bottom: r.bottom };
            });
            return { buttons, viewport: document.documentElement.clientWidth, noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth };
          });
          assert.equal(m.buttons.length, 3, 'all practice links are visible');
          assert.ok(m.noOverflow, colorScheme + ' ' + width + ' homepage overflow');
          assert.ok(m.buttons.every(x => x.x >= 0 && x.right <= m.viewport + 0.5 && x.height >= 43.99), 'practice tap targets fit and are at least 44px high');
          if (width > 700) assert.ok(m.buttons.every(x => Math.abs(x.bottom - m.buttons[0].bottom) < 1), 'desktop practice buttons align');
          await p.goto(B + '#/projects');
          await p.getByRole('heading', { level: 1, name: 'Projects' }).waitFor();
          for (const name of groups) {
            const id = 'pf-g-' + name;
            const link = p.locator('.pf-jump a[href="#' + id + '"]');
            await link.focus();
            await p.keyboard.press('Enter');
            await p.waitForFunction(expected => document.activeElement && document.activeElement.id === expected && location.hash === '#' + expected, id);
            assert.equal(await p.getByRole('heading', { level: 1, name: 'Projects' }).count(), 1, 'group link must stay on Projects');
            const scroll = await p.locator('#' + id).evaluate(el => ({ top: el.getBoundingClientRect().top, h: innerHeight }));
            assert.ok(scroll.top >= 0 && scroll.top < scroll.h, 'target is scrolled into view');
          }
          await p.goBack();
          await p.waitForFunction(() => document.activeElement.id === 'pf-g-phase' && location.hash === '#pf-g-phase');
          if (width <= 900) {
            await p.goto(B + '#/home');
            await p.locator('#mobile-details > summary').click();
            const active = p.locator('#mobile-details a[aria-current="page"]');
            assert.equal(await active.getAttribute('href'), '#/home');
            await active.focus();
            await p.keyboard.press('Enter');
            await p.waitForFunction(() => !document.querySelector('#mobile-details').open && document.activeElement.id === 'view');
          }
          console.log('PASS ' + colorScheme + ' ' + width + ' layout, project jumps and keyboard navigation');
        }
        const fresh = await context.newPage();
        await fresh.goto(B + '#pf-g-local');
        await fresh.waitForFunction(() => document.activeElement.id === 'pf-g-local');
        await fresh.getByRole('heading', { level: 1, name: 'Projects' }).waitFor();
        console.log('PASS ' + colorScheme + ' direct Project group deep link');
        assert.deepEqual(errors, [], 'uncaught page errors during navigation');
      } finally { await context.close(); }
    }
  } finally { await b.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
