import os,sys,threading,time
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from pathlib import Path
base=Path(__file__).resolve().parents[1]
os.chdir(base/'dist')
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/cat-home/'):path=path[len('/cat-home'):]
  return super().translate_path(path)
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/cat-home/'
env=dict(os.environ)
if os.environ.get('CHROMIUM_LIB_DIR'): env['LD_LIBRARY_PATH']=os.environ['CHROMIUM_LIB_DIR']
exe=os.environ.get('CHROMIUM_EXECUTABLE')
(base/'test-output').mkdir(exist_ok=True)
errors=[]
with sync_playwright() as p:
 args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 browser=p.chromium.launch(executable_path=exe,args=args,env=env,headless=True)
 for width in (320,390,430):
  page=browser.new_page(viewport={'width':width,'height':900},device_scale_factor=1)
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('console',lambda e: print('CONSOLE',e.type,e.text[:300]) if e.type in ('error','warning') else None)
  page.add_init_script("localStorage.setItem('cat-home-graphics','photo')")
  page.goto(url);page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  page.wait_for_timeout(600)
  print('width',width,'ready',page.locator('body').get_attribute('data-render-mode'),'skins',page.locator('body').get_attribute('data-skin-count'),'clips',page.locator('body').get_attribute('data-clips'), 'canvas',page.locator('canvas').count(),'photo',page.locator('.fallbackCat').count(), 'overflow',page.evaluate('document.documentElement.scrollWidth>innerWidth'))
  assert page.locator('canvas').count()==1 and page.locator('.fallbackCat').count()==0
  assert page.locator('body').get_attribute('data-skin-count') and int(page.locator('body').get_attribute('data-skin-count'))>=6
  assert page.locator('body').get_attribute('data-clips')=='Idle,Walk,Trot,Run,Sit,Meow' or set(page.locator('body').get_attribute('data-clips').split(','))=={'Idle','Walk','Trot','Run','Sit','Meow'}
  assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
  page.screenshot(path=str(base/'test-output'/f'kitten-3d-{width}.png'))
  if width==390:
   page.locator('#camera').click();page.wait_for_timeout(1400)
   page.screenshot(path=str(base/'test-output'/'kitten-3d-close.png'))
   before=page.locator('#treats').inner_text();print('treat before',before)
   page.locator('#feed').click();assert '2회' in page.locator('#treats').inner_text()
   page.wait_for_function("document.body.dataset.animation==='Walk'||document.body.dataset.animation==='Run'",timeout=20000)
   page.wait_for_function("!document.getElementById('feed').disabled",timeout=35000)
   print('feed complete',page.locator('#h-val').inner_text(),page.locator('#treats').inner_text())
   page.locator('#cuddle').click()
   page.wait_for_function("!document.getElementById('cuddle').disabled",timeout=35000)
   page.screenshot(path=str(base/'test-output'/'kitten-3d-cuddle.png'))
   page.reload();page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
   assert '2회' in page.locator('#treats').inner_text()
   print('reload persistent',page.locator('#treats').inner_text())
  page.close()
 browser.close()
 browser=p.chromium.launch(executable_path=exe,args=args+['--disable-webgl'],env=env,headless=True)
 pg=browser.new_page(viewport={'width':390,'height':844});pg.goto(url);pg.wait_for_function("document.body.dataset.ready==='unavailable'",timeout=30000)
 assert pg.locator('.fallbackCat').count()==0 and pg.locator('#feed').is_disabled() and pg.locator('.webglNotice').is_visible()
 print('no-WebGL explicit notice verified')
 pg.screenshot(path=str(base/'test-output'/'kitten-3d-incompatible.png'));browser.close()
print('pageerrors',errors);assert not errors
