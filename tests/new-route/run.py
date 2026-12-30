"""PC/mobile contract for the actual /new/ build, run from a service checkout."""
import argparse
import json
import os
import sys
import traceback
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from fixtures import isolate
from sitecheck import Site, SITES, require
from worker import update

CARDS = '.he-card[data-entity]'
DETAIL = '.he-detail:visible'


def links(page, site):
    require(page.url.startswith(site.local+'new/'), f'left /new/: {page.url}')
    for href in page.evaluate("""()=>[...new Set([...document.links]
        .filter(a=>!a.hasAttribute('download') &&
           !(a.getAttribute('href')==='#' && a.closest('#map,.hn-map,.map-canvas')))
        .map(a=>a.href))]"""):
        site.check(href)


def list_ready(page):
    page.locator(CARDS).first.wait_for(state='attached')
    page.locator('#hannunStartup').first.wait_for(state='hidden')
    for selector in ('.hn-segment button:first-child','#focus-dock-list','#mobile-list-toggle','#mode'):
        button = page.locator(selector+':visible').first
        if not page.locator('.he-open:visible').count() and button.count():
            button.click()
    page.locator('.he-open:visible').first.wait_for()
    page.evaluate('document.fonts.ready.then(()=>true)')


def card(page, key):
    return page.locator(CARDS+'[data-entity='+json.dumps(key,ensure_ascii=False)+']').first


def state(row, expected):
    for selector, bit in zip(('.he-heart','.he-plus'), expected):
        expect(row.locator(selector).first).to_have_attribute('aria-pressed', 'true' if bit=='1' else 'false')


def collapse(page):
    closer = page.locator('.hn-compare-close:visible').first
    if closer.count():
        closer.click()


def position(row, move=False):
    return row.evaluate("""async (e,move)=>{
      let box=e.parentElement
      while (box && !(box.scrollHeight>box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)))
        box=box.parentElement
      box=box || document.scrollingElement
      if(move) box.scrollTop += e.getBoundingClientRect().top-box.getBoundingClientRect().top-44
      const frame=()=>new Promise(r=>requestAnimationFrame(r))
      const read=()=>[Math.round(box.scrollTop),Math.round(e.getBoundingClientRect().top)]
      let prev=read(),stable=0
      for(let n=0;n<120;n++){
        await frame()
        const now=read()
        stable=prev.every((v,i)=>v===now[i]) ? stable+1 : 0
        if(stable>=10) return now
        prev=now
      }
      throw Error('list position never stabilized')
    }""", move)


def detail_return(page, site, mobile):
    rows = page.locator(CARDS+':visible')
    require(rows.count() >= 4, 'at least four list rows required')
    keys = lambda: rows.evaluate_all('els=>els.map(e=>e.dataset.entity)')
    before_keys = keys()
    key = before_keys[min(6,len(before_keys)-2)]
    row = card(page,key)
    title = row.locator('.he-title').first.inner_text()
    position(row,True)
    button = row.locator('.he-open').first
    # Sample on the actual press, after browser scroll-to-click and async list rendering.
    page.evaluate("""()=>document.addEventListener('pointerdown',event=>{
      const e=event.target.closest('.he-card')
      let box=e.parentElement
      while(box && !(box.scrollHeight>box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)))
        box=box.parentElement
      window.__pointerAt=[Math.round(box?.scrollTop||scrollY),Math.round(e.getBoundingClientRect().top)]
    },{once:true, capture:true})""")
    if mobile:
        button.tap()
    else:
        button.click()
    before = page.evaluate('window.__pointerAt')
    require(before and before[0]>0, f'no scroll exercised: {before}')
    panel = page.locator(DETAIL).first
    expect(panel.locator('.he-title').first).to_have_text(title)
    links(page,site)
    if mobile:
        page.go_back(wait_until='commit')
    else:
        page.keyboard.press('Escape')
    panel.wait_for(state='hidden')
    row.wait_for()
    after = position(row)
    require(keys()==before_keys, 'list order changed on return')
    require(all(abs(a-b)<=3 for a,b in zip(before,after)), f'list moved: {before} -> {after}')
    links(page,site)
    print(f'detail and return, scroll and card y: {before} -> {after}',flush=True)
    return key


