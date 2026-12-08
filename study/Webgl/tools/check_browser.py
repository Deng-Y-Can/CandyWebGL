"""Optional full browser smoke test. Python 3 + Playwright; use real Chrome/Edge.
Usage: python tools/check_browser.py --channel chrome
       python tools/check_browser.py --channel msedge
       python tools/check_browser.py (Playwright-managed Chromium)
The script serves the project over local HTTP, visits every lesson, checks draws,
JavaScript errors, resource errors and GL errors on draw; then tests a select,
range and checkbox if present and resizes the viewport. It is a smoke test,
not pixel-level verification or a full test of all combinations.
"""
import argparse
import contextlib
import functools
import http.server
import json
import re
from pathlib import Path
from threading import Thread
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
INSTRUMENT = r"""
(() => {
  const state = window.__candyCheck = {draws: 0, errors: [], contexts: 0};
  const canvasGet = HTMLCanvasElement.prototype.getContext;
  const seen = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
    const gl = canvasGet.call(this, type, ...args);
    if (/^(experimental-)?webgl2?$/.test(type) && gl && !seen.has(gl)) {
      seen.add(gl); state.contexts++;
      for (const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
        const original = gl[name]; if (!original) continue;
        gl[name] = function(...values) {
          original.apply(this, values); state.draws++;
          const code = this.getError(); if (code !== this.NO_ERROR) state.errors.push(`${name}: 0x${code.toString(16)}`);
        };
      }
      const getExtension = gl.getExtension;
      gl.getExtension = function(name) {
        const ext = getExtension.call(this, name);
        if (name.toLowerCase() === 'angle_instanced_arrays' && ext && !seen.has(ext)) {
          seen.add(ext);
          for (const method of ['drawArraysInstancedANGLE','drawElementsInstancedANGLE']) {
            const original = ext[method]; if (!original) continue;
            ext[method] = (...values) => {
              original.apply(ext, values); state.draws++;
              const code = gl.getError(); if (code !== gl.NO_ERROR) state.errors.push(`${method}: 0x${code.toString(16)}`);
            };
          }
        }
        return ext;
      };
    }
    return gl;
  };
})();
"""

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--channel', choices=['chrome', 'msedge'], default=None)
    ap.add_argument('--headed', action='store_true')
    ap.add_argument('--chapter', type=int, help='只验收指定章，例如 4 或 5')
    ap.add_argument('--timeout', type=int, default=10000)
    ap.add_argument('--lesson', help='指定课号，如 4.12')
    ap.add_argument('--geometry', action='store_true', help='额外验证 Alpha 10 调试叠加模式')
    args = ap.parse_args()
    lessons = sorted((p for p in ROOT.glob('*/index.html') if re.match(r'\d+\.\d+', p.parent.name)), key=lambda p: tuple(map(int, re.match(r'(\d+)\.(\d+)', p.parent.name).groups())))
    if args.chapter is not None:
        lessons = [p for p in lessons if p.parent.name.startswith(f'{args.chapter}.')]
    if args.lesson:
        lessons = [p for p in lessons if re.match(r'(\d+\.\d+)', p.parent.name).group(1) == args.lesson]
    if not lessons:
        ap.error('没有匹配的课程')
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    results = []
    try:
        with sync_playwright() as pw:
            options = {'headless': not args.headed}
            if args.channel: options['channel'] = args.channel
            browser = pw.chromium.launch(**options)
            for lesson in lessons:
                page = browser.new_page(viewport={'width': 1200, 'height': 800})
                page.add_init_script(INSTRUMENT)
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                page.on('dialog', lambda d: (errors.append(d.message), d.dismiss()))
                url = f'http://127.0.0.1:{server.server_port}/{quote(lesson.parent.name)}/index.html?v=1.0.0'
                state = {}
                try:
                    page.goto(url, wait_until='domcontentloaded', timeout=args.timeout)
                    if lesson.parent.name.startswith('9.11-'):
                        page.get_by_role('button', name='主线程渲染', exact=True).click()
                    page.wait_for_function('window.__candyCheck.draws > 0', timeout=args.timeout)
                    page.wait_for_timeout(250)
                    page.evaluate(r"""() => {for(const type of ['select','input[type=range]','input[type=checkbox]']){const el=Array.from(document.querySelectorAll(type)).find(x=>x.offsetWidth>0 && !x.disabled);if(!el)continue;if(type==='select'&&el.options.length>1)el.selectedIndex=(el.selectedIndex+1)%el.options.length;else if(type.includes('range'))el.value=(Number(el.min)+Number(el.max))/2;else if(type.includes('checkbox'))el.checked=!el.checked;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}}""")
                    page.set_viewport_size({'width': 960, 'height': 700})
                    page.wait_for_timeout(250)
                    if args.geometry:
                        page.wait_for_selector('#candy-geometry', timeout=args.timeout)
                        page.evaluate("""() => {const p=document.querySelector('#candy-geometry');p.open=true;for(const b of p.querySelectorAll('[data-f]'))if(['axes','wire','points','normals','face'].includes(b.dataset.f)&&b.getAttribute('aria-pressed')!=='true')b.click();}""")
                        page.wait_for_timeout(350)
                        check=page.evaluate("""() => ({version:window.CandyGeometryDebug?.version,contexts:window.CandyGeometryDebug?.states.length,visible:document.querySelector('#candy-geometry-overlay')?.style.display==='block',issues:window.CandyGeometryDebug?.states.map(s=>s.debugError).filter(Boolean),note:document.querySelector('.cgd-note')?.textContent})""")
                        if check.get('version')!='1.0.0' or not check.get('contexts') or not check.get('visible') or check.get('issues'):
                            errors.append('Geometry inspector: '+json.dumps(check,ensure_ascii=False))
                        page.evaluate("document.querySelector('#candy-geometry [data-reset]').click()")
                        page.wait_for_timeout(120)
                        if page.evaluate("document.querySelector('#candy-geometry-overlay').style.display")!='none': errors.append('Geometry overlay reset failed')
                    state = page.evaluate('window.__candyCheck')
                except Exception as exc:
                    errors.append(str(exc))
                    with contextlib.suppress(Exception): state = page.evaluate('window.__candyCheck')
                errors += state.get('errors', [])
                result = {'lesson': lesson.parent.name, 'draws': state.get('draws', 0), 'errors': list(dict.fromkeys(errors)), 'pass': bool(state.get('draws')) and not errors}
                results.append(result)
                print(json.dumps(result, ensure_ascii=False), flush=True)
                page.close()
            browser.close()
    finally:
        server.shutdown(); server.server_close()
        (ROOT/'browser-check-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    passed = sum(x['pass'] for x in results)
    print(f'PASS {passed}/{len(results)}')
    raise SystemExit(0 if passed == len(lessons) else 1)

if __name__ == '__main__': main()
