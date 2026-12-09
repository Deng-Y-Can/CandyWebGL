"""实际 Chromium UI 和 PNG 编码，WebGL 测试替身。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import json,struct,os
root=Path(__file__).resolve().parents[1]
base=(root/'tests/test_simulation_browser.py').read_text().split("MOCK=r'''",1)[1].split("'''",1)[0]
base=base.replace('if(this.__gl)return this.__gl;', 'if(this.__gl)return this.__gl;const fixture=get.call(this,"2d"),canvas=this;').replace('state.draws++;if(window.__wantText','state.draws++;if(fixture&&mode===g.TRIANGLES&&count===3){fixture.fillStyle="#142942";fixture.fillRect(0,0,canvas.width,canvas.height);}if(window.__wantText')
base=base.replace("if(k==='getParameter')return ()=>[1,96];", "if(k==='getParameter')return q=>q===g.MAX_VIEWPORT_DIMS?[4096,4096]:q===g.ALIASED_POINT_SIZE_RANGE?[1,96]:4096;")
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
  page.locator('#compositionCapture').click();page.wait_for_function('!projectBusy');assert page.locator("#compositionCount").text_content().startswith(f"{n} 场景"),page.locator("#status").text_content()
 def settle():page.wait_for_timeout(350)
 mod('taiji');cap(1);mod('geometry');cap(2);page.locator('#compositionOpen').click();page.wait_for_function("document.getElementById('compositionDialog').open && !document.getElementById('compPNG').disabled");assert page.locator('#frames iframe').count()==0
 page.locator('#compTimeline button').first.click();page.locator('#compAssets .compose-asset').nth(1).get_by_text('加入图层').click();settle();assert page.locator('#compLayers button').count()==2
 page.locator('#compLayers button').last.click();page.locator('#compBlend').select_option('screen');page.locator('#compOpacity').fill('0.6');page.locator('#compLayerApply').click();settle();assert '60%' in page.locator('#compLayers button').last.text_content()
 page.locator('#compUndo').click();settle();assert '100%' in page.locator('#compLayers button').last.text_content();page.locator('#compRedo').click();settle();assert '60%' in page.locator('#compLayers button').last.text_content()
 page.locator('#compFade').fill('1');page.locator('#compSceneApply').click();settle();page.locator('#compSeek').fill('4.5');assert '4.50' in page.locator('#compTime').text_content()
 with page.expect_download() as d:page.locator('#compSave').click()
 saved=json.loads(Path(d.value.path()).read_bytes());assert len(saved['assets'])==2 and len(saved['scenes'][0]['layers'])==2;assert saved['scenes'][0]['fade']==1;print('PASS capture two modules, layers, undo/redo, timeline, self-contained JSON',flush=True)
 with page.expect_download() as d:page.locator('#compPNG').click()
 assert struct.unpack('>II',Path(d.value.path()).read_bytes()[16:24])==(1920,1080);print('PASS actual combination PNG encoding (mock render)',flush=True)
 page.locator('#compTimeline button').last.click();page.locator('#compSceneDelete').click();settle();page.locator('#compDuration').fill('1');page.locator('#compFade').fill('0');page.locator('#compSceneApply').click();settle();page.locator('#compReset').click()
 import zipfile,io
 with page.expect_download(timeout=20000) as d:page.locator('#compSequence').click()
 with zipfile.ZipFile(io.BytesIO(Path(d.value.path()).read_bytes())) as z:
  assert z.testzip() is None;meta=json.loads(z.read('manifest.json'));assert meta['frames']==24 and meta['fps']==24;assert len(z.namelist())==25;assert all(struct.unpack('>II',z.read(n)[16:24])==(960,540) for n in z.namelist() if n.endswith('.png'))
 print('PASS actual 24-frame composition ZIP encoding / CRC / manifest (mock render)',flush=True)
 page.locator('#compFile').set_input_files(root/'examples/composition-demo.json');page.wait_for_function("document.getElementById('compAssets').children.length===3");settle();assert page.locator('#compTimeline button').count()==2
 page.locator('#compAssets .compose-asset').nth(1).get_by_text('编辑原实验').click();page.wait_for_function("selected==='geometry' && !document.getElementById('compositionUpdate').hidden && !document.getElementById('compositionUpdate').disabled");page.locator('#compositionUpdate').click();page.wait_for_function("!projectBusy && document.getElementById('status').textContent.includes('已更新工程素材')");assert page.locator('#frames iframe').count()==1
 page.locator('#compositionOpen').click();page.wait_for_function("document.getElementById('compositionDialog').open && !document.getElementById('compPNG').disabled");page.locator('#compositionClose').click();assert page.locator('#frames iframe').count()==0;assert not errors,errors;assert not remote,remote;print('PASS import example, reopen original module, update linked asset, release iframe, no page errors or network',flush=True);b.close()
