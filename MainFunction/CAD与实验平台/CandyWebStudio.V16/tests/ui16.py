"""Diagnostic page smoke test; no GPU substitution. Requires playwright and Chromium for test only."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
s=(root/'diagnostics16.html').read_text()
s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',s)
s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',s)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(s,wait_until='load');page.locator('#probe').click();page.wait_for_function("!document.getElementById('probe').disabled",timeout=30000);r=json.loads(page.locator('#out').inner_text());assert 'environment' in r;print('environment',r['environment']);page.locator('#gpu').click();page.wait_for_function("!document.getElementById('gpu').disabled",timeout=30000);r=json.loads(page.locator('#out').inner_text());assert 'ok' in r['gpu'];print('gpu',r['gpu']);page.locator('#cpu').click();page.wait_for_function("!document.getElementById('cpu').disabled",timeout=60000);r=json.loads(page.locator('#out').inner_text());assert all(x['match'] for x in r['cpu']['broadphase']);assert all(x['finite'] for x in r['cpu']['simulation']);assert not errors,errors;print('PASS diagnostic DOM, CPU benchmarks, honest capability results');b.close()
