"""Exercise first registration and two real installs on the same isolated origin."""
import time
from fixtures import isolate
from sitecheck import cache_name, require


def wait_for_worker(page, site, expected, previous=None):
    deadline = time.monotonic()+25
    while True:
        status = page.evaluate("""async ([base,expected,forest])=>{
          const sw=navigator.serviceWorker, r=await sw.getRegistration(base)
          if(forest && r?.waiting) r.waiting.postMessage({type:'HN_ACTIVATE_UPDATE'})
          const keys=await caches.keys()
          return {scope:r?.scope, script:r?.active?.scriptURL, active:r?.active?.state,
            controller:sw.controller?.scriptURL, changing:!!(r?.waiting||r?.installing), keys,
            count:keys.includes(expected) ? (await (await caches.open(expected)).keys()).length : 0}
        }""", [site.local, expected, site.name=='huyanghannun'])
        if (status.get('scope')==site.local and status.get('active')=='activated'
                and status.get('script')==status.get('controller')==site.local+'sw.js'
                and not status['changing'] and 'ci-preserve' in status['keys']):
            if previous is None:
                old = next((key for key in status['keys'] if '-previous-ci' in key), None)
                if old and expected not in status['keys']:
                    return old
            elif previous not in status['keys'] and status['count']>0:
                return
        require(not site.errors, str(site.errors[:6]))
        require(time.monotonic()<deadline, f'worker did not settle: {status}, expected {expected}')
        page.wait_for_timeout(120)


def update(browser, site, options):
    ctx = browser.new_context(**options)
    try:
        site.previous = True
        isolate(ctx, site.name, site.local, site.root)
        page = ctx.new_page()
        page.set_default_timeout(25000)
        # Registration must come from the application, including on a first visit to /new/.
        page.goto(site.local+'new/', wait_until='load')
        page.evaluate("async()=>{await caches.open('ci-preserve')}")
        expected = cache_name(site)
        old = wait_for_worker(page,site,expected)
        # Observe update from a neutral page so app auto-reload cannot discard the observer.
        page.goto(site.local+'new/__probe__')
        site.previous = False
        page.evaluate("async()=>{await (await navigator.serviceWorker.getRegistration()).update()}")
        wait_for_worker(page,site,expected,old)
        resp = page.goto(site.local+'new/', wait_until='domcontentloaded')
        require(resp.ok and page.url.startswith(site.local+'new/'), f'post-update navigation {page.url}')
        require(page.evaluate("""()=> Boolean(document.documentElement.dataset.entity ||
            [...document.scripts].some(s=>s.src.includes('/new/app.mjs')))"""), 'PWA returned old home')
        require(page.evaluate("()=>navigator.serviceWorker.controller?.scriptURL") == site.local+'sw.js',
                'worker lost control')
        require(not site.errors, str(site.errors[:6]))
        print('worker registered and updated, old cache evicted, unrelated cache retained:', expected[-28:], flush=True)
    finally:
        site.previous = False
        ctx.close()
