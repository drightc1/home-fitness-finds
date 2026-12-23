"""Real Chromium layout checks at narrow phone and desktop widths."""
import http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
class QuietHandler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),QuietHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page()
 for width in [320,390,1440]:
  page.set_viewport_size({'width':width,'height':900})
  for name in ['guides/magnetic-bikes-small-apartments.html','guides/foldable-benches-small-rooms.html','guides.html','guides/small-space-home-gym.html','guides/adjustable-dumbbells.html','index.html','guides/home-gym-gift-guide.html','guides/home-gym-on-a-budget.html','how-we-pick.html','guides/walking-pads-small-apartments.html']:
   page.goto('http://127.0.0.1:8765/'+name,wait_until='networkidle')
   sizes=page.evaluate('({view:innerWidth,scroll:document.documentElement.scrollWidth})')
   assert sizes['scroll']<=sizes['view'],(name,width,sizes)
   for img in page.locator('img').all():
    if name=='guides/foldable-benches-small-rooms.html':
     assert img.evaluate('e=>e.complete && e.naturalWidth>0'),(name,'image failed to load')
    alt=img.get_attribute('alt')
    assert alt is not None,(name,'missing alt attribute')
    if not alt:
     assert img.evaluate("e=>Boolean(e.closest('a')?.innerText.trim())"),(name,'empty alt requires a labelled decorative linked image')
   for form in page.locator('#email-signup').all():
    bounds=form.bounding_box();assert bounds['x']>=0 and bounds['x']+bounds['width']<=width+1,(name,'signup overflow')
   print('PASS',name,width,'px: contained layout, image descriptions and signup fit')
 browser.close()
server.shutdown()
