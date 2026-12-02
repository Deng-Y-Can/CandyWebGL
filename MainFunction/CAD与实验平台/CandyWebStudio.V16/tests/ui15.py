from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
def inline(name):
 s=(root/name).read_text();s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',s);s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',s);return s
host=inline('studio15.html');pages=json.dumps({'model':inline('model15.html'),'science':inline('science15.html')},ensure_ascii=False).replace('<','\\u003c');host=host.replace("f.src=d.kind==='model'?'model15.html':'science15.html'", "f.srcdoc=("+pages+")[d.kind]")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1600,'height':1000},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.set_content(host,wait_until='load');print('title',page.title(),'status',page.locator('#status15').inner_text(timeout=3000));page.wait_for_timeout(800)
 f=page.frame_locator('iframe:not([hidden])');print('science',f.locator('#status').inner_text(timeout=5000));f.locator('#mode').select_option('pid');f.locator('#p_kp').fill('30');f.locator('#apply').click();page.wait_for_timeout(100);assert 'Undo 2' in page.locator('#history15').inner_text(),page.locator('#history15').inner_text();page.locator('[data-cmd=undo]').click();assert f.locator('#p_kp').input_value()=='20';page.locator('[data-cmd=redo]').click();assert f.locator('#p_kp').input_value()=='30'
 page.locator('#documents button').first.click();f=page.frame_locator('iframe:not([hidden])');f.locator('[data-action=rectangle]').click();f.locator('[data-action=extrude]').click();assert f.locator('#tree button').count()==2
 f.locator('#color15').fill('#aabbcc');f.locator('#material15').click();page.locator('[data-cmd=undo]').click();assert f.locator('#tree button').count()==2
 page.locator('[data-cmd=newModel]').click();page.wait_for_timeout(300);page.locator('[data-cmd=link]').click();page.locator('#dialogButtons button').last.click();page.wait_for_timeout(300);assert page.locator('#links p').count()==1,page.locator('#status15').inner_text()
 # link dialog defaults target second model; current new doc has link mesh
 f=page.frame_locator('iframe:not([hidden])');assert f.locator('#tree button').count()==1;f.locator('#tree button').first.click();f.locator('[data-action=fromcad]').click();assert f.locator('#tree button').count()==2
 with page.expect_download() as d:page.locator('[data-cmd=save]').click()
 project=json.loads(Path(d.value.path()).read_text());assert project['format']=='CandyStudioProject-1' and len(project['documents'])==3;assert project['documents'][1]['payload']['params']['kp']==30;assert len(project['links'])==1
 page.wait_for_timeout(1000);print('storage',page.locator('#storage15').inner_text());page.locator('[data-cmd=open]').evaluate('(e)=>e.click()');page.locator('#file15').set_input_files({'name':'project.json','mimeType':'application/json','buffer':json.dumps(project).encode()});page.wait_for_timeout(500);assert page.locator('#links p').count()==1;assert page.locator('#documents .item').count()==3
 print('errors',errors);assert not errors,errors;print('PASS srcdoc same-origin editors, project undo/redo, linked mesh -> rigid body, save/reopen')
 b.close()

