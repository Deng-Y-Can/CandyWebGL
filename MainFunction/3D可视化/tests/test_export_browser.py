"""输出流程：实际 Chromium PNG/MediaRecorder/Web Audio；场景使用测试专用 WebGL 替身。
真实浏览器 WebGL 不可用时，不声称画面通过GPU验收。替身绘制彩条仅用于验证编码。
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import json,os,re,struct,subprocess,tempfile
root=Path(__file__).resolve().parents[1]
mock=(root/'tests/test_simulation_browser.py').read_text().split("MOCK=r'''",1)[1].split("'''",1)[0]
mock=mock.replace("if(k==='getParameter')return ()=>[1,96];", "if(k==='getParameter')return q=>q===g.MAX_VIEWPORT_DIMS?[4096,4096]:q===g.ALIASED_POINT_SIZE_RANGE?[1,96]:4096;")
# 仅测试替身用 Canvas 2D 彩条生成可编码帧，不属于任何生产模块。
mock=mock.replace('if(this.__gl)return this.__gl;', 'if(this.__gl)return this.__gl;const fixture=get.call(this,"2d"),canvas=this;')
mock=mock.replace('state.draws++;if(window.__wantText', 'state.draws++;if(fixture&&mode===g.TRIANGLES&&count===3){fixture.fillStyle="#0a1728";fixture.fillRect(0,0,canvas.width,canvas.height);fixture.fillStyle="hsl("+(state.draws*7%360)+",80%,55%)";fixture.fillRect(canvas.width*.15,canvas.height*.2,canvas.width*.7,canvas.height*.6);}if(window.__wantText')
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']);page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 errors=[];remote=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http://','https://')) else None)
 soup=BeautifulSoup((root/'index.html').read_text(),'html.parser');scripts=[]
 for t in soup.find_all('script',src=True):scripts.append(root/t['src']);t.decompose()
 for t in soup.find_all('link',href=True):style=soup.new_tag('style');style.string=(root/t['href']).read_text();t.replace_with(style)
 page.set_content(str(soup))
 for script in scripts:
  page.add_script_tag(content=script.read_text())
  if script.name=='module-bundle.js':page.evaluate('(mock)=>{window.StudioModules=Object.freeze(Object.fromEntries(Object.entries(StudioModules).map(([k,v])=>[k,v.replace(/<head[^>]*>/i,m=>m+"<script>"+mock+"</script>")])))}',mock)
 def openmod(id):
  page.locator(f'nav button[data-id={id}]').click();page.wait_for_function("!document.getElementById('saveProject').disabled",timeout=15000);f=page.locator('#frames iframe').element_handle().content_frame();f.wait_for_function('window.__mockStats?.draws>0');return f
 def pngdims(data):
  assert data[:8]==b'\x89PNG\r\n\x1a\n';return struct.unpack('>II',data[16:24])
 def configure(w,h):
  page.locator('#exportWidth').fill(str(w));page.locator('#exportHeight').fill(str(h));
 for id in ([] if os.environ.get('VIDEO_ONLY') else ['particles','drone','lab','director','poetry','universe','geometry','shader','fluid','physics','terrain','fireworks','taiji','music']):
  f=openmod(id);page.locator('#exportOpen').click();page.wait_for_function("!document.getElementById('exportPNG').disabled");configure(320,240)
  with page.expect_download(timeout=15000) as d:page.locator('#exportPNG').click()
  assert pngdims(Path(d.value.path()).read_bytes())==(320,240),id
  page.wait_for_function("!document.getElementById('exportClose').disabled");page.locator('#exportClose').click();f.wait_for_function('!Array.from(document.querySelectorAll("canvas")).some(c=>c.style.objectFit==="contain")');print('PASS PNG output / preview restoration:',id,flush=True)
 # V0.9.4：PNG 序列、标准 ZIP 校验、恢复导演台绝对时间。
 import zipfile,io
 f=openmod('director');f.locator('#seek').fill('6.5');f.wait_for_timeout(180);draws=f.evaluate('window.__mockStats.draws');f.wait_for_timeout(250);assert f.evaluate('window.__mockStats.draws')==draws,'paused director still drawing';print('PASS paused director on-demand draw',flush=True);before=f.evaluate('StudioProject.invoke("capture")');page.locator('#exportOpen').click();page.wait_for_function("!document.getElementById('exportPNG').disabled");configure(320,240);page.locator('#exportSeconds').fill('1');page.locator('#exportFps').select_option('24');page.wait_for_function("!document.getElementById('exportSequence').disabled");
 with page.expect_download(timeout=30000) as d:page.locator('#exportSequence').click()
 with zipfile.ZipFile(io.BytesIO(Path(d.value.path()).read_bytes())) as z:
  assert z.testzip() is None;meta=json.loads(z.read('manifest.json'));assert meta['frames']==24 and meta['fps']==24;assert len(z.namelist())==25;assert all(pngdims(z.read(n))==(320,240) for n in z.namelist() if n.endswith('.png'))
 page.wait_for_function('!projectBusy');after=f.evaluate('StudioProject.invoke("capture")');assert before['time']==after['time'];page.locator('#exportClose').click();print('PASS director 24-frame ZIP / CRC / PNG dimensions / restored time',flush=True)
 result=f.evaluate('''async()=>{const before=await StudioProject.invoke('capture');const p=StudioProject.invoke('export-sequence',{width:320,height:240,fps:60,seconds:4}).then(()=>false,()=>true);setTimeout(()=>StudioProject.invoke('export-sequence-cancel'),0);const cancelled=await p,after=await StudioProject.invoke('capture');return cancelled&&before.time===after.time&&!document.body.inert;}''');assert result;print('PASS cancelled sequence restores time and editability',flush=True)
 # 音乐实际音轨和视频编码测试；画面仍由测试替身提供。
 f=openmod('music');f.locator('#play').click();f.wait_for_timeout(500);page.locator('#exportOpen').click();page.wait_for_function("!document.getElementById('exportPNG').disabled");configure(360,640)
 page.locator('#exportBitrate').fill('2');page.locator('#exportSeconds').fill('4');page.locator('#exportFormat').select_option('webm');page.locator('#exportAudio').check();
 page.locator('#exportRecord').click();page.wait_for_function("!document.getElementById('exportStop').disabled",timeout=15000);assert page.evaluate("projectBusy")
 assert not page.evaluate("open('taiji')")
 page.wait_for_timeout(1100);page.locator('#exportPause').click();page.wait_for_function("document.getElementById('exportPause').textContent==='继续录制'");page.wait_for_timeout(400);page.locator('#exportPause').click();page.wait_for_timeout(1100)
 with page.expect_download(timeout=15000) as d:page.locator('#exportStop').click()
 out=Path(tmp)/'music.webm';d.value.save_as(out);meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(out)]));video=next(s for s in meta['streams'] if s['codec_type']=='video');audio=next(s for s in meta['streams'] if s['codec_type']=='audio');assert (video['width'],video['height'])==(360,640);assert audio['codec_name'];print('PASS actual WebM video + audio tracks:',video['codec_name'],audio['codec_name'],out.stat().st_size,flush=True)
 # 验证音轨非纯静音（解码 PCM）。
 pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(out),'-map','0:a:0','-f','s16le','-ac','1','-ar','8000','-']);assert len(pcm)>5000 and max(abs(x[0]) for x in struct.iter_unpack('<h',pcm))>100
 print('PASS actual non-silent synthesized audio track',flush=True)
 page.wait_for_function('!projectBusy');page.locator('#exportClose').click();f=openmod('taiji');page.locator('#exportOpen').click();page.wait_for_function("!document.getElementById('exportPNG').disabled");configure(3840,2160)
 with page.expect_download(timeout=20000) as d:page.locator('#exportPNG').click()
 assert pngdims(Path(d.value.path()).read_bytes())==(3840,2160);print('PASS 4K PNG dimensions',flush=True)
 page.wait_for_function('!projectBusy');configure(320,240);page.locator('#exportSeconds').fill('1');page.locator('#exportBitrate').fill('2');page.locator('#exportFormat').select_option('webm');
 with page.expect_download(timeout=15000) as d:page.locator('#exportRecord').click()
 out=Path(tmp)/'silent.webm';d.value.save_as(out);meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(out)]));assert len(meta['streams'])==1 and meta['streams'][0]['codec_type']=='video';print('PASS automatic stop on static scene, silent recording',flush=True)
 page.wait_for_function('!projectBusy');
 if f.evaluate('StudioExport.formats(false).some(m=>m.startsWith("video/mp4"))'):
  page.locator('#exportFormat').select_option('mp4');page.locator('#exportSeconds').fill('1');configure(320,240)
  with page.expect_download(timeout=15000) as d:page.locator('#exportRecord').click()
  out=Path(tmp)/'silent.mp4';d.value.save_as(out);meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(out)]));assert meta['streams'][0]['codec_type']=='video' and meta['streams'][0]['width']==320;print('PASS actual MP4 encoding:',meta['streams'][0]['codec_name'],flush=True)
 page.wait_for_function('!projectBusy');configure(3840,3840);assert page.locator('#exportPNG').is_disabled();assert f.evaluate('StudioProject.invoke("export-png",{width:3840,height:3840}).then(()=>false,()=>true)');assert not errors,errors;assert not remote,remote;print('PASS size validation, no external requests, no page errors',flush=True);b.close()
