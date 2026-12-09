from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid in ['geometry','physics','terrain']:
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap()
  def example(name):
   state=cap();assert restore(state);assert not errors,errors
   (root/'examples'/('p16-'+mid+'-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=state),ensure_ascii=False,indent=2),encoding='utf-8')
  if mid=='geometry':
   for name in ['torus','mobius','field-vortex']:
    page.locator('#shape').select_option(name);assert cap()['shape']==name;example(name);page.locator('#analyzeMesh').click();assert '退化元素' in page.locator('#meshMetrics').inner_text()
   with page.expect_download() as dl:page.locator('#exportMetrics').click()
   report=json.loads(dl.value.path().read_text());assert report['shape']=='field-vortex' and report['length']>0
   page.locator('#shape').select_option('bulb');assert page.locator('#analyzeMesh').is_disabled() and page.locator('#exportMetrics').is_disabled()
  elif mid=='physics':
   for name in ['defect-chain','graded-chain']:
    page.locator('#mode').select_option(name);page.wait_for_function('document.querySelector("#info").textContent.includes("耦合振子")');assert cap()['mode']==name;example(name);page.locator('#impulse').click()
  elif mid=='terrain':
   page.locator('#resolution').select_option('48');page.locator('#mode').select_option('open');page.locator('#vegetation').check()
   for name in ['fjord','badlands']:
    page.locator('#biome').select_option(name);assert cap()['biome']==name;example(name)
   with page.expect_download() as dl:page.locator('#exportObj').click()
   assert dl.value.suggested_filename.endswith('.obj')
  else:
   for name in ['inkmarble','torusknot']:
    page.locator('#preset').select_option(name);page.locator('#loadPreset').click();page.locator('#compile').click();assert cap()['preset']==name;example(name)
  assert restore(old);page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P16 browser GL double',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
