#!/usr/bin/env python3
"""Render a page that draws to a canvas and save what it POSTs to /save.
usage: python3 tools/billboards/bake.py [page.html] [out.png]    (default: the billboard ads -> assets/billboards/ads.jpg)
The page is served from the repo root on localhost only; three.js is cached in out/lib. One headless Chrome, low priority."""
import http.server, os, subprocess, sys, threading, urllib.request, io, shutil, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
page = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'tools/billboards/ads.html')
out = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.join(ROOT, 'assets/billboards/ads.jpg')
CDN = {'three.min.js': 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
       'GLTFLoader.js': 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js'}
os.makedirs('out/lib', exist_ok=True)
for f, u in CDN.items():
    if not os.path.exists('out/lib/' + f):
        data = urllib.request.urlopen(u, timeout=30).read(); open('out/lib/' + f, 'wb').write(data)
done = threading.Event(); result = {}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == '/page.html':
            b = open(page, 'rb').read(); self.send_response(200); self.send_header('content-type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
    def do_POST(self):
        b = self.rfile.read(int(self.headers['content-length'])); self.send_response(204); self.end_headers()
        if self.path == '/log': print('page:', b.decode()[:400], flush=True)
        else: result['png'] = b; done.set()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
prof = tempfile.mkdtemp(prefix='bake_')
p = subprocess.Popen(['nice', '-n', '15', os.environ.get('CHROME', 'google-chrome'), '--headless=new', '--no-sandbox', '--user-data-dir=' + prof, '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                      '--window-size=800,600', 'http://127.0.0.1:%d/page.html' % srv.server_port], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ok = done.wait(float(os.environ.get('TIMEOUT', 100))); p.terminate(); p.wait(); shutil.rmtree(prof, ignore_errors=True)
if not ok: sys.exit('timed out: the page never saved a picture')
from PIL import Image
im = Image.open(io.BytesIO(result['png'])).convert('RGB'); os.makedirs(os.path.dirname(out), exist_ok=True)
im.save(out, quality=88) if out.endswith('.jpg') else im.save(out); print('saved', out, im.size, os.path.getsize(out) // 1024, 'KB')
