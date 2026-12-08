"""Browser-specific Alpha 10 checks (actual WebGL2 required). Run with Chrome/Edge."""
import argparse, functools, http.server, json
from pathlib import Path
from threading import Thread
from urllib.parse import quote
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    p=argparse.ArgumentParser();p.add_argument('--channel',choices=['chrome','msedge']);p.add_argument('--headed',action='store_true');p.add_argument('--timeout',type=int,default=15000);args=p.parse_args()
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start();results=[]
    try:
        with sync_playwright() as pw:
            opts={'headless':not args.headed};
            if args.channel:opts['channel']=args.channel
            browser=pw.chromium.launch(**opts)
            for lesson in ['9.9','9.10','9.11','9.12']:
                page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));folder=next(ROOT.glob(lesson+'-*'));result={'lesson':lesson,'pass':False}
                try:
                    page.goto(f'http://127.0.0.1:{server.server_port}/{quote(folder.name)}/index.html?v=1.0.0',timeout=args.timeout)
                    info=page.locator('.engine-info');info.wait_for(timeout=args.timeout)
                    def wait(s):page.wait_for_function('(s)=>document.querySelector(".engine-info")?.textContent.includes(s)',arg=s,timeout=args.timeout)
                    if lesson=='9.9':
                        wait('CPU 提交');page.wait_for_timeout(1000);result['details']=info.inner_text();result['gpu_query_supported']='扩展不支持' not in result['details']
                        if result['gpu_query_supported']:page.wait_for_function('()=>/GPU [0-9.]+ ms/.test(document.querySelector(".engine-info").textContent)',timeout=args.timeout)
                    elif lesson=='9.10':
                        page.get_by_role('button',name='读取画布中心').click();wait('选中 ID 2');page.locator('#controls select').first.select_option('同步 readPixels');page.get_by_role('button',name='读取画布中心').click();wait('等待 0 帧');wait('选中 ID 2')
                    elif lesson=='9.11':
                        wait('画布已转移');page.wait_for_function('()=>/绘制调用 [1-9]/.test(document.querySelector(".engine-info").textContent)',timeout=args.timeout);page.get_by_role('button',name='主线程渲染',exact=True).click();wait('执行位置：主线程');page.get_by_role('button',name='Worker 渲染',exact=True).click();wait('画布已转移');page.wait_for_function('()=>/绘制调用 [1-9]/.test(document.querySelector(".engine-info").textContent)',timeout=args.timeout)
                    else:
                        wait('GPU资源代数 1');lose=page.get_by_role('button',name='模拟上下文丢失');restore=page.get_by_role('button',name='恢复上下文');
                        if lose.is_disabled():raise RuntimeError('WEBGL_lose_context 不支持，主动恢复测试未执行')
                        page.get_by_role('button',name='切换配色').click();wait('CPU 配色 0.75');lose.click();wait('状态：已丢失');restore.click();wait('GPU资源代数 2');wait('恢复事件 1');wait('CPU 配色 0.75');page.wait_for_function('()=>/绘制调用 [1-9]/.test(document.querySelector(".engine-info").textContent)',timeout=args.timeout)
                    result['details']=info.inner_text();result['pass']=not errors
                except Exception as e:errors.append(str(e))
                result['errors']=errors;results.append(result);print(json.dumps(result,ensure_ascii=False),flush=True);page.close()
            browser.close()
    finally:server.shutdown();server.server_close();(ROOT/'engine9-browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    raise SystemExit(0 if all(r['pass'] for r in results) else 1)
if __name__=='__main__':main()
