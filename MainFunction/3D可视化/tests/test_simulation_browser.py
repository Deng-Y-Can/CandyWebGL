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
  page.locator(f'nav button[data-id={id}]').click();page.wait_for_function("!document.getElementById('saveProject').disabled",timeout=15000);return page.locator('#frames iframe:not([hidden])').element_handle().content_frame()
 for id in ['fluid','physics','terrain','fireworks']:
  f=openmod(id);f.wait_for_function('window.__mockStats?.draws>0');f.locator('#play').click()
  if id=='fluid':
   f.locator('#resolution').select_option('128');f.locator('#mode').select_option('smoke');f.locator('#iterations').fill('8');assert 'RGBA8' in f.locator('#info').inner_text();f.locator('#scene').click(position={'x':200,'y':150});f.wait_for_timeout(100);assert f.evaluate('StudioGL.stats()[0].Framebuffer')>=8
  if id=='physics':
   for mode in ['spring','pendulum','cloth']:f.locator('#mode').select_option(mode)
   f.locator('#wind').fill('10');f.locator('#wire').check()
  if id=='terrain':
   for mode in ['mountains','canyon','island']:f.locator('#mode').select_option(mode)
   f.locator('#resolution').select_option('48');f.locator('#seed').fill('42');f.locator('#sea').fill('0.2')
  if id=='fireworks':
   f.locator('#mode').select_option('heart');f.locator('#action').click();f.wait_for_timeout(300);f.locator('#play').click();f.locator('#trail').uncheck()
  state=f.evaluate('StudioProject.invoke("capture")');bad={**state,'mode':'invalid'};assert f.evaluate('(s)=>StudioProject.invoke("restore",s).then(()=>false,()=>true)',bad);assert f.evaluate('StudioProject.invoke("capture")')==state
  snapshots[id]=state;assert f.evaluate('(s)=>StudioProject.invoke("restore",s)',state);assert f.evaluate('StudioProject.invoke("capture")')['mode']==state['mode'];print('PASS: module controls, valid/invalid project restore',id,flush=True)
 for id,state in snapshots.items():
  f=openmod(id);f.wait_for_function('window.__mockStats?.draws>0');s=f.evaluate('StudioProject.invoke("capture")');assert s=={**state,'time':0},(id,s,state)
 page.locator('nav button[data-id=home]').click();page.wait_for_function('!navigationBusy');assert all(x['released'] and x['contexts']==0 for x in page.evaluate('window.__releases'));assert not errors,errors;assert not remote,remote;print('PASS: four new modules, switching, release, no network',flush=True);b.close()
