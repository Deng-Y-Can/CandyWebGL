"""Standalone embedded modules, actual Chromium DOM with test-only GL API double."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
cases={'physics':('mode',['pile','billiards']),'terrain':('mode',['volcano','dunes','alpine','eroded']),'fireworks':('mode',['willow','palm','star','spiral','double']),'fluid':('mode',['jet','vortex','rain']),'geometry':('shape',['torus','helicoid','catenoid','klein','wave']),'music':('mode',['galaxy','helix','tunnel']),'lab':('force',['curl','pulse','twist']),'shader':('preset',['tunnel','voronoi','plasma','mandelbrot','ocean','lattice'])}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for module,(control,values) in cases.items():
  page=browser.new_page(viewport={'width':1100,'height':700},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  html=re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[module],count=1,flags=re.I)
  page.set_content(html,wait_until='domcontentloaded');page.wait_for_function('window.__mockStats?.draws>0',timeout=12000)
  for val in values:
   page.locator('#'+control).select_option(val)
   if module=='shader':page.locator('#loadPreset').click();page.locator('#compile').click()
   if module=='lab':page.locator('#ease').select_option('quint')
   page.wait_for_timeout(80)
   state=page.evaluate('StudioProject.invoke("capture")')
   actual=state['settings'][control] if module=='lab' else state[control];assert actual==val,(module,actual,val)
   assert page.evaluate('(s)=>StudioProject.invoke("restore",s)',state)
   if module=='fireworks':page.locator('#action').click();page.locator('#salvo').click()
   if module=='physics':page.locator('#impulse').click()
   if module in ['geometry','terrain'] and val==values[-1]:
    with page.expect_download(timeout=10000) as info:page.locator('#exportObj').click()
    download=info.value;assert download.suggested_filename.endswith('.obj');assert Path(download.path()).read_text().startswith('# 3D Visual Studio OBJ')
   assert not errors,(module,errors)
  print('PASS embedded module new modes and restore',module,len(values),flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 browser.close()
