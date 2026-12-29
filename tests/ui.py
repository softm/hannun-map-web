from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect


def check(browser, width, height, url):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    root = page.locator("[data-hannun-map]")
    row = page.locator(".hn-row")
    panel = page.locator(".hn-panel")
    grip = page.locator(".hn-grip")
    dialog = page.locator(".hn-detail")
    listing = page.locator(".hn-list")
    expect(row).to_have_count(60)
    def geometry():
        rect = page.evaluate("""() => {
          const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}}
          return {vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,map:box('.hn-canvas'),panel:box('.hn-panel'),list:box('.hn-list'),input:box('.hn-search input')}
        }""")
        assert rect["sw"] <= rect["vw"]+1 and rect["sh"] <= rect["vh"]+1, rect
        assert rect["map"]["h"] >= 140 and rect["list"]["h"] >= 65, rect
        assert rect["input"]["w"] >= 100 and rect["panel"]["bottom"] <= rect["vh"]+1, rect
        if rect["vw"] <= 1000 and rect["vh"] <= 600 and rect["vw"] > rect["vh"]:
            assert abs(rect["panel"]["x"]+rect["panel"]["w"]-rect["map"]["x"]) < 2, rect
        elif rect["vw"] <= 1000:
            assert abs(rect["map"]["bottom"]-rect["panel"]["y"]) < 2, rect
        return rect
    geometry()
    Path(".screenshots").mkdir(exist_ok=True)
    page.screenshot(path=f".screenshots/ui-{width}x{height}-map.png")
    if width <= 1000 and height <= 600 and width > height:
        page.set_viewport_size({"width":height,"height":width})
        geometry()
        page.set_viewport_size({"width":width,"height":height})
        geometry()
    if width <= 1000:
        expect(grip).to_be_visible()
        pos = grip.bounding_box()
        page.mouse.move(pos["x"]+100, pos["y"]+15)
        page.mouse.down()
        page.mouse.move(pos["x"]+100, pos["y"]-55, steps=4)
        page.mouse.up()
        expect(root).to_have_attribute("data-sheet", "list")
        grip.press("ArrowDown")
        expect(root).to_have_attribute("data-sheet", "split")
    else:
        expect(grip).to_be_hidden()
        assert panel.bounding_box()["width"] <= page.locator(".hn-canvas").bounding_box()["x"]
    page.click(".hn-toggle")
    page.get_by_text("예제 위치 표시").click()
    expect(page.locator(".sample-location")).to_have_count(1)
    page.screenshot(path=f".screenshots/ui-{width}x{height}-location.png")
    page.click(".hn-toggle")
    page.get_by_text("위치 해제").click()
    expect(page.locator(".sample-location")).to_have_count(0)
    page.click(".hn-toggle")
    page.keyboard.press("Escape")
    expect(page.locator(".hn-menu")).to_be_hidden()
    page.click(".hn-toggle")
    page.get_by_text("파란 테마").click()
    assert root.evaluate("el=>el.style.getPropertyValue('--hn-primary')") == "#165caa"
    page.click(".hn-canvas button:first-child")
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    page.wait_for_function("!Object.keys(history.state||{}).some(k=>k.startsWith('hn-'))")
    page.click(".hn-mode")
    expect(grip).to_be_hidden()
    expect(root).to_have_attribute("data-mode","list")
    anchor = """el=>[...el.children].find(r=>r.getBoundingClientRect().bottom>el.getBoundingClientRect().top).dataset.id"""
    listing.evaluate("el=>el.scrollTop=740")
    current = listing.evaluate(anchor)
    for style in ["rows","compact","cards"]:
        page.click(f'.hn-views [data-view="{style}"]')
        assert listing.evaluate(anchor) == current, (width,style,current,listing.evaluate(anchor))
    target = page.locator(f'.hn-row[data-id="{current}"]')
    target.evaluate("el=>el.scrollIntoView({block:'start'})")
    before = listing.evaluate("el=>el.scrollTop")
    target.click()
    expect(dialog).to_be_visible()
    page.screenshot(path=f".screenshots/ui-{width}x{height}-detail.png")
    page.click(".hn-expand")
    assert dialog.bounding_box()["width"] >= width-1
    page.click(".hn-next")
    page.go_back()
    expect(dialog).to_be_hidden()
    assert abs(listing.evaluate("el=>el.scrollTop")-before) <= 1
    assert target.evaluate("el=>document.activeElement===el")
    expect(page.locator(".hn-row[aria-current=true]")).to_have_count(0)
    page.click(".hn-toggle")
    page.get_by_text("화면 저장").click()
    listing.evaluate("el=>el.scrollTop=0")
    page.click(".hn-toggle")
    page.get_by_text("화면 복원").click()
    page.wait_for_function("v=>Math.abs(document.querySelector('.hn-list').scrollTop-v)<=1",arg=before)
    page.click(".hn-toggle")
    page.get_by_text("예제 안내").click()
    page.click(".hn-confirm button:first-child")
    expect(page.locator(".hn-confirm")).to_be_hidden()
    q = page.locator(".hn-search input")
    q.fill("검색결과없음")
    q.press("Enter")
    expect(row).to_have_count(0)
    q.fill("오류")
    q.press("Enter")
    page.click(".hn-feedback button")
    expect(row).to_have_count(60)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if width == 1440:
        await_check = page.evaluate("""async () => {
          const {mountMapUI} = await import('./../src/index.mjs')
          const host=document.body.appendChild(document.createElement('div'))
          host.style.height='500px'
          let destroyed=0, listeners=0
          const createMap=()=>({
            view:()=>({width:300,height:300,zoom:15,bounds:{west:126,south:36,east:128,north:38}}),
            patch(){},on(){listeners++;return ()=>listeners--},destroy(){destroyed++}
          })
          for(let i=0;i<10;i++){
            const app=mountMapUI(host,{createMap,source:()=>({items:[{id:'001',name:'<b>safe</b>'}]})})
            await app.search()
            if(host.querySelector('.hn-row b'))throw Error('unexpected markup')
            app.destroy()
            app.destroy()
          }
          const count=host.childElementCount
          host.remove()
          return [destroyed,listeners,count]
        }""")
        assert await_check == [10, 0, 0]
        # DOM-level regression: exercise a Naver-shaped adapter that writes
        # pixel dimensions to the SDK surface, then rotate the responsive host.
        adapter_check=page.evaluate("""async () => {
          const {mountMapUI,createNaverAdapter}=await import('../src/index.mjs')
          const host=document.body.appendChild(document.createElement('div'))
          host.style.cssText='position:fixed;inset:0;z-index:5;width:390px;height:568px;background:white'
          const listeners=new Set(),sizes=[]
          let inst
          class Point{constructor(x,y){this.x=x;this.y=y}}
          class LatLng{constructor(lat,lng){this.lat=()=>lat;this.lng=()=>lng}}
          const maps={LatLng,Point,Size:Point,
            Event:{addListener(o,n,fn){const h={o,n,fn};listeners.add(h);return h},removeListener(h){listeners.delete(h)}},
            Map:class{constructor(el,{center,zoom}){inst=this;this.el=el;this.center=center;this.zoom=zoom;el.style.width='390px';el.style.height='400px'}
              getCenter(){return this.center}getZoom(){return this.zoom}
              getBounds(){return {getSW:()=>new LatLng(36,126),getNE:()=>new LatLng(38,128)}}
              getProjection(){return {fromCoordToOffset:()=>({x:50,y:50})}}
              setSize(s){sizes.push([s.x,s.y]);this.el.style.width=s.x+'px';this.el.style.height=s.y+'px'}
              destroy(){}
            },Marker:class{setMap(){}setOptions(){}}
          }
          let adapter
          const app=mountMapUI(host,{createMap:canvas=>adapter=createNaverAdapter({maps,host:canvas,center:{lat:37,lng:127}}),source:()=>({items:[]})})
          const button=app.root.querySelector('.hn-research')
          if(!button.disabled)throw Error('research enabled before tiles')
          for(const h of listeners)if(h.o===inst&&h.n==='tilesloaded')h.fn()
          await app.ready
          if(button.disabled)throw Error('research disabled after tiles')
          const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))
          await wait()
          host.style.width='844px';host.style.height='390px';await wait()
          const canvas=app.root.querySelector('.hn-canvas'),surface=canvas.querySelector('.hn-naver-surface')
          if(canvas.clientWidth!==surface.clientWidth||canvas.clientHeight!==surface.clientHeight)throw Error('SDK surface size mismatch')
          if(!app.setLocation({lat:37,lng:127}))throw Error('location')
          app.setLocation(null);app.destroy();host.remove()
          return [sizes.length,listeners.size]
        }""")
        assert adapter_check[0]>=2 and adapter_check[1]==0, adapter_check
    assert not errors, errors
    page.add_style_tag(url=url.split("/examples/")[0]+"/src/ranked-markers.css")
    assert page.evaluate("""() => {
        const host=document.body.appendChild(document.createElement('div'))
        for (const rank of [1,2,3,4,5,6]) {
          const button=host.appendChild(document.createElement('button'))
          button.dataset.hnRank=rank
          button.innerHTML='<span style="display:block" class="hn-rank-face">'+rank+'</span>'
          const y=button.getBoundingClientRect().bottom
          const [hop]=button.firstChild.getAnimations()
          if(rank===6){if(hop)return false;continue}
          if(!hop||hop.effect.getTiming().delay!==(rank-1)*110)return false
          hop.pause()
          const top=button.firstChild.getBoundingClientRect().top
          hop.currentTime=(rank-1)*110+222
          if(button.firstChild.getBoundingClientRect().top>top-8||button.getBoundingClientRect().bottom!==y)return false
        }
        host.id='rank-check'
        return true
    }""")
    page.emulate_media(reduced_motion="reduce")
    assert page.evaluate("""() => {
        const face=document.querySelector('#rank-check .hn-rank-face')
        return !face.getAnimations().length && getComputedStyle(face).boxShadow!=='none'
    }""")
    print("UI passed", width, height, flush=True)
    page.close()


