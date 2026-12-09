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
base=base.replace('batches:[]','batches:[],trace:[],depth:false,mask:true,fbo:0')
base=base.replace("if(k==='useProgram')", "if(k==='bindFramebuffer')return (t,f)=>{state.fbo=f?.id??0;};if(k==='clear')return mask=>{state.trace.push(['clear',state.fbo,mask]);};if(k==='enable')return v=>{if(v===g.DEPTH_TEST)state.depth=true;};if(k==='disable')return v=>{if(v===g.DEPTH_TEST)state.depth=false;};if(k==='depthMask')return v=>{state.mask=v;};if(k==='useProgram')")
base=base.replace('state.mesh=(state.mesh||0)+1;',"state.mesh=(state.mesh||0)+1;state.trace.push(['mesh',state.fbo,state.depth,state.mask]);")
base=base.replace('state.draws++;state.uniforms=',"state.draws++;if(mode===g.POINTS||mode===g.TRIANGLES&&count>3)state.trace.push([mode===g.POINTS?'points':'text',state.fbo,state.depth,state.mask]);state.uniforms=")
base=base.replace('&&window.__wantText)window.__atlas','&&(window.__wantText||window.__wantWorldText))window.__atlas')
base=base.replace('state.draws++;if(mode===g.POINTS||mode===g.TRIANGLES&&count>3)', "state.draws++;if(window.__wantWorldText&&mode===g.TRIANGLES&&count>3){window.__worldText={n:count,attrs:Object.fromEntries(Object.entries(attributes).map(([i,a])=>[i,Array.from(buf.get(a.b)?.subarray(0,count*a.n)||[])])),mvp:Array.from(uniforms.mvp[1])};}if(mode===g.POINTS||mode===g.TRIANGLES&&count>3)")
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

 page.locator('#compositionOpen').click();page.wait_for_function("document.getElementById('compositionDialog').open");page.evaluate('window.__wantWorldText=true');page.locator('#compFile').set_input_files(root/'examples/composition-world-demo.json');page.wait_for_function("document.getElementById('compAssets').children.length===5 && !document.getElementById('compPNG').disabled");settle()
 page.evaluate('window.__mockStats.trace=[]');page.locator('#compSeek').fill('1.25');trace=page.evaluate('window.__mockStats.trace');objects=[x for x in trace if x[0] in ('mesh','text','points')];assert [x[0] for x in objects]==['mesh','mesh','text','points'],trace;assert len(set(x[1] for x in objects))==1 and objects[0][1]!=0,trace;assert all(x[2] for x in objects) and all(x[3] for x in objects[:-1]) and objects[-1][3] is False,trace;indices=[i for i,x in enumerate(trace) if x[0] in ('mesh','text','points')];assert not any(x[0]=='clear' for x in trace[indices[0]:indices[-1]+1]),trace;assert page.evaluate('window.__mockStats.mesh')>0;assert page.evaluate('window.__mockStats.points')>0;assert '异常' not in page.locator('#compStatus').text_content();assert '失败' not in page.locator('#compStatus').text_content();assert page.evaluate('!!window.__worldText&&!!window.__atlas');(root/'tests/v100rc21-logs/world-text-batch.json').write_text(json.dumps(page.evaluate('({text:window.__worldText,atlas:window.__atlas})')));print('PASS same framebuffer, shared depth, mesh, points and text world composition through application',flush=True)
 page.locator('#compLayers button').nth(2).click();assert page.locator('#compWorld').is_checked();page.locator('#compWZ').fill('1.25');page.locator('#compWSpin').fill('45');page.locator('#compLayerApply').click();settle();page.locator('#compSceneFields details summary').click();page.locator('#compCamYaw').fill('25');page.locator('#compSceneApply').click();settle()
 with page.expect_download() as d:page.locator('#compSave').click()
 saved=json.loads(Path(d.value.path()).read_bytes());assert saved['scenes'][0]['layers'][2]['world']['position'][2]==1.25;assert saved['scenes'][0]['layers'][2]['world']['spin']==45;assert saved['scenes'][0]['camera']['yaw']==25
 page.locator('#compUndo').click();settle();assert float(page.locator('#compCamYaw').input_value())==-8;page.locator('#compRedo').click();settle();assert float(page.locator('#compCamYaw').input_value())==25;print('PASS world transform editing, camera editing, save and undo/redo',flush=True)
 with page.expect_download(timeout=12000) as d:page.locator('#compPNG').click()
 raw=Path(d.value.path()).read_bytes();assert struct.unpack('>II',raw[16:24])==(1920,1080);assert page.locator('#compCanvas').evaluate('(c)=>c.width')==960;print('PASS world composition PNG encoding and preview restore (mock rendering)',flush=True)
 page.locator('#compositionClose').click();assert not errors,errors;assert not remote,remote;print('PASS world composition UI, no errors or external requests',flush=True);b.close()
