"""Required search filters, tested without SDK requests or user data."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect

with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=which('google-chrome') or which('chromium'))
    for width,height in [(1440,900),(390,844),(320,568),(740,360)]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        page.set_default_timeout(3000)
        page.goto(f'http://127.0.0.1:{server.server_port}/src/required-filter.mjs')
        page.evaluate("""async()=>{
          const {mountHannunFilter,attachFilterShell}=await import('/src/index.mjs')
          document.body.replaceChildren()
          const host=document.createElement('div');document.body.append(host)
          let calls=0
          for(const fn of [mountHannunFilter,attachFilterShell]){
            try{fn({})}catch(e){if(e instanceof TypeError) calls++}
          }
          if(calls!==2)throw Error('missing entry accepted')
          window.historyValues=[]
          let state={kind:'all'}
          window.control=mountHannunFilter({host,fields:[
            {key:'kind',label:'유형',initial:'all',options:[['all','전체'],['01','선택']]},
            ...Array.from({length:12},(_,i)=>({key:'k'+i,label:'조건 '+i}))],
            read:()=>state,apply:value=>{historyValues.push(value.kind);state=value}})
        }""")
        trigger=page.locator('[data-hn-filter-entry]')
        dialog=page.locator('dialog')
        choice=dialog.locator('select')
        submit=dialog.get_by_role('button',name='조회')
        trigger.click()
        choice.select_option('01')
        page.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        trigger.click()
        expect(choice).to_have_value('all')
        choice.select_option('01')
        box=submit.bounding_box()
        assert box['y']+box['height']<=height and box['height']>=44
        assert dialog.evaluate('n=>n.scrollWidth<=n.clientWidth+1')
        submit.click()
        expect(trigger).to_have_accessible_name('필터 1개 적용됨')
        trigger.click()
        dialog.get_by_text('초기화').click()
        dialog.get_by_text('닫기').click()
        trigger.click()
        expect(choice).to_have_value('01')
        dialog.get_by_text('초기화').click()
        submit.click()
        expect(dialog).to_be_hidden()
        assert page.evaluate('historyValues')==['01','all']
        page.evaluate('control.destroy()')
        expect(trigger).to_have_count(0)
        page.close()
        print('필터 회귀 통과',width,height)
    browser.close()
    server.shutdown()
