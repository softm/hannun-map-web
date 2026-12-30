"""Run against the public example. Images are local fixtures, never sent to a service."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect

with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    errors=[]
    Path('.screenshots').mkdir(exist_ok=True)
    for width in (320,390,740,1360):
        page=browser.new_page(viewport={'width':width,'height':790})
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.set_default_timeout(3200)
        page.route('https://example.invalid/**',lambda route:route.fulfill(
            content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"><circle cx="15" cy="10" r="10"/></svg>'))
        page.goto(f'http://127.0.0.1:{server.server_port}/examples/entities.html')
        page.evaluate("async()=>{window.api=(await import('./entities.mjs')).app}")
        for i in range(6):
            page.select_option('#service',str(i))
            card=page.locator('.he-card').first
            card.locator('.he-heart').click()
            card.locator('.he-open').click()
            expect(page.locator('.he-identity .he-heart')).to_have_attribute('aria-pressed','true')
            expect(page.locator('.he-save')).to_have_attribute('aria-pressed','false')
            page.click('.he-save')
            page.click('.he-identity .he-heart')
            assert page.locator('.he-identity .he-value').all_text_contents()==card.locator('.he-value').all_text_contents()
            assert not page.locator('.he-slide').count()
            assert page.locator('.he-tab').count()==4
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll(".he-card,.he-port,.he-actions")].every(x=>x.scrollWidth<=x.clientWidth+1)')
            page.click('[data-section=second]')
            expect(page.locator('.he-compact')).to_be_visible()
            page.evaluate("""()=>{
              const m=api.get(api.selected)
              const metrics=m.metrics.map((x,i)=>i?x:{...x,display:'0'})
              api.update(api.selected,{metrics,revision:2})
              if(api.update(api.selected,{...m,revision:1}))throw Error('stale')
              api.update(api.selected,{photos:[{url:'https://example.invalid/a'}]})
            }""")
            expect(page.locator('[data-section=second]')).to_be_focused()
            expect(page.locator('[data-section=second]')).to_have_attribute('aria-current','true')
            expect(card.locator('.he-value').first).to_have_text('0')
            page.click('[data-section=photos]')
            expect(page.locator('dialog[open]')).to_be_visible()
            page.keyboard.press('Escape')
            page.wait_for_function('history.state?.heLayer===1')
            page.evaluate("""()=>api.update(api.selected,{photos:['a','b'].map(x=>({url:'https://example.invalid/'+x}))})""")
            page.click('[data-section=photos]')
            expect(page.locator('.he-tile')).to_have_count(2)
            page.click('.he-top')
            if not i:page.screenshot(path=f'.screenshots/entities-{width}.png')
            if not i:
                page.evaluate("""()=>{
                  window.ran=[]
                  const option={id:'next',label:'다음',icon:'chevron',run:m=>ran.push(m.title)}
                  api.update(api.selected,{tools:[option,{...option,id:'back',disabled:true},
                      {...option,id:'hide',visible:false}],sections:[...api.get(api.selected).sections,
                      {id:'commands',label:'도구',actions:[option]}]})
                }""")
                expect(page.locator('.he-shortcuts button')).to_have_count(2)
                expect(page.locator('[data-tool=back]')).to_be_disabled()
                page.click('.he-shortcuts [data-tool=next]')
                page.evaluate("()=>api.update(api.selected,{title:'변경된 제목'})")
                expect(page.locator('.he-shortcuts [data-tool=next]')).to_be_focused()
                page.click('[data-section=commands]')
                page.click('.he-links [data-tool=next]')
                assert page.evaluate("ran.length===2 && ran[1]==='변경된 제목'")
                page.evaluate("""()=>api.update(api.selected,{tools:[],sections:api.get(api.selected).sections.slice(0,-1)})""")
                expect(page.locator('.he-shortcuts,[data-section=commands]')).to_have_count(0)
                if width==740:
                    page.set_viewport_size({'width':740,'height':360})
                    page.click('.he-top')
                    assert page.evaluate("document.querySelector('.he-close').getBoundingClientRect().bottom<=document.querySelector('.he-next').getBoundingClientRect().top")
                    page.set_viewport_size({'width':740,'height':790})
            page.go_back()
            expect(page.locator('#detail')).to_be_hidden()
            expect(card.locator('.he-open')).to_be_focused()
            expect(card.locator('.he-plus')).to_have_attribute('aria-pressed','true')
            expect(card.locator('.he-heart')).to_have_attribute('aria-pressed','false')
        page.evaluate("""async()=>{
          const {mountEntityResults}=await import('../src/entity.mjs')
          const a=api.get('5-0'), b=api.get('5-1')
          api.destroy()
          const queue=[]
          const app=mountEntityResults({list:document.querySelector('#list'),detail:document.querySelector('#detail'),
            loadDetail:()=>new Promise(resolve=>queue.push(resolve))})
          app.setItems([a,b])
          app.open(a.entityKey);app.open(b.entityKey);app.open(a.entityKey)
          queue[2]({title:'latest'});queue[0]({title:'late'});queue[1]({title:'wrong'})
          await new Promise(r=>setTimeout(r,20))
          if(app.get(a.entityKey).title!=='latest')throw Error('out of order response')
          app.setItems([b])
          if(app.selected||!document.activeElement.matches('.he-open'))throw Error('removed item focus')
          app.destroy()
        }""")
        page.evaluate("""async()=>{
          const {mountHannunFilter}=await import('../src/required-filter.mjs')
          let state={types:[],text:'ok'}
          const f=mountHannunFilter({host:document.body,read:()=>state,apply:v=>{state=v},
            fields:[{key:'types',label:'유형',multiple:true,options:[['01','선택 1'],['02','선택 2']]},
                    {key:'text',label:'검색어'}]})
          const boxes=()=>[...f.panel.querySelectorAll('[type=checkbox]')]
          f.open();boxes()[0].click();f.panel.close();f.open()
          if(boxes().some(b=>b.checked))throw Error('cancelled draft')
          boxes().forEach(b=>b.click());f.panel.querySelector('[data-hn-submit]').click()
          if(String(state.types)!=='01,02'||state.text!=='ok')throw Error('multi values')
          f.open();f.panel.querySelector('[data-hn-filter-foot] button').click()
          f.panel.querySelector('[data-hn-submit]').click()
          if(state.types.length||state.text!=='')throw Error('reset')
          f.destroy()
        }""")
        print(width,'six profiles OK')
        page.close()
    assert not errors,errors
    browser.close()
    server.shutdown()
