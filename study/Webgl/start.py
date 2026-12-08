#!/usr/bin/env python3
"""Candy WebGL 本地启动器（Python 3，无第三方依赖）。"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Timer
import argparse
import webbrowser

ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # 开发教学项目不使用长期缓存，避免旧版本脚本与新版页面混用。
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def list_directory(self, path):
        self.send_error(403, 'Directory listing is disabled')
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8120)
    parser.add_argument('--no-browser', action='store_true', help='不自动打开浏览器')
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error('端口必须在 0–65535 范围内')
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), partial(Handler, directory=str(ROOT)))
    except OSError as e:
        parser.exit(1, f'启动失败：{e}\n可以用 --port 8121 指定其他端口。\n')
    with server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'Candy WebGL V1.0\n{url}\n按 Ctrl+C 停止。', flush=True)
        if not args.no_browser:
            timer = Timer(.3, lambda: webbrowser.open(url)); timer.daemon = True; timer.start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('\n服务已停止。')

if __name__ == '__main__':
    main()
