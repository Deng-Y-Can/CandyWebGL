"""Chromium UI with GL test double; not GPU validation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
modules=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files'])
 for mid,html in modules.items():
  page=b.new_page(viewport={'width':1200,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',html,count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=12000)
  get_displays='Array.from(document.querySelectorAll("[data-studio-chrome]"),el=>getComputedStyle(el).display)'
  before=page.evaluate(get_displays);assert len(before)>0,mid
  page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean && [...document.querySelectorAll("[data-studio-chrome]")].every(x=>getComputedStyle(x).display==="none")');page.wait_for_timeout(100)
  bounds=page.evaluate('()=>{const c=[...document.querySelectorAll("canvas")].sort((a,b)=>b.getBoundingClientRect().width*b.getBoundingClientRect().height-a.getBoundingClientRect().width*a.getBoundingClientRect().height)[0];const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight]}');assert bounds[2]>=.95*bounds[4] and bounds[3]>=.95*bounds[5],(mid,bounds)
  page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert before==page.evaluate(get_displays),mid
  if mid=='terrain':
   page.locator('#mode').select_option('open');page.locator('#resolution').select_option('144');page.wait_for_function('document.getElementById("info").textContent.includes("18,432")');page.locator('#adaptiveLOD').uncheck();page.wait_for_function('document.getElementById("info").textContent.includes("115,200")');page.locator('#adaptiveLOD').check();page.wait_for_function('document.getElementById("info").textContent.includes("18,432")');print('PASS dynamic LOD toggle / triangles',flush=True)
  assert not errors,(mid,errors);print('PASS clean/restore layout',mid,bounds[:4],flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());soup=BeautifulSoup((root/'index.html').read_text(),'html.parser');scripts=[]
 for tag in soup.find_all('script',src=True):scripts.append(root/tag['src']);tag.decompose()
 for tag in soup.find_all('link',href=True):style=soup.new_tag('style');style.string=(root/tag['href']).read_text();tag.replace_with(style)
 page.set_content(str(soup));page.add_script_tag(content=mock)
 for script in scripts:
  page.add_script_tag(content=script.read_text())
  if script.name=='module-bundle.js':page.evaluate('(mock)=>{window.StudioModules=Object.freeze(Object.fromEntries(Object.entries(StudioModules).map(([k,v])=>[k,v.replace(/<head[^>]*>/i,m=>m+"<script>"+mock+"</script>")])))}',mock)
 page.wait_for_function('typeof StudioParticleWorkspace!=="undefined"')
 assert page.locator('#cards button').count()==12 and page.locator('nav button').count()==13
 def switch(mode):
  page.locator('#particleMode').select_option(mode);page.wait_for_function(f'selected==="{mode}" && !navigationBusy && readyProjects.has(frames.get(selected))');return page.frames[-1]
 page.locator('nav button[data-id=lab]').click();page.wait_for_function('selected==="lab" && !navigationBusy');f=switch('particles');old=f.evaluate('StudioProject.invoke("capture")');old['frames'][0]['text']='P6 统一文字';assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',old)
 page.locator('#particleTransfer').click();page.wait_for_function('selected==="drone" && !projectBusy && !navigationBusy');f=page.frames[-1];assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']=='P6 统一文字';assert page.locator('nav button[data-id=lab]').get_attribute('aria-current')=='page'
 page.locator('#particleTransfer').click();page.wait_for_function('selected==="particles" && !projectBusy && !navigationBusy');f=page.frames[-1];assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']=='P6 统一文字';print('PASS grouped modes and bidirectional text transfer',flush=True)
 page.locator('#clean').click();page.wait_for_function('document.body.classList.contains("studio-clean")');f.wait_for_function('StudioPresentation.clean');assert page.locator('#sidebar').is_hidden();f.locator('canvas').first.click(position={'x':50,'y':50});page.keyboard.press('F8');page.wait_for_function('!document.body.classList.contains("studio-clean")');f.wait_for_function('!StudioPresentation.clean');print('PASS iframe shortcut and parent chrome restore',flush=True)
 page.locator('#full').click();page.wait_for_function('document.body.classList.contains("studio-clean")');page.wait_for_timeout(300);isfull=page.evaluate('!!document.fullscreenElement');page.locator('#dockFull').evaluate('(e)=>e.click()');page.wait_for_function('!document.fullscreenElement && !document.body.classList.contains("studio-clean")');print('PASS fullscreen enter/exit',isfull,flush=True)
 page.evaluate('()=>{document.documentElement.requestFullscreen=()=>Promise.reject(new Error("test denied"))}');page.locator('#full').click();page.wait_for_function('document.body.classList.contains("studio-clean") && document.getElementById("dockFull").textContent.includes("退出")');assert not page.evaluate('!!document.fullscreenElement');page.locator('#dockFull').evaluate('(e)=>e.click()');page.wait_for_function('!document.body.classList.contains("studio-clean")');page.evaluate('delete document.documentElement.requestFullscreen');print('PASS rejected fullscreen fallback / restore',flush=True)
 page.locator('#projectFile').set_input_files(root/'examples/p4-drone-morph.json');page.wait_for_function('selected==="drone" && !projectBusy && !navigationBusy');assert page.frames[-1].evaluate('StudioProject.invoke("capture")')['morph'];assert page.locator('#particleMode').input_value()=='drone';print('PASS legacy drone file import',flush=True)
 page.locator('#compositionOpen').click();page.wait_for_function('document.getElementById("compositionDialog").open');page.locator('#compClean').click();page.wait_for_function('document.getElementById("compositionDialog").classList.contains("studio-comp-clean")');assert page.locator('.compose-assets').is_hidden();assert page.locator('#compCanvasHost').bounding_box()['height']>800;page.keyboard.press('F8');page.wait_for_function('!document.getElementById("compositionDialog").classList.contains("studio-comp-clean")');page.locator('#compFull').click();page.wait_for_function('document.getElementById("compositionDialog").classList.contains("studio-comp-clean")');page.wait_for_timeout(250);page.locator('#compDockFull').evaluate('(e)=>e.click()');page.wait_for_function('!document.fullscreenElement && !document.getElementById("compositionDialog").classList.contains("studio-comp-clean")');page.locator('#compositionClose').click();print('PASS composition clean/fullscreen mode',flush=True)
 assert not errors,errors;b.close()
