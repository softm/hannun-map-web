"""Switch layouts with the same controls, including async counts and keyboard state."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect

with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    page=browser.new_page(viewport={'width':1440, 'height':900})
    page.set_default_timeout(2500)
    page.goto(f'http://127.0.0.1:{server.server_port}/src/map-list-header.mjs')
    page.evaluate("""async()=>{
      const api=await import('/src/index.mjs')
      document.body.innerHTML=`
        <main class="hn-unified-search" data-mode="map" data-workspace="search">
          <header><button type="button" id="popup">필터</button></header>
          <div class="hn-panel">
            <div class="hn-sidebar-controls">
              <div class="hn-discovery-region"><button class="hn-discovery-reset">초기화</button></div>
              <form class="hn-search"><input><button type="submit">검색</button></form>
              <div class="service-controls"></div>
              <div id="home"><button type="button" aria-pressed="false" id="switch">조건</button><span id="total">213</span></div>
            </div>
            <div class="hn-tools"><strong>60건</strong><select class="hn-discovery-select"><option>거리</option><option>이름</option></select><div class="hn-views">카드형</div></div>
          </div>
        </main>`
      const q=s=>document.querySelector(s), ui={root:q('main')}
      const opts={filterButton:q('#popup'),total:q('#total'),switches:[q('#switch')]}
      q('#switch').onclick=e=>e.target.setAttribute('aria-pressed','true')
      q('#popup').onclick=()=>q('#total').textContent='1,218'
      for(const bad of [{switches:[]},{total:null},{filterButton:null},{switches:[q('#switch'),q('#switch')]}]){
        let invalid=false
        try{api.mountMapListHeader(ui,{...opts,...bad})}catch(e){invalid=e instanceof TypeError}
        if(!invalid)throw Error('invalid bindings accepted')
      }
      window.header=api.mountMapListHeader(ui,opts)
      const {mountFilterSummary}=await import('/src/filter-popup.mjs')
      const summary=mountFilterSummary(q('.service-controls'),{reset:()=>summary.update()})
      window.setArea=()=>summary.update([{label:'지도 영역',remove:()=>summary.update()}])
    }""")
    page.add_style_tag(url='/src/map-list-header.css')
    page.add_style_tag(url='/src/discovery-rail.css')
    fallback=page.locator('.hn-discovery-reset')
    expect(fallback).to_be_visible()
    page.evaluate('setArea()')
    reset=page.locator('.hn-active-filters > .hn-reset-filters:first-child')
    expect(reset).to_be_visible()
    expect(reset).to_have_text('↻ 조건 초기화')
    expect(fallback).to_be_hidden()
    expect(page.get_by_role('button',name='지도 영역 조건 해제')).to_be_visible()
    reset.click()
    expect(fallback).to_be_visible()
    expect(reset).to_have_count(0)
    rows=page.locator('[data-hn-list-row]')
    views=page.locator('.hn-views')
    expect(rows).to_have_count(3)
    assert rows.evaluate_all('(nodes)=>nodes.map(n=>n.dataset.hnListRow)')==['search','results','switches']
    expect(views).to_be_hidden()
    count=rows.nth(1).locator('strong')
    expect(count).to_have_text('검색 결과 213곳')
    page.click('#popup')
    expect(count).to_have_text('검색 결과 1,218곳')
    page.click('#switch')
    page.select_option('select',label='이름')
    for attr,value in [('mode','list'),('workspace','saved'),('surface','focus')]:
        page.evaluate("([key,val])=>document.querySelector('main').dataset[key]=val",[attr,value])
        expect(rows).to_have_count(0)
        expect(page.locator('header>#popup')).to_have_count(1)
        if attr=='mode':expect(views).to_be_visible()
        page.evaluate("()=>Object.assign(document.querySelector('main').dataset,{mode:'map',workspace:'search',surface:'split'})")
        expect(rows).to_have_count(3)
    for w in [320,390,740,1000,1001,1360]:
        page.set_viewport_size({'width':w,'height':800})
        expect(rows).to_have_count(0 if w<=1000 else 3)
        expect(views).to_be_hidden()
    expect(page.locator('#switch')).to_have_attribute('aria-pressed','true')
    expect(page.locator('select')).to_have_value('이름')
    page.evaluate('header.destroy()')
    expect(page.locator('#home>#switch')).to_have_count(1)
    expect(page.locator('.hn-tools select')).to_have_count(1)
    expect(views).to_be_visible()
    browser.close()
    server.shutdown()
