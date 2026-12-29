#!/bin/bash
# Run logic tests in a visible Chrome window on the real GPU, with drawing left on, so you can watch them.
# usage: tests/run-visible.sh name...   (prints the test's T/ERR/DONE lines; closes the window when the test is done)
cd "$(dirname "$0")/.."; mkdir -p out
for n in "$@"; do
  python3 tests/gen.py tests/logic/$n.js out/vis_$n.html
  sed -i 's/renderer\.render=()=>{};//g' out/vis_$n.html   # keep drawing on
  echo "=== $n (visible)"; : > out/vis_$n.log
  nice -n 10 google-chrome --user-data-dir=$PWD/out/prof_vis_$n --no-first-run --allow-file-access-from-files --enable-logging=stderr --v=0 --window-size=1280,760 --new-window "file://$PWD/out/vis_$n.html" 2>&1 >/dev/null | grep --line-buffered -oE '"(T |ERR|DONE).*' | sed -u 's/", source.*//' >> out/vis_$n.log &
  for i in $(seq 1 ${TIMEOUT:-600}); do sleep 1; grep -q DONE out/vis_$n.log && break; done
  sleep 3; pkill -f "out/prof_vis_$n"; wait 2>/dev/null
  cat out/vis_$n.log
done
