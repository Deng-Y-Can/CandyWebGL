"""Real Chromium DOM with GL test double; tests new modes, old work restore and F8."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
modes={'geometry':['shell','roman','hyperboloid','astroid','aizawa','pentacube','gyroid-solid','custom'],'shader':['gyroid','cloudbank','auroracurtain','burningship','weave','chromatic'],'fluid':['waterfall','orbit-jets','cross-jets','wave-front','obstacle-wake'],'physics':['triple-pendulum','hanging-rope','newton-cradle','spring-ring','domino-chain'],'terrain':['open','hydraulic']}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid,choices in modes.items():
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap()
  def example(name,state):
   (root/'examples'/('p10-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=state),ensure_ascii=False,indent=2),encoding='utf-8')
  if mid=='terrain':page.locator('#resolution').select_option('48')
  if mid=='fluid':page.locator('#resolution').select_option('128')
  for mode in choices:
   key={'geometry':'shape','shader':'preset'}.get(mid,'mode');page.locator('#'+key).select_option(mode)
   if mid=='shader':page.locator('#loadPreset').click();page.locator('#compile').click()
   page.wait_for_timeout(100);s=cap();assert s[key]==mode,(mid,mode,s[key]);assert restore(s);assert cap()[key]==mode;assert not errors,(mid,mode,errors);example(mid+'-'+mode,s)
  if mid=='geometry':
   page.locator('#fx').fill('2*u-1');page.locator('#fy').fill('sin(pi*u)*cos(pi*v)');page.locator('#fz').fill('2*v-1');page.locator('#segments').select_option('32');page.locator('#applySurface').click();assert '成功' in page.locator('#surfaceStatus').inner_text();good=cap();assert good['custom']['segments']==32;page.locator('#fx').fill('1/(u-u)');page.locator('#applySurface').click();assert '保留' in page.locator('#surfaceStatus').inner_text();assert cap()['custom']==good['custom'];assert restore(good);example('geometry-custom-wave',good)
   with page.expect_download() as dl:page.locator('#exportObj').click()
   assert dl.value.suggested_filename.endswith('.obj');assert restore({k:v for k,v in old.items() if k!='custom'})
  if mid=='shader':
   page.locator('details').first.evaluate('(e)=>e.open=true');page.locator('#reactionExample').click();page.wait_for_timeout(100);reaction=cap();assert reaction['feedback'] is True and 'uBuffer' in reaction['source'];assert restore(reaction);example('shader-reaction-diffusion',reaction)
  if mid=='fluid':
   assert cap()['obstacle'] is True;example('fluid-obstacle-wake',cap())
  if mid=='terrain':
   page.locator('#mode').select_option('open')
   page.locator('#erosion').evaluate("e=>{e.value='1200';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}")
   hydro=cap();assert hydro['mode']=='open' and hydro['erosion']==1200
   page.locator('#mode').select_option('hydraulic');hydro=cap();assert hydro['mode']=='hydraulic' and hydro['erosion']==1200;assert restore(hydro);example('terrain-hydraulic',hydro);page.locator('#mode').select_option('open')
   for v in ['classic','mixed','alpine','dunes','volcanic','canyon','delta']:
    page.locator('#biome').select_option(v);state=cap();assert state['biome']==v and restore(state);example('open-'+v,state)
   assert restore({k:v for k,v in old.items() if k!='biome'});assert cap()['biome']=='classic'
  if mid=='physics':
   page.locator('#mode').select_option('newton-cradle');page.locator('#impulse').click();assert cap()['mode']=='newton-cradle';page.locator('#mode').select_option('domino-chain');page.locator('#impulse').click();assert cap()['mode']=='domino-chain'
  assert restore(old);page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P10 browser GL double',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
