from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
Path('.screenshots').mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium') or which('google-chrome'),args=['--no-sandbox'])
    for w,h in [(1360,900),(390,844),(320,568),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/examples/ui.html?profile=hannun')
        root=page.locator('[data-profile=hannun]');rows=page.locator('.hn-row')
        expect(rows).to_have_count(60)
        page.screenshot(path=f'.screenshots/042-{w}x{h}-map.png')
        if w<=1000:
            expect(root).to_have_attribute('data-sheet','focus')
            page.get_by_role('button',name='목록 열기').click()
            expect(root).to_have_attribute('data-sheet','split')
        rows.first.click()
        expect(page.locator('.hn-detail')).to_be_visible()
        page.screenshot(path=f'.screenshots/042-{w}x{h}-detail.png')
        assert not page.locator('.hn-detail').evaluate("e=>e.matches(':modal')")
        page.get_by_role('button',name='다음',exact=True).click()
        expect(rows.nth(1)).to_have_attribute('aria-current','true')
        if w>1000:
            scroll=page.locator('.hn-list')
            scroll.hover()
            page.mouse.wheel(0,620)
            page.wait_for_timeout(300)
            assert rows.nth(1).get_attribute('aria-current') is None
            assert scroll.evaluate('e=>e.scrollTop')>0
            title=page.locator('.hn-bar strong').inner_text()
            assert title!=rows.nth(1).locator('strong').inner_text()
            previous=scroll.evaluate('e=>e.scrollTop')
            page.wait_for_timeout(2000)
            assert page.locator('.hn-bar strong').inner_text()==title
            assert abs(scroll.evaluate('e=>e.scrollTop')-previous)<3
            page.get_by_role('button',name='상세 닫기').click()
            assert abs(scroll.evaluate('e=>e.scrollTop')-previous)<3
        else:
            page.get_by_role('button',name='상세 닫기').click()
        page.get_by_role('button',name='목록 모드').click()
        expect(root).to_have_attribute('data-mode','list')
        page.get_by_role('button',name='지도 모드').click()
        page.get_by_role('button',name='메뉴',exact=True).click()
        page.screenshot(path=f'.screenshots/042-{w}x{h}-menu.png')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if w==1360:
            page.evaluate("window.sampleUI.setWorkspace('saved')")
            expect(rows).to_have_count(3)
            page.evaluate("window.sampleUI.setWorkspace('search')")
            expect(rows).to_have_count(60)
            token=page.evaluate("window.sampleUI.saveReturn()")
            assert token
            page.evaluate("window.sampleUI.setMode('list')")
            page.evaluate("token=>window.sampleUI.restoreReturn(token)",token)
            expect(root).to_have_attribute('data-mode','map')
            assert page.evaluate("token=>window.sampleUI.restoreReturn(token)",token) is None
            page.evaluate("Object.defineProperty(navigator,'share',{configurable:true,value:async data=>window.sharedData=data})")
            result=page.evaluate("window.sampleUI.share()")
            assert result['method']=='share' and 'hn=' in result['url']
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
