"""Preview 17 manual flight, cross-sector reverse, wheel, buttons, saved waypoints. Mock GL only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math
root=Path(__file__).resolve().parents[1]
mock=(root/'tests/test_simulation_browser.py').read_text().split("MOCK=r'''",1)[1].split("'''",1)[0]
html=json.loads((root/'shared/module-bundle.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])['universe']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.replace('<head>','<head><script>'+mock+'</script>',1));page.wait_for_function('window.__mockStats?.draws>5',timeout=10000)
 def cap():return page.evaluate('StudioProject.invoke("capture")')
 def ex():return cap()['explore']
 def restore(s):assert page.evaluate('(s)=>StudioProject.invoke("restore",s)',s)
 def hold(k,ms=400):page.keyboard.down(k);page.wait_for_timeout(ms);page.keyboard.up(k);page.wait_for_timeout(100)
 s=cap();assert s['explore']['speed']==120 and not s['explore']['autoLand'];s['explore'].update(position=[1050,1100,-1100],q=[0,0,0,1],speed=15000,flightStyle='direct',wheelMode='move',visited=[],travel=0);restore(s)
 page.locator('#space').focus();before=ex();hold('w');forward=ex();assert forward['position'][2]<before['position'][2]-150, (before,forward);assert len(forward['visited'])>=2,forward;hold('s');back=ex();assert back['position'][2]>forward['position'][2]+150,(forward,back);assert back['travel']>forward['travel'];page.wait_for_timeout(150);assert ex()['position']==back['position'],'direct flight did not stop';
 # Lower speed and safely test physical wheel and on-screen movement
 s=cap();s['explore'].update(position=[1050,1100,-1100],q=[0,0,0,1],speed=120);restore(s);page.locator('#space').hover(position={'x':370,'y':370});z=ex()['position'][2];page.mouse.wheel(0,-120);page.wait_for_timeout(120);z2=ex()['position'][2];assert z2<z;page.mouse.wheel(0,120);page.wait_for_timeout(120);assert abs(ex()['position'][2]-z)<.01
 page.locator('#exploreSaveMark').click();mark=ex()['bookmarks'][-1];hold('w',300);assert ex()['position'][2]<mark['position'][2];page.locator('#exploreReturn').click();assert ex()['position']==mark['position'];
 button=page.locator('[data-flight-key="s"]');button.scroll_into_view_if_needed();r=button.bounding_box();page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.down();page.wait_for_timeout(450);page.mouse.up();page.wait_for_timeout(100);assert ex()['position'][2]>mark['position'][2];
 page.locator('#exploreStop').click();z=ex()['position'][2];hold('w');assert ex()['position'][2]<z,'keyboard after focused button';
 state=cap();restore(state);assert ex()['bookmarks']==state['explore']['bookmarks'];assert ex()['wheelMode']=='move';assert ex()['flightStyle']=='direct';assert ex()['travel']==state['explore']['travel'];
 page.locator('#exploreWheelMode').select_option('speed');page.locator('#space').hover(position={'x':370,'y':370});pos=ex()['position'];speed=ex()['speed'];page.mouse.wheel(0,-120);page.wait_for_timeout(120);assert ex()['position']==pos and ex()['speed']>speed
 # Confirm a saved pose inside the clearance shell can retreat from central star.
 s=cap();radius=page.evaluate('StudioUniverseCore.sector(1289,[0,0,0]).stars[0].radius');s['explore'].update(position=[0,0,radius*1.1],q=[0,0,0,1],speed=24,autoLand=False);restore(s);page.locator('#space').focus();z=ex()['position'][2];hold('s',500);assert ex()['position'][2]>z+1
 # Orbit mode now yields to manual flight.
 page.locator('#exploreView').select_option('orbit');page.locator('#space').focus();hold('ArrowDown',350);assert ex()['viewMode']=='free'
 # Legacy save defaults and malformed navigation data rejection.
 old=json.loads((root/'examples/universe-explore.json').read_text())['state'];restore(old);assert ex()['wheelMode']=='move' and ex()['flightStyle']=='direct';bad=cap();bad['explore']['bookmarks']=[{'name':'bad','target':'bad'}];assert page.evaluate('(s)=>StudioProject.invoke("restore",s).then(()=>false,()=>true)',bad)
 assert not errors,errors;assert page.evaluate('StudioProject.invoke("release").then(s=>s.contexts===0)');print('PASS Preview17: actual forward/reverse position and sector crossing, direct stop, wheel movement/speed, held controls, focused-button keyboard, waypoints, retreat, orbit override, legacy and invalid state (mock GL)');b.close()
