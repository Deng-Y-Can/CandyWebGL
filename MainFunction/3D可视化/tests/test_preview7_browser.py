"""Chromium UI with GL test double. Actual shader tests are separate."""
from pathlib import Path
import json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mock=re.search(r"MOCK=r'''(.*?)'''",(root/'tests/test_simulation_browser.py').read_text(),re.S)[1]
# Compile errors injected only for explicit sentinel, not a real shader compiler.
mock=mock.replace("if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;", "if(k==='shaderSource')return (s,src)=>s.src=src;if(k==='getShaderParameter')return s=>!s.src?.includes('INVALID_TEST');if(k==='getProgramParameter')return ()=>true;")
bundle=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
def example(name,mid,s):
 (root/'examples'/('p7-'+name+'.json')).write_text(json.dumps(dict(format='3d-visual-studio',version=1,module=mid,state=s),ensure_ascii=False,indent=2),encoding='utf-8')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mid in ['shader','terrain','physics']:
  page=b.new_page(viewport={'width':1200,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(re.sub(r'<head[^>]*>',lambda m:m[0]+'<script>'+mock+'</script>',bundle[mid],count=1,flags=re.I));page.wait_for_function('window.__mockStats?.draws>0',timeout=12000)
  cap=lambda:page.evaluate('StudioProject.invoke("capture")');restore=lambda s:page.evaluate('(s)=>StudioProject.invoke("restore",s)',s);old=cap();page.locator('#play').click()
  if mid=='shader':
   page.locator('details summary').click();page.locator('#feedbackExample').click();page.wait_for_function('document.getElementById("format").textContent.includes("Buffer A")');assert cap()['feedback'];count=page.evaluate('StudioGL.stats()[0].Program');good=cap();page.locator('#bufferSource').fill('INVALID_TEST');page.locator('#compile').click();assert '保留' in page.locator('#log').inner_text();assert cap()['bufferSource']==good['bufferSource'];assert page.evaluate('StudioGL.stats()[0].Program')==count;page.locator('#revert').click();assert restore(good);page.wait_for_function('document.getElementById("format").textContent.includes("Buffer A")');page.locator('#clearFeedback').click();example('feedback',mid,{**good,'playing':True});page.locator('#feedback').uncheck();page.locator('#compile').click();page.wait_for_function('!document.getElementById("format").textContent.includes("Buffer A")');assert not cap()['feedback'];assert restore({k:v for k,v in old.items() if k not in ['feedback','bufferSource','bufferDraft','feedbackDraft']});assert not cap()['feedback']
  elif mid=='terrain':
   page.locator('#mode').select_option('open');page.locator('#vegetation').check();page.locator('#weather').select_option('storm');page.locator('#hour').fill('6.5');page.wait_for_function('/植被 [1-9]/.test(document.getElementById("info").textContent)');state=cap();assert state['vegetation'] and state['weather']=='storm' and state['hour']==6.5;assert restore(state);assert cap()['hour']==6.5;example('terrain-environment',mid,{**state,'weather':'clear','hour':15,'playing':True,'cycle':True});assert restore({k:v for k,v in old.items() if k not in ['weather','hour','cycle','vegetation']});assert cap()['weather']=='clear'
  else:
   page.locator('#mode').select_option('soft-volume');page.wait_for_function('document.getElementById("info").textContent.includes("162 四面体")');page.locator('#impulse').click();page.wait_for_timeout(300);assert cap()['mode']=='soft-volume';state=cap();assert restore(state);example('soft-volume',mid,{**state,'playing':True,'pbr':True});assert restore(old)
  page.keyboard.press('F8');page.wait_for_function('StudioPresentation.clean');page.keyboard.press('F8');page.wait_for_function('!StudioPresentation.clean');assert not errors,(mid,errors);print('PASS P7 UI, capture/restore, F8',mid,flush=True);page.evaluate('StudioProject.invoke("release")');page.close()
 b.close()
