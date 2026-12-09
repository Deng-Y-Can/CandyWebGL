"""Chromium DOM with existing GL test double: Preview 11 modes, old projects, errors and downloads."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid in ['geometry','shader','fluid','physics','terrain']:
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap()
  def example(name):
   state=cap();assert restore(state);assert not errors,errors
   (root/'examples'/('p11-'+mid+'-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=state),ensure_ascii=False,indent=2),encoding='utf-8')
  if mid=='geometry':
   for name in ['implicit-heart','implicit-schwarz','implicit-torus','implicit-custom']:
    page.locator('#shape').select_option(name);assert cap()['shape']==name;example(name)
   page.locator('#implicitFormula').fill('x^2+y^2+z^2-0.49');page.locator('#implicitRes').select_option('16');page.locator('#applyImplicit').click();assert '成功' in page.locator('#implicitStatus').inner_text();good=cap();example('custom-sphere');page.locator('#implicitFormula').fill('1/(x-x)');page.locator('#applyImplicit').click();assert '保留' in page.locator('#implicitStatus').inner_text() and cap()['implicit']==good['implicit'];assert restore(good)
   with page.expect_download() as dl:page.locator('#exportObj').click()
   assert dl.value.suggested_filename.endswith('.obj');old.pop('implicit')
  if mid=='shader':
   for name in ['newtonfractal','voronoitunnel','supernova','hexwave']:
    page.locator('#preset').select_option(name);page.locator('#loadPreset').click();page.locator('#compile').click();assert cap()['preset']==name;example(name)
  if mid=='fluid':
   page.locator('#resolution').select_option('128');page.locator('#mode').select_option('obstacle-wake');assert cap()['obstacle']
   for name in ['circle','wall','double','angled']:
    page.locator('#obstacleShape').select_option(name);assert cap()['obstacleShape']==name;example(name)
   for name in ['velocity','pressure','vorticity']:
    page.locator('#volumeView').select_option(name);assert cap()['volumeView']==name;example(name)
   old.pop('obstacleShape')
  if mid=='physics':
   for name in ['curtain','hammock','sphere-rain']:
    page.locator('#mode').select_option(name);assert cap()['mode']==name;example(name)
  if mid=='terrain':
   page.locator('#resolution').select_option('48');page.locator('#mode').select_option('open')
   for name in ['glacier','terraces']:
    page.locator('#biome').select_option(name);assert cap()['biome']==name;example(name)
  assert restore(old);page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P11 browser GL double',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
