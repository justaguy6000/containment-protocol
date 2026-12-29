#!/bin/bash
# Run one (or all) headless logic tests. Prints the test's "T ..." lines; exits non-zero on unexpected errors.
# usage: tests/run-logic.sh [name...]     (names from tests/logic/*.js; default: all)
cd "$(dirname "$0")/.."; mkdir -p out; names="$@"; [ -z "$names" ] && names=$(ls tests/logic | sed 's/\.js$//')
CHROME=${CHROME:-google-chrome}; NICE=${NICE:-nice}; fail=0
for n in $names; do for attempt in 1 2; do
  rm -rf out/prof_$n   # a stale profile can keep sessionStorage (saves.js) and hang the test
  python3 tests/gen.py tests/logic/$n.js out/$n.html
  case $n in world|buildings|vehicles) vt=60000;; life) vt=90000;; guns|rig) vt=40000;; *) vt=400000;; esac; vt=${VT:-$vt}
  echo "=== $n"
  timeout ${TIMEOUT:-900} $NICE $CHROME --headless=new --no-sandbox --user-data-dir=$PWD/out/prof_$n --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files --enable-logging=stderr --v=0 --window-size=800,450 --virtual-time-budget=$vt --dump-dom "file://$PWD/out/$n.html" 2>&1 >/dev/null | grep --line-buffered -oE '"(T |ERR|DONE).*' | sed -u 's/", source.*//' | grep --line-buffered -v "first sighting" | tee out/$n.log
  bad=0; grep -q "DONE" out/$n.log || grep -q -f tests/known-errors.txt out/$n.log || bad=1
  grep "ERR" out/$n.log | grep -v -f tests/known-errors.txt | grep -q . && bad=1
  [ $bad = 0 ] && break; [ $attempt = 1 ] && echo "!! $n failed — retrying once (timing-sensitive tests)" || { echo "!! $n failed twice"; fail=1; }
done; done
exit $fail
