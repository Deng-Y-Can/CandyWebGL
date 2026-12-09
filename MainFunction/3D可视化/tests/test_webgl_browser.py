"""Real browser smoke test for supported machines. Explicitly skips when WebGL2 is unavailable."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--enable-unsafe-swiftshader','--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 if not page.evaluate('!!document.createElement("canvas").getContext("webgl2")'):
  print('SKIP: browser cannot create WebGL2 context; no real browser acceptance.');b.close();raise SystemExit(0)
 soup=BeautifulSoup((root/'index.html').read_text(encoding='utf-8'),'html.parser');scripts=[]
 for t in soup.find_all('script',src=True):
  f=root/t['src'];t.decompose()
  if f.is_file():scripts.append(f)
 for t in soup.find_all('link',href=True):
  f=root/t['href'];style=soup.new_tag('style');style.string=f.read_text(encoding='utf-8');t.replace_with(style)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(str(soup))
 for f in scripts:page.add_script_tag(content=f.read_text(encoding='utf-8'))
 ids=['particles','drone','lab','director','universe','taiji','poetry','music','geometry','shader']
 for id in ids:
  page.locator(f'nav button[data-id={id}]').click();page.wait_for_function("!document.getElementById('saveProject').disabled",timeout=20000);page.wait_for_timeout(400)
  f=page.locator('#frames iframe:not([hidden])').element_handle().content_frame();s=f.evaluate('StudioProject.invoke("capture")');assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',s)
  with page.expect_download(timeout=10000) as d:page.locator('#shot').click()
  assert Path(d.value.path()).read_bytes().startswith(b'\x89PNG');print('PASS: real WebGL browser smoke',id)
 assert not errors,errors;b.close()
