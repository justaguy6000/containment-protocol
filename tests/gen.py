# Build a test page: index.html + a base href pointing at the repo + an early error hook + the test script.
# usage: python3 tests/gen.py <test.js> <out.html>
import sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'index.html')).read()
src = src.replace('<head>', '<head><base href="file://%s/"><script>window.onerror=(m,s,l,c,e)=>console.log("ERR early "+m+" "+s+" "+l+":"+c);</script>' % ROOT, 1)
inj = open(os.path.join(ROOT, 'tests', 'shim.js')).read() + open(sys.argv[1]).read()
src = src.replace('</body>', inj + '\n</body>')
open(sys.argv[2], 'w').write(src)
