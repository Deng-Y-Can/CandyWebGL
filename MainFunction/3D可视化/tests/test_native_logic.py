"""Chromium UI and actual application render commands with a test-only WebGL API double.
No real GPU/browser rendering claimed. Real shader verification is in test_egl.py.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,struct
from bs4 import BeautifulSoup
from playwright.sync_api import Error as PlaywrightError
root=Path(__file__).resolve().parents[1]
MOCK=r'''(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(kind!=='webgl2')return get.call(this,kind,...args);if(this.__gl)return this.__gl;
const constants=new Map(),state={draws:0,points:0,uploads:0,latest:null,batches:[]},uniforms={},buf=new Map(),vaos=new Map();let attributes={},bound,program;let seq=0;const g=new Proxy({}, {get(t,k){if(k in t)return t[k];if(typeof k!=='string')return undefined;if(/^[A-Z0-9_]+$/.test(k)){if(!constants.has(k))constants.set(k,++seq);return constants.get(k);}if(k==='getParameter')return ()=>[1,96];if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return ()=>'';if(k==='getUniformLocation')return (p,n)=>n;if(k==='getAttribLocation')return (p,n)=>n==='aPosition'?0:1;if(k==='isContextLost')return ()=>false;if(k==='getExtension')return ()=>null;if(k==='getError')return ()=>0;if(k==='checkFramebufferStatus')return ()=>g.FRAMEBUFFER_COMPLETE;if(k.startsWith('create'))return ()=>({id:++seq});if(k==='useProgram')return p=>{program=p;};if(k==='bindVertexArray')return v=>{if(!vaos.has(v))vaos.set(v,{});attributes=vaos.get(v);};if(k==='bindBuffer')return (target,b)=>{if(target===g.ARRAY_BUFFER)bound=b;};if(k==='bufferData')return (target,data)=>{if(target===g.ARRAY_BUFFER){buf.set(bound,typeof data==='number'?new Float32Array(data/4):new Float32Array(data));}};if(k==='bufferSubData')return (target,offset,data)=>{if(target===g.ARRAY_BUFFER){const dest=buf.get(bound);if(!dest||dest.length<offset/4+data.length)throw Error('invalid buffer upload');dest.set(data,offset/4);state.uploads++;}};if(k==='vertexAttribPointer')return (i,n)=>{attributes[i]={b:bound,n};};if(k.startsWith('uniform'))return (n,...v)=>{uniforms[n]=v.length===1?(typeof v[0]==='number'?v[0]:Array.from(v[0]||[])):v;};if(k==='texImage2D')return (...a)=>{const source=a[a.length-1];if(source instanceof HTMLCanvasElement&&window.__wantText)window.__atlas=source.toDataURL();};if(k==='drawArrays')return (mode,start,count)=>{state.draws++;if(window.__wantText&&mode===g.TRIANGLES&&count>3){window.__textBatch={n:count,attrs:Object.fromEntries(Object.entries(attributes).map(([i,a])=>[i,Array.from(buf.get(a.b)?.subarray(0,count*a.n)||[])])),vp:Array.from(uniforms.vp[1]),texel:uniforms.texel,material:uniforms.material};}if(mode===g.TRIANGLES&&count===3)state.batches=[];if(mode===g.POINTS){state.points=count;if(window.__wantBatch&&count>0){state.latest={n:count,attrs:Object.fromEntries(Object.entries(attributes).map(([i,a])=>[i,Array.from(buf.get(a.b)?.subarray(0,count*a.n)||[])])),uniforms:{...uniforms}};state.batches.push(state.latest);}}};if(k==='drawElements')return ()=>state.draws++;return ()=>{};}});this.__gl=g;window.__mockStats=state;return g;};})();'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files']);page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 page.add_init_script(MOCK);errors=[];remote=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http://','https://')) else None)
 try:
  page.goto((root/'index.html').as_uri());mode='file://'
 except PlaywrightError as e:
  if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):raise
  print('NOTE: file:// blocked by test environment; using actual inline resources instead',flush=True);mode='inline resources';soup=BeautifulSoup((root/'index.html').read_text(),'html.parser');scripts=[]
  for t in soup.find_all('script',src=True):scripts.append(root/t['src']);t.decompose()
  for t in soup.find_all('link',href=True):style=soup.new_tag('style');style.string=(root/t['href']).read_text();t.replace_with(style)
  page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http://','https://')) else None);page.set_content(str(soup))
  for script in scripts:
   page.add_script_tag(content=script.read_text())
   if script.name=='module-bundle.js':page.evaluate('(mock)=>{window.StudioModules=Object.freeze(Object.fromEntries(Object.entries(StudioModules).map(([k,v])=>[k,v.replace(/<head[^>]*>/i,m=>m+"<script>"+mock+"</script>")])))}',MOCK)
 assert page.locator('.module-card').count()==12
 page.evaluate('''()=>{window.__releases=[];const old=request;request=(...args)=>old(...args).then(v=>{if(args[1]==='release')window.__releases.push(v);return v;});}''')
 snapshots={}
 def openmod(id):
  if id in ['particles','drone']:
   page.locator('nav button[data-id=lab]').click();page.wait_for_function('selected==="lab" && !navigationBusy');page.locator('#particleMode').select_option(id)
  else:page.locator(f'nav button[data-id={id}]').click()
  page.wait_for_function(f'selected==="{id}" && !navigationBusy && !document.getElementById("saveProject").disabled',timeout=15000);return page.locator('#frames iframe:not([hidden])').element_handle().content_frame()
 for id in ['particles','drone','lab','director','universe','taiji','poetry','geometry']:
  f=openmod(id);f.wait_for_function('window.__mockStats?.draws>0');s=f.evaluate('StudioProject.invoke("capture")');assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',s)
  if id in ['particles','drone']:
   s['frames'][0]['text']='WEBGL';s['frames'][0]['duration']=1
   if id=='particles':s['frames'][0]['transitionType']='dissolve';s['frames'][0]['transitionDuration']=.5;s['frames'][0]['backgroundStyle']='gradient';s['frames'][0]['bgColor1']='#141d38';s['frames'][0]['bgColor2']='#030712';s['frames'][0]['motionEffect']='wave'
   s['frames'].append(dict(s['frames'][0],text='NATIVE',**({'startTime':1} if id=='drone' else {})))
   assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',s);assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']=='WEBGL';assert f.evaluate('StudioProject.invoke("preview",1)');assert f.evaluate('StudioProject.invoke("capture")')['active']==1;assert f.evaluate('StudioProject.invoke("preview",0)');f.wait_for_function('window.__mockStats.points>0');
   # Exercise real animation/transition logic. Force completion with controlled time after actual transition started.
   if id=='particles':
    f.evaluate('playAnimation();startTransition(0,1);applyTransitionEffect(particleSystems[0],particleSystems[1],.5,"dissolve",.5)');f.wait_for_timeout(70);f.evaluate('pauseAnimation()');assert f.evaluate('particleSystems.every(x=>!x||!x.geometry.attributes.opacity||x.geometry.attributes.opacity.array.every(v=>v===1))')
   else:
    f.evaluate('startPlayback()');f.wait_for_timeout(150);f.evaluate('pausePlayback()')
   f.evaluate('StudioProject.invoke("preview",0)');f.evaluate('window.__wantBatch=true');f.wait_for_function('window.__mockStats.latest?.n>0');batch=f.evaluate('window.__mockStats.latest');assert len(batch['attrs']['0'])==batch['n']*3;assert len(batch['attrs']['3'])==batch['n']*3
   if os.environ.get('DUMP_NATIVE'):Path(os.environ['DUMP_NATIVE']+id+'.json').write_text(json.dumps(batch))
  elif id=='director':
   f.locator('#seek').fill('12.5');f.locator('#track').select_option('size');f.locator('#value').fill('7');f.locator('#add').click();assert any(k['t']==12.5 and k['v']==7 for k in f.evaluate('StudioProject.invoke("capture")')['tracks']['size'])
   f.locator('#importLab').set_input_files(root/'examples/lab-cosmic.json');f.wait_for_function("document.getElementById('notice').textContent.includes('已导入')");assert len(f.evaluate('StudioProject.invoke("capture")')['assets'])==3
  elif id=='lab':f.locator('#jumpB').click();assert f.evaluate('StudioProject.invoke("capture")')['progress']==1
  elif id=='universe':
   old=json.loads((root/'examples/universe-stars.json').read_text())['state'];assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',old)
   f.locator('#toggleStarsBtn').click();assert not f.evaluate('StudioProject.invoke("capture")')['flags']['toggleStarsBtn']
   for kind in ['spiral','barred','elliptical']:f.locator('#galaxyType').select_option(kind)
   f.locator('#seed').fill('2026');f.locator('#regen').click();f.locator('#spaceMode').select_option('solar');f.locator('#focus').select_option('3');f.locator('#orbits').uncheck();f.wait_for_timeout(150);state=f.evaluate('StudioProject.invoke("capture")');assert (state['seed'],state['mode'],state['focus'],state['orbits'])==(2026,'solar',3,False)
   assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',state)
  elif id=='geometry':
   for shape in ['mobius','knot','lorenz','tesseract','sierpinski','bulb']:
    f.locator('#shape').select_option(shape);f.wait_for_timeout(80);assert f.evaluate('StudioProject.invoke("capture")')['shape']==shape
   f.locator('#shape').select_option('sierpinski');f.locator('#detail').fill('3');f.locator('#wire').check();f.locator('#play').click();assert f.evaluate('StudioProject.invoke("capture")')['detail']==3
   g=f.evaluate('StudioProject.invoke("capture")');bad=dict(g,shape='bad');assert f.evaluate('(s)=>StudioProject.invoke("restore",s).then(()=>false,()=>true)',bad)
  elif id=='taiji':f.locator('#speed').fill('90');assert f.evaluate('StudioProject.invoke("capture")')['speed']==90
  if id=='poetry':
   old={'custom':[{'title':'星河','author':'自定义','lines':['星河入梦','山海皆诗']}],'active':3,'view':{'x':0,'y':0,'distance':28},'auto':False}
   assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',old)
   assert f.evaluate('StudioProject.invoke("capture")')['art']['layout']=='sphere'
   f.locator('#title').fill('山海之间');f.locator('#text').fill('明月照山海\n清风入星河');f.locator('#apply-text').click()
   for layout in ['sphere','ring','helix','grid','wave','cube']:
    f.locator('#layout').select_option(layout);assert f.evaluate('StudioProject.invoke("capture")')['art']['layout']==layout
   for material in ['jade','gold','neon','ink']:f.locator('#material').select_option(material)
   for anim in ['still','reveal','line','float','gather','flip']:
    f.locator('#animation').select_option(anim);f.locator('#progress').fill('0.68');assert abs(f.evaluate('StudioProject.invoke("capture")')['art']['progress']-.68)<.001
   for camera in ['orbit','cinema','manual']:f.locator('#camera').select_option(camera)
   f.locator('#layout').select_option('grid');f.locator('#animation').select_option('still');f.locator('#progress').fill('1');f.locator('#material').select_option('gold');f.locator('#reset-camera').click();f.evaluate('window.__wantText=true');f.locator('#font').select_option('sans');f.locator('#font').select_option('serif');f.wait_for_function('window.__textBatch?.n>0 && !!window.__atlas');
   if os.environ.get('DUMP_TEXT'):
    Path(os.environ['DUMP_TEXT']).write_text(json.dumps(f.evaluate('({batch:window.__textBatch,atlas:window.__atlas})')))
   state=f.evaluate('StudioProject.invoke("capture")');bad=json.loads(json.dumps(state));bad['art']['layout']='bad';assert f.evaluate('(s)=>StudioProject.invoke("restore",s).then(()=>false,()=>true)',bad);assert f.evaluate('StudioProject.invoke("capture")')==state
   page.locator('#visualPreset').select_option('off');f.wait_for_function('StudioGL.stats()[0].Framebuffer===0');page.locator('#visualPreset').select_option('cinema');f.wait_for_function('StudioGL.stats()[0].Framebuffer===3');page.locator('#visualPreset').select_option('soft');print('PASS: old poetry project, six layouts, four materials, six animations, three cameras, text editing, bloom FBO toggle and invalid state rollback',flush=True)
  assert page.locator('#frames iframe').count()==1
  assert len(f.evaluate('StudioGL.stats()'))==1
  assert f.evaluate('StudioGL.stats()[0].Program')>=2
  # Capture original model/particle data for actual off-browser GLES shader readback.
  if os.environ.get('DUMP_NATIVE') and id in ['lab','director','universe']:
   f.evaluate('window.__wantBatch=true');f.wait_for_function('window.__mockStats.batches.length>0');f.wait_for_timeout(120)
   batches=f.evaluate('window.__mockStats.batches');out=[]
   for batch in batches:
    u=batch['uniforms'];attrs=batch['attrs'];out.append({'n':batch['n'],'p':attrs['0'],'c':attrs['1'],'s':attrs['2'],'o':{**{k:u[k] for k in ['rot','pan','distance','size','opacity','spin','time','twinkle']},'solid':any(v>1.5 for v in attrs['2'][1::2])}})
   Path(os.environ['DUMP_NATIVE']+id+'.json').write_text(json.dumps(out));f.evaluate('window.__wantBatch=false')
  if id=='lab':
   assert f.evaluate('ParticleSources.shapes.every(k=>{const d=ParticleSources.geometry(k);return d.pos.length===36000&&d.pos.every(Number.isFinite)})')
   f.locator('#slots button').nth(1).click();f.locator('#sourceType').select_option('image');f.locator('#sourceFile').set_input_files(root/'examples/sample-logo.png');f.wait_for_function("document.getElementById('slots').textContent.includes('sample-logo.png')")
   f.locator('#slots button').nth(2).click();f.locator('#sourceType').select_option('model');f.locator('#sourceFile').set_input_files(root/'examples/sample-pyramid.obj');f.wait_for_function("document.getElementById('slots').textContent.includes('sample-pyramid.obj')")
   raw=struct.pack('<9f3H',-1,0,0,1,0,0,0,1,0,0,1,2)
   g={'asset':{'version':'2.0'},'buffers':[{'byteLength':len(raw)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':36},{'buffer':0,'byteOffset':36,'byteLength':6}],'accessors':[{'bufferView':0,'componentType':5126,'count':3,'type':'VEC3'},{'bufferView':1,'componentType':5123,'count':3,'type':'SCALAR'}],'meshes':[{'primitives':[{'attributes':{'POSITION':0},'indices':1}]}],'nodes':[{'mesh':0,'translation':[2,1,0]}],'scenes':[{'nodes':[0]}],'scene':0}
   js=json.dumps(g).encode();js+=b' '*((-len(js))%4);buf=raw+b'\0'*((-len(raw))%4);glb=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf
   def fixture(name,data):return {'name':name,'mimeType':'application/octet-stream','buffer':data}
   f.locator('#sourceFile').set_input_files(fixture('mesh.glb',glb));f.wait_for_function("document.getElementById('slots').textContent.includes('mesh.glb')")
   g['buffers'][0]['uri']='mesh.bin';f.evaluate("document.getElementById('sourceFile').multiple=true");f.locator('#sourceFile').set_input_files([fixture('mesh.gltf',json.dumps(g).encode()),fixture('mesh.bin',raw)]);f.wait_for_function("document.getElementById('slots').textContent.includes('mesh.gltf')")
   f.locator('#sourceFile').set_input_files(fixture('bad.obj',b'garbage'));f.wait_for_function("document.getElementById('notice').textContent.includes('导入失败')");assert 'mesh.gltf' in f.locator('#slots').inner_text();print('PASS: nine geometry sources, transparent PNG, OBJ, GLB, glTF/BIN, invalid asset rollback',flush=True)
  snapshots[id]=f.evaluate('StudioProject.invoke("capture")')
  # Malformed top-level restore must reject without replacing the current work.
  assert f.evaluate('StudioProject.invoke("restore",null).then(()=>false,()=>true)')
  assert page.locator('#error').is_hidden(),page.locator('#errorText').inner_text();print('PASS (test-double):',id,'offline entry, actual render commands, capture/restore',flush=True)
 # Revisit all modules and verify edits persisted in session while only one context is live.
 for id in ['particles','drone','lab','director','universe','taiji','poetry','geometry']:
  f=openmod(id);s=f.evaluate('StudioProject.invoke("capture")');old=snapshots[id]
  if id in ['particles','drone']:assert s['frames']==old['frames'] and s['active']==old['active']
  elif id=='lab':assert s['slots']==old['slots'] and s['progress']==old['progress']
  elif id=='director':assert s['tracks']==old['tracks'] and s['assets']==old['assets']
  elif id=='universe':assert s['flags']==old['flags'] and s['quality']==old['quality']
  elif id=='taiji':assert s==old
  elif id=='geometry':assert s==old
  else:assert s['custom']==old['custom'] and s['active']==old['active']
  assert page.locator('#frames iframe').count()==1
 print('PASS: repeated switch restores saved parameters; one active iframe',flush=True)
 # Unified frame editor history and message-based controls.
 f=openmod('particles');page.locator('#readFrame').click();page.wait_for_function('!document.getElementById("frameFields").disabled');page.locator('#frameText').fill('统一编辑测试');page.locator('#applyFrame').click();page.wait_for_function('!document.getElementById("undo").disabled');assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']=='统一编辑测试';page.locator('#undo').click();page.wait_for_function('!document.getElementById("redo").disabled');assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']==snapshots['particles']['frames'][0]['text'];page.locator('#redo').click();page.wait_for_function('!document.getElementById("undo").disabled');assert f.evaluate('StudioProject.invoke("capture")')['frames'][0]['text']=='统一编辑测试'
 page.locator('#resetCommon').click();page.wait_for_function('!document.getElementById("saveProject").disabled');page.locator('#playCommon').click();page.wait_for_function('!document.getElementById("saveProject").disabled');f.evaluate('StudioProject.invoke("capture")');print('PASS: public frame editor undo/redo and common controls',flush=True)
 # Parent-level cross-module project import and synthetic context-loss recovery.
 page.on('dialog',lambda dialog:dialog.accept());page.locator('#projectFile').set_input_files(root/'examples/taiji-compound.json');page.wait_for_function('selected==="taiji" && !document.getElementById("saveProject").disabled');f=page.locator('#frames iframe').element_handle().content_frame();s=f.evaluate('StudioProject.invoke("capture")');assert s['mode']=='all'
 page.locator('#renderQuality').select_option('low');f.wait_for_timeout(100);f.evaluate('document.querySelector("canvas").dispatchEvent(new Event("webglcontextlost",{cancelable:true}))');page.locator('#recover').wait_for(state='visible');assert not f.evaluate('StudioRuntime.active');page.locator('#recover').click();page.wait_for_function('document.getElementById("error").hidden && !document.getElementById("saveProject").disabled');f=page.locator('#frames iframe').element_handle().content_frame();assert f.evaluate('StudioProject.invoke("capture")')==s
 with page.expect_download() as dl:page.locator('#shot').click()
 assert Path(dl.value.path()).read_bytes().startswith(b'\x89PNG')
 page.locator('nav button[data-id=home]').click();page.wait_for_function('selected==="home" && !navigationBusy');assert page.locator('#frames iframe').count()==0
 releases=page.evaluate('window.__releases');assert len(releases)>=15 and all(x['released'] and x['contexts']==0 for x in releases),releases
 print('PASS: cross-module import, synthetic context recovery, PNG download path, explicit release acknowledgements',len(releases),flush=True)
 # Ensure no network request, no missing library or UI error.
 assert not remote,remote;assert not errors,errors
 print('PASS:',mode,'eight non-audio module routes, zero network requests, no JS errors (test-only WebGL API double)',flush=True);b.close()
