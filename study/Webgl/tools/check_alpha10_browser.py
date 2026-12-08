"""Optional actual WebGL 2 integration check in installed Chrome/Edge.
Run: python tools/check_alpha10_browser.py --channel chrome
No mock or GPU success fallback. Requires Playwright and a WebGL 2-capable browser.
"""
import argparse, functools, http.server, threading
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass

def main():
 a=argparse.ArgumentParser();a.add_argument('--channel',default='chrome');a.add_argument('--executable');args=a.parse_args()
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(**({'executable_path':args.executable} if args.executable else {'channel':args.channel}),headless=True,args=['--enable-unsafe-swiftshader']);page=browser.new_page(viewport={'width':1280,'height':860});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   def visit(num):
    p=next(ROOT.glob(num+'-*/index.html'));page.goto(f'http://127.0.0.1:{server.server_port}/{quote(p.parent.name)}/index.html?v=1.0.0');page.wait_for_function('CandyShaderInspector.contexts.some(s=>s.draws.length>0)',timeout=15000);page.locator('#candy-shader-inspector summary').click();panel=page.locator('#candy-shader-inspector');panel.get_by_role('button',name='刷新当前快照').click();return panel
   panel=visit('2.1');fs=panel.get_by_label('Fragment Shader · 片元着色器');original=fs.input_value();assert 'outColor = u_color;' in original;fs.fill(original.replace('outColor = u_color;','outColor = vec4(u_color.bgr, u_color.a);'));panel.get_by_role('button',name='编译并重载（静态课程）').click();page.wait_for_function('CandyShaderInspector.contexts.some(s=>[...s.programs.values()].some(p=>p.patch?.used>0))',timeout=15000);assert page.evaluate('CandyShaderInspector.contexts.every(s=>s.gl.getParameter(s.gl.CURRENT_PROGRAM)===s.program)');page.locator('#candy-shader-inspector summary').click();panel=page.locator('#candy-shader-inspector');fs=panel.get_by_label('Fragment Shader · 片元着色器');fs.fill(original+'\nBROKEN');panel.get_by_role('button',name='编译并应用',exact=True).click();assert '编译失败' in panel.locator('.cs-notice').inner_text();assert page.evaluate('CandyShaderInspector.contexts.some(s=>[...s.programs.values()].some(p=>p.patch?.used>0))');panel.get_by_role('button',name='清除补丁并重载').click();page.wait_for_function('CandyShaderInspector.contexts.some(s=>s.draws.length>0)');assert not page.evaluate('CandyShaderInspector.contexts.some(s=>[...s.programs.values()].some(p=>p.patch))');print('PASS 2.1 actual shader reload, invalid compile, restore')
   panel=visit('2.7');panel.get_by_role('button',name='矩阵 / 空间').click();assert 'u_matrix' in panel.inner_text();print('PASS 2.7 matrix inspection')
   panel=visit('4.12');panel.get_by_role('button',name='渲染管线').click();assert '绘制调用列表' in panel.inner_text();panel.get_by_role('button',name='GPU 资源').click();assert 'FBO' in panel.inner_text();print('PASS 4.12 pipeline and resource inspection');assert not errors,errors;browser.close()
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
