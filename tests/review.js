// Repeat runs, leaving a page while its code runs, exported libraries, notes with $, and the theme button in a second tab.
// usage: node review.js [base url] [aie]
const { chromium } = require('playwright'), { execFileSync } = require('child_process');
const B=process.argv[2]||'https://localhost:8820/', AIE=process.argv[3]==='aie';
let bad=0; const ok=(n,c,x)=>{ if(!c) bad++; console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+String(x).slice(0,500))); };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({ignoreHTTPSErrors:true,acceptDownloads:true}); const p=await c.newPage(); p.setDefaultTimeout(120000);
  if(process.env.PY_BASE) await c.addInitScript(b=>{ window.__PY_BASE__=b; }, process.env.PY_BASE);
  const errs=[]; c.on('page',q=>q.on('pageerror',e=>errs.push(String(e)))); p.on('pageerror',e=>errs.push(String(e))); p.on('dialog',d=>d.accept());
  const go=async r=>{ await p.evaluate(r=>{ location.hash='#/'+r; }, r); await p.waitForTimeout(250); };
  const model=id=>p.evaluate(id=>[...document.querySelectorAll('.ex-src')].find(x=>x.dataset.id===id).querySelector('.solution, [data-part="solution"], [data-kind="solution"], .ex-solution').textContent.replace(/^\n/,''), id);
  const idle=()=>p.waitForFunction(()=>!document.querySelector('#view [data-act="run"]').disabled);
  await p.goto(B);
  // 1. Open another exercise while the first is still running (Python is still loading).
  await go('ex/e1'); const s1=await model('e1'); ok('found a model solution', /make_greeting/.test(s1), s1);
  await p.fill('#code', s1); await p.click('#view [data-act="run"]'); await go('ex/e2');
  if(AIE){ await p.click('#view [data-act="run"]'); await p.waitForTimeout(150); const t=await p.innerText('#run-status'); ok('a second run is told to wait', !/internet connection/.test(t), t); }
  // The run ends on this page; the sidebar then ticks exercise 1.
  await p.waitForFunction(()=>window.__done||[...document.querySelectorAll('a[href="#/ex/e1"]')].some(a=>/✓|done|passed/i.test(a.className+a.textContent+(a.parentElement||a).className)), null, {timeout:60000}).catch(()=>{});
  await p.waitForTimeout(1500);
  const v=await p.textContent('#view'); ok('exercise 2 keeps its own page', !/make_greeting/.test(v)&&!/Your code passed/.test(v), v.slice(0,300));
  await go('ex/e1'); ok('exercise 1 was still marked as passed', /Your code passed/.test(await p.textContent('#view [data-solution-lines]')), '');
  // 2. Run the same code three times.
  await go('ex/ph9-e12'); await p.fill('#code', await model('ph9-e12'));
  for(let i=1;i<4;i++){ await idle(); await p.click('#view [data-act="run"]'); await idle(); const t=await p.innerText('#result'); ok('ph9-e12 run '+i, /All 4 (tests|checks) pass/.test(t), t); }
  for(const [l,re] of [['ph9-l11',null],['ph4-l12',/\[1, 2\][\s\S]*\[3\][\s\S]*\[2, 4\]/]]){ await go('lesson/'+l); const o=p.locator('[data-act="snip-open"]').first(); if(await o.count()&&!await p.locator('[data-act="snip-run"]').count()) await o.click();
    for(let i=1;i<4;i++){ await p.locator('[data-act="snip-run"]').first().click(); await p.waitForFunction(()=>!document.querySelector('[data-act="snip-run"]').disabled); const t=await p.locator('.snip-result').first().innerText(); ok(l+' run '+i, !/Error/.test(t)&&(!re||re.test(t)), t); } }
  // 3. The ZIP lists every library its files import, and a note keeps its $ signs.
  const zip=async(act='gh-zip')=>{ await p.evaluate(()=>{ for(const d of document.querySelectorAll('#view details')) d.open=true; }); const [d]=await Promise.all([p.waitForEvent('download'), p.locator('#view [data-act="'+act+'"]').first().evaluate(e=>e.click())]); return JSON.parse(execFileSync('python3',['-I','-c','import zipfile,sys,json;z=zipfile.ZipFile(sys.argv[1]);print(json.dumps({n.split("/")[-1]:z.read(n).decode("utf-8","replace") for n in z.namelist()}))',await d.path()],{maxBuffer:1e8})); };
  for(const [r,lib] of [['ph7/project','pydantic'],['ex/ph5-e10','pyyaml'],['ex/e1',null]]){ if(!AIE&&r.startsWith('ex/')) continue; await go(r); const q=(await zip())['requirements.txt']; ok(r+' requirements', lib?q.split('\n').includes(lib):q==='pytest\n', q); }
  await go('local/ai-backend'); await p.fill('#notes','costs $& and $$5'); await p.waitForTimeout(900);
  const z=await zip(); ok('a note keeps its $ signs', z['README.md'].includes('costs $& and $$5'), z['README.md'].slice(-200));
  // 4. A second tab follows the theme, button included.
  const q=await c.newPage(); await q.goto(B); await p.bringToFront(); const label=t=>t.locator('[data-theme-toggle]').first().getAttribute('aria-label');
  const before=await label(q); await p.locator('[data-theme-toggle]:visible').first().click(); await q.waitForTimeout(800); const after=await label(q); ok('theme button in the other tab', before!==after&&after===await label(p), before+' -> '+after);
  ok('no page errors', !errs.length, errs.join(' | ')); console.log(bad?bad+' FAILED':'ALL PASSED'); await b.close(); process.exit(bad?1:0);
})().catch(e=>{ console.log('CRASH',e.message.slice(0,500)); process.exit(1); });
