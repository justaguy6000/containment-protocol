#!/bin/bash
# Render screenshots of named views (see tests/shots/views.js) into out/shots/<view>.png
# usage: tests/run-shots.sh view1 view2 ...   (RD = render distance in chunks, default 4)
cd "$(dirname "$0")/.."; mkdir -p out/shots
python3 - <<'PY'
import os
ROOT=os.getcwd(); src=open('index.html').read()
src=src.replace('<head>','<head><base href="file://%s/"><script>window.onerror=(m,s,l,c,e)=>console.log("ERR early "+m+" "+s+" "+l+":"+c);</script>'%ROOT,1)
src=src.replace('</body>',open('tests/shim.js').read()+open('tests/shots/views.js').read()+'\n</body>')
open('out/shots.html','w').write(src)
PY
CHROME=${CHROME:-google-chrome}; NICE=${NICE:-nice}
for v in "$@"; do
  timeout ${TIMEOUT:-900} $NICE $CHROME --headless=new --no-sandbox --user-data-dir=$PWD/out/prof_shot_$v --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files --enable-logging=stderr --v=0 --window-size=1280,720 --virtual-time-budget=${VT:-40000} --screenshot=$PWD/out/shots/$v.png "file://$PWD/out/shots.html?rd=${RD:-4}${QS}#$v" 2>&1 | grep -oE '"(OK view|ERR).*' | sed 's/", source.*//'
  [ -f out/shots/$v.png ] && echo "saved out/shots/$v.png" || echo "!! no screenshot for $v"
done
