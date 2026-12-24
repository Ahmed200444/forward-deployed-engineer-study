// Every error shows how to fix it: lessons that fail on purpose show corrected code, and any run that raises an error
// explains it. usage: node errors.js [base url] [aie]   (aie = the AI Engineer Study page, which has no JavaScript runner)
const { chromium } = require('playwright');
const B=process.argv[2]||'https://localhost:8820/', AIE=process.argv[3]==='aie';
let bad=0; const ok=(n,c,x)=>{ if(!c) bad++; console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+String(x).slice(0,400))); };
const LESSONS={ 'l5':['l5#3',/Skipped: bad line/], 'l6':['l6#0',/if not numbers/], 'ph1-l2':['ph1-l2#1',/replace\(p, x=5\)/] };
if(!AIE) LESSONS['ph3-l2']=['ph3-l2#s1',/3 weights for 3 columns/];
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({ignoreHTTPSErrors:true}); const p=await c.newPage();
  if(process.env.PY_BASE) await c.addInitScript(b=>{ window.__PY_BASE__=b; }, process.env.PY_BASE);
  const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('dialog',d=>d.accept());
  const go=async r=>{ await p.goto(B+'#/'+r); await p.waitForTimeout(400); };
  for(const [l,[key,re]] of Object.entries(LESSONS)){
    await go('lesson/'+l);
    const boxes=p.locator('[data-lesson-fix]'); const n=await boxes.count();
    const t=n?await boxes.first().innerText():''; ok(l+' shows one corrected version', n===1&&re.test(t)&&await boxes.first().getAttribute('data-lesson-fix')===key, n+t);
    const notesBefore=await boxes.first().evaluate(e=>{ let x=e.previousElementSibling, s=''; for(let i=0;i<6&&x;i++){ s+=x.innerText||''; if(x.tagName==='PRE') s+=x.textContent; x=x.previousElementSibling; } return s; });
    ok(l+' box follows its own code', /parse_score|average|FrozenInstance|p\.x = 5|w_short/.test(notesBefore), notesBefore);
    const other=await p.evaluate(()=>[...document.querySelectorAll('.snip-bar')].length); ok(l+' editors still there', other>0, other);
  }
  for(const l of ['l1','l7']){ await go('lesson/'+l); ok(l+' (no deliberate error) has no box', await p.locator('[data-lesson-fix]').count()===0); }
  // Run the failing lesson code through its own button.
  await go('lesson/l5');
  if(AIE) await p.locator('[data-act="snip-open"]').nth(3).click();
  const panel=p.locator('.snip-panel').filter({has:p.locator('textarea')}); let found=false;
  for(let i=0;i<await panel.count();i++){ const v=await panel.nth(i).locator('textarea').inputValue(); if(!/no comma here/.test(v)) continue; found=true;
    await panel.nth(i).locator('[data-act="snip-run"]').click(); await panel.nth(i).locator('.snip-result .out').first().waitFor({timeout:180000});
    const t=await panel.nth(i).locator('.snip-result').innerText(); ok('l5 run explains the error', /How to fix it: ValueError/.test(t)&&/bad line/.test(t)&&/✓ After/.test(t), t); break; }
  ok('l5 failing editor found', found);
  // Playground, Python then SQL.
  await go('playground');
  const run=async code=>{ await p.locator('#code').fill(code); await p.evaluate(()=>document.querySelector('#result').innerHTML=''); await p.locator('[data-act="run"]').click(); await p.locator('#result .out').first().waitFor({timeout:180000}); return p.locator('#result').innerText(); };
  const PY=[['print("hi"','SyntaxError',/bracket/,/line 1/],['if 1 > 0\n    print(1)','SyntaxError',/colon/,/line 1/],['x = 5\nprint(y)','NameError',/spelling/,/line 2: print\(y\)/],
    ['def f(a):\n    return a[5]\nf([1])','IndexError',/length/,/line 2: return a\[5\]/],['d = {}\nd["a"]','KeyError',/get/,/line 2/],['int("ten")','ValueError',/not a number/,/line 1/],
    ['1/0','ZeroDivisionError',/divi/,/line 1/],['"a" + 1','TypeError',/f-string/,/line 1/],['x = None\nx.go()','AttributeError',/None/,/line 2/],['for i in [1]:\nprint(i)','IndentationError',/4 spaces/,/line 2/]];
  for(const [code,type,re,at] of PY){ const t=await run(code); ok('Python '+type+': '+code.split('\n').pop(), t.includes('How to fix it: '+type)&&re.test(t)&&at.test(t.split('How to fix it')[1]||''), t); }
  let t=await run('print("fine")'); ok('a run without errors shows no advice', !/How to fix/.test(t)&&/fine/.test(t), t);
  t=await run('class MyError(Exception): pass\nraise MyError("x")'); ok('an unknown error gets no made-up advice', !/How to fix/.test(t)&&/MyError/.test(t), t);
  await p.locator('[data-lang="sql"]').click(); await p.waitForTimeout(200);
  for(const [q,re] of [['SELECT boro FROM requests;',/column/],['SELECT * FROM nope;',/table/],['SELEC 1;',/comma|order/]]){ t=await run(q); ok('SQL '+q, /How to fix it: SQL error/.test(t)&&re.test(t), t); }
  t=await run('SELECT COUNT(*) FROM requests;'); ok('good SQL shows no advice', !/How to fix/.test(t), t);
  await p.locator('[data-lang="python"]').click(); await p.waitForTimeout(200);
  // Layout, both themes.
  for(const scheme of ['light','dark']){ await p.emulateMedia({colorScheme:scheme}); for(const w of [320,375,390,430,768,1024,1440]){ await p.setViewportSize({width:w,height:900});
    for(const r of ['lesson/ph1-l2','playground']){ await go(r); if(r==='playground') await run('x = {"a": 1}\nprint(x["a_very_long_missing_key_name_that_does_not_exist_anywhere"])');
      const m=await p.evaluate(()=>{ const e=document.querySelector('.err-fix'),r=e&&e.getBoundingClientRect(); const ids=[...document.querySelectorAll('[id]')].map(x=>x.id); return {over:document.documentElement.scrollWidth-innerWidth, box:!!r&&r.left>=0&&r.right<=innerWidth+1, dup:ids.length-new Set(ids).size}; });
      if(m.over>0||!m.box||m.dup) ok(r+' '+w+' '+scheme,false,JSON.stringify(m)); } }
    if(process.env.SHOT){ await p.setViewportSize({width:390,height:900}); await p.locator('.err-fix').first().screenshot({path:process.env.SHOT+scheme+'.png'}); } }
  ok('layout: 2 screens x 7 widths x 2 themes checked', true); ok('no page errors', !errs.length, errs.join('|'));
  await b.close(); console.log(bad?bad+' FAILED':'ALL PASSED'); process.exit(bad?1:0);
})();
