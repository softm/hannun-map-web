"""Production smoke and visual regression. No account, writes or API fixtures."""
import asyncio, os, sys, json, shutil, io
from pathlib import Path
from PIL import Image, ImageChops
from playwright.async_api import async_playwright, TimeoutError as BrowserTimeout
sites=dict(fuel='juyuhannun.softm.net/',care='dolbomhannun.kr/?type=facility',forest='huyanghannun.softm.net/',ev='ev.softm.net/',h2='softm.github.io/hydrogenstation/',sale='softm.github.io/bunyanghannun/')
out=Path('visual')
out.mkdir(exist_ok=True)
baseline=Path(__file__).with_name('visual-baseline.json')
record='--record' in sys.argv
expected={} if record else json.loads(baseline.read_text())
observed={}
errors=[]

async def run():
 async with async_playwright() as a:
  browser=await a.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or shutil.which('google-chrome') or shutil.which('chromium'),**({'proxy':{'server':os.environ['HTTPS_PROXY']}} if os.getenv('HTTPS_PROXY') else {}))
  sem=asyncio.Semaphore(5)
  async def visit(key,width):
   async with sem:
    ident=f'{key}-{width}'
    mobile=width<=1000
    # Give the care reference a reproducible public starting point (Seoul City Hall).
    location=dict(permissions=['geolocation'],geolocation=dict(latitude=37.5665,longitude=126.9780)) if key=='care' else {}
    p=await browser.new_page(**location,viewport=dict(width=width,height=844),is_mobile=mobile,has_touch=mobile,service_workers='block',locale='ko-KR')
    p.set_default_timeout(18000)
    async def snap(state):
     await p.screenshot(path=out/f'{ident}-{state}.png',animations='disabled')
    async def check(name,selector):
     item=p.locator(selector+':visible').first
     data=await item.screenshot(animations='disabled')
     im=Image.open(io.BytesIO(data)).convert('RGB')
     small=im.resize((40,12),Image.Resampling.BOX).convert('L')
     tag=ident+'-'+name
     observed[tag]=[*im.size,small.tobytes().hex()]
     if record:return
     w,h,raw=expected[tag]
     before=Image.frombytes('L',(40,12),bytes.fromhex(raw))
     diff=ImageChops.difference(small,before)
     score=sum(diff.tobytes())/480
     if abs(w-im.width)>6 or abs(h-im.height)>4 or score>12:
      diff.resize((400,120),Image.Resampling.NEAREST).save(out/(tag+'-diff.png'))
      errors.append(f'{tag}: {im.size} vs {(w,h)} mean pixel delta {score:.1f}')
    try:
     await p.goto('https://'+sites[key],wait_until='domcontentloaded',timeout=100000)
     if key=='fuel':
      await p.locator('.results-header [data-hn-discovery=share]').wait_for(state='attached')
      await p.locator('#hannunStartup').wait_for(state='hidden',timeout=45000)
      await p.wait_for_timeout(1500)
      await snap('map')
      if mobile:
       await p.locator('#focus-dock-list').click()
      await p.locator('.results-header').wait_for()
      for selector in ['#result-count','#sort','.results-header [data-hn-discovery=share]','.hn-result-tools select','.hn-result-tools button']:
       assert await p.locator(selector+':visible').count()==1,selector
      assert '현재 지도 ' not in await p.locator('#coverage-hint').text_content(),'duplicate fuel count'
      await snap('list')
      return
     care=key=='care'
     switch=p.locator(('button[data-care-mode-choice=list]' if care else 'button[data-mode=list]')+':visible').first
     await switch.wait_for()
     if not care:
      await p.locator('.hn-startup:visible').first.wait_for(state='hidden',timeout=45000)
      await p.wait_for_function("()=>/[1-9]/.test(document.querySelector('.hn-count')?.textContent||'')",timeout=50000)
     try:
      await p.wait_for_function('''()=>Array.from(document.querySelectorAll(".hn-canvas img,#naverMap img")).filter(n=>n.complete&&n.naturalWidth>=200).length>=3''',timeout=45000)
     except BrowserTimeout:
      print(ident,'map image readiness not confirmed',flush=True)
     await p.wait_for_timeout(2500)
     if care:
      await p.locator('#naverMap').wait_for(state='visible')
      await p.mouse.move(80,210)
     await switch.click(trial=True)
     await p.evaluate('document.fonts.ready.then(()=>true)')
     await snap('map')
     if care:
      assert not await p.locator('.stitch-saved-shortcut:visible').count(),'duplicate map saved button'
     if key in ('ev','h2','sale') and not mobile:
      rail='.hn-tools .hn-discovery-share:visible'
      on_map='.hn-share [data-action=share]:visible'
      split=await p.locator('[data-hn-split-header]').count()
      if key=='ev':assert split==1,'missing split header'
      assert await p.locator(on_map if split else rail).count()==1,'missing map share'
      assert not await p.locator(rail if split else on_map).count(),'duplicate share'
      assert not await p.locator('.hn-map-info .hn-service-status:visible').count(),'duplicate count'
      if split:
       assert await p.locator('[data-hn-list-row=results] select:visible').count()==1,'missing map sort'
       assert not await p.locator('.hn-tools .hn-discovery-select:visible,.hn-views:visible').count(),'duplicate sort or map view selector'
       assert await p.locator('.hn-discovery-reset:visible,.hn-reset-filters:visible').count()==1,'map condition reset'
     if mobile and key in ('ev','h2','forest','sale'):
      assert await p.locator('.hn-filterrow [data-action=filter]:visible,.hn-bottomnav button[aria-label="필터"]:visible').count()==1,'map filter'
     unified=await p.locator('.hn-unified-search').count()
     if mobile and unified:
      panel=p.locator('dialog.hn-discovery-dialog')
      for action in ['search','filter']:
       await p.locator('.hn-filterrow [data-action='+action+']').click()
       if action=='filter' and await p.locator('.hn-separate-filter').count():
        sheet=p.locator('dialog[open][data-hn-domain-filter]')
        await sheet.wait_for(state='visible')
        assert not await panel.is_visible(),'search and filter are stacked'
        assert not await sheet.locator('.hn-discovery-region:visible,.hn-discovery-query:visible,.hn-compare-tray:visible').count(),'mixed filter controls'
        await sheet.locator('[data-hn-submit]:visible').click()
        await sheet.wait_for(state='hidden')
        continue
       await panel.wait_for(state='visible')
       field=panel.locator('.hn-discovery-query')
       if action=='search':
        assert await field.evaluate('n=>document.activeElement===n'),'search focus'
       region=await panel.locator('.hn-discovery-region').bounding_box()
       keyword=await field.bounding_box()
       done=panel.locator(':scope > button:last-child')
       bottom=await done.bounding_box()
       assert region['y']<keyword['y']<bottom['y'] and bottom['y']+bottom['height']<=p.viewport_size['height']+1,'condition order'
       assert '조회' in await done.inner_text(),'missing submit'
       await panel.locator('strong button').first.click()
       await panel.wait_for(state='hidden')
     await switch.click()
     await p.wait_for_timeout(1600)
     if not care:
      await p.locator('.hn-list .hn-row:visible').first.wait_for(timeout=45000)
      if key!='forest':assert await p.locator('.hn-care-stats [data-total]').count()==1,'missing shared summary'
      assert await p.locator('.hn-list').first.evaluate('n=>n.clientHeight>60'),'list collapsed'
     await snap('list')
     if key in ('ev','h2'):
      assert not await p.locator('body > [data-hannun-region=notice]:visible').count(),'map location fallback covers list'
     if unified:
      assert await p.locator('.hn-tools .hn-discovery-select:visible').count()==1,'missing result sort'
      assert await p.locator('.hn-care-shortcuts button[aria-label^="정렬"]:visible').count()==0,'duplicate sort'
     assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'horizontal overflow'
     await check('mode','.care-mode-toggle' if care else '.hn-segment')
     if care:
      assert not await p.locator('.stitch-saved-shortcut:visible').count(),'duplicate list saved button'
      assert await p.locator('#careSavedTab').count()==1,'missing saved tab'
      return
     if key=='forest':
      assert not await p.locator('.hn-result-strip button:not([role=switch]):visible').count(),'duplicate comparison'
     if mobile and key in ('ev','h2','forest'):
      assert await p.locator('.hn-care-shortcuts button[aria-label^="필터"]:visible,#pilot-filters:visible,.hn-bottomnav button[aria-label="필터"]:visible').count()==1,'list filter'
     if unified:
      assert not await p.locator('.service-controls .hn-result-tools:visible').count(),'duplicate comparison entry'
      resets=await p.locator('.hn-discovery-reset:visible,#reset:visible,.hn-reset-filters:visible,#resetFiltersButton:visible').count()
      assert resets<=1 and (mobile or resets==1),'condition reset'
     await check('views','.hn-views')
     if mobile:
      if key in ('ev','h2','forest'):
       nav=p.locator('.hn-bottomnav button:visible')
       assert await nav.count()==3,'expected find, favorites and comparison'
       assert '비교함' in await nav.last.inner_text(),'missing comparison navigation'
      await check('nav','.hn-bottomnav')
     assert not await p.locator('.hn-care-stats [data-total]:visible').count(),'duplicate count'
     if key=='h2':assert await p.locator('#reset:visible,.hn-reset-filters:visible').count()<=1,'duplicate reset'
     if key=='sale':
      # Desktop uses the region rail. In mobile list mode the region
      # field is inline. The result toolbar owns the visible sort control.
      region='#quickRegion' if mobile else '.hn-discovery-region select[aria-label="시도·검색 범위"]'
      sort='.hn-tools select[aria-label="결과 정렬"]'
      for sel in ['.hn-search input',region,'#toggleAdvanced',sort]:
       assert await p.locator(sel+':visible').count()==1,sel
       el=p.locator(sel+':visible').first
       await el.scroll_into_view_if_needed()
       assert await el.evaluate("""n=>{const r=n.getBoundingClientRect();return r.width>=40&&r.left>=-1&&r.right<=innerWidth+1&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),sel
     add=p.locator('.hn-list :is([data-hn-action=compare],[data-station-compare],[data-add-compare]):visible').first
     await add.click()
     await p.locator('.hn-compare-tray').wait_for()
     await snap('tray')
     if key=='sale':
      assert await p.locator('.hn-compare-actions').evaluate('''n=>{
       const t=document.querySelector('#toast.show')
       if(!t)return true
       const r=t.getBoundingClientRect(),a=n.getBoundingClientRect()
       return r.bottom<=a.top || r.top>=a.bottom || r.right<=a.left || r.left>=a.right
      }'''),'toast covers tray'
     await check('actions','.hn-compare-actions')
     await p.locator('.hn-compare-close').click()
     dock=p.locator('.hn-compare-restore')
     await dock.wait_for()
     if mobile:assert await dock.evaluate('n=>Math.abs(n.getBoundingClientRect().left-n.parentElement.getBoundingClientRect().left)<3'),'list dock'
     await dock.click()
     await p.locator('.hn-compare-close').click()
     await p.locator('.hn-list .hn-row:visible').first.click()
     await p.locator('.hn-detail[open]').wait_for()
     await p.wait_for_timeout(650)
     await snap('detail')
     await check('close','.hn-detail .hn-close')
     await p.locator('.hn-detail .hn-close:visible').first.click()
     await p.locator('button[data-mode=map]:visible').first.click()
     await dock.wait_for()
     if mobile:assert (await dock.bounding_box())['x']>width/2,'map dock'
     await snap('restore')
     if mobile and key in ('ev','h2'):
      await p.set_viewport_size(dict(width=740,height=360))
      root=p.locator('.hn-unified-search')
      # Older deployments position the region notice at 32% of the resized map.
      # Test the dismiss button there before testing the controls it obstructs.
      await p.wait_for_timeout(450)
      notice=p.locator('body > [data-hannun-region=notice]:visible')
      if await notice.count() and not await p.locator('.hn-separate-filter').count():
       await notice.get_by_role('button',name='지역 안내 닫기').click()
       await notice.wait_for(state='hidden')
      if await root.get_attribute('data-sheet')=='focus':
       surface=p.locator('.hn-hud [data-action=surface]')
       await surface.click()
       assert await root.get_attribute('data-sheet')!='focus','surface button did not switch to split'
      await p.locator('.hn-tools .hn-discovery-select').wait_for()
      await p.wait_for_timeout(400)
      await snap('landscape')
      assert await p.locator('.hn-share [data-action=share]:visible,.hn-tools .hn-discovery-share:visible').count()==1,'split share'
      assert await p.locator('.hn-bottomnav button[aria-label="필터"]:visible').count()==1,'split filter'
      search=await p.locator('.hn-filterrow [data-action=search]').bounding_box()
      panel=await p.locator('.hn-panel').bounding_box()
      assert search and search['x']>=panel['x']+panel['width']-1,'map search overlaps list controls'
    except Exception as e:
     errors.append(ident+' '+str(e)[:1800])
     try:await snap('error')
     except Exception:pass
    finally:
     print(ident,[e for e in errors if e.startswith(ident)] or 'OK',flush=True)
     await p.close()
  await asyncio.gather(*(visit(key,w) for w in [390,1440] for key in sites))
  await browser.close()
asyncio.run(run())
# Build an offline comparison sheet alongside the original full-size captures.
gallery=['<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>한눈 운영 비교</title><style>body{font:16px system-ui;margin:20px;background:#f2f6f5;color:#143c39}section{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,var(--w)),1fr))}img{display:block;width:100%;margin-top:8px}a{color:inherit;text-decoration:none}</style><h1>돌봄한눈 기준 운영 화면 비교</h1>']
for w in [390,1440]:
 for state,label in [('map','지도'),('list','목록'),('tray','비교함'),('detail','상세'),('restore','지도 복귀')]:
  gallery.append(f'<h2>{w}px · {label}</h2><section style="--w:{210 if w==390 else 510}px">')
  for key,title in zip(sites,['주유','돌봄','휴양림','충전','수소','분양']):
   filename=f'{key}-{w}-{state}.png'
   if (out/filename).exists():gallery.append(f'<a href="{filename}">{title}한눈<img alt="{title} {label}" src="{filename}"></a>')
  gallery.append('</section>')
(out/'index.html').write_text(''.join(gallery)+'</html>',encoding='utf8')
(out/'observed.json').write_text(json.dumps(observed,sort_keys=True,indent=1))
if errors:raise SystemExit('\n'.join(errors))
if record:shutil.copyfile(out/'observed.json',baseline)
