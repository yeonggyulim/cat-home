"""Actual mobile WebGL: settle, doze on pad, wake for a single care action."""
import os,threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1];os.chdir(base/'dist')
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/cat-home/'):path=path[len('/cat-home'):]
  return super().translate_path(path)
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start()
env=dict(os.environ)
if os.environ.get('CHROMIUM_LIB_DIR'):env['LD_LIBRARY_PATH']=os.environ['CHROMIUM_LIB_DIR']
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=args,env=env)
 page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{srv.server_port}/cat-home/')
 page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
 page.evaluate('Math.random=()=>.3')
 page.wait_for_function("document.body.dataset.behavior==='settling' && document.body.dataset.animation==='LieDown'",timeout=40000)
 page.wait_for_function("document.body.dataset.behavior==='doze' && document.body.dataset.animation==='Doze' && Number(document.body.dataset.blink)>.9",timeout=10000)
 x,z=map(float,page.locator('body').get_attribute('data-position').split(','))
 assert abs(x+.69)<.02 and abs(z-.78)<.02
 assert page.locator('body').get_attribute('data-safe-position')=='true'
 (base/'test-output').mkdir(exist_ok=True)
 page.screenshot(path=str(base/'test-output'/'kitten-sleep-pad.png'))
 assert '3회' in page.locator('#treats').inner_text()
 page.locator('#feed').click()
 page.wait_for_function("document.body.dataset.behavior==='waking' && document.body.dataset.animation==='WakeUp'",timeout=10000)
 page.screenshot(path=str(base/'test-output'/'kitten-waking.png'))
 assert '2회' in page.locator('#treats').inner_text()
 page.wait_for_function("document.body.dataset.behavior==='eating'",timeout=50000)
 page.wait_for_function("!document.getElementById('feed').disabled",timeout=30000)
 assert '2회' in page.locator('#treats').inner_text()
 care=page.evaluate("JSON.parse(localStorage.getItem('cat-home-v1')).care")
 assert care['fed']==1
 assert not errors,errors
 print('settle→doze on pad→wake→feed; one treat, one care event, actual WebGL',care)
 browser.close()
