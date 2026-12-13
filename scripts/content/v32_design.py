"""v32: visual redesign layer. Builds on v31.2 (sha256 852b2349...efb8).

Adds embedded Inter and JetBrains Mono (both SIL OFL 1.1), a design stylesheet that only overrides colours, type,
surfaces and motion, a short cosmetic motion script, a "Built by" line in the home hero and an About section at
the end of the home page. Routes, ids, the progress key and the backup format are unchanged.

Usage: python scripts/content/v32_design.py BASE_INDEX OUT_INDEX DESIGN_CSS MOTION_JS INTER_WOFF2 MONO_WOFF2
"""
import base64, sys

base, out, css_p, js_p, inter_p, mono_p = sys.argv[1:7]
s = open(base, encoding="utf-8").read()

def once(old, new):
    global s
    n = s.count(old)
    assert n == 1, f"expected 1 match, found {n}: {old[:80]!r}"
    s = s.replace(old, new)

b64 = lambda p: base64.b64encode(open(p, "rb").read()).decode()
css = open(css_p, encoding="utf-8").read().replace("__INTER__", b64(inter_p)).replace("__MONO__", b64(mono_p))
js = open(js_p, encoding="utf-8").read()
assert "</style" not in css and "</script" not in js

# 1. Design stylesheet right after the main stylesheet, so its rules win on equal specificity.
head_end = s.index("</head>")
last_style = s.rindex("</style>", 0, head_end) + len("</style>")
s = s[:last_style] + '\n<style id="v32-design">\n' + css + "\n</style>" + s[last_style:]

# 2. Home hero: who built it, with the source.
once("""'<dl class="hero-stats">""",
     """'<p class="hero-by">Built by Ahmed · <a href="https://github.com/Ahmed200444/forward-deployed-engineer-study" target="_blank" rel="noopener">Source on GitHub<span aria-hidden="true"> ↗</span></a></p>' +
      '<dl class="hero-stats">""")

# 3. Home: About this project, at the end of the page (wording from the repository README).
about = ("""    html += '<section class="about" aria-labelledby="about-title"><div><h2 id="about-title">About this project</h2>' +
      '<p>I\\'m Ahmed, and I\\'m working towards applied AI engineering and forward deployed engineering roles. I built this site to learn the job properly, and as a working example of the kind of tool an FDE builds: something a real user relies on every day, tested and shipped. I used Claude as a pair programmer.</p>' +
      '<div class="about-links"><a class="btn primary" href="https://github.com/Ahmed200444/forward-deployed-engineer-study" target="_blank" rel="noopener">Source code on GitHub</a><a class="btn" href="https://github.com/Ahmed200444" target="_blank" rel="noopener">GitHub profile</a></div></div>' +
      '<ul class="about-list"><li><b>One self-contained page</b>Plain JavaScript and hash routing, with no framework and no build step to keep alive.</li>' +
      '<li><b>Real Python in the browser</b>CPython compiled to WebAssembly (Pyodide), including NumPy, pandas and scikit-learn.</li>' +
      '<li><b>Sandboxed JavaScript</b>Exercises run in a Web Worker with a 5-second limit, so an endless loop can\\'t freeze the page.</li>' +
      '<li><b>Private by default</b>Progress stays in this browser, with backup and restore to a file.</li></ul></section>';
""")
once("""JavaScript exercises run directly in the browser.</p></div>';
    view.innerHTML = html;""",
     """JavaScript exercises run directly in the browser.</p></div>';
""" + about + """    view.innerHTML = html;""")

# 4. Motion script after the app script, so the app's own hashchange handler renders first.
body_end = s.rindex("</body>")
s = s[:body_end] + '<script id="v32-motion">\n' + js + "</script>\n" + s[body_end:]

open(out, "w", encoding="utf-8").write(s)
print("wrote", out, len(s.encode()))
