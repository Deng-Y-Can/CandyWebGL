"""真实浏览器发布门槛：先验证 WebGL 2，再检查工作台、资源释放和 4.12。
运行：python tools/check_v1_browser.py --channel chrome
全101节独立绘制请另运行 check_browser.py。"""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
import argparse,sys
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT))
from start import Handler

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--channel',choices=['chrome','msedge']);ap.add_argument('--executable');ap.add_argument('--headed',action='store_true');args=ap.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                opts={'headless':not args.headed}
                if args.channel:opts['channel']=args.channel
                if args.executable:opts['executable_path']=args.executable
                b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1440,'height':900});p.set_default_timeout(12000)
                try:
                    if not p.evaluate("""() => {let g=document.createElement('canvas').getContext('webgl2');if(!g)return false;g.getExtension('WEBGL_lose_context')?.loseContext();return true;}"""):
                        raise RuntimeError('不能创建 WebGL 2 上下文，实机验收无法开始。')
                    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
                    p.goto(f'http://127.0.0.1:{server.server_port}/#4.12');p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')")
                    p.wait_for_function("document.querySelector('iframe').contentWindow.CandyLifecycle?.contextCount>0")
                    p.wait_for_function("document.querySelector('iframe').contentWindow.CandyGeometryDebug?.states.some(s=>s.stats.draws>0)")
                    p.evaluate("""() => {let w=document.querySelector('iframe').contentWindow;w.addEventListener('candy:dispose',()=>{document.body.dataset.disposed='yes'})}""")
                    p.locator('#next').click();p.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.13')");assert p.locator('body').get_attribute('data-disposed')=='yes';print('切课释放事件：PASS')
                    p.locator('#prev').click();p.wait_for_function("document.querySelector('iframe').contentWindow.CandyGeometryDebug?.states.some(s=>s.stats.draws>0)")
                    p.locator('#geometry').click();assert p.frame_locator('#experiment').locator('#candy-geometry').get_attribute('open') is not None
                    p.locator('#shader').click();assert p.frame_locator('#experiment').locator('#candy-shader-inspector').get_attribute('open') is not None
                    p.locator('#favorite').click();p.locator('#complete').click();p.reload();p.wait_for_function("document.querySelector('#progress').textContent.includes('1 / 101')");print('4.12 绘制、调试面板、学习记录持久化：PASS')
                    assert not errors,errors
                finally:b.close()
        finally:server.shutdown()
if __name__=='__main__':main()