def check_picker(browser, base, width, height):
    page = browser.new_page(viewport={"width":width,"height":height}, has_touch=width<800)
    page.goto(base + '/examples/ui.html')
    page.evaluate("""async()=>{
      const {createMarkerPicker}=await import('/src/marker-picker.mjs')
      const host=document.createElement('div')
      document.body.append(host)
      const ids=['001','002','003','004','005','006']
      window.picked=[]
      const picker=createMarkerPicker(host,{
        choices:(id,rank)=>[{id,name:'기관 <b>'+id+'</b>',detail:'상세 '+rank}],
        select:id=>picked.push(id)
      })
      ids.forEach((id,i)=>{
        const b=document.createElement('button')
        b.dataset.hnKey=id
        b.dataset.hnRank=i+1
        b.style.cssText='position:fixed;top:60px;left:'+([0,0,34,67,100,0][i]+30)+'px;width:44px;height:44px;z-index:'+(99999-i)
        b.textContent=id
        b.onclick=()=>{if(!picker.open(id))picked.push(id)}
        host.append(b)
      })
    }""")
    pin=page.locator('[data-hn-key="001"]')
    targets=page.locator('[data-hn-key]')
    geometry="els=>els.map(e=>[e.dataset.hnRank,e.getBoundingClientRect().x,e.getBoundingClientRect().y])"
    before=targets.evaluate_all(geometry)
    panel=page.locator('dialog[data-hn-picker]')
    options=panel.locator('section button')
    for index in range(5):
        (pin.tap if width<800 else pin.click)()
        expect(options).to_have_count(5)
        assert options.locator('b').all_text_contents()==[str(i)+'위' for i in range(1,6)]
        assert options.locator('span b').count()==0
        assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().bottom<=innerHeight")
        item=options.nth(index)
        (item.tap if width<800 else item.click)()
        expect(panel).to_have_count(0)
        assert targets.evaluate_all(geometry)==before
    pin.click()
    page.keyboard.press("Escape")
    expect(panel).to_have_count(0)
    pin.click()
    targets.nth(1).evaluate('e=>e.remove()')
    options.nth(1).click()
    assert page.evaluate('picked')==['001','002','003','004','005']
    targets.nth(0).evaluate('e=>e.style.left="220px"')
    pin.click()
    assert page.evaluate('picked.at(-1)')=='001'
    expect(panel).to_have_count(0)
    page.close()
    print("Picker passed",width,height,flush=True)

with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
        for w,h in [(1360,820),(390,844),(320,568),(740,360)]:
            check_picker(browser,f"http://127.0.0.1:{server.server_port}",w,h)
        for w,h in [(1440,900),(320,568),(360,640),(390,844),(667,375),(844,390),(768,1024),(1000,850),(1001,850),(1024,600),(1360,550)]:
            print("Checking UI",w,h,flush=True)
            check(browser,w,h,f"http://127.0.0.1:{server.server_port}/examples/ui.html")
        browser.close()
    server.shutdown()
