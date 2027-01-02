"""Actual WebGL turn: each turn changes heading, not root position, before approach resumes."""
import os,threading,time,math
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
(base/'test-output').mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=args,env=env)
 page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{srv.server_port}/cat-home/')
 page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
 page.locator('#camera').click()
 page.locator('#feed').click();assert '2회' in page.locator('#treats').inner_text()
 page.wait_for_function("document.body.dataset.animation?.startsWith('Turn')",timeout=15000)
 samples=[];last=None;deadline=time.monotonic()+40
 while time.monotonic()<deadline:
  state=page.evaluate("""(()=>{const d=document.body.dataset;return {clip:d.animation,count:Number(d.turnCount),position:d.position,heading:Number(d.heading),safe:d.safePosition,mode:d.behavior}})()""")
  assert state['safe']=='true',state
  if state['clip'].startswith('Turn') and (not last or state['heading']!=last['heading']):
   samples.append(state)
   if len(samples) in (1,2,3,4):
    page.screenshot(path=str(base/'test-output'/f'turn-frame-{len(samples)}.png'))
   if last and last['clip'].startswith('Turn') and last['count']==state['count']:
    assert last['position']==state['position'],(last,state)
  last=state
  if state['mode']=='eating':break
  page.wait_for_timeout(150)
 assert state['mode']=='eating' and state['count']>=1,samples
 assert len(set(s['heading'] for s in samples))>=2,samples
 assert not errors,errors
 print('Real WebGL turn samples',samples)
 browser.close()
