"""Check local links, lesson hook placement and JavaScript syntax (not GLSL script tags)."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from concurrent.futures import ThreadPoolExecutor
import re,subprocess
ROOT=Path(__file__).resolve().parent.parent
class P(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.refs=[];self.inline=[];self.in_script=False;self.js=False;self.current=''
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='script':self.in_script=True;self.js=not a.get('src') and a.get('type','').lower() in ('','text/javascript','application/javascript','module');self.current=''
  if tag in ('script','link','a','img'):
   u=a.get('src') or a.get('href')
   if u:self.refs.append(u)
 def handle_data(self,data):
  if self.in_script and self.js:self.current+=data
 def handle_endtag(self,tag):
  if tag=='script':
   if self.in_script and self.js and self.current.strip():self.inline.append(self.current)
   self.in_script=False
pages=[ROOT/'index.html']+sorted(p for p in ROOT.glob('*/index.html') if re.match(r'\d+\.\d+',p.parent.name));missing=[];checks=[];hook=0
for page in pages:
 data=page.read_text(encoding='utf-8');h=P();h.feed(data)
 if page!=ROOT/'index.html':
  assert data.count('shader-inspector.js?v=1.0.0')==1,page
  assert data.index('shader-inspector.js?v=1.0.0')<data.index('</head>'),page
  hook+=1
 for u in h.refs:
  v=urlsplit(u)
  if v.scheme or v.netloc or not v.path:continue
  if not (page.parent/unquote(v.path)).exists():missing.append((str(page.relative_to(ROOT)),u))
 for i,sc in enumerate(h.inline):checks.append((str(page.relative_to(ROOT))+f':inline{i+1}',sc))
for p in ROOT.rglob('*.js'):checks.append((str(p.relative_to(ROOT)),None))
def check(x):
 name,src=x
 r=subprocess.run(['node','--check']+([str(ROOT/name)] if src is None else []),input=src,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 return (name,r.stderr) if r.returncode else None
with ThreadPoolExecutor(max_workers=10) as e:bad=[r for r in e.map(check,checks) if r]
print(f'{len(pages)} HTML / {hook} lesson hooks / {len(checks)} JS checks; missing {len(missing)}; syntax errors {len(bad)}');print(missing,bad[:5]);assert not missing and not bad
