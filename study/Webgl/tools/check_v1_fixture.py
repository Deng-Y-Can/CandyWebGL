"""Chromium DOM regression with inline project UI and explicit iframe fixture.
HTTP navigation is blocked in some sandboxes; no claim about actual WebGL.
"""
from pathlib import Path
import json, argparse, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--executable',default='/usr/bin/chromium');ap.add_argument('--screenshot');args=ap.parse_args()
    html=(ROOT/'index.html').read_text();html=re.sub(r'<link rel="stylesheet" href="assets/beta-shell.css[^>]*>','<style>'+ (ROOT/'assets/beta-shell.css').read_text()+'</style>',html)
    html=re.sub(r'<script defer src="assets/(?:beta-(?:courses|shell)|release-(?:core|compat)).js[^>]*></script>','',html)
    source=next(ROOT.glob('4.12*/aa-alpha5.js')).read_text();
    fixture='''<!doctype html><html><body style="margin:0;background:#102329;color:#b8d7d0;font:14px system-ui;display:grid;place-items:center;height:100vh"><div style="text-align:center"><div style="font-size:24px;margin-bottom:8px">WebGL 实验窗口</div><span>界面测试占位 · 未执行 WebGL 渲染</span></div><details id="candy-geometry" style="position:absolute;bottom:10px;right:10px;background:#20373c;padding:10px"><summary>几何调试</summary>模拟面板</details><details id="candy-shader-inspector" style="position:absolute;bottom:10px;left:10px;background:#20373c;padding:10px"><summary>GLSL / 管线</summary>模拟面板</details></body></html>'''
    mock='''<script>const memory={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>memory[k]??null,setItem:(k,v)=>memory[k]=v}});const mockSource=SOURCE;window.fetch=async()=>({ok:true,text:async()=>mockSource});const f=document.getElementById('experiment');Object.defineProperty(f,'src',{get(){return this.dataset.actual||''},set(v){this.dataset.actual=v;this.srcdoc=FIXTURE}});</script>'''.replace('SOURCE',json.dumps(source,ensure_ascii=False).replace('</','<\\/')).replace('FIXTURE',json.dumps(fixture,ensure_ascii=False))
    # Use actual shell and course data; only storage, source transport and iframe are substituted.
    payload=html.replace('</body>',mock+'<script>'+ (ROOT/'assets/beta-courses.js').read_text()+'</script><script>'+ (ROOT/'assets/release-core.js').read_text()+'</script><script>'+ (ROOT/'assets/release-compat.js').read_text()+'</script><script>'+ (ROOT/'assets/beta-shell.js').read_text()+'</script></body>')
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.executable,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1536,'height':960});p.set_default_timeout(6000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content(payload);p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('1.1')");assert 'study.zip' not in p.locator('body').inner_text();assert '改编' not in p.locator('body').inner_text();print('初始路由与主界面：PASS')
        p.locator('#search').fill('抗锯齿');assert p.locator('#course-tree a[href="#4.12"]').count()==1;p.locator('#course-tree a[href="#4.12"]').click();p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')");p.locator('#search').fill('');print('搜索与课程跳转：PASS')
        p.locator('#favorite').click();p.locator('#complete').click();assert p.locator('#progress').inner_text()=='学习进度 1 / 101';p.locator('[data-filter="saved"]').click();assert p.locator('#course-tree a').count()==1;assert p.evaluate("JSON.parse(memory['candy.webgl.beta1']).done.includes('4.12')");print('收藏、学习进度、存储写入（模拟）：PASS')
        p.locator('[data-tab="source"]').click();p.wait_for_function("document.querySelector('#doc-content pre')?.textContent.includes('renderbufferStorageMultisample')");p.locator('[data-tab="task"]').click();assert p.locator('#doc-content li').count()==3;print('源码与实验讲义：PASS')
        p.locator('#theme').select_option('light');assert p.locator('html').get_attribute('data-theme')=='light';p.locator('#theme').select_option('jade');print('主题切换：PASS')
        p.locator('#next').click();p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.13')");p.locator('#prev').click();p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')");print('前后导航：PASS')
        child=p.frame_locator('#experiment');child.locator('#candy-geometry').wait_for(state='attached');p.locator('#geometry').click();assert child.locator('#candy-geometry').get_attribute('open') is not None;p.locator('#shader').click();assert child.locator('#candy-shader-inspector').get_attribute('open') is not None;assert child.locator('#candy-geometry').get_attribute('open') is None;p.locator('#shader').click();print('调试面板互斥（模拟子页面）：PASS')
        p.locator('#focus').click();assert 'nav-hidden' in p.locator('#workspace').get_attribute('class');p.locator('#focus').click();p.locator('[data-filter="all"]').click();p.locator('[data-tab="learn"]').click();print('专注模式：PASS')
        p.locator('#settings').click();p.locator('#check-compat').click();assert 'WebGL 2' in p.locator('#compat-results').inner_text();print('环境检查面板：PASS')
        p.on('dialog',lambda d:d.accept());p.locator('#progress-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':json.dumps({'format':'candy-webgl-progress','schema':1,'done':['1.1','invalid'],'favorites':['1.2'],'theme':'dark'}).encode()});p.wait_for_function("document.getElementById('settings-status').textContent.includes('已合并')");assert p.locator('#progress').inner_text()=='学习进度 2 / 101';print('备份导入及合并：PASS')
        p.locator('#progress-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{invalid'});p.wait_for_function("document.getElementById('settings-status').textContent.includes('导入失败')");print('无效备份保护：PASS')
        with p.expect_download() as download:p.locator('#export-progress').click()
        assert download.value.suggested_filename=='candy-webgl-progress.json';print('备份导出：PASS');p.locator('#settings-close').click();p.locator('#theme').select_option('jade')
        if args.screenshot:p.screenshot(path=args.screenshot)
        # Resize and explicitly hide the mobile overlays before testing layout.
        p.set_viewport_size({'width':390,'height':844});p.locator('#focus').click();assert p.evaluate('document.documentElement.scrollWidth <= innerWidth');p.locator('#toggle-nav').click();assert p.locator('#sidebar').is_visible();print('窄屏布局、目录开关：PASS')
        print('WebGL2 context:',p.evaluate("Boolean(document.createElement('canvas').getContext('webgl2'))"));assert not errors,errors;b.close()
if __name__=='__main__':main()
