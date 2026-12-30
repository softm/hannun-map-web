"""Read-only API doubles. Never replace a packaged script or rescue a missing file."""
import gzip
import hashlib
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

TODAY = datetime.now(timezone(timedelta(hours=9))).date()
DAY = '2026-11-01'


def forest_data():
    rows = [dict(forestId=f'T{i:03}', name=f'테스트 휴양림 {i:03}', region='경기' if i % 2 else '서울',
                 address='서울특별시 중구', managementType='국립', facilities='산책로',
                 latitude=37.56+i % 10*.001, longitude=126.97+i//10*.001)
            for i in range(150)]
    raw = json.dumps(rows, ensure_ascii=False).encode()
    body = gzip.compress(raw, mtime=0)
    version = hashlib.sha256(body).hexdigest()
    info = dict(path=f'versions/{version}/forests.json.gz', sha256=version,
                compressedBytes=len(body), uncompressedBytes=len(raw))
    manifest = dict(schemaVersion=1, generatedAt=DAY+'T00:00:00Z', dataVersion=version,
                    forestCount=len(rows), files=dict(forests=info))
    return rows, manifest, body


def notices():
    # Same schema as bunyanghannun/tests/browser_smoke.py. Dates stay in the application window.
    day = lambda n: (TODAY+timedelta(days=n)).isoformat()
    rows = [dict(id=f'test-{i:02}', title=f'검증 주택 {i:02}', source='applyhome', sourceName='청약홈',
                 region='서울', district='서초구', address='서울특별시 서초구 반포동 10',
                 type='민간분양', subtype='분양주택', areaBasis='exclusive-v2', provider='검증',
                 publishedAt=day(-10), applyStart=day(-1), applyEnd=day(5), moveIn=day(730)[:7],
                 minAreaSquareMeter=84, maxAreaSquareMeter=84, minPriceTenThousand=40000+i,
                 maxPriceTenThousand=40000+i, latitude=37.51+i*.001, longitude=126.97,
                 models=[dict(housingType='084A', exclusiveArea=84, supplyArea=109, priceTenThousand=40000+i)],
                 tags=['분양주택'], officialUrl='https://www.applyhome.co.kr/') for i in range(24)]
    return dict(schemaVersion=1, status='ready', generatedAt=day(0)+'T00:00:00Z',
                sources=[], notices=rows, noticeCount=len(rows))


def care(context):
    rows = [dict(i=str(30000000000+i), t='B03', n=f'검증 주야간보호센터 {i:02}', p='서울특별시',
                 c='중구', a=f'서울특별시 중구 예시로 {i}', g='A', ey=2023, z=25, es=99-i) for i in range(24)]
    ids = [r['i'] for r in rows]
    points = {k: dict(lat=37.5663 + (i//5-2)*.005, lng=126.9779 + (i % 5-2)*.005)
              for i, k in enumerate(ids)}
    context.add_init_script("if(location.protocol==='http:' && location.hostname==='127.0.0.1') for (const [id,p] of Object.entries("+json.dumps(points)+")) "
                            "localStorage.setItem('careCoord:'+id, JSON.stringify(p))")
    manifest = dict(daycare=dict(count=len(rows), revision=1, sourceDate=DAY, file='daycare.json'))
    responses = {'/care/manifest.json': manifest, '/care/daycare.json': rows,
                 '/care-photos/manifest.json': manifest, '/care-photos/daycare.json': {k: {} for k in ids},
                 '/nhis/manifest.json': dict(detailIds=ids),
                 '/nhis/vacancy-index.json.gz': dict(schemaVersion=1,
                     vacant={ids[0]+':B03':25, ids[1]+':B03':2},
                     occupancy={ids[0]+':B03':[0, DAY], ids[1]+':B03':[23, DAY]})}
    for i, key in enumerate(ids):
        sections = dict(general=dict(phone='02-000-0000'), capacity=dict(current=dict(male=0, female=0 if i == 0 else 23)))
        detail = dict(serviceCode='B03', collectedAt=DAY+'T03:00:00Z', sections=sections)
        responses[f'/nhis/details/{key}.json.gz'] = dict(institutionId=key, serviceDetails=dict(B03=detail))
        responses[f'/nhis/photos/{key}.json'] = dict(id=key, photos=[])
    return responses


def isolate(context, service, site, root):
    api = care(context) if service == 'dolbomhannun' else {}
    if service == 'huyanghannun':
        _, manifest, body = forest_data()
        api['/data/manifest.json'] = manifest
        api['/data/'+manifest['files']['forests']['path']] = body
    if service in ('dolbomhannun', 'huyanghannun', 'juyuhannun', 'bunyanghannun'):
        context.add_init_script(path=Path(__file__).with_name('map.js'))

    def handle(route):
        request = route.request
        path = urlsplit(request.url).path
        if request.method not in ('GET', 'HEAD'):
            return route.abort()
        if service == 'juyuhannun' and path.startswith('/api/stations/') and path.count('/')==3:
            return route.fulfill(json=dict(status='unavailable'))
        if request.url.startswith(site):
            if service == 'bunyanghannun' and path.endswith('/data/notices.json') and (root/'data/notices.json').is_file():
                return route.fulfill(json=notices())
            return route.continue_()
        if path == '/api/auth/session':
            return route.fulfill(status=401, json={}, headers={
                'access-control-allow-origin': 'http://'+urlsplit(site).netloc, 'access-control-allow-credentials':'true'})
        headers = {'access-control-allow-origin':'*'}
        for suffix, payload in api.items():
            if path.endswith(suffix):
                if isinstance(payload, bytes):
                    return route.fulfill(body=payload, headers=headers)
                return route.fulfill(json=payload, headers=headers)
        return route.abort()
    context.route('**/*', handle)
