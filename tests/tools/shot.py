# shot.py page out.png [seconds]: open the page headless, wait for it to POST its canvas, save, close the browser we started
import sys,os,subprocess,http.server,threading,os,re,signal
import tempfile; S=os.environ.get('SHOT_TMP') or tempfile.mkdtemp(); page,out=sys.argv[1],sys.argv[2]; lim=float(sys.argv[3]) if len(sys.argv)>3 else 60; ev=threading.Event()
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(s):
        d=s.rfile.read(int(s.headers['Content-Length'])); import base64; open(out,'wb').write(base64.b64decode(d.split(b',',1)[1])); s.send_response(200); s.send_header('Access-Control-Allow-Origin','*'); s.end_headers(); ev.set()
    def log_message(s,*a): pass
srv=http.server.HTTPServer(('127.0.0.1',8931),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
log=open(S+'/log','w'); p=subprocess.Popen(['nice','-n','15','google-chrome','--headless=new','--no-sandbox','--user-data-dir='+S+'/prof','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--enable-logging=stderr','--remote-debugging-port=0','--window-size=1600,1200','file://'+page],stderr=log,stdout=log,start_new_session=True)
signal.signal(signal.SIGTERM,lambda *a:(os.killpg(p.pid,signal.SIGTERM),sys.exit(1)))
ok=ev.wait(lim); os.killpg(p.pid,signal.SIGTERM); p.wait(10)
for l in re.findall(r'"(?:HV|ERR|T )[^\n]*',open(S+'/log').read()): print(re.sub(r'", source.*','',l)[:600])
print('OK' if ok else 'TIMED OUT')
