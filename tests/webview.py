"""Android-shaped Chromium regression, not an Android System WebView or device."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/examples/ui.html?profile=hannun'
Path('.screenshots').mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
        user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 8 Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36')
    # Simulate older WebView missing randomUUID, while retaining secure random bytes.
    page.add_init_script("Object.defineProperty(crypto,'randomUUID',{value:undefined})")
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_function('window.sampleUI')
    root=page.locator('[data-profile=hannun]'); rows=page.locator('.hn-row')
    back=lambda:page.evaluate('window.sampleUI.handleBack()')
    expect(rows).to_have_count(60)
    assert back() is False
    # Inject CSS cutout insets (not hardware values); host consumes them once.
    page.evaluate("document.querySelector('main').style.cssText='--hn-inset-top:32px;--hn-inset-bottom:24px;--hn-inset-left:12px;--hn-inset-right:12px'")
    assert root.bounding_box()['y']>=32 and root.bounding_box()['x']>=12
    nav=page.locator('.hn-bottomnav').bounding_box()
    assert nav['y']+nav['height']<=820
    page.screenshot(path='.screenshots/webview-safe-area-simulated.png')
    page.evaluate("document.querySelector('main').removeAttribute('style')")
    page.get_by_role('button',name='메뉴',exact=True).tap()
    assert back() is True
    expect(page.locator('.hn-menu')).to_be_hidden()
    page.get_by_role('button',name='목록 열기').tap()
    assert back() is True
    expect(root).to_have_attribute('data-sheet','focus')
    page.get_by_role('button',name='목록 모드').tap()
    expect(root).to_have_attribute('data-mode','list')
    rows.nth(4).tap()
    expect(page.locator('.hn-detail')).to_be_visible()
    title=page.locator('.hn-bar strong').inner_text()
    # Two pointers started inside/outside the detail cannot advance the selection.
    content=page.locator('.hn-content')
    content.evaluate("""e=>{
      for(const [target,type,id,primary,x,y] of [[e,'pointerdown',1,true,250,200],[document.body,'pointerdown',2,false,100,200],[e,'pointerup',1,true,100,200]])target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,isPrimary:primary,pointerType:'touch',clientX:x,clientY:y}))
    }""")
    assert page.locator('.hn-bar strong').inner_text()==title
    page.set_viewport_size({'width':844,'height':390})
    expect(page.locator('.hn-detail')).to_be_visible()
    page.screenshot(path='.screenshots/webview-landscape-detail.png')
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('.hn-bar strong').inner_text()==title
    assert page.evaluate("()=>sampleUI.handleBack()&&sampleUI.handleBack()") is True
    expect(page.locator('.hn-detail')).to_be_hidden()
    page.wait_for_function("!Object.keys(history.state||{}).some(k=>k.startsWith('hn-'))")
    # Open the next item before the asynchronous browser Back event arrives.
    page.evaluate("""()=>{let u=sampleUI;u.controller.select(document.querySelectorAll('.hn-row')[2].dataset.id);u.closeDetail();u.controller.select(document.querySelectorAll('.hn-row')[3].dataset.id)}""")
    page.wait_for_function("history.state?.['hn-sample']===document.querySelectorAll('.hn-row')[3].dataset.id")
    expect(page.locator('.hn-detail')).to_be_visible()
    page.go_back()
    expect(page.locator('.hn-detail')).to_be_hidden()
    # Same-tab return after an actual document navigation; not an OAuth login.
    page.evaluate("sampleUI.setWorkspace('saved')")
    expect(rows).to_have_count(3)
    page.get_by_role('button',name='간단형').tap()
    page.evaluate("async()=>{const s=sampleUI.snapshot();s.controller.view.zoom=17;await sampleUI.restore(s)}")
    rows.nth(1).tap()
    token=page.evaluate('sampleUI.saveReturn()')
    assert token
    old=page.evaluate('sampleUI.snapshot()')
    page.goto(url.split('/examples/')[0]+'/examples/index.html')
    page.goto(url)
    page.wait_for_function('window.sampleUI')
    page.evaluate('token=>sampleUI.restoreReturn(token)',token)
    expect(root).to_have_attribute('data-workspace','saved')
    expect(root).to_have_attribute('data-mode','list')
    expect(root).to_have_attribute('data-view','compact')
    expect(rows).to_have_count(3)
    expect(page.locator('.hn-detail')).to_be_visible()
    assert page.evaluate('sampleUI.snapshot().detailId')==old['detailId']
    assert page.evaluate('sampleUI.snapshot().controller.view.zoom')==17
    assert page.evaluate('token=>sampleUI.restoreReturn(token)',token) is None
    assert back()
    expect(page.locator('.hn-detail')).to_be_hidden()
    page.wait_for_function("!Object.keys(history.state||{}).some(k=>k.startsWith('hn-'))")
    # Keyboard geometry is injected; desktop CDP cannot display Android IME.
    search=page.locator('.hn-search input');search.focus()
    page.evaluate("""()=>{let vv=visualViewport;Object.defineProperties(vv,{height:{configurable:true,value:510},scale:{configurable:true,value:1}});vv.dispatchEvent(new Event('resize'))}""")
    expect(root).to_have_attribute('data-keyboard','true')
    assert root.bounding_box()['height']<=511
    page.screenshot(path='.screenshots/webview-keyboard-simulated.png')
    page.evaluate("Object.defineProperty(visualViewport,'scale',{configurable:true,value:1.5});visualViewport.dispatchEvent(new Event('resize'))")
    expect(root).not_to_have_attribute('data-keyboard','true')
    assert back()
    assert not errors,errors
    browser.close()
server.shutdown()
print('Android-shaped WebView: back, history race, multitouch exclusion, rotation, same-tab return, keyboard geometry PASS')
