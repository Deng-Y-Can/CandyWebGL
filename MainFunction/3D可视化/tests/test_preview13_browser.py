from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid in ['geometry','fluid','shader']:
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap()
  def example(name):
   state=cap();assert restore(state);assert not errors,errors
   (root/'examples'/('p13-'+mid+'-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=state),ensure_ascii=False,indent=2),encoding='utf-8')
  def change(k,v):
   page.locator('#'+k).evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input"));el.dispatchEvent(new Event("change"));}',str(v));assert abs(cap()[k]-v)<1e-5
  if mid=='geometry':
   for name in ['field-helical','field-abc']:
    page.locator('#shape').select_option(name);example(name)
   page.locator('#shape').select_option('field-custom');page.locator('#vx').fill('sin(y)');page.locator('#vy').fill('cos(z)');page.locator('#vz').fill('sin(x)');page.locator('#applyVector').click();assert cap()['vector']['vx']=='sin(y)';example('custom');page.locator('#vx').fill('1/0');page.locator('#applyVector').click();assert '保留' in page.locator('#vectorStatus').inner_text();assert cap()['vector']['vx']=='sin(y)'
   with page.expect_download() as dl:page.locator('#exportObj').click()
   assert dl.value.suggested_filename.endswith('.obj');old.pop('vector')
  elif mid=='fluid':
   page.locator('#resolution').select_option('128');page.locator('#mode').select_option('custom-jet');page.locator('#source2').check()
   for k,v in [('source2X',.78),('source2Y',.6),('source2Angle',-150),('source2Radius',.055),('source2Strength',1.3)]:change(k,v);old.pop(k)
   example('dual-jet');old.pop('source2');page.locator('#source2').uncheck();assert page.locator('#source2X').is_disabled()
  else:
   for k in ['moire','crystalbox']:
    page.locator('#preset').select_option(k);page.locator('#loadPreset').click();page.locator('#compile').click();assert cap()['preset']==k;example(k)
  assert restore(old);page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P13 browser GL double',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
