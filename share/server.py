#!/usr/bin/env python3
"""Serves one built site on 127.0.0.1 only, behind a username and password.

The site itself is read-only. If the view has "input": true, signed-in relatives can also send a note with photos.
Notes are saved in FOLDER/inbox/, are never served back, and change nothing until someone reviews them (tools/site-input.py).

    python3 share/server.py FOLDER     FOLDER holds site/ and private.json, for example share/example
"""
import hmac,html,json,mimetypes,os,re,secrets,sys,time
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs,unquote,urlsplit
HERE=Path(sys.argv[1] if len(sys.argv)>1 else sys.exit(__doc__)).resolve();SITE=HERE/'site';CFG=json.load(open(HERE/'private.json'))
FILES={'/'+str(p.relative_to(SITE)):p for p in SITE.rglob('*') if p.is_file()};FILES['/']=SITE/'index.html'
SESS={};FAIL=[];LIFE=7*86400
COOKIE=f"fam{CFG['port']}"  # browsers share cookies between ports, so two sites on one address need different names
INBOX=HERE/'inbox';INPUT='"input":true' in (SITE/'data.js').read_text('utf8');SIZE=20<<20;MAXPHOTOS=10;MAXNOTES=300
SURE=('sure','told','probably','guess')
def kind(b):
    # by content, not by the name or type the browser claims
    if b[:3]==b'\xff\xd8\xff':return 'jpg'
    if b[:8]==b'\x89PNG\r\n\x1a\n':return 'png'
    if b[:4]==b'RIFF' and b[8:12]==b'WEBP':return 'webp'
    if b[4:8]==b'ftyp' and b[8:12] in(b'heic',b'heix',b'heif',b'mif1',b'msf1',b'hevc'):return 'heic'
    if b[:5]==b'%PDF-':return 'pdf'
mimetypes.add_type('font/woff2','.woff2')
PAGE='''<!DOCTYPE html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>כניסה</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f1e7;color:#2e2a24;font:18px/1.6 Arial,sans-serif}form{width:min(320px,86vw);display:grid;gap:12px}h1{font:700 26px "Times New Roman",serif;margin:0}input,button{font:inherit;padding:10px 12px;border:1px solid #cbbfa9;border-radius:8px;background:#fff;direction:ltr}button{background:#2e2a24;color:#f6f1e7;direction:rtl}p{margin:0;color:#8d2f2f}</style>
<form method="post" action="/login"><h1>ארכיון משפחתי</h1>%s<label for="u">שם משתמש</label><input id="u" name="u" autocomplete="username" autocapitalize="none" required><label for="p">סיסמה</label><input id="p" name="p" type="password" autocomplete="current-password" required><button>כניסה</button></form></html>'''
class H(BaseHTTPRequestHandler):
    server_version='family';sys_version='';timeout=30
    def log_message(self,*a):pass
    def out(self,code,body=b'',ctype='text/html; charset=utf-8',extra=()):
        self.send_response(code)
        for k,v in[('Content-Type',ctype),('Content-Length',str(len(body))),('X-Robots-Tag','noindex, nofollow, noarchive'),('X-Content-Type-Options','nosniff'),('X-Frame-Options','DENY'),('Referrer-Policy','no-referrer'),('Cache-Control','private, no-store' if 'html' in ctype else 'private, max-age=3600'),
          ('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'self'"),*extra]:self.send_header(k,v)
        self.end_headers()
        if self.command!='HEAD':self.wfile.write(body)
    def ok(self):
        for c in self.headers.get('Cookie','').split(';'):
            k,_,v=c.strip().partition('=')
            if k==COOKIE and SESS.get(v,0)>time.time():return True
        return False
    def login(self,msg='',code=401):self.out(code,(PAGE%(f'<p>{html.escape(msg)}</p>' if msg else '')).encode())
    def do_GET(self):
        if not self.ok():return self.login()
        p=FILES.get(unquote(urlsplit(self.path).path))
        if not p:return self.out(404,'לא נמצא'.encode())
        t=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
        self.out(200,p.read_bytes(),t+('; charset=utf-8' if t.startswith('text') or 'javascript' in t else ''))
    do_HEAD=do_GET
    def say(self,code,**k):self.out(code,json.dumps(k,ensure_ascii=False).encode(),'application/json; charset=utf-8')
    def note(self,path,n):
        # another website cannot add this header, so it cannot post in a relative's name
        if self.headers.get('X-Note')!='1':return self.say(400,error='bad request')
        if not self.ok():return self.say(401,error='login')
        if path=='/note':
            if not 0<n<40000:return self.say(413,error='too long')
            try:q=json.loads(self.rfile.read(n));f={k:str(q.get(k) or '').strip()[:m] for k,m in(('name',80),('date',10),('details',8000),('source',500),('sure',10),('about',120),('person',80))}
            except(ValueError,AttributeError):return self.say(400,error='bad request')
            if not f['name'] or not f['details'] or not re.fullmatch(r'\d{4}-\d\d-\d\d',f['date']) or f['sure'] not in('',*SURE) or not(f['sure'] or f['source']):return self.say(400,error='missing')
            INBOX.mkdir(mode=0o700,exist_ok=True)
            if sum(1 for _ in INBOX.iterdir())>=MAXNOTES:return self.say(507,error='full')
            i=time.strftime('%Y%m%d-%H%M%S-')+secrets.token_hex(4);d=INBOX/i;d.mkdir(mode=0o700)
            (d/'note.json').write_text(json.dumps({'id':i,'received':time.strftime('%Y-%m-%d %H:%M'),**f},ensure_ascii=False,indent=1),'utf8')
            return self.say(200,id=i)
        m=re.fullmatch(r'/note/(\d{8}-\d{6}-[0-9a-f]{8})/photo',path);d=INBOX/m[1] if m else None
        if not d or not(d/'note.json').is_file():return self.say(404,error='no such note')
        if not 0<n<=SIZE:return self.say(413,error='too big')
        have=len(list(d.glob('photo-*')))
        if have>=MAXPHOTOS:return self.say(413,error='too many')
        b=self.rfile.read(n);t=kind(b)
        if len(b)!=n or not t:return self.say(415,error='type')
        (d/f'photo-{have+1}-{secrets.token_hex(2)}.{t}').write_bytes(b);self.say(200,ok=True)
    def do_POST(self):
        try:n=int(self.headers.get('Content-Length','0'))
        except ValueError:n=-1
        path=urlsplit(self.path).path
        if INPUT and path.startswith('/note'):return self.note(path,n)
        if urlsplit(self.path).path!='/login' or not 0<n<2000:return self.out(400)
        q=parse_qs(self.rfile.read(n).decode('utf8','replace'));now=time.time();FAIL[:]=[t for t in FAIL if t>now-600]
        if len(FAIL)>=30:return self.login('יותר מדי ניסיונות. אפשר לנסות שוב בעוד עשר דקות.',429)
        u,p=q.get('u',[''])[0].strip().lower(),q.get('p',[''])[0].strip()
        if hmac.compare_digest(u.encode(),CFG['user'].encode())&hmac.compare_digest(p.encode(),CFG['password'].encode()):
            k=secrets.token_urlsafe(32);SESS[k]=now+LIFE
            return self.out(303,extra=[('Location','/'),('Set-Cookie',f'{COOKIE}={k}; Path=/; Max-Age={LIFE}; HttpOnly; Secure; SameSite=Lax')])
        FAIL.append(now);time.sleep(1);self.login('שם המשתמש או הסיסמה שגויים.')
ThreadingHTTPServer(('127.0.0.1',CFG['port']),H).serve_forever()
