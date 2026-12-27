"""Release gate: exact viewport targets, repeated transitions, independent mounts and template."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/examples/ui.html?profile=hannun'
Path('.screenshots').mkdir(exist_ok=True)
sizes=[(1680,843),(1440,900),(1280,720),(1024,768),(390,844),(375,667),(320,568),(412,915),(768,1024),(844,390),(667,375),(568,320)]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    for w,h in sizes:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<=1000,is_mobile=w<=1000)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'&mode=list&listView=compact')
        page.wait_for_function('window.sampleUI')
        root=page.locator('[data-profile=hannun]');rows=page.locator('.hn-row')
        expect(root).to_have_attribute('data-mode','list')
        expect(root).to_have_attribute('data-view','compact')
        expect(rows).to_have_count(60)
        page.screenshot(path=f'.screenshots/release-{w}x{h}-list.png')
        page.get_by_role('button',name='지도 모드').click()
        expect(root).to_have_attribute('data-mode','map')
        badge=page.locator('.hn-condition-indicator')
        menu=page.locator('.hn-toggle')
        expect(badge).to_be_hidden()
        page.evaluate("sampleUI.setExtraConditionsActive(true)")
        if w<=1000:
            # Map type must remain reachable without opening or scrolling filters.
            assert root.evaluate('''root=>{
              const buttons=[...root.querySelectorAll('.hn-hud button,.hn-share button')]
              return buttons.length===7 && buttons.some(b=>b.dataset.action==='layers') &&
                buttons.every(b=>{
                  const r=b.getBoundingClientRect()
                  return r.width>=40 && r.height>=40 &&
                    b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                })
            }'''),(w,h)
            expect(badge).to_be_visible()
            expect(menu).to_have_accessible_name('메뉴, 조회 조건 적용 중')
            assert badge.evaluate('b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(".hn-toggle")===b.parentElement}')
            page.screenshot(path=f'.screenshots/conditions-{w}x{h}.png')
            menu.click()
            expect(badge).to_be_hidden()
            menu.click()
            expect(badge).to_be_visible()
        else:
            expect(badge).to_be_hidden()
        page.evaluate("sampleUI.setExtraConditionsActive(false)")
        expect(badge).to_be_hidden()
        if w==390:
            page.evaluate('''async()=>{
              const {mountFilterSummary}=await import('/src/index.mjs')
              const root=sampleUI.root
              window.summary=mountFilterSummary(root.querySelector('.hn-panel'),{triggers:[root.querySelector('[data-action=filter]')]})
              summary.update([{label:'지역',remove(){}}])
            }''')
            expect(badge).to_be_visible()
            page.evaluate("sampleUI.search({text:'숲길'})")
            page.evaluate("summary.destroy()")
            expect(badge).to_be_visible()
            page.evaluate("sampleUI.search({text:'   '})")
            expect(badge).to_be_hidden()
            page.evaluate("sampleUI.search({filters:{vacancy:true}})")
            expect(badge).to_be_visible()
            page.evaluate("sampleUI.search({filters:{vacancy:false,region:'all',grades:[]}})")
            expect(badge).to_be_hidden()
            page.evaluate("sampleUI.search()")
            expect(rows).to_have_count(60)
        page.screenshot(path=f'.screenshots/release-{w}x{h}-map.png')
        # Open a visible card then verify nonmodal detail and selected row on each size.
        if w<=1000:page.get_by_role('button',name='목록 열기').click()
        rows.first.click()
        expect(page.locator('.hn-detail')).to_be_visible()
        assert not page.locator('.hn-detail').evaluate("e=>e.matches(':modal')")
        expect(rows.first).to_have_attribute('aria-current','true')
        page.screenshot(path=f'.screenshots/release-{w}x{h}-detail.png')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        # Check the actual action dock, not just the presence of a dialog.
        def dock_visible():
            foot=page.locator('.hn-detail .hn-foot').bounding_box()
            assert foot and foot['y']>=0 and foot['y']+foot['height']<=page.viewport_size['height']+1,foot
        dock_visible()
        page.get_by_role('button',name='전체 보기').click()
        dock_visible()
        if w<=1000:
            assert page.locator('.hn-detail').bounding_box()['width']>=w-1
        page.get_by_role('button',name='축소',exact=True).click()
        dock_visible()
        if w==1440:
            listing=page.locator('.hn-list')
            listing.hover()
            for step in range(10):
                before=page.locator('.hn-row[aria-current=true]').get_attribute('data-id')
                page.mouse.wheel(0,170)
                page.wait_for_function("id=>document.querySelector('.hn-row[aria-current=true]')?.dataset.id!==id",arg=before)
                expect(page.locator('.hn-bar strong')).to_have_text(page.locator('.hn-row[aria-current=true] strong').inner_text())
            page.screenshot(path='.screenshots/release-pc-scroll-detail.png')
        if w==390:
            title=page.locator('.hn-bar strong').inner_text()
            for i in range(3):
                page.set_viewport_size({'width':844,'height':390})
                expect(page.locator('.hn-detail')).to_be_visible()
                dock_visible()
                page.set_viewport_size({'width':390,'height':844})
                assert page.locator('.hn-bar strong').inner_text()==title
                dock_visible()
        page.get_by_role('button',name='상세 닫기').click()
        expect(page.locator('.hn-detail')).to_be_hidden()
        assert not errors,errors
        print('Release viewport PASS',w,h,flush=True)
        page.close()
    workspace_page=browser.new_page(viewport={'width':2048,'height':1071})
    workspace_page.goto(url+'&workspace=1')
    workspace_page.wait_for_function('window.sampleUI')
    expect(workspace_page.locator('.hn-panel .hn-search')).to_be_visible()
    workspace_root=workspace_page.locator('[data-layout=workspace]')
    expect(workspace_root).to_have_attribute('data-map-type','normal')
    layer=workspace_page.locator('[data-action=layers]')
    for _ in range(3):
        layer.click()
        expect(workspace_root).to_have_attribute('data-map-type','hybrid')
        expect(layer).to_have_attribute('aria-pressed','true')
        layer.click()
        expect(workspace_root).to_have_attribute('data-map-type','normal')
        expect(layer).to_have_attribute('aria-pressed','false')
    assert workspace_page.evaluate("""async()=>{const face=await document.fonts.load('700 16px "Hannun Pretendard"','휴양림한눈');return face.some(f=>f.status==='loaded')}""")
    assert 'Hannun Pretendard' in workspace_root.evaluate('(el)=>getComputedStyle(el).fontFamily')
    assert workspace_page.locator('.hn-toggle').bounding_box()['width']>=44
    workspace_page.locator('.hn-row').first.click()
    assert workspace_page.locator('.hn-detail').bounding_box()['width']<=560
    workspace_page.screenshot(path='.screenshots/workspace-2048x1071-detail.png')
    workspace_page.set_viewport_size({'width':390,'height':844})
    expect(workspace_page.locator('.hn-header .hn-search')).to_have_count(1)
    workspace_page.set_viewport_size({'width':2048,'height':1071})
    expect(workspace_page.locator('.hn-panel .hn-search')).to_have_count(1)
    workspace_page.close()
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.goto(url)
    page.wait_for_function('window.sampleUI')
    result=page.evaluate("""async()=>{
      const {mountServiceMap}=await import('../templates/service.mjs')
      let active=0,disposed=0
      const build=()=>({view:()=>({width:320,height:500,center:{lat:37,lng:127},zoom:14,bounds:{west:126,south:36,east:128,north:38}}),
        patch(){},on(){active++;return ()=>active--},destroy(){disposed++},project:()=>({x:40,y:40}),setView(){}})
      const host=()=>{let el=document.createElement('div');el.style.cssText='width:300px;height:500px';document.body.append(el);return el}
      const options=(service)=>({service,createMap:build,queryRows:()=>({rows:[{id:'001',name:'one'},{id:'002',name:'two'}]}),adapt:x=>x})
      const first=host(),second=host()
      const a=mountServiceMap(first,options('huyanghannun')),b=mountServiceMap(second,options('auctionhannun'))
      await Promise.all([a.start(),b.start()])
      a.ui.controller.select('001');b.ui.controller.select('002')
      if(a.ui.snapshot().detailId!=='001'||b.ui.snapshot().detailId!=='002')throw Error('cross-instance selection')
      a.destroy();b.destroy();first.remove();second.remove()
      for(let i=0;i<10;i++){
        const el=host(),app=mountServiceMap(el,options('dolbomhannun'))
        await app.start()
        app.destroy();app.destroy()
        if(el.childElementCount)throw Error('DOM remained')
        el.remove()
      }
      return {active,disposed}
    }""")
    assert result=={'active':0,'disposed':12},result
    browser.close()
print('Release matrix, repeated rotation, template mount and two-instance isolation PASS')

# Exercise the opt-in tray independently of any service's saved data.
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    for w in (320,390,1440):
        page=browser.new_page(viewport={'width':w,'height':844})
        page.goto(url)
        page.evaluate("""async()=> {
          const {mountCompareTray}=await import('/src/compare-tray.mjs')
          const root=document.querySelector('[data-hannun-map]')
          root.dataset.careLayout='true'
          root.dataset.layout='workspace'
          const tray=mountCompareTray(root,{care:true,onOpen(){}})
          tray.update([])
          tray.update([{id:'01',name:'테스트'}])
        }""")
        tray=page.locator('.hn-compare-tray')
        expect(tray).to_be_visible()
        tray.locator('.hn-compare-close').focus()
        page.keyboard.press('Escape')
        dock=page.locator('.hn-compare-restore')
        expect(dock).to_be_focused()
        if w<=1000:
            assert dock.bounding_box()['x']>w/2
            page.locator('button[data-mode=list]').first.click(timeout=3000)
            assert dock.bounding_box()['x']<2
            if w==320:
                expect(page.locator('.hn-views button svg:visible')).to_have_count(3)
        dock.click()
        expect(tray).to_be_visible()
        assert tray.evaluate('n=>n.scrollWidth<=n.clientWidth+1')
        tray.locator(".hn-compare-open").click()
        expect(tray).to_be_hidden()
        expect(dock).to_be_visible()
        page.close()
    browser.close()
server.shutdown()
