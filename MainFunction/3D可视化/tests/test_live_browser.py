"""实际 Chromium UI 和 PNG 编码，WebGL 测试替身。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import json,struct,os
root=Path(__file__).resolve().parents[1]
base=(root/'tests/test_simulation_browser.py').read_text().split("MOCK=r'''",1)[1].split("'''",1)[0]
base=base.replace('if(this.__gl)return this.__gl;', 'if(this.__gl)return this.__gl;const fixture=get.call(this,"2d"),canvas=this;').replace('state.draws++;if(window.__wantText','state.draws++;if(fixture&&mode===g.TRIANGLES&&count===3){fixture.fillStyle="#142942";fixture.fillRect(0,0,canvas.width,canvas.height);}if(window.__wantText')
base=base.replace("if(k==='getParameter')return ()=>[1,96];", "if(k==='getParameter')return q=>q===g.MAX_VIEWPORT_DIMS?[4096,4096]:q===g.ALIASED_POINT_SIZE_RANGE?[1,96]:4096;")
base=base.replace('state.draws++;if(fixture', 'state.draws++;state.uniforms={...uniforms};if(fixture').replace("if(k==='drawElements')return ()=>state.draws++;", "if(k==='drawElements')return ()=>{state.draws++;state.mesh=(state.mesh||0)+1;};")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True);errors=[];remote=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http://','https://')) else None);page.on('dialog',lambda d:d.accept())
 soup=BeautifulSoup((root/'index.html').read_text(),'html.parser');scripts=[]
 for t in soup.find_all('script',src=True):scripts.append(root/t['src']);t.decompose()
 for t in soup.find_all('link',href=True):style=soup.new_tag('style');style.string=(root/t['href']).read_text();t.replace_with(style)
 page.set_content(str(soup));page.add_script_tag(content=base)
 for script in scripts:
  page.add_script_tag(content=script.read_text())
  if script.name=='module-bundle.js':page.evaluate('(mock)=>{window.StudioModules=Object.freeze(Object.fromEntries(Object.entries(StudioModules).map(([k,v])=>[k,v.replace(/<head[^>]*>/i,m=>m+"<script>"+mock+"</script>")])))}',base)
 def mod(id):
  page.locator(f'nav button[data-id={id}]').click();page.wait_for_function("!document.getElementById('compositionCapture').disabled")
 def cap(n):
  page.locator('#compositionCapture').click();page.wait_for_function(f"document.getElementById('compositionCount').textContent.startsWith('{n} 场景') && !projectBusy");assert page.locator("#compositionCount").text_content().startswith(f"{n} 场景"),page.locator("#status").text_content()
 def settle():page.wait_for_timeout(350)

 mod('lab');cap(1);mod('director');cap(2);page.locator('#compositionOpen').click();page.wait_for_function("document.getElementById('compositionDialog').open && !document.getElementById('compPNG').disabled");assert page.locator('#frames iframe').count()==0
 page.locator('#compTimeline button').first.click();page.locator('#compAssets .compose-asset').nth(1).get_by_text('加入图层').click();settle()
 for j in [0,1]:
  page.locator('#compLayers button').nth(j).click();assert page.locator('#compLive').is_enabled();page.locator('#compLive').check();page.locator('#compBlend').select_option('screen' if j else 'normal');page.locator('#compLayerApply').click();settle()
 page.locator('#compSeek').fill('0.5');assert page.evaluate('window.__mockStats.points')>0;assert page.evaluate('window.__mockStats.uploads')>0;assert '失败' not in page.locator('#compStatus').text_content();print('PASS lab and director live adapters, actual application buffer uploads, no extra iframe',flush=True)
 page.locator('#compFile').set_input_files(root/'examples/composition-live-demo.json');page.wait_for_function("document.getElementById('compAssets').children.length===3");settle();assert page.locator('#compLayers button').count()==2;assert all('实时' in x for x in page.locator('#compLayers button').all_text_contents());page.locator('#compSeek').fill('2');assert page.evaluate('window.__mockStats.mesh')>0;assert page.evaluate('window.__mockStats.uniforms.uTime')==2;assert '失败' not in page.locator('#compStatus').text_content();print('PASS built-in shader time and mesh commands on shared context',flush=True)
 page.locator('#compLayers button').last.click();page.locator('#compMotion').check();page.locator('#compEndScale').fill('0.5');page.locator('#compRate').fill('2');page.locator('#compLayerApply').click();settle();page.locator('#compSeek').fill('1.5');
 with page.expect_download() as d:page.locator('#compSave').click()
 saved=json.loads(Path(d.value.path()).read_bytes());assert saved['scenes'][0]['layers'][1]['endScale']==.5 and saved['scenes'][0]['layers'][1]['rate']==2;assert saved['scenes'][0]['layers'][1]['live'];print('PASS dynamic layer properties persist',flush=True)
 page.locator('#compDuration').fill('1');page.locator('#compSceneApply').click();settle();page.locator('#compSeek').fill('0.5');
 with page.expect_download(timeout=20000) as d:page.locator('#compVideo').click()
 import subprocess
 output=Path(d.value.path());assert output.stat().st_size>0;meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(output)]));assert meta['streams'][0]['codec_type']=='video' and meta['streams'][0]['width']==1280 and meta['streams'][0]['height']==720;assert not any(x['codec_type']=='audio' for x in meta['streams']);assert page.locator('#compSeek').input_value()=='0.5';print('PASS actual composition video encode, 1280x720, silent, time restore (mock render)',flush=True)
 page.locator('#compReset').click();import zipfile,io
 with page.expect_download(timeout=20000) as d:page.locator('#compSequence').click()
 with zipfile.ZipFile(io.BytesIO(Path(d.value.path()).read_bytes())) as z:assert z.testzip() is None and len(z.namelist())==25
 print('PASS live composition sequence ZIP encoding (mock render)',flush=True)
 page.locator('#compositionClose').click();assert not errors,errors;assert not remote,remote;print('PASS no errors or external requests',flush=True);b.close()
