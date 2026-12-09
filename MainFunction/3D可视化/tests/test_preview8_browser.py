"""Test all 37 new options, save/restore, GPU path and volume controls using GL double."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
modes={'geometry':['enneper','saddle','superellipsoid','dini','breather','rossler','thomas','lissajous'],'shader':['julia','interference','caustics','kaleido','metaballs','starfield','electric','checkerwarp'],'fluid':['fountain','opposed','spiral','shear','plume','pulse'],'physics':['double-pendulum','chain-bridge','flag','net','boxes','granular','orbit'],'terrain':['craters','mesa','archipelago','river','karst','badlands','caldera','rolling']}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid in [*modes,'lab']:
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap()
  def example(name,state):
   (root/'examples'/('p8-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=state),ensure_ascii=False,indent=2),encoding='utf-8')
  if mid=='lab':
   page.locator('#count').fill('1000');page.locator('#emitter').select_option('fountain');page.locator('#emitterBackend').select_option('gpu');page.wait_for_timeout(300);assert cap()['settings']['emitterBackend']=='gpu';assert page.evaluate('window.__mockStats.points')>0;example('gpu-fountain',cap());page.locator('#emitterBackend').select_option('cpu');page.wait_for_timeout(200);assert cap()['settings']['emitterBackend']=='cpu';assert restore(old)
  else:
   if mid=='terrain':page.locator('#resolution').select_option('48')
   if mid=='fluid':page.locator('#resolution').select_option('128')
   for mode in modes[mid]:
    key={'geometry':'shape','shader':'preset'}.get(mid,'mode');page.locator('#'+key).select_option(mode)
    if mid=='shader':page.locator('#loadPreset').click();page.locator('#compile').click()
    page.wait_for_timeout(90);s=cap();assert s[key]==mode,(mid,mode,s[key]);assert restore(s);assert cap()[key]==mode;assert not errors,(mid,mode,errors)
    if mid!='fluid':example(mid+'-'+mode,s)
   if mid=='fluid':
    for v in ['smoke','fire','flat']:
     page.locator('#volumeView').select_option(v);page.wait_for_timeout(120);s=cap();assert s['volumeView']==v and restore(s)
    page.locator('#mode').select_option('plume');page.locator('#volumeView').select_option('smoke');example('fluid-plume-volume',cap());page.locator('#volumeView').select_option('fire');example('fluid-fire-volume',cap())
   assert restore(old)
  page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P8 browser GL double',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
