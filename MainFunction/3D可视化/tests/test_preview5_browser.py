"""Chromium interaction using test-only GL double. Not GPU validation."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
def example(name,module,state):
 (root/'examples'/('p5-'+name+'.json')).write_text(json.dumps({'format':'3d-visual-studio','version':1,'module':module,'state':state},ensure_ascii=False,indent=2),encoding='utf-8')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for module in ['terrain','lab','drone','physics']:
  page=b.new_page(viewport={'width':1200,'height':800},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[module],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=15000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")')
  restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s)
  old=cap()
  if module=='terrain':
   page.locator('#mode').select_option('open');page.locator('#resolution').select_option('48');start=cap();page.locator('#scene').click();page.keyboard.down('Shift');page.keyboard.down('w');page.wait_for_timeout(1700);page.keyboard.up('w');page.keyboard.up('Shift');state=cap();assert abs(state['wz']-start['wz'])>8,(state,errors);assert '25 区块' in page.locator('#info').inner_text();assert restore(state);assert cap()['wx']==state['wx'] and cap()['wz']==state['wz'];example('open-terrain',module,cap());
   with page.expect_download() as d:page.locator('#exportObj').click()
   assert 'terrain-chunk' in d.value.suggested_filename;assert len(Path(d.value.path()).read_text().splitlines())>500
   for k in ['wx','wz','alt']:old.pop(k,None)
   assert restore(old);assert cap()['mode']==old['mode']
  elif module=='lab':
   page.locator('#count').fill('1000');page.locator('#emitterCount').select_option('5');page.locator('#emitterTrail').select_option('6');
   for m in ['fountain','vortex','orbit','rain']:
    page.locator('#emitter').select_option(m);page.wait_for_timeout(100);assert cap()['settings']['emitter']==m
   page.locator('#play').click();state=cap();assert state['emitterTime']>0;page.wait_for_timeout(100);assert cap()['emitterTime']==state['emitterTime'];assert page.evaluate('window.__mockStats.points')>1000;assert restore(state);assert cap()['settings']['emitterCount']==5 and cap()['emitterTime']==state['emitterTime'];example('particle-rain',module,state)
   for k in ['emitter','emitterCount','emitterTrail']:old['settings'].pop(k,None)
   old.pop('emitterTime',None);assert restore(old);assert cap()['settings']['emitter']=='off'
  elif module=='drone':
   state=json.loads((root/'examples/p4-drone-morph.json').read_text())['state'];assert restore(state);page.locator('#editBtn').click();page.locator('#p5Trajectory').click();assert '全量连续诊断' in page.locator('#p4DroneInfo').inner_text(),page.locator('#p4DroneInfo').inner_text();assert '峰值速度' in page.locator('#p4DroneInfo').inner_text();example('drone-trajectory',module,cap());assert restore(old)
  else:
   page.locator('#mode').select_option('pile');page.locator('#pbr').check();page.locator('#metalness').fill('0.8');page.locator('#roughness').fill('0.24');state=cap();assert state['pbr'] and state['metalness']==.8;assert restore(state);assert cap()['roughness']==.24;example('physics-metal',module,state)
   for k in ['pbr','metalness','roughness']:old.pop(k,None)
   assert restore(old);assert not cap()['pbr']
  assert not errors,(module,errors);print('PASS P5 browser GL double',module,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
