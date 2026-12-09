from pathlib import Path
from html.parser import HTMLParser
import subprocess,tempfile,json,re
root=Path(__file__).resolve().parents[1]
class Scripts(HTMLParser):
 def __init__(self):super().__init__();self.active=False;self.scripts=[]
 def handle_starttag(self,t,a):
  if t=='script' and 'src' not in dict(a):self.active=True;self.scripts.append('')
 def handle_data(self,d):
  if self.active:self.scripts[-1]+=d
 def handle_endtag(self,t):
  if t=='script':self.active=False
for p in (root/'shared').glob('*.js'):subprocess.run(['node','--check',str(p)],check=True)
for p in (root/'modules').glob('*.html'):
 parser=Scripts();parser.feed(p.read_text(encoding='utf-8'))
 for s in parser.scripts:
  with tempfile.NamedTemporaryFile(suffix='.js',mode='w',encoding='utf-8') as f:f.write(s);f.flush();subprocess.run(['node','--check',f.name],check=True)
 assert not re.search(r'<script[^>]*src="https?://',p.read_text(encoding='utf-8'))
 assert len(parser.scripts)>0 or "<script src=" in p.read_text(encoding="utf-8")
bundle=(root/'shared/module-bundle.js').read_text(encoding='utf-8');data=json.loads(bundle.split('Object.freeze(',1)[1].rsplit(');',1)[0]);assert len(data)==14
for k,v in data.items():assert '<script src=' not in v
for p in [root/'index.html',*(root/'shared').glob('*.js'),*(root/'modules').glob('*.html')]:
 text=p.read_text(encoding='utf-8');assert not re.search(r'\bTHREE\b|three\.min\.js|install-deps|vendor/',text,re.I),p
 for src in re.findall(r'<script[^>]*src="([^"]+)"',text):
  assert not src.startswith(('http:','https:','//')) and (p.parent/src).is_file(),(p,src)
assert not (root/'vendor').exists() and not (root/'install-deps.cmd').exists()
assert all('StudioGL.create' in html for html in data.values())
print('PASS: all fourteen modules use shared native WebGL2 core; JS syntax, embedded modules and local runtime dependency audit.')
