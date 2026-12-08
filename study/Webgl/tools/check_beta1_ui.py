"""Beta 1 工作台的浏览器界面回归；不把此测试视为 WebGL 绘制验收。"""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import argparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--channel');ap.add_argument('--executable');ap.add_argument('--screenshot');args=ap.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
            if args.channel:opts['channel']=args.channel
            if args.executable:opts['executable_path']=args.executable
            browser=pw.chromium.launch(**opts); page=browser.new_page(viewport={'width':1536,'height':960});page.set_default_timeout(10000)
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/#1.1');page.locator('#lesson-title').wait_for();assert '1.1' in page.locator('#lesson-title').inner_text();print('初始路由 / 课程讲义：PASS')
            assert 'study.zip' not in page.locator('body').inner_text();assert '改编' not in page.locator('body').inner_text()
            page.locator('#search').fill('抗锯齿');assert page.locator('#course-tree a[href="#4.12"]').count()==1;page.locator('#course-tree a[href="#4.12"]').click();page.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')");page.locator('#search').fill('');print('课程搜索 / 路由：PASS')
            page.locator('#favorite').click();page.locator('#complete').click();assert page.locator('#progress').inner_text()=='学习进度 1 / 101';page.locator('[data-filter="saved"]').click();assert page.locator('#course-tree a').count()==1
            page.locator('[data-tab="source"]').click();page.wait_for_function("document.querySelector('#doc-content pre')?.textContent.includes('renderbufferStorageMultisample')");print('收藏 / 进度 / 源码：PASS')
            page.locator('#theme').select_option('light');assert page.locator('html').get_attribute('data-theme')=='light';page.reload();page.wait_for_function("document.querySelector('#progress').textContent.includes('1 / 101')");assert page.locator('html').get_attribute('data-theme')=='light';print('本地持久化 / 主题：PASS')
            page.locator('#next').click();page.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.13')");assert '4.13' in page.locator('#standalone').get_attribute('href');page.locator('#prev').click();page.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')")
            child=page.frame_locator('#experiment');child.locator('#candy-geometry').wait_for(state='attached');page.locator('#geometry').click();assert child.locator('#candy-geometry').get_attribute('open') is not None;page.locator('#shader').click();assert child.locator('#candy-shader-inspector').get_attribute('open') is not None;assert child.locator('#candy-geometry').get_attribute('open') is None;page.locator('#shader').click();print('前后导航 / 调试窗口互斥：PASS')
            page.locator('#focus').click();assert 'nav-hidden' in page.locator('#workspace').get_attribute('class');page.locator('#focus').click();page.locator('#theme').select_option('jade');page.locator('[data-tab="learn"]').click();print('专注模式：PASS')
            # 真实浏览器的上下文探测；不替代逐节渲染测试。
            result=page.evaluate("Boolean(document.createElement('canvas').getContext('webgl2'))");print('WebGL 2 上下文可创建：',result)
            if args.screenshot:page.screenshot(path=args.screenshot)
            page.set_viewport_size({'width':390,'height':844});page.reload();page.wait_for_function("document.querySelector('#lesson-title').textContent.startsWith('4.12')");assert 'nav-hidden' in page.locator('#workspace').get_attribute('class');page.locator('#toggle-nav').click();assert page.locator('#sidebar').is_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('移动端布局 / 目录开关：PASS')
            print('页面异常（含子课程环境异常）：',errors);browser.close()
    finally: server.shutdown();server.server_close()
if __name__=='__main__':main()
