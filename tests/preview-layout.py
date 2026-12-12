"""Verify all pages and discovery in Chromium; save local desktop/mobile review images."""
import http.server, threading, os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        path=self.path.split('?')[0]
        if path!='/' and Path(path[1:]+'.html').is_file():
            self.path=path+'.html'
        super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',8766),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
pages=sorted(ROOT.glob('*.html'))+sorted((ROOT/'guides').glob('*.html'))
out=Path(os.environ.get('FFHQ_SCREENSHOTS','preview-screenshots'));out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    context=browser.new_context()
    context.route('**/*',lambda route:route.continue_() if route.request.url.startswith('http://127.0.0.1:8766') else route.abort())
    page=context.new_page()
    failures=[]
    for width in (320,390,768,1440):
        page.set_viewport_size({'width':width,'height':900})
        for file in pages:
            path=str(file.relative_to(ROOT));url='http://127.0.0.1:8766/'+path
            response=page.goto(url,wait_until='domcontentloaded')
            assert response.status==200,(path,width,response.status)
            page.evaluate('document.fonts.ready')
            if not page.evaluate('document.documentElement.scrollWidth<=innerWidth'): failures.append((path,width,'page overflow',page.evaluate('document.documentElement.scrollWidth')))
            assert page.locator('.ff-site-header').count()==1 and page.locator('.ff-site-footer').count()==1,(path,width,'shared chrome')
            for img in page.locator('img').all():
                assert img.get_attribute('alt') is not None,(path,width,'missing alt attribute')
            if width in (390,1440) and file.name in ('index.html','walking-pads-small-apartments.html','recommended-gear.html','training.html','about.html'):
                page.screenshot(path=str(out/(file.stem+'-'+str(width)+'.png')),full_page=True)
        print(f'PASS: {len(pages)} pages at {width}px',flush=True)
    print('Layout failures:', failures, flush=True)
    page.goto('http://127.0.0.1:8766/')
    page.locator('#ffhq-consent button[data-choice=no]').click()
    for space in ('small','garage','flex'):
        for budget in ('starter','upgrade','plan'):
            page.select_option('select[name=space]',space)
            page.select_option('select[name=budget]',budget)
            page.locator('#ff-finder button').click()
            assert page.locator('#ff-result a').count()==2
            for href in page.locator('#ff-result a').evaluate_all('(els)=>els.map(e=>e.href)'):
                assert context.request.get(href).status==200,href
    page.locator('[data-workout] input').first.check()
    assert page.locator('[data-workout] output').inner_text()=='1 of 4 complete'
    page.locator('.ff-reset').click()
    assert page.locator('[data-workout] output').inner_text()=='0 of 4 complete'
    assert not page.locator('#ffhq-consent').count()
    page.locator('.ff-site-footer>button').click()
    assert page.locator('#ffhq-consent button[data-choice=yes]').count()
    print('PASS: all nine discovery combinations, workout reset and consent preferences.')
    browser.close()
    assert not failures, failures
server.shutdown()
