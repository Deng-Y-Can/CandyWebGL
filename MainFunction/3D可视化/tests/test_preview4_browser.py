"""Real Chromium DOM interactions with GL test double (not browser GPU validation)."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def example(name,module,state):
 if os.environ.get('P4_WRITE_EXAMPLES')=='1':
  (root/'examples'/('p4-'+name+'.json')).write_text(json.dumps({'format':'3d-visual-studio','version':1,'module':module,'state':state},ensure_ascii=False,indent=2),encoding='utf-8')
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for module in ['drone','director','poetry','taiji','physics']:
  page=browser.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  html=re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[module],count=1,flags=re.I)
  page.set_content(html,wait_until='load');page.wait_for_function('window.__mockStats?.draws>0',timeout=12000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")')
  restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s)
  old=cap()
  if module=='drone':
   page.locator('#editBtn').click();card=page.locator('.frame-card').first
   for m in ['sphere','torus','helix','grid','wave','heart']:
    card.locator('.formation-input').select_option(m);state=cap();assert state['frames'][0]['formation']==m
   page.locator('#p4Spacing').click();assert '512/512' in page.locator('#p4DroneInfo').inner_text()
   with page.expect_download() as d:page.locator('#p4Csv').click()
   assert len(Path(d.value.path()).read_text().splitlines())==513
   page.locator('#p4Morph').check();state=cap();assert restore(state);assert cap()['frames'][0]['formation']=='heart' and cap()['morph'];test_state=cap();a=test_state['frames'][0];a.update(formation='sphere',startTime=0,duration=4,formationCount=64);b={**a,'formation':'torus','startTime':2,'duration':4};test_state['frames']=[a,b];test_state['active']=0;assert restore(test_state);example('drone-morph',module,cap());assert page.evaluate("()=>{isPreviewing=false;frameData.forEach((f,i)=>renderFrame(i));currentTime=3;updateActiveFrames();const f=morphFrame();return f?.particles.length===64&&f.particles.every(p=>Number.isFinite(p.position.x));}");assert restore(state)
   old.pop('morph',None)
   for f in old['frames']:f.pop('formation',None);f.pop('formationCount',None)
   assert restore(old);assert cap()['frames'][0]['formation']=='text'
  elif module=='director':
   assert len(old['tracks'])==8;page.locator('#track').select_option('distance');page.locator('#seek').fill('3');page.locator('#value').fill('5');page.locator('#ease').select_option('quint');page.locator('#add').click();page.locator('#duplicateKey').click();assert any(k['t']==3.5 for k in cap()['tracks']['distance']);page.locator('#prevKey').click();assert abs(cap()['time']-3)<.001;state=cap();assert restore(state);assert cap()['tracks']==state['tracks'];example('director-eight-tracks',module,state);old['tracks'].pop('distance');old['tracks'].pop('opacity');assert restore(old);assert cap()['tracks']['distance'][0]['v']==3.7
  elif module=='poetry':
   for m in ['arch','spiral','ribbon']:page.locator('#layout').select_option(m);assert cap()['art']['layout']==m
   for m in ['typewriter','orbitIn','cascade']:page.locator('#animation').select_option(m);assert cap()['art']['animation']==m
   state=cap();assert restore(state);assert cap()['art']['animation']=='cascade';example('text-ribbon',module,state);assert restore(old)
  elif module=='taiji':
   page.locator('#shape').select_option('sphere');page.locator('#material').select_option('jade');state=cap();assert state['shape']=='sphere' and state['material']=='jade';assert restore(state);example('taiji-jade-sphere',module,state);old.pop('shape');old.pop('material');assert restore(old);assert cap()['shape']=='disc'
  elif module=='physics':
   page.locator('#mode').select_option('soft');page.locator('#impulse').click();page.wait_for_timeout(300);assert '64' in page.locator('#info').inner_text();state=cap();assert state['mode']=='soft';assert restore(state);example('physics-soft-lattice',module,state);assert restore(old)
  assert not errors,(module,errors)
  print('PASS embedded Preview4',module,flush=True)
  page.evaluate('StudioProject.invoke("release")');page.close()
 browser.close()
