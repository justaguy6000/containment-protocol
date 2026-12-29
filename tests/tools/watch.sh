#!/bin/bash
# Open a screenshot view live in a visible window on the real GPU (?watch=1 keeps it playing), with a diagnostics log.
# usage: tests/tools/watch.sh <view> [logfile]
cd "$(dirname "$0")/../.."; V=$1; LOG=${2:-out/watch.log}
python3 - "$V" <<'PY'
import os, sys
ROOT=os.getcwd(); src=open('index.html').read()
src=src.replace('<head>','<head><base href="file://%s/">'%ROOT,1)
src=src.replace('<script src="https://','<script crossorigin="anonymous" src="https://')  # real error messages from CDN scripts
src=src.replace('ajax/libs/three.js/r128/three.min.js','ajax/libs/three.js/r128/three.js') if os.environ.get('FULL3') else src
diag=open('tests/tools/diag.html').read() if os.path.exists('tests/tools/diag.html') else ''
src=src.replace('</body>',open('tests/shim.js').read()+open('tests/shots/views.js').read()+diag+'\n</body>')
open('out/shots_watch.html','w').write(src)
PY
pkill -f "out/prof_watch"; rm -rf out/prof_watch; : > $LOG
(nice -n 10 google-chrome --user-data-dir=$PWD/out/prof_watch --no-first-run --allow-file-access-from-files --enable-logging=stderr --v=0 --new-window --window-size=1280,760 "file://$PWD/out/shots_watch.html?rd=4&watch=1&${Q:-x=1}#$V" 2>&1 | grep --line-buffered -oE '"DIAG.*' | sed -u 's/", source.*//' >> $LOG &)