def compare(page,site,key):
    collapse(page)
    first = card(page,key)
    rows = page.locator(CARDS+':visible')
    other = next(rows.nth(i).get_attribute('data-entity') for i in range(3)
                 if rows.nth(i).get_attribute('data-entity')!=key)
    second = card(page,other)
    titles = [row.locator('.he-title').first.inner_text() for row in (first,second)]
    state(second,'00')
    second.locator('.he-plus').first.click()
    state(second,'01')
    if site.name == 'dolbomhannun':
        page.locator('#compared').click()
        panel = page.locator('#savedList:visible')
    elif site.name == 'juyuhannun':
        page.locator('.hn-result-tools button:visible').first.click()
        panel = page.locator('dialog[open]:visible').last
    else:
        restore = page.locator('.hn-compare-restore:visible').first
        if restore.count():
            restore.click()
        page.locator('.hn-compare-open:visible').first.click()
        panel = page.locator('#comparisonPanel:visible' if site.name=='bunyanghannun'
                             else 'dialog[open]:visible,[role=dialog]:visible').last
    for title in titles:
        expect(panel).to_contain_text(title)
    links(page,site)
    if site.name == 'bunyanghannun':
        page.locator('#feedTab:visible,[data-view-target=feed]:visible').first.click()
        list_ready(page)
    else:
        page.keyboard.press('Escape')
        panel.wait_for(state='hidden')
    collapse(page)
    second.locator('.he-plus').first.click()
    state(second,'00')
    collapse(page)


def selections(page,site,key,url):
    row = card(page,key)
    state(row,'00')
    row.locator('.he-heart').first.click()
    state(row,'10')
    row.locator('.he-plus').first.click()
    state(row,'11')
    page.goto('about:blank')
    page.goto(url,wait_until='domcontentloaded')
    list_ready(page)
    state(row,'11')
    compare(page,site,key)
    row.locator('.he-heart').first.click()
    state(row,'01')
    row.locator('.he-plus').first.click()
    state(row,'00')
    page.reload(wait_until='domcontentloaded')
    list_ready(page)
    state(row,'00')
    print('favorite + compare: 00 → 10 → 11 → reopen 11 → two titles → 01 → 00 → reload 00',flush=True)


def care_map(page):
    toggle = page.locator('#mode')
    if toggle.is_visible() and '지도' in toggle.inner_text():
        toggle.click()
    pin = page.locator('#map .pin[title="검증 주야간보호센터 12"]').first
    pin.click()
    expect(page.locator(DETAIL+' .he-title').first).to_have_text('검증 주야간보호센터 12')
    page.keyboard.press('Escape')
    page.locator(DETAIL).first.wait_for(state='hidden')
    list_ready(page)
    first = page.locator(CARDS+':visible').first
    for label in ('0명','2026.11.01','25자리'):
        expect(first).to_contain_text(label)
    expect(page.locator(CARDS+':visible').nth(1)).to_contain_text('2자리')
    expect(page.locator(CARDS+':visible').nth(2)).to_contain_text('미확인')
    print('map marker → matching detail, occupancy and vacancies OK',flush=True)


def privacy(page,site):
    response = page.goto(site.local+'new/privacy.html', wait_until='domcontentloaded')
    require(response.ok,'privacy document missing')
    links(page,site)
    dest = [site.local+'new/',site.local+'new/index.html']
    page.evaluate("""urls=>{
        const back=[...document.links].find(a=>urls.includes(a.href))
        if(!back) throw Error('no return link from privacy')
        back.click()
    }""",dest)
    page.wait_for_url(lambda u: u in dest,wait_until='domcontentloaded')
    links(page,site)


def run(browser,site,width):
    mobile = width < 1000
    options = dict(viewport={'width':width,'height':{320:640,390:844,740:820,1360:800}[width]},
                   is_mobile=mobile,has_touch=mobile,locale='ko-KR',timezone_id='Asia/Seoul')
    print(f'\n{site.name} {width}px',flush=True)
    site.errors.clear()
    ctx = browser.new_context(**options,service_workers='block')
    try:
        isolate(ctx,site.name,site.local,site.root)
        page = ctx.new_page()
        page.on('pageerror',lambda error:site.errors.append(str(error)))
        page.set_default_timeout(11000)
        url = site.local+'new/?mode=list'+{'evchargingstation':'&demo=1','hydrogenstation':'&region=경기'}.get(site.name,'')
        page.goto(url,wait_until='domcontentloaded')
        list_ready(page)
        links(page,site)
        if site.name == 'dolbomhannun':
            care_map(page)
        key = detail_return(page,site,mobile)
        selections(page,site,key,url)
        privacy(page,site)
        require(not site.errors,str(site.errors[:6]))
    finally:
        ctx.close()
    update(browser, site, options)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('service',choices=SITES)
    parser.add_argument('--width',type=int,nargs='+',choices=(320,390,740,1360))
    args = parser.parse_args()
    site = Site(args.service,Path({'dolbomhannun':'.','huyanghannun':'.production'}.get(args.service,'dist')))
    site.scan()
    failures = []
    with site.serve(), sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'))
        try:
            for width in args.width or ([1360,390,320,740] if args.service=='dolbomhannun' else [1360,390]):
                try:
                    run(browser, site, width)
                except Exception:
                    failures.append(width)
                    traceback.print_exc()
                    if site.errors:
                        print('local HTTP/JS failures:', site.errors[:6],file=sys.stderr)
        finally:
            browser.close()
    require(not failures, f'failed widths: {failures}')


if __name__=='__main__':
    main()
