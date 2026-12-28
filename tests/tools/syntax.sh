#!/bin/bash
# Fast syntax check of every game script in headless Chrome (no game start). Prints SYNTAX lines on errors.
cd "$(dirname "$0")/../.."; mkdir -p out
{ echo '<script>window.onerror=(m,s,l,c)=>console.log("SYNTAX "+m+" "+s.split("/").pop()+":"+l+":"+c);</script>'
  for f in js/*.js; do echo "<script>try{ new Function(atob('$(base64 -w0 $f)')); }catch(e){ console.log('SYNTAX $f '+e.message); }</script>"; done
  echo '<script>console.log("SYNTAX-DONE")</script>'; } > out/syntax.html
google-chrome --headless=new --no-sandbox --user-data-dir=$PWD/out/prof_syntax --enable-logging=stderr --v=0 --dump-dom "file://$PWD/out/syntax.html" 2>&1 >/dev/null | grep -oE '"SYNTAX[^"]*' | sed 's/^"//'
python3 tests/tools/dupnames.py || echo "SYNTAX duplicate top-level names (see above)"
