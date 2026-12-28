#!/bin/bash
# Regenerate js/lod.js (the far-skyline capture) from the real unit generators. Run after changing any city generator.
cd "$(dirname "$0")/../.."; mkdir -p out
python3 tests/gen.py tests/tools/lodgen.js out/lodgen.html
timeout 900 ${NICE-nice} ${CHROME:-google-chrome} --headless=new --no-sandbox --user-data-dir=$PWD/out/prof_lod --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files --enable-logging=stderr --v=0 --window-size=640,360 --virtual-time-budget=120000 --dump-dom "file://$PWD/out/lodgen.html" > out/lodgen.dom 2>/dev/null
python3 - <<'PY'
import json,re,html
s=open('out/lodgen.dom').read(); m=re.search(r'<pre id="lodout">LOD (.*?)\nDONE</pre>',s,re.S)
if not m: raise SystemExit('lodgen produced no output')
d=json.loads(html.unescape(m.group(1)))
for k,v in d.items(): print(k,'boxes',len(v['boxes']),'flat',len(v['flat']))
open('js/lod.js','w').write("'use strict';\n// Low-detail layouts of the four districts, captured from the real unit generators (tests/tools/make-lod.sh).\n// Drawn past the render distance (Video Settings → Distant Horizons). Regenerate if the generators change.\nconst LOD_DATA = "+json.dumps(d,separators=(',',':'))+";\n")
PY
