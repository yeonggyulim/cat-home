import os,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1];os.chdir(base/'dist');(base/'test-output').mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/cat-home/'):path=path[len('/cat-home'):]
  return super().translate_path(path)
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/cat-home/'
env=dict(os.environ);env['LD_LIBRARY_PATH']=env.get('CHROMIUM_LIB_DIR','')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],env=env)
 ctx=browser.new_context(viewport={'width':390,'height':900},device_scale_factor=1)
 pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.add_init_script("if(!localStorage.getItem('cat-home-v1')){const n=Date.now();localStorage.setItem('cat-home-v1',JSON.stringify({name:'모카',h:82,p:75,b:64,started:n,last:n,date:new Date(n).toLocaleDateString('en-CA'),treats:3,toys:3,journal:[]}))}")
 pg.goto(url);pg.wait_for_function("document.body.dataset.ready==='true'",timeout=40000)
 pg.wait_for_function('navigator.serviceWorker.controller!==null',timeout=30000)
 pg.wait_for_function("document.getElementById('offlineStatus').textContent.includes('저장했어요')",timeout=30000)
 assert pg.locator('#install').is_visible()
 pg.locator('#install').click();assert pg.locator('#installDialog').is_visible();pg.locator('#installDialog button').click()
 # The initial cat is at the center of the camera; scan real projected pixels
 # for an actual mesh hit, then stroke across the cat.
 box=pg.locator('canvas').bounding_box();found=False
 for fy in (.52,.42,.62,.32,.72):
  for fx in (.5,.4,.6,.3,.7):
   x=box['x']+box['width']*fx;y=box['y']+box['height']*fy
   pg.mouse.move(x,y);pg.mouse.down();pg.wait_for_timeout(100)
   if pg.locator('body').get_attribute('data-stroking')=='true':
    found=True;pg.mouse.move(x+15,y+3,steps=6);pg.mouse.move(x-12,y-2,steps=6);pg.wait_for_timeout(600)
    assert pg.locator('body').get_attribute('data-stroking')=='true'
    pg.screenshot(path=str(base/'test-output'/'kitten-stroke.png'));pg.mouse.up();break
   pg.mouse.up()
  if found:break
 assert found,'No actual skinned mesh pointer hit'
 pg.wait_for_function("document.getElementById('care-petted').textContent==='교감 1회'",timeout=10000)
 pg.wait_for_function("!document.getElementById('feed').disabled",timeout=25000)
 saved=pg.evaluate("JSON.parse(localStorage.getItem('cat-home-v1'))")
 assert saved['care']['petted']==1 and saved['b']==65
 print('direct 3D stroke earns one care event and bond',saved['care'],saved['b'])
 ctx.set_offline(True);pg.reload(wait_until='domcontentloaded');pg.wait_for_function("document.body.dataset.ready==='true'",timeout=40000)
 assert pg.locator('body').get_attribute('data-render-mode')=='webgl-3d' and pg.locator('#care-petted').inner_text()=='교감 1회'
 assert pg.locator('canvas').count()==1
 pg.screenshot(path=str(base/'test-output'/'kitten-offline.png'))
 print('offline cold reload: actual WebGL 3D, local diary retained')
 assert not errors,errors
 ctx.close();browser.close()
