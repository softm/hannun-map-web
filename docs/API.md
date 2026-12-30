# 0.1.0 API

[돌봄한눈 기준 커밋](https://github.com/softm/dolbomhannun/tree/2999fb4e5936b258dcdab7e13b4df4c463086eb5)에서 추출했다. 원본 8개 파일의 11개 구간은 tests/original.txt에 보존한다. 경계 객체와 스크롤 행의 변환은 tests/core.test.mjs에서 원본 입력과 대조한다.

src/index.mjs에서 이름으로 가져온다. 화면은 동일한 기준점의 CSS px, 시간은 ms, 좌표는 위경도 도 단위다. Rect는 left, top, right, bottom, width, height를 갖는다. 지리 경계는 west, south, east, north이며 날짜 변경선을 넘지 않는 영역을 가정한다. box 순서는 [west, south, east, north]다.

| 함수 | 동작 |
|---|---|
| visibleRect(map, panel, options) | 여백과 패널을 제외한 사각형. 잘못된 지도는 빈 사각형. 기본 위 72, 나머지 24, 패널 간격 24 |
| focusCenter(point, bounds, map, panel, options) | 표시 영역 중앙에 핀이 오도록 선형 근사한 지도 중심. 유효하지 않은 지도는 입력 좌표 반환 |
| fit(rects, pin, bounds, obstacles, preferred) | 라벨 크기 후보의 마지막부터 확인. 기본 top, right, left, bottom 순으로 시도. 8px 테두리와 6px 간격. level, side, rect, dx, dy 또는 null. candidate는 내부 전용 |
| isTap(start, end) | id, time, x, y와 start.multi, start.moved, end.inside 사용. 동일 포인터, 600ms 및 10px 미만 |
| focusAction(active, mobile) | 활성 상태에서 모바일 collapse-menu 또는 PC leave, 비활성은 null |
| canCollapseToolbar(flags) | enabled, mode=map, collapsed·immersive·overlayOpen·filtersOpen·typeOpen 모두 꺼짐 |
| swipeStep(dx, dy, elapsed) | 가로 64px 이상이며 세로 이동의 1.6배 이상이면 next 또는 previous. 나머지 null. elapsed는 원본 호환용 |
| createSheetState() | state(), set(mode, remember), drag(delta), toggle(), back() 제공. 초기 split. 위로 45px 이상이면 focus → map → split → list 순으로 한 단계 이동. back은 직전 상태와 교환 |
| pickSearchScrollRow(rows, listRect, scroll, horizontal) | 화면 순으로 정렬한 사각형 배열에서 원소 또는 null 반환. scrollTop, clientHeight, scrollHeight 사용. 가로는 최대 가시 폭, 세로는 시작·끝 2px와 상단 55px 기준 |
| distance(a,b) | 두 {lat,lng}의 구면거리 km. 누락 또는 비유한 입력은 Infinity |
| contains(bounds,point) | 경계선을 포함한 점 판정 |
| intersects(box,bounds,margin) | 기본 여유 0.005도. 미확인 box는 검색 후보에 포함 |
| shouldTightenRegionFit(box,bounds,minimumRatio) | 양 축 모두 기본 1.65배 이상이면 true. 빈 영역은 false |

## 검증

기준 확인은 README의 verify-origin 명령을 사용한다. CI는 별도 원본 저장소 접근 없이 SHA-256과 고정 원본의 실제 실행 결과를 비교한다. 브라우저 검사는 Chrome과 Python Playwright 1.56.0 환경에서 저장소 루트의 `python3 tests/demo.py`로 실행한다.

## 0.2.0 서비스 모듈

모든 함수는 src/index.mjs에서 가져온다. import만으로 외부 요청이나 권한 요청을 시작하지 않는다. 단위는 시간 ms, 위경도 도, 거리는 기존 distance와 같은 km다.

| 함수 | 계약 |
|---|---|
| loadNaverSdk({key, env, geocoder, loadTimeout, serviceTimeout, poll}) | 서비스가 발급받은 공개 ncpKeyId로 maps 객체를 반환하는 Promise. 문서당 스크립트 하나, geocoder 서브모듈 포함. geocoder=false는 Map 준비 시 반환하며 기본은 정·역변환 준비까지 대기. 기본 30초 로드, onload 이후 20초, 100ms 간격. 키 충돌은 SDK_KEY_CONFLICT, 스크립트 실패는 SDK_LOAD_FAILED. 로드 실패 시 자체 삽입 스크립트를 제거하고 재시도 가능. 외부에서 먼저 불러온 SDK는 호스트가 관리하며 키를 변경하려면 새 문서가 필요하다. |
| createLocation(env) | 기본 globalThis. permission()은 조회만 하며 미지원 시 unknown. 명시적 사용자 동작에서 request({quick,signal,isCurrent}) 호출. 같은 모드의 동시 요청 공유. 반환은 {lat,lng}. 호출자 취소나 만료는 AbortError. 브라우저의 진행 중인 측위 자체는 취소되지 않는다. |
| locationInfo(error) | reason, title, message 반환. denied, insecure, policy, unsupported, timeout, unavailable 구분. quick 모드만 사전 권한 거절을 사용. 5초 저정밀 요청 후 시간 초과·신호 실패에 한해 1회 정밀 재시도. quick 7초, 수동 10초 |
| createQueue(limit=4) | 반환된 enqueue(task)에 비동기 작업 함수를 전달한다. FIFO, 양의 정수 동시 실행 제한. 실패 후 다음 작업 진행 |
| createGeocoder(maps, options) | SDK 객체 필요. concurrency 기본 4, timeout 기본 10초. searchAddresses(query)는 중복 제거한 {label,point} 배열, geocodeAddress(address)는 첫 좌표 또는 null. 원문 결과가 없으면 단순화한 주소로 한 번 더 검색. reverseGeocode(lat,lng)는 유한 숫자만 받고 소수점 5자리로 캐시. 실패와 시간 초과는 예외. clear()로 캐시 무효화 |
| normalizeAddressKey, simplifyAddress | 주소 문자열을 캐시 키로 정규화하거나 검색용 도로명·지번으로 단순화 |
| buildReverseResult(results) | SDK v2.results에서 도로명·지번 주소와 도·시군구·읍면동을 구성. 지역 정보가 없으면 null |
| createDataLoader({baseURL, fetcher, ...options}) | load(path,{signal})으로 JSON 반환. 상대 경로는 절대 baseURL 필요. GZIP 헤더를 검사해 자동 해제하고 이미 풀린 응답은 일반 JSON으로 처리. HTTP 오류, 잘못된 JSON·GZIP은 거부. signal 지정 시 독립 요청으로 캐시 우회. clear() 지원 |
| navigationLinks({name,address,point},{ua,appName}) | href, web, label 반환. appName은 호출 서비스 출처 등 앱 식별자. 생략하면 웹 사용. Android intent에 웹 대체 URL 포함, iOS nmap 사용. 국내 범위 밖 좌표는 주소 검색으로 대체 |
| armNavigationFallback(link,env,delay=2200) | iOS 링크 클릭 직전에 호출. 페이지가 숨겨지거나 pagehide 발생 시 취소. 반환된 함수로 타이머와 구독 해제. 연속 클릭 전에 이전 타이머 취소 |

캐시는 인스턴스별 메모리에만 유지한다. 기본 ttl 300000, maxEntries 256이며 먼저 저장한 값부터 제거한다. 0으로 설정하면 완료된 결과는 저장하지 않는다. now는 테스트용 시간 함수다. 같은 키의 진행 중 요청을 공유하며 반환 객체는 읽기 전용으로 취급한다. clear 이후 기존 요청은 호출자에게 반환되지만 캐시를 다시 채우지 않는다. 계정 전환 시 인스턴스를 교체한다.

### 원본 및 검증 범위

돌봄한눈 2999fb4의 care-location.js, care-navigation-link.js, care-data.js, naver-geocoder.js에서 5개 구간을 tests/phase2.txt로 고정했다. SDK 로딩은 index.html의 준비 단계를 참고해 문서별로 재구성했다. 키는 테스트 파일에 포함하지 않는다. 자동화는 대체 SDK와 가상 위치, 가상 응답을 사용한다. 실제 인증, 요금, 네트워크와 설치 앱 전환은 소비 서비스별로 검증한다.

## 0.3.0 지도 컨트롤러

```js
import {loadNaverSdk, createNaverAdapter, createMapController, gridCluster} from './src/index.mjs'

async function start(host, key, rows, renderList) {
  const maps = await loadNaverSdk({key, geocoder:false})
  const map = createNaverAdapter({maps, host, center:{lat:37.5,lng:127}, zoom:13})
  const controller = createMapController({
    map, cluster:gridCluster(72,17),
    source:async ({view,query,signal})=>({items:rows,partial:false}),
    render:state=>renderList(state.items,state.selectedId,id=>controller.select(id))
  })
  await controller.search({})
  return controller
}
```

지도 호스트는 표시 상태에서 크기를 확보한다. 네이버 SDK가 준비된 뒤 생성한다. 사용 중인 SDK가 첫 idle 이후에만 투영을 제공한다면 첫 검색을 idle까지 지연한다. 반환한 컨트롤러는 화면 종료 시 destroy()한다.

### 데이터와 요청

- source({view,query,signal})은 {items,partial} 또는 그 Promise를 반환한다. fetch에 signal을 전달해야 네트워크까지 중단된다. 중단을 지원하지 않는 소스도 이전 결과를 반영하지 않는다. 쿼리는 복제 가능한 데이터여야 한다.
- 항목은 {id,name,point} 형식이다. 비어 있지 않은 고유 문자열 id가 필수다. 좌표는 {lat,lng}다. viewportItems(items,bounds)는 경계 포함, 날짜 변경선을 넘지 않는 영역을 사용한다. 좌표가 없으면 선택적 regionBox와 neighborhoodBox로 걸러 목록에만 유지한다. box 순서는 서·남·동·북이다.
- search(query)는 새 검색을 시작하고 선택을 초기화한다. 검색 실패 시 기존 결과를 유지하고 예외를 반환한다. cancel()은 대기 중 재검색과 현재 요청을 중단한다. 취소한 요청은 {cancelled:true}로 끝난다. research()는 현재 조건으로 수동 영역 검색을 하며 목록 모드와 enabled()가 false일 때 동작하지 않는다. 재검색 오류는 onError로 전달한다.
- select(id)는 해당 항목을 선택하고 select(null)은 해제한다. 없는 ID는 false를 반환한다. 같은 좌표는 핀 하나에 묶이고 클릭할 때마다 구성 ID가 순환한다. render(state)에서 items, selectedId, reason, groups, partial, count, labels, budget, dense, compact 및 patch를 읽는다. render가 받은 값은 읽기 전용으로 다룬다. 목록 스크롤과 카드 DOM 처리는 호스트가 담당한다.
- setListState({mode,listView,scrollTop})은 map/list, cards/rows/compact, 0 이상 스크롤을 기록한다. snapshot()은 버전 1의 화면·검색·선택 상태를 복제한다. restore(snapshot)는 화면 복원 후 데이터를 다시 조회하고 여전히 존재하는 선택만 복원한다. 저장 매체는 호스트가 선택한다. 토큰·개인정보를 쿼리에 넣지 않는다.

### 마커와 지도 연결

| 공개 함수 | 동작 |
|---|---|
| createNaverAdapter({maps,host,center,zoom,options,icon}) | 기본 zoom 12. instance로 네이버 지도를 노출한다. 기본 라벨은 textContent로 처리한다. 서비스별 icon(group)은 SDK 아이콘을 반환한다. |
| createMapController({map,source,cluster,measure,obstacles,clock,render,onError,enabled}) | 인스턴스별 요청과 선택을 관리한다. redraw()로 현재 결과를 재배치한다. destroy()는 구독과 마커를 정리하고 어댑터를 종료한다. |
| gridCluster(size=64,untilZoom=17) | CSS px 격자. 지정 줌 이상은 같은 좌표만 묶는다. 별도 전략은 cluster({x,y},view)에서 셀 키 또는 null을 반환한다. 핀 위치는 첫 항목 또는 선택 항목이다. |
| markerDensityLimit(width,height) | 표시 좌표 수가 화면 면적 기준 12~80을 넘으면 compact. 500 초과는 dense |
| markerScale(zoom) | 13·16·18을 경계로 dot, pin, name, detail 반환 |
| labelBudget(zoom,width,height) | 화면 면적·배율에 맞춰 최대 40개. 선택 → 기존 라벨 → 키 순으로 fit을 적용한다. measure(group,pin)은 라벨 후보 Rect 배열, obstacles()는 장애물 Rect 배열을 반환한다. |
| createZoomResearch({enabled,prepare,search},clock) | gesture 후 2초 내 zoom만 자동 조회한다. idle에서 650ms 지연을 재설정하며 drag는 대기 조회를 취소한다. 수동 research, pending, cancel을 지원한다. |

다른 지도는 view() → {center,zoom,bounds,width,height}, setView(view), project(point) → {x,y}, patch({add,update,remove}), on(type,handler) → 구독 해제 함수로 연결한다. 화면 크기와 투영은 지도 내부 CSS px이다. setView는 변경 적용 후 완료되는 Promise도 허용한다. 이벤트는 gesture, zoom, drag, idle, marker(그룹 키)다. add/update는 그룹 배열이고 remove는 키 배열이다. 그룹은 key, ids, point, name, selected, scale, label, clustered, compact, dense를 포함한다. 개별 핀은 ID, 격자는 셀 키로 갱신한다. 동일 좌표의 첫 ID가 바뀌면 핀이 교체될 수 있다. 사용자 위치 이동이나 목록 선택 후 이동 정책은 호스트에서 결정한다.

비교 기준은 돌봄한눈 2999fb4이며 tests/phase3.txt에 고정했다. 원본 밀도, 배율, 라벨 수·우선순위, 경계와 확대 재검색 동작을 대조한다. 네이버 객체는 테스트 대역으로 검증한다. 실지도 인증과 실제 핀 렌더링 속도는 이 측정 범위에 포함되지 않는다.

## 0.4.0 공통 지도 화면

정적 페이지는 src/ui.css를 link로 연결하고, 번들러는 패키지의 ./ui.css 경로를 import한다. 호스트에는 명시적인 높이(예: 100dvh)가 필요하다. import 시 DOM을 변경하지 않는다.

```js
import {mountMapUI, loadNaverSdk, createNaverAdapter, gridCluster} from './src/index.mjs'

async function mount(host, key, source) {
  const maps = await loadNaverSdk({key, geocoder:false})
  const ui = mountMapUI(host, {
    title:'주변 장소', source, cluster:gridCluster(72),
    createMap:canvas=>createNaverAdapter({maps,host:canvas,center:{lat:37.5,lng:127}}),
    storage:sessionStorage, storageKey:'places:view:v1',
    theme:{primary:'#076759',sidebar:'400px'}
  })
  await ui.search()
  return ui
}
```

| 설정 | 동작 |
|---|---|
| createMap(canvas), source | 0.3 어댑터와 검색 함수. 검색창 입력은 query.text. SDK와 인증은 서비스 소유. 모드 전환 후 resize가 필요하면 어댑터에 resize()를 구현한다. |
| card(item,doc), detail(item,doc) | DOM 노드 또는 텍스트 반환. 카드 버튼 내부에는 중첩 버튼을 넣지 않는다. 기본 카드의 name, address, summary를 순서대로 축약한다. 외부 문자는 textContent로 표시한다. |
| menu | {label,run(ui)} 배열. 생략 시 지도와 목록 전환 메뉴. 배경 터치·Escape로 닫는다. |
| history | 기본 false. true면 상세를 열 때 히스토리를 한 번 추가한다. 뒤로가기로 닫는다. 라우터가 직접 처리하면 기본값을 유지한다. |
| href, storage, storageKey | resolveListView(href,saved)는 mode=list의 유효한 listView, 저장된 값, cards 순으로 결정한다. 저장소와 서비스 전용 키를 함께 제공해야 보기 설정이 저장된다. |
| theme | primary, accent, surface, text, radius, sidebar, font. 신뢰할 수 있는 CSS 값 사용. 색상 대비를 확인한다. 스타일은 data-hannun-map 아래로 제한한다. |

- 1000px 이하는 하단 시트, 1001px 이상은 좌측 패널이다. 시트는 focus/map/split/list 순이며 45px 드래그, 탭 또는 방향키를 지원한다. 별도 목록 모드에서는 지도를 숨기고 현재 결과를 전체 폭에 표시한다.
- ui.search({text})는 조회 상태와 결과 또는 {error}를 반환한다. ui.setMode('map'|'list'), ui.setView('cards'|'rows'|'compact')로 전환한다. ui.controller.select(id)와 핀 선택은 상세를 연다. 좌우 스와이프와 이전·다음으로 이동하고 ui.closeDetail()은 선택을 해제하며 기존 초점과 스크롤을 복원한다.
- ui.snapshot()과 await ui.restore(snapshot)는 검색어, 지도 상태, 목록 모드, 보기 방식, 시트, 기준 항목 ID와 오프셋을 다룬다. 열린 팝업과 사용자 계정은 자동 복원하지 않는다. 민감한 검색어를 영구 저장하지 않는다.
- ui.setTheme(values), ui.toast(message,ms), await ui.confirm(message), ui.destroy()를 제공한다. 종료하면 어댑터와 DOM 구독·타이머·관찰자를 정리한다. 재장착 전 종료한다.
- [가상 지도 예제](../examples/ui.mjs)는 동작 확인용이다. 실제 네이버 인증, WebView, 소비 서비스별 카드와 운영 데이터는 별도 검증한다.


## 0.4.1 반응형 레이아웃과 네이버 지도 연결

[휴양림한눈 Draft PR #2 커밋 0f13841](https://github.com/softm/huyanghannun/commit/0f13841e840d3affb5b39c98cadfc0576084d29b) 및 [실지도 Actions 51354665586](https://github.com/softm/huyanghannun/actions/runs/51354665586)에서 검증한 구조를 일반화했다. 1000px 이하 세로 화면에서 지도와 하단 시트 영역이 겹치지 않는다. 1000px 이하·높이 600px 이하의 가로 화면에서는 split/list 시트 상태를 좌우 분할로 표시하고 focus/map은 기존 하단 축소 방식을 유지한다. 방향키 및 위아래 드래그로 상태를 변경하고, 별도 목록 모드는 전체 폭을 유지한다. 375px 이하에서는 입력과 목록 도구 여백을 축소한다. 호스트는 명시적인 높이를 제공해야 한다. 외부 필터나 헤더가 있다면 남은 공간을 flex/min-height:0 등으로 확보한다.

| API | 동작 |
|---|---|
| createNaverAdapter({...,tileTimeoutMs=15000}) | SDK를 별도 내부 요소에 생성하여 상위 요소의 반응형 크기와 분리한다. ResizeObserver를 사용 가능한 DOM에서 자동 등록한다. |
| map.resize() | 양수 크기가 변경된 경우에만 SDK setSize 호출 후 true. 숨김/동일 크기/종료 후 false. 크기는 CSS px. SDK 중심·줌은 유지한다. |
| map.ready | 첫 SDK tilesloaded 이벤트에서 완료되는 Promise. 시간 초과 NAVER_TILE_TIMEOUT, 준비 전 종료 NAVER_MAP_DESTROYED로 거부된다. SDK 네트워크·인증의 독립적인 성공 판정은 아니다. |
| map.on('tiles', fn) | SDK의 tilesloaded 이벤트마다 호출한다. 기존 on() 구독 해제로 취소한다. |
| map.setLocation({lat,lng}) / map.setLocation(null) | 위치 마커 생성·이동·제거. 유효한 좌표 및 null은 true, 잘못된 좌표와 종료 후 false. 위도 ±90, 경도 ±180. 자동 이동이나 위치 요청·저장은 하지 않는다. |
| ui.ready | 어댑터 ready를 전달한다. 준비 API가 없는 어댑터는 즉시 완료. 준비 전에는 영역 재검색 버튼과 자동 영역 검색을 비활성화한다. |
| ui.setLocation(point) | 어댑터 setLocation을 위임한다. 미지원 또는 종료 후 false. |
| destroy() | SDK 관찰자, 타일 대기 타이머, 위치 마커, SDK 내부 요소, 구독을 해제한다. 반복 호출 가능. |

```js
const maps = await loadNaverSdk({key, geocoder:false})
const ui = mountMapUI(host, {
  createMap: canvas => createNaverAdapter({maps,host:canvas,center:{lat:37.5,lng:127}}),
  source
})
try {
  await ui.ready
  await ui.search()
  ui.setLocation({lat:37.5,lng:127})
} catch (error) {
  // 연결 실패 안내 또는 서비스 자체의 대체 지도 처리
  ui.destroy()
}
```

기존 0.4.0 어댑터 계약과 상태 스냅샷 형식은 유지한다. 기존 서비스가 canvas 자식에 직접 적용한 SDK 전용 CSS가 있다면 내부 .hn-naver-surface에 맞게 검토한다. SDK 이미지 성공 응답, 화면 내 실제 타일 타당성, 인증 및 기기 GPS는 서비스의 등록 주소에서 별도 검증한다.

## 0.4.2 opt-in interaction profile

`mountMapUI(host, { interactionProfile: 'hannun', policy, controls, bottomNav })`
enables the icon-based segmented map/list switch, non-modal detail, user scroll
selection, responsive sheet/anchor restoration and map HUD. Omit the profile to
retain 0.4.1 behavior. The map adapter can implement `zoomBy(delta)`,
`focusPoint(point)`, `getMapType()`, `setMapType('normal'|'hybrid')`, and `fitBounds(points)`.
Service-owned controls are callbacks receiving the mounted API: `locate`, `fit`,
`share`, `filter`, `search`, `layers`, `saved`, `research`, `plus`, `minus`.
Use false to hide optional controls. `bottomNav` entries are
`{icon,label,run}`; services own the meaning and side effects of those actions.
`policy.initialSheet` defaults to focus; `policy.viewport` defaults to idle
(user drag → idle → 650ms), or manual. Region and saved scopes inhibit automatic
viewport search. `search(query,{scope,preserveSelection})`, `setScope(scope)`,
`setSheet(state)` are additional UI operations. `searchInput`, `onSearch` allow
a service to retain its own search pipeline. Scroll events update selection only
after user intent; closing the non-modal detail does not restore the opening
scroll position. Native dialog and legacy history behavior remain supported.
Preview: `examples/ui.html?profile=hannun`. Native SDK and service-specific
action callbacks require integration verification before deployment.

The profile additionally exposes `setSurface('split'|'focus')` for desktop map
focus without changing map/list mode. Snapshot carries surface and adapter map
type; a collapsed sheet retains its last visible anchor. Keyboard Escape and
a genuine map tap collapse search/menu overlays; movement and multi-touch do not.
The sample CI installs Korean fonts and captures details as well as maps/menus.

### 0.4.2 탐색 세션 보강

- `setWorkspace('saved'|'search')`: 공통 UI 상태와 조회 scope를 변경하며 `onWorkspace(next, ui, previousSnapshot)`으로 호스트에게 데이터 전환을 위임한다. 저장 목록과 계정 자체는 라이브러리가 소유하지 않는다.
- `searchInput`: 서비스 검색 input을 공통 form 안으로 이동한다. 기존 이벤트 보존. `shareState` 및 `shareFilterKeys`는 공개 필터를 명시적으로 허용한다.
- `share()` / `createMapShareUrl` / `readMapShareUrl`: 공개 ID, 보기 방식, 지도 유형, 명시적 중심과 줌만 복원한다. 계정·저장 목록·검색어·기존 URL의 query/hash는 공유하지 않는다. native share → clipboard → 수동 복사. 취소는 오류가 아니다.
- `returnKey` + `storage`: `saveReturn()`이 서비스별 일회성 토큰을 생성하고 `restoreReturn(token)`이 TTL 안에서 한 번 복원한다(기본 10분). 로그인·로그아웃·외부 화면 이동은 호스트가 수행한다. 저장 workspace를 복원하는 경우 host 데이터 공급자는 해당 scope를 처리해야 한다.
- `history:true`: 상세 ID를 단일 history entry로 관리하고 같은 상세 패널 내 이동은 replace한다. 뒤로 닫고 앞으로 해당 ID를 재선택한다.
- Naver `setView`: 같은 중심/zoom으로 중복 이동하지 않으며 변경된 중심과 줌만 동기적으로 SDK에 전달한다. 타일 검증은 decoded tile coverage까지 확인해야 한다.

### 0.4.2 탐색 UI 후속 보강

- `policy.stickyReading` (hannun 프로필 기본 활성): 독립 목록에서 48px 이후 검색 중심, 120px 이후 읽기 중심으로 축소한다. 위로 24px 이상 이동하거나 맨 위에 도달하거나 검색 포커스가 들어오면 복원한다. 지도 시트와 상세 팝업에서는 적용하지 않는다.
- `policy.pullRefresh: true` (기본 비활성): 독립 목록 최상단에서 단일 터치 수직 당김 76 CSS px 이상이면 놓을 때 1회 새로고침한다. 140px 상한, 수평·상향·멀티터치·취소·상세·메뉴에서는 실행하지 않는다. `onRefresh(ui)`로 서비스 데이터 갱신 위임; 미지정 시 현재 controller query/scope 재조회. 실행 중 중복 방지. 실패는 기존 목록 유지.
- `map.focusPoint(point, rect?)`: rect는 지도 기준 CSS px의 안전 사각형이다. 이미 안전 영역에 있는 마커는 이동하지 않고, 공간이 48px 미만이면 이동하지 않는다. SDK 역투영으로 지도 중심을 이동하며 zoom은 유지한다. `options.render(state,{markerRect})` 및 `options.reposition(row,rect)`를 사용해 서비스 자체 마커 어댑터에도 동일 공간을 전달한다.
- 모바일 focus의 상단 도구는 지도 위 오버레이이며, 하단 플로팅 메뉴는 저작권을 위해 30px 간격을 둔다. 충분한 세로 화면의 focus 상세는 하단 비모달 패널, 가로·짧은 화면과 독립 목록은 기존 전체 상세 전환을 사용한다.

- `map.releaseFocus()`: 상세가 닫힐 때 자동 보정 직후의 중심/줌이 그대로인 경우에만 보정 이전 중심으로 복원한다. 사용자가 직접 변경한 지도 위치는 덮어쓰지 않는다.

### Android WebView 호스트 연동 (0.4.2 보강)

- `ui.handleBack(): boolean`: 동기 호출. 서비스 `onBack()`이 true를 반환하면 자체 비교창 등의 닫기를 우선한다. 이어서 확인창 취소, 입력 포커스 해제, 메뉴 닫기, 검색 오버레이 닫기, 상세 닫기, 모바일 분할 시트 → 전체 지도, 독립 목록 → 지도 순으로 한 단계 처리한다. 처리되지 않거나 destroy 이후에는 false. WebView 호스트는 true이면 **추가 goBack 호출 금지**, false일 때만 WebView 탐색 기록 또는 종료 확인 처리를 수행한다. Android IME가 먼저 소비하는 뒤로가기는 호스트 정책에 따른다. 웹의 브라우저 history는 상세 진입/닫기/앞으로 이동에 한해 관리한다.
- `history:true`와 `returnKey`를 조합하면 동일 서비스의 history 키가 문서 재진입에도 유지된다. 서비스별 고유 키 및 단일 마운트를 사용한다. 닫기 직후 새 선택이 들어오는 비동기 history 경합을 보정한다.
- `onRestoreWorkspace(workspace, snapshot)`: 선택적 동기/비동기 callback. 데이터 조회를 다시 하기 전에 서비스 자체의 필터 및 저장 목록 scope를 복원한다. 계정 인증이 아니라 탐색 상태 복원 계약이다. 서버/호스트의 인증 완료 이후에만 `restoreReturn(token)`을 호출한다. 같은 origin 및 세션 저장소를 유지해야 하며 토큰을 로그인 URL/외부 사이트에 노출하지 않는다. 일회용/10분 TTL은 유지된다.
- `visualViewport` 지원 엔진에서 입력 중 비확대 상태(scale 약 1)이고 보이는 높이가 100 CSS px 이상 감소하는 경우에만 키보드용 최대 높이를 적용한다. 확대 상태에서는 지도/목록 레이아웃을 임의로 재조정하지 않는다. 호스트의 adjustResize, CSS vh/dvh 폴백을 함께 사용한다.
- edge-to-edge WebView에서는 viewport-fit=cover를 지정하고 외곽 host에 safe-area-inset-* 또는 호스트가 주입한 dp→CSS px 값을 적용한다. 예제는 `--hn-inset-top/right/bottom/left`를 지원한다. host가 처리했다면 `--hn-safe-bottom:0px`를 지정하여 상세/하단 메뉴에 중복 적용하지 않는다. native에서 이미 여백을 적용한 WebView에는 추가 여백을 주입하지 않는다.
- 지도 SDK가 자체 핀치/패닝을 소유한다. 목록 및 상세는 축에 따른 touch-action을 사용하며 두 번째 손가락/취소 시 상세 좌우 이동을 무효화한다. 접근성 페이지 확대는 차단하지 않는다.
- CI `tests/webview.py`: Android형 UA/터치 화면, randomUUID 미지원, 동기 back callback, 뒤로가기 경합, 상세 회전, 두 번째 포인터 무효화, 문서 이동 후 저장 목록/선택/보기/줌 복원 및 토큰 재사용 차단, 키보드/안전 여백 값 주입. 이는 Chromium 모의 검증이며 System WebView, 실제 IME, 시스템 뒤로가기, 물리 디스플레이 컷아웃, OAuth SDK는 별도 실기기 검증 대상이다.

## 릴리스 호환성
42개 공개 함수와 패키지 엔트리는 release/0.4.2.json에 고정한다. 0.4.1 API 34개 및 snapshot v1 양방향 호환, 기존 기본 profile은 별도 compatibility CI에서 검사한다. render state에 scope가 추가되며 기존 enabled 콜백에는 추가 reason 인수가 전달될 수 있으므로 정확한 객체 키/인수 개수에 의존하지 않는다. 서비스 filter, share 및 계정 권한은 host 책임이다. [릴리스 기준](RELEASE-0.4.2.md) · [Android 호스트](ANDROID-WEBVIEW.md) · [서비스 템플릿](../templates/README.md).

### 0.4.3: desktop workspace composition (opt-in)

Pass `workspaceLayout: {header, sidebarTop, sidebarExtra, mapInfo, detailActions}` with `interactionProfile: 'hannun'`. Each supplied value is a service-owned DOM node. The first three nodes and the original search form move into desktop header/sidebar slots on widths above 1000px; the original nodes return on mobile or destroy, preserving listeners. `mapInfo` and `detailActions` occupy dedicated map and detail slots (map info hidden on mobile). The host must fill its available viewport, with no outer max-width or fixed minimum height. `theme['detail-width']` optionally overrides the responsive detail width. Default 0.4.2 layout remains unchanged when omitted. Metric cards use `.hn-card-metrics`, `.hn-metric`; card content is service-owned and must not contain nested buttons. The non-modal detail remains independently scrollable. The SDK adapter rejects non-finite or implausibly distant inverse-projection results during camera transitions; this is a defensive correction, not a guarantee against network tile outages.

### Workspace visual refinement (0.4.3 draft)
The opt-in workspace now uses consistent 44–48px control targets, stronger
card hierarchy, a Korean-first font fallback (no network font request), and
a desktop detail panel inset that preserves the map chrome. Existing profiles
without workspaceLayout keep their previous styles. An additional instance
method `syncMapType()` refreshes the layer button's pressed state and root
`data-map-type` after a host asynchronously replaces or initializes its adapter.
The method does not change map type, fetch tiles, or persist anything.

## 0.4.3 workspace design refinement
- Optional workspaceLayout uses locally hosted Pretendard Variable 1.3.9 (45–920, font-display: swap); theme.font still overrides it. Legacy layouts retain their font. Vendor both src/pretendard-variable.woff2 and src/pretendard-license.txt.
- menu item optional icon: workspace menus render the semantic mapIcon plus accessible text. New names: phone, directions, bed, users, price, info.
- .hn-metric[data-tone=accent|muted] is optional styling; the host owns actual data. Detail actions respect hidden unavailable actions.
- Mobile focus marker/detail uses partial sheet; list selection retains larger reading detail; explicit expand uses full viewport.

### 0.4.4 탐색·보고서 공통 기능
- `mountMapUI({rowAction:{selected(row),toggle(row)}})`: 각 목록 항목 오른쪽 독립 +/− 버튼. 담기 동작은 서비스가 소유하며 상세 진입을 일으키지 않는다. 외부 변경 시 `ui.refreshRowActions()` 호출.
- `dependentOptions(rows, choices, classify, {allLabel})`: 상위 지역 등으로 제한한 데이터에서 실제 하위 선택지 및 건수 계산. 없는 분류는 제외.
- `fitPointView(points,{width,height,padding,minZoom,maxZoom})`: 유효 좌표의 경계를 화면에 맞춰 지도 중심/줌 계산. 빈 좌표는 null.
- `openMapReport(document,{title,items,fields,note,comparison})`: 서비스의 사실 기반 필드만 표시, 보고서 미리보기 및 브라우저 인쇄/PDF 저장. 서버 전송 없음. Android 인쇄 지원은 호스트에 따름.

### 0.4.5 시설 마커·위치 확대·직접 PDF
- `facilityMarkerStyle({category,name,zoom,nationwideZoom,selected,single,palette})`: 검증된 색상/모양 토큰, 개별 시설 기호 및 라벨. 전국 기준보다 확대되면 단일 시설명을 기본 표시하며 클러스터에는 개수를 유지한다. 서비스가 팔레트를 제공하고 어댑터가 토큰 변경도 diff 대상에 포함한다.
- `currentLocationView({lat,lng},currentZoom,{minZoom=13,maxZoom=17})`: 위치 마커 표시와 별도로 명시적 현위치 요청의 중심/줌 계산. 기존 확대가 더 깊으면 유지.
- `createMapReportPdf(document,report)`: 로컬 폰트 기반 A4 페이지 이미지 PDF File 생성. 텍스트 선택이 아닌 이미지형 PDF이며 네트워크 요청 없음. `openMapReport`의 버튼은 PDF 파일 직접 다운로드; 파일 공유 API 지원 시 다운로드 이후 공유 선택창 제공.

## mountFilterPopup (0.4.6)

`mountFilterPopup({content, title='검색 필터', closeLabel='결과 보기', parent=content.ownerDocument.body})` mounts a native modal with scrollable content. The caller provides a connected DOM element containing existing filter controls; the node is moved (not cloned), preserving listeners, values and service-owned search semantics. Import has no side effects. Returns `{element, isOpen, open(trigger?), close(), destroy()}`. Open is idempotent and returns false after disposal; close is idempotent. Escape, backdrop click, close and done dismiss without changing values; callers may use `isOpen` in their app back handler. Destroy returns content to the original location. Requires a browser with native dialog support; CSS is included in ui.css. No service data, network requests, filter evaluation, or authentication are included. Existing APIs unchanged.

## 0.4.7 list views and comparison tray

List view buttons retain `cards`, `rows`, `compact`, scroll restoration, ARIA state and data semantics; icons and selected styling follow the care reference. `mountCompareTray(root,{onOpen,onClear?,label?})` is an opt-in nonmodal summary/dock. `update([{id,name,badge?}])` receives the service-owned current comparison members. `isExpanded`, `collapse()`, `destroy()` are available. Desktop expands on new items without open detail; opening detail collapses; mobile uses a side dock and hides during detail. The host supplies the full comparison table/clear callbacks, persistence/report logic remains service-owned. No automatic data writes.

## 0.4.8 comparison / saved workspace / explicit account sync

- `renderComparisonTable(host,{items,fields,id,name,badge,onRemove,onSelect,empty,valueText})`: renders a semantic horizontally scrollable comparison grid with sticky field and item headings, optional item/remove actions, and existing scroll preserved. Fields are `{label,value(row),render?(value,row,doc)}`; optional renderer returns a DOM node or text. The service owns validation, business fields, links, limits and persistence. PDF uses the existing `openMapReport`.
- `mountSavedWorkspace(host,{onFind,onCompare,onSync,label,empty})`: opt-in saved-workspace toolbar. `update({active,savedCount,compareCount})` updates visibility and counts; `destroy()` removes the toolbar. No data movement.
- `mountMapUI` optional `favoriteAction:{selected(row),toggle(row)}` adds a sibling saved-item action only in saved workspace; `savedEmptyText` customizes the empty state. Existing compare row action and search behavior are unchanged.
- `normalizeSavedData(data,{compareLimit=4,maxFavorites=20000})` validates schema 1 with string IDs, preserves leading zeroes/order, deduplicates, rejects invalid or oversized data. `planSavedSync(local,remote,options)` returns nonmutating local, remote, merged (null if limits exceeded), mergedCompareCount and compareLimit. No silent truncation/deletion.
- `mountSavedSync(document,{getSession,readLocal,writeLocal,readRemote,writeRemote,compareLimit,title})`: opt-in modal. Session adapter returns stable `{uid,client}`; cloud get returns null or `{value,revision}`; put uses expected revision; local write receives new and expected prior data and must back up/rollback atomically. Account authentication, encryption, permissions and storage belong to the service/approved account SDK. User enters vault password, reviews counts, checks confirmation and explicitly selects merge, upload or restore. No request on login, no silent overwrite, no password persistence, no auto retry after conflicts. Account change/stale local data aborts. Cloud and local are not one transaction; if remote succeeds but local fails the UI reports partial completion. Remote restore rechecks revision. Never include credentials or location in payloads. `open/close/isOpen/destroy` lifecycle.

## 0.4.9 public collection sharing / visit planning
- `createCollectionShareUrl(href,{site,kind,ids},{maxItems=500})` creates an explicit public `hns` snapshot (favorites or comparison, ordered public IDs only), removing all unrelated query/fragment/credentials. URL max 24,000 characters; unsupported IDs/limits reject, no silent truncation. `readCollectionShareUrl(href,{site,validIds,maxItems})` checks site/version/format, returns valid ordered IDs, missing/total counts or an error; no mutation. `clearCollectionShareUrl` removes only hns. Do not share account/user/position, and use a no-referrer policy on the consumer.
- `shareCollectionLink({url,title},env)` uses an optional trusted `HannunTextShare` native listener, Web Share API (system chooser, KakaoTalk when available), then clipboard/manual. Native request/OS chooser opening is not delivery confirmation; canceled shares are not copied.
- `mountCollectionShare(document,{site,href,rows,onView,onImport,onRoute,onCompare,maxItems})` provides explicit outbound preview and read-only incoming preview; only explicit `onImport` may change local storage, consumer must preserve/cap and back up data. Public share uses facility IDs; no server write. `open(kind,ids)/receive(incoming)/isOpen/close`.
- `planVisitRoute(items,{origin=null,optimize=true,limit=16})` validates 2–limit unique IDs and coordinates. Ordered public stops {id,name,address,point}; start at first facility unless explicit origin. Deterministic nearest neighbour / bounded 2-opt or unchanged order; `kind:'straight',origin,stops,legs,path,distanceKm`. Distances are straight-line only; no travel duration. No data/network side effects.
- `resolveVisitRoute(plan,{provider,signal})`: optionally use consumer-approved injected roadway provider, receiving {start,goal,waypoints,signal}, returning {path:[{lat,lng}],distanceMeters,durationSeconds}. Strict validation; failure returns straight-line plan with roadUnavailable, cancellation rejects. No built-in credential/endpoint.
- `visitLegNavigation(from,stop)` returns an external Naver web driving-directions link. `mountVisitPlanner(document,{items,getOrigin,onDraw,provider,limit})` explicit location choice, editable stops/order, per-leg links and map callback; on close cancel provider, no automatic location lookup or upload. `createNaverVisitOverlay({maps,map})` draw/clear numbered map pins and dashed straight-line or solid road polyline, separate from base markers. Caller clears on exit/destroy.
- `mountSavedWorkspace` supports optional onShare/onRoute. `mountMapUI` opt-in sharedWorkspace and shareShared supports a transient third workspace; service owns filtering, restoration, and read-only snapshot, not saved data.

## 0.4.10 road paths, saved order and detail controls
- `createDirectionsProvider({endpoint,fetcher,timeoutMs=15000})`: opt-in HTTPS JSON POST compatible with the shared Directions Worker (start/goal/waypoints as lat/lng, option traoptimal). No browser secret; distance metres, duration milliseconds converted to seconds, lng/lat path converted to point objects. Up to 15 waypoints; cancellation/timeout or invalid response falls back via resolveVisitRoute. Host must authorize its origin and provider usage. No request on import. `visitRouteSummary(plan)` labels road vs straight; `openVisitRouteReport(doc,plan)` uses the existing PDF/download/native share path and distinguishes straight leg distances from road total.
- `moveSavedItem(ids,from,to)` returns a new ordered array (unknown IDs no-op). `createSavedOrderHandle(doc,{id,name,onMove,getIds,selector})` supports pointer drag and directional keys. `mountMapUI` accepts optional `savedOrder:{move(from,to)}` in saved workspace only; `renderComparisonTable` accepts optional `onMove(from,to)`. Host persists order, including IDs missing from its current data. `savedMarkerBadge({saved,compared})` returns safe text/label for marker or cluster, host decides membership.
- `mountDetailTools(host,{name,address,officialUrl,photos,onShare,onReport,onExpand,onStatus})` replaces the supplied host with address copy, validated HTTPS external link, optional report/share/full controls and gallery for supplied HTTPS photo URLs. No fabricated images; empty state when none. Share, popup state and restoration stay with the host.
- Existing calls to these components are unchanged when new options are omitted. No vendor credentials, photo collection, account storage or external service deployment in this release.

## 0.4.11
mountDetailTools accepts a mixed array of HTTPS strings and {url,label,source}.
The first valid entry per URL wins. Optional HTTPS source opens in a new tab.
Labels are plain text. A failed image leaves navigation and credit available.
Straight-only PDF notes omit road estimates. No change to routing requests or exports.

## 0.4.12
mountDetailTools supports click or Enter/Space to enlarge, previous/next,
left/right arrows and horizontal swipes of at least 50 CSS pixels. Pinch and
vertical scroll stay native. Closing with Escape, the close button or map
handleBack restores the same slide in the original detail. No new exports.

## 0.4.13
mountMapUI accepts optional cardPhoto(row) returning a public HTTPS URL or null.
Decorative previews are lazy, use no referrer, hide outside card view and
collapse on failure. Arrow keys work from the viewer's initial close button.

## 0.4.14
- districtName(address) returns a Korean city/county/ward or an empty string. districtOptions(rows,getAddress) uses dependentOptions with counts and 미분류.
- createPlaceSearch({getMaps,local}) returns an async address query. The local provider returns {label,point} entries in degrees. Up to 15 unique candidates. offline means only local addresses were searched.
- mountSearchTools(document,{search,onPlace,onVoice}) exposes open(initialText,listen), close and destroy. Voice runs only on an explicit user action. No audio or recognition results persisted by this module.
- photoCategory(label,rules,fallback) evaluates ordered [category,predicate] pairs. mountDetailTools accepts optional photoGrid and photos[].category. Back closes the viewer, then the grid, then the detail.
- mountPwaGuide(document,{registration,notify}) accepts a service worker registration or promise and exposes open, close and destroy. Host handles HN_ACTIVATE_UPDATE with skipWaiting. Only an explicit activation request reloads on controllerchange. Existing installations without that message handler need all old tabs closed once.

### 0.4.15

mountDetailCatalog(host,{title,load,source,sourceLabel,empty,failure}) returns a details element. First expansion awaits load() returning {items,note}. Each item has a label, fields as [name,formattedValue] pairs with caller-defined units, and optional mountDetailTools photos. Zero items or errors show text and allow retry on reopen. HTTPS source only. Replacing the host discards pending results. Additive opt-in with no changes to existing detail calls.

### 0.4.16

mountFieldDialog(doc,{title,fields,submitLabel,onSubmit}) renders native inputs or selects from key, label and optional [value,label] options. Numeric min and max are inclusive in caller units. Valid submission passes string values. Returns dialog, inputs, content, submit, open, close and destroy. No application rules or requests.
mountLocationHelp(button,retry) observes permission when supported, with setDenied(boolean) for host errors, close and destroy. No location request until explicit retry. Both APIs are opt-in. Photo grids append ten images at a time and preserve original proportions.

### 0.4.18

createMediaCard(doc,{title,subtitle,value,image,alt,fallback,actions}) returns an unattached article with a lazy HTTPS image, text fallback on failure, caller-formatted values and caller-owned action nodes. No persistence or domain filters. Additive API.

### 0.4.19

createLocationViewport({enabled,apply,clock}) wraps createViewportResearch. Call attach(adapter) for gesture/zoom/drag/idle events or moved(bounds) for explicit user moves on custom maps. After 650 ms of settling, apply(bounds,reason) receives the latest west/south/east/north in degrees. The host clears its radius and applies inclusive bounds, retaining other filters. Focus and plain resize do not trigger queries. enabled() must indicate an active location search. cancel() clears pending work, detach() also unsubscribes. Existing manual behavior stays unchanged unless opted in.

### 0.4.20

mountFilterSummary(host,{triggers,reset}) renders grouped removable conditions and a count on each trigger. Call update([{label,remove}]) after host state changes. Empty arrays hide summary and counts. Host supplies plain text labels and owns all mutation callbacks. destroy() removes summary and badges. Opt-in, no storage.

### 0.4.21
- createMarkerMetric(doc, {value,count,label}) returns a text-only span below a positioned marker or null when both display strings are absent. Supply formatted values including units. Zero is visible. Include label in the parent accessible name. Recreate when the values change.
- mountSavedSync accepts optional formatSummary(data) returning preview text. mountCollectionShare accepts itemLabel and unit strings for list descriptions. No storage, URL or default behavior changes.

### 0.4.22
createThumbnail(doc,src,alt) returns a lazy HTTPS thumbnail with a missing-image placeholder. renderComparisonTable accepts image(item), and mountCollectionShare accepts row.image. No images are serialized into share URLs.
placeMarkerMetrics(points,{width,height,obstacles}) takes key, x, y, selected and image in viewport CSS pixels. Returns a Map keyed by placed items only, preferring selection, then center. Pass placement and image to createMarkerMetric. Recalculate on viewport changes. When space runs out, omit the photo first and retain the interactive pin even without a label. Existing options are unchanged.

### 0.4.23
openPhotoViewer(host,{name,photos,opener}) opens the same modal as mountDetailTools and returns its dialog, or null without usable HTTPS photos or modal support. Each photo takes url, category, label and source. Close before unmounting the host. The dialog restores focus to opener. createMediaCard optionally calls onImage(button) when a valid cover is activated.
The viewer filters navigation by category, uses 1–4× zoom, resets zoom on slide change, and pans while magnified. At 1×, a horizontal pointer displacement of at least 50 CSS pixels and more than 1.4 times the vertical displacement changes slides. No wrap. Inline image behavior remains independent.

### 0.4.24
mountResultLayout(ui, options) opts a workspace into desktop search and three result presentations over 1000 CSS px. Pass regions, sort and type as {source:select,label} descriptors (regions is an array), actions as {label,icon,workspace,run}, optional locate, toggle with checked(), comparison with label() and count(), share, and six columns for name/four metrics/action. Call update(total, [[label,value],...]) after filtering, selection or option changes and destroy() before unmounting. Values are plain text. The original controls own all state. Existing layouts are unchanged without opt-in.

## 0.4.25
mountSavedWorkspace supports collections [{key,label}], onCollection(key), onReport and update({selected,counts,savedCount,compareCount,emptyText}). Supply savedCount for the active list and compareCount for report/table membership. Keep collection IDs and storage in the host. mountMapUI accepts savedLabel, openSaved(api) and mobileFilters [{icon,label,run(api,button)}]. All options are opt-in. Roll back with the host adapter and the 0.4.24 source lock.

## 0.4.26
cardPhoto(row) accepts a URL or up to four ordered HTTPS candidates from the same record. Broken thumbnails retry unique alternatives without credentials in the URL. The floating saved action preserves the configured label and returns to search while in saved mode.

## 0.4.27
Call renderComparisonTable(host, {showDifferences:true,...}) for optional differing rows. Comparison reports include all fields. planVisitRoute returns baselineKm and optimized. Exact open paths through 16 stops use straight-line distances, no round trip. A separate provider resolves road totals only after ordering. Manual order is unchanged. Rollback to source 0.4.26 with its adapter.
0.4.28 — mountMapUI and mountSavedWorkspace accept savedCards:true for a dedicated saved panel and optional onClear callback. resolveVisitRoute accepts candidates (same stops and start, generated by planVisitRoute), samples at most three unique orders and returns the shortest successful durationSeconds with roadCount. No global road optimum. Default remains one call. First failure keeps the straight fallback.
0.4.29 — pass mapRoot:ui.root to mountSavedWorkspace to anchor the actions to the same panel on initial mobile render and resize. Three saved columns start at 1200px.
0.4.30 — workspaceLayout.accountIconOnly retains softm-site-account and hides redundant [data-account-login-label] when present. mountSavedWorkspace.update, renderComparisonTable and openMapReport accept optional briefing:{title,sections:[{title,lines:string[]}]}. Text only, supplied by the service, captured for PDF.
renderBriefing(document,briefing) returns a detached details element with non-empty groups, plain text only. Expects a valid document and briefing object.

### 0.4.31
비교 목록 순번과 비교표 순번이 같은 배열 순서를 따른다. briefing.subtitle은 선택 안내 문구다. createMapReportPdf의 선택 briefing.sections는 제목과 줄 목록으로 구성한다. comparison 모드에서 전체 차이 기준을 유지하며 한 장에 최대 세 곳씩 묶고 긴 행의 다음 페이지에 열 제목을 반복한다. 브리핑은 마지막 별도 면에 한 번 수록한다. 상세 보고서는 그룹화하지 않는다. 이전 호출과 Android 파일 공유 방식은 유지한다.

### 0.4.32
모바일 한눈 지도에서 검색 메뉴를 접으면 적용된 조건이 있을 때 메뉴 오른쪽 위에 필터 아이콘이 표시된다. 화면 너비 1000 CSS px 이하의 검색 지도에서만 보인다. 목록, 담은 장소, 공유 화면과 열린 메뉴에서는 숨긴다. 기존 메뉴의 터치 영역을 사용한다.

- `ui.search({text,filters})`가 성공하면 공백을 제외한 검색어 또는 활성 필터가 있을 때 표시한다. 실패하거나 취소된 검색은 직전 표시를 유지한다. 향상된 지도 컨트롤러의 렌더 상태에 불리언 `hasConditions`를 추가했다.
- 기본 필터 판정은 객체의 각 값에서 true, 0이 아닌 유한 수, 비어 있지 않은 배열, 공백 제거 후 빈 문자열·all·0·false 이외의 문자열을 활성으로 본다. 중첩 조건이나 서비스별 기본값은 `mountMapUI` 또는 `mountServiceMap` 옵션 `filtersActive(filters)`에서 판정한다. 전달받은 필터 사본에 대해 동기 불리언을 반환한다. 예외는 검색 실패로 처리된다.
- 지도 안의 `mountFilterSummary` 트리거 개수와 `.hn-mobile-filter` 버튼의 aria-pressed 또는 aria-checked 상태도 반영한다. 별도 스위치만 관리하는 서비스는 초기 옵션 `extraConditionsActive`와 `ui.setExtraConditionsActive(boolean)`을 사용한다. true일 때만 추가 표시하며 반환값은 없다. 이 메서드는 검색 요청을 발생시키지 않는다.

### 0.4.34 mountServiceWorkspace(options)

Use this adapter for native cards with delegated controls. Supply host, title, canvas, list, input, filters, searchForm and detail DOM nodes, rowSelector, actionSelector, map(), select(id), close(), compare(), saved {label,icon,run}, menu and controls. Call sync(rows, selectedId) in DOM order after replacing results. IDs are strings. A missing primary button skips the row. Use open(id) for marker selection. The service retains its data, SDK, auth, permissions, URL policy and native handlers.

shortcuts are [label, icon, CSS selector] entries relative to filters. actions are {label,icon,selector,active?,pressed?} targeting existing controls within detail. Missing actions stay hidden. The action bar delegates clicks without copying URLs. The returned ui, scroller and filter() use the same map instance. Call ui.destroy() on teardown. Invalid selectors and invalid DOM arguments throw. Existing mountMapUI options are unchanged. Breakpoint includes 1000 CSS pixels. Verify map, list, detail, saved return, comparison, filter and blocked location on both sides of the breakpoint. Roll back adapter and vendor pin together.

0.4.35 · 서비스 탐색 탭, 선택 상태, 순번과 담기 버튼 및 검색 결과 상태 안내를 공통화했다. 표형 행은 별도 순번이나 절대 위치 버튼을 삽입하지 않는다.

0.4.36 · 비교함은 mountCompareTray(ui.root, {onOpen, onClear, limit: 4})로 한 번 연결한다. limit은 표시용이며 선택 제약과 저장은 서비스가 담당한다. 모바일 지도 모드에서는 왼쪽 지도 도구와 겹치지 않도록 오른쪽에 표시하고 목록에서는 왼쪽에 표시한다.

0.4.37 · mountServiceWorkspace의 care 옵션으로 검색 조건 팝업과 결과 수를 연결한다. 실제 입력 요소는 한 번만 만들고 닫을 때 사이드바에 복귀한다.

0.4.38 · care.record와 care.metrics는 화면에 실제 표시한 레코드를 변환한다. PC 목록은 검색 사이드바와 카드 그리드를 분리한다. 공유는 표시된 항목만 명시적으로 내보낸다.

0.4.39 · 저장 목록은 비교·관리, 순서 변경(드래그 및 방향키), 공유 기능을 제공한다. 순서는 서비스 이름별로 기기에만 저장한다.

0.4.40 · mountCompareTray의 care 옵션은 모바일 추가 시 펼침, 경로와 보고서를 연결한다. 기존 호출은 유지한다. 경로는 좌표가 확인된 항목만 사용한다.

0.4.41 · mountMapUI의 careLayout 또는 mountServiceWorkspace의 care.layout을 켜면 공통 메뉴, 카드, 보기 전환 및 모바일 하단 필터를 사용한다. 필터 동작이 있고 하단 항목이 찾기·저장·비교 세 개일 때만 필터를 세 번째로 삽입한다. care.cardParts는 title, subtitle, facts, secondary를 기존 카드 내부 선택자로 연결한다. care.quick은 모바일 목록에서 shortcuts로 원본 조건을 열며 적용된 조건은 같은 DOM을 이동한다. 기본값은 기존 화면 유지다.

0.4.42 · toggleCollectionId(ids, id, limit=Infinity)는 전달한 Set 하나만 변경한다. 비어 있지 않은 문자열 ID의 선행 0과 순서를 보존한다. 추가·삭제 시 true, 한도 도달 시 변경 없이 false다. 한도는 0 이상의 안전한 정수 또는 Infinity이고 삭제에는 적용하지 않는다. 형식 오류는 TypeError, 한도 오류는 RangeError다. 즐겨찾기와 비교함은 기존 저장 키를 분리해 유지하며 한쪽에서 다른 쪽을 추론하지 않는다. careLayout 사용 시 검색 카드에서도 별도의 하트와 비교 버튼을 노출한다.

### 0.4.43
`createCollectionMenu(open)` returns two navigation descriptors in heart and plus order. Calling run() invokes open('favorites') or open('comparison') even for empty or overlapping lists. Invalid callbacks throw TypeError. No storage changes. Use care.collectionMenu with switchSaved and savedKind on service workspaces. Keep the existing compare callback for the full comparison table. Verify both destinations on desktop and mobile, including switching while saved is active. Revert the vendor pin and adapter together to 0.4.42 to roll back.

### 0.4.44
`appendSavedCard(button,{name,address,metrics,tags})` renders a text-only summary inside an existing opener and returns its span. Pass up to four [label, formatted value] pairs in display order. Zero is preserved and absent values show 미확인. The caller provides units and any availability caveats. Missing button throws TypeError. Service workspaces opt in via care.savedOpener and care.savedCard(row), map workspaces via decorateSavedCard(button,row). The original card remains available in compact, table and map modes. No storage writes or listeners. Verify both collections at mobile and desktop sizes, and roll back the adapter and pinned library together to 0.4.43.

### 0.4.45
`createComparisonView(key?)` creates one transient list per screen. Supply an optional stable ID extractor (identity by default). Pass the current iterable to update(items, active) on each render, including active=false on exit. It returns visible entries including unchecked ones until reset() or exit. Invalid iterables throw TypeError. Never persist or export this projection. Use the live selection for counts, capacity and reports. In dialogs renderComparisonTable accepts optional onRestore(id,item) alongside onRemove. Omit it for immediate removal. No new storage keys. Revert adapter and pin to 0.4.44 together.

### 0.4.46

- linkActionPolicy(env) returns primary (share or copy), available and native. Mobile web and native hosts prefer sharing when supported. Desktop and unsupported clients prefer copying.
- bindLinkActions({share,copy,input,status,resolve,onResult}) binds adjacent buttons and returns the preferred button. Supply a synchronous resolve() returning an absolute HTTP(S) URL and title as {url,title}. Revalidate private links at click time. Invalid links are blocked. onResult receives shared, copied, cancelled or failed and a status string. Cancellation never writes to the clipboard.
- openLinkActions(document,{url,title,onResult}) returns a modal dialog. Default map, list and collection controls expose both actions. ui.share(true) opens the menu. Existing programmatic ui.share() and shareCollectionLink remain compatible. Embedded hosts may provide HannunTextShare.postMessage. A successful handoff does not confirm recipient delivery.

### createResultFit(host, apply, options)

조회 조건 변경 후 전체 결과 좌표를 request(points)로 전달한다. 페이지 제한 전 좌표를 사용한다.
지도 크기가 0이면 표시될 때 최신 요청만 한 번 적용한다. ResizeObserver 미지원 환경에서는 표시 후 flush()를 호출한다.
빈 결과나 유효 좌표가 없으면 이동하지 않는다. 기본 padding 100px, 최대 줌 15이며 fitPointView 옵션으로 조정한다.
지도 이동, 정렬, 데이터 갱신에서는 요청하지 않는다. 직접 위치 이동이나 화면 해제 시 cancel()로 대기를 취소한다.

### 0.4.48 자동 영역 검색
createViewportResearch 및 createLocationViewport의 delay는 밀리초 단위이며 기본값은 기존 650이다.
자동 검색 서비스는 400을 지정하고 controls.research를 false로 설정해 지도 위 재검색 버튼을 숨긴다.
직접 이동한 뒤 idle에서 마지막 범위를 조회한다. 조건 재설정, 선택 및 종료 시 cancel로 대기를 취소한다.
지도 위 fit 버튼은 전국 보기로 연결한다. 실사 지도 호스트에 data-map-type="hybrid"를 적용한다.

### 0.4.49 모바일 지도 조작 버튼

hannun 프로필은 1000px 이하에서 지도 유형 버튼을 공유 버튼 아래에 배치한다. 필터의 스크롤과 독립적으로 작동하며 화면이 넓어지면 기존 위치로 돌아간다. 호스트는 버튼의 부모 요소 대신 data-action으로 접근한다. 위치, 확대·축소, 전국, 전체 지도, 공유, 지도 유형의 SVG 색상은 각각 --hn-locate-color, --hn-zoom-color, --hn-fit-color, --hn-surface-icon-color, --hn-share-color, --hn-layers-color로 지정할 수 있다. 공개 함수 변경 없음.

### 0.4.51 서비스 메뉴와 시작 화면

mountServiceWorkspace는 지도·목록과 보관함 탭을 메뉴에서 중복 생성하지 않습니다. 검색 조건과 별도 비교표 동작은 유지합니다. menu 항목에 section: 'help'를 지정하면 안내 그룹에 배치합니다. mountMapUI는 전달된 순서를 유지하고 안내 경계를 표시합니다.

mapStartupHTML({title,icon,message})은 첫 화면용 HTML 문자열을 생성합니다. title은 필수이며 icon은 ./로 시작하는 로컬 svg, png, webp 경로입니다. 잘못된 입력은 TypeError로 거절합니다. ui.css를 로드한 뒤 본문 첫 부분에 한 번 넣고 초기 결과 또는 오류가 표시되면 .hn-startup 요소를 제거합니다. 5초 뒤에는 스크립트 오류 시에도 자동으로 숨깁니다. 미사용 호스트의 기존 시작 화면은 그대로 유지됩니다.

### 0.4.52 돌봄형 화면
careLayout 사용 화면에서 검색창·카드·메뉴·상세 액션의 최소 크기와 간격을 통일한다.
검색 결과 합계는 도구 줄에 남기고 지표의 표시 합계는 숨긴다. 검색 범위와 실제 로드 건수는 구분한다.
care 비교함은 1000px 이하 왼쪽 34%에 접으며 상세 중에는 가린다. PC 상세에서 추가하면 다시 펼친다.
Escape로 닫으면 복원 버튼에 포커스를 돌린다. 공개 함수 시그니처 변경 없음.
서비스는 manifest의 파일 해시와 commit을 함께 고정한다. 롤백 시 서비스 적용 PR 전체를 되돌린다.

### 0.4.53 모바일 지도 예외
1000px 이하 지도에서는 왼쪽 확대·축소 조작을 가리지 않도록 비교함과 복원 버튼을 오른쪽에 둔다.
목록에서는 돌봄과 동일하게 왼쪽 34%에 둔다. 공개 API와 저장 형식은 그대로다.

### 0.4.54 비교표 복귀
care 옵션 사용 시 비교표를 열기 전에 요약을 접는다. 닫은 뒤 첫 카드와 필터를 다시 누를 수 있고 비교 항목은 유지된다.

## 0.4.55 위치 복구 안내

locationGuidance(error, ua)는 앱 추정값과 오류 원인, 브라우저 안내를 반환합니다. UA 미식별은 빈 문자열입니다. showLocationHelp(error, {retry})는 사용자가 요청한 위치 확인 실패 시에만 호출합니다. 대화상자 표시 시 true, 취소·중복·미지원 시 false입니다. 자동 요청은 기존 화면을 유지하고 직접 검색을 허용하세요. 좁은 화면에서는 지역 선택 중 지도 도구를 숨기세요. 권한을 우회하지 않으며 재시도와 외부 열기는 사용자 동작으로만 실행합니다. 종전 API 변경 없음. 복구 시 이전 버전 고정 파일과 호출부를 함께 복원하세요.

## 0.4.56 위치 대체 지도

cityHall은 서울시청 기준점입니다. createRegionFallback({site,host,read,move,choices,retry,help,enabled})는 지도별로 생성합니다. begin() 번호를 restore(token)에 넘기고 수동 이동 및 공유 선택 시 cancel(), 해제 시 destroy()를 호출합니다. 중단 시 null을 반환합니다. recent()는 직접 탐색한 국내 영역(위도 33~39, 경도 124~132 포함)을 최대 30일간 소수 셋째 자리로 저장한 결과를 읽습니다. remember({lat,lng,zoom,name})에는 GPS를 넣지 않습니다. 이동은 move(point,source)로 전달하며 현재 위치 마커를 만들지 마세요. open()은 선택 팝업, notice(label)은 안내만 표시합니다. 기존 API 유지. 롤백은 0.4.55 파일과 호출부 동시 복원.

### watchShellUpdates(win, {staticPage, canReload}) · 0.4.57

앱 시작 시 한 번 호출하고 반환된 함수로 이벤트와 타이머를 정리한다. 기존 등록 범위의 sw.js를 시작·복귀·온라인 전환 및 화면 표시 중 15분 간격으로 확인한다. 60초 안의 중복 조회는 생략한다. 첫 설치는 새로고침하지 않는다. staticPage는 서비스 워커가 없는 정적 사이트에서 공개 index.html의 Last-Modified만 확인한다.

사용자 조작, 공유 주소, 대화상자, 오프라인, 저장소 제한 또는 canReload()가 false인 경우 강제 새로고침을 생략한다. 변경된 워커는 다음 탐색에 사용된다. 실패 시 기존 화면을 유지한다. 캐시 소유권과 설치 완료 후 skipWaiting 및 clients.claim은 각 서비스 워커가 담당한다. 종전 API와 호환된다.

## Discovery (opt-in)

- shouldFitResults(intent) returns true only for region, keyword, nationwide, location or selection. Missing and unknown intents, filter, reset and area refresh preserve the viewport. No units or numeric boundaries.
- updateResultView(intent, cancel, navigate) cancels deferred fits first and calls navigate only for those explicit intents. Returns whether navigation was requested. Callback errors propagate.
- mountDiscoveryControls(root, {search,filter,heading,submit,count,share}) decorates existing elements by CSS selector and optionally adds a share callback beside count. Missing elements are skipped. Returns undefined. Load discovery.css alongside the module. Mount after UI creation. Existing consumers are unchanged.

- mountResultTools(host,{compare,views,onView}) mounts a sibling toolbar. views are [value,label] tuples. sync(count) takes a nonnegative item count and disables comparison at zero. destroy() removes the toolbar. A DOM host is required. Import result-tools.css explicitly for responsive native controls. No existing mount is changed.

### Discovery rail (optional, load discovery-rail.css)
- mountDiscoveryRail(ui,{region,district,sort,input,reset,share,total,submit}) connects a service workspace to live region and optional district controls, the filter sheet and the result toolbar. The service owns the data, reset, search submit and public sharing. Mount once after workspace creation. Returns {sync,destroy} or undefined if required markup is absent. Call sync after programmatic changes. Mobile breakpoint is 1000 CSS px inclusive.
- readSearchArea(value) accepts decimal degrees in south,west,north,east order, limited to the NE hemisphere (0–90, 0–180 inclusive), with strictly positive spans. Invalid input returns null. writeSearchArea(URLSearchParams,area) sets area or removes it for an invalid or absent rectangle. No geolocation request. Existing URL formats without area remain valid.
- districtName remains available at its original discovery-tools path. Include discovery-rail.mjs when consuming the new source tree. Older pinned bundles remain independent.
- districtFilter(select,initial) exposes value, set(value), update(rows,ready) and select(rows). Requires immutable address records. Only update from a complete loaded collection. A missing district clears after loading. Empty selection includes all records.

### 공유 링크의 화면 복원

`mountServiceWorkspace`의 반환 객체에서 `writeView(url.searchParams)`를 호출한다. 지도와 목록 모드는 `mode`에 기록하며 목록에서만 `listView`에 cards, rows, compact 중 현재 값을 기록한다. 지도 모드에서는 오래된 listView를 지운다. 검색 조건·좌표와 별개로 적용하며 상세 및 보관함 링크에는 사용하지 않는다. 반환값은 없다. 기존 호출부는 변경할 필요가 없다. 초기 목록 렌더링 전에 모드를 전환할 때도 연결된 목록 컨테이너와 광고 프레임을 유지한다.

### 주소 검색 진입점

`mountSearchTools(doc, {search, onPlace, onVoice, searchForm})`에 선택적으로 공통 검색 폼을 전달한다. 검색어·주소·음성(지원 시)·조회 순서로 배치하고 주소 버튼을 누르면 입력한 검색어로 기존 주소 검색창을 연다. 주소 선택 시 서비스의 onPlace가 지도 이동과 영역 조회를 실행한다. 취소 시 조회 조건은 유지된다. destroy()가 추가한 버튼과 대화상자를 제거한다. searchForm을 생략한 기존 사용법은 유지된다.

### 상세 팝업 카드와 배지 (0.4.58)

선택형 스타일 `src/detail-cards.css`를 서비스의 기본 CSS 뒤에 연결한다. 기존 JS API와 기본 UI에는 영향이 없다.

- 상태·유형·주의 항목은 `data-hn-badges` 안의 span으로 묶는다. 단독 배지에는 `data-hn-badge`를 붙인다. 기존 상태색을 유지하거나 info / caution 값을 지정한다. 색과 함께 의미를 글자로 표시한다.
- 연락처, 이용 조건, 가격 등은 제목과 실제 값이 있는 `data-hn-card` 단위로 묶는다. 외곽 여백이 없는 시트에서는 값을 inset으로 둔다. 360px 이하에선 여백을 줄인다. `--hn-detail-ink`와 `--hn-detail-tint`로 주제색을 지정할 수 있다.
- 집계 방식·캐시·갱신 주기의 설명과 중복 안내는 넣지 않는다. 기준 시각, 미확인·지연·제한, 가격 기준, 출처, 오류 복구와 실행 버튼은 유지한다. 데이터 계산과 갱신은 소비 서비스가 담당한다.
- 320px부터 긴 값과 여러 배지가 줄바꿈되는지, 탭 숨김과 포커스, 갱신 후 선택·스크롤이 보존되는지 확인한다.

### 모바일 지도 검색과 조건 패널

`mountDiscoveryRail`의 선택 인자 `openPlace(text)`는 입력 중인 검색어를 주소·음성 검색에 전달한다. 주소나 음성 인식 결과를 적용할 때 호출자가 조건 패널을 닫는다. 주소 검색 취소 시 작성 중인 검색어를 유지한다. 모바일 지도 검색·지역·필터가 동일한 패널을 사용한다. 정렬 원본은 서비스에 남겨 두고 결과 도구에서만 조작한다. 링크 공유와 표시 목록 텍스트 공유를 구분한다.

### 검색 결과 도구 중복 방지

공통 검색 영역이 활성화된 경우 결과 수와 지도 링크는 결과 도구에서 한 번만 제공한다. 지도와 결과 도구가 함께 보일 때 중복된 지도 공유를 숨긴다. PC 전체 지도와 모바일 지도 집중 모드에서는 지도 공유를 유지한다. 모바일 가로 분할 화면에서는 검색 아이콘을 지도 쪽에 두고 하단 필터를 유지한다. 조건 초기화는 지역 행이 있는 영역에서만 하나로 통합한다. 지역 행이 닫힌 모바일 목록은 기존 배지 초기화를 유지한다. 모바일 상단 필터가 있는 목록과 기본 지도에서는 하단 필터가 겹치지 않도록 한다. 표시된 목록의 텍스트 공유, 상세 공유와 비교표 공유는 별개 기능이다.

### 0.4.59 · 검색 범위와 필터 분리, 상세 복귀

- `mountDiscoveryRail`에 `openFilters(button)`을 전달하면 상단·하단·목록 필터는 서비스의 독립 조건 창을 연다. 검색과 지역은 같은 창에서 시작한다. `filterCount()`는 적용한 상세 조건 수를 반환한다. `applySearch({query,region,district})`는 조회 시 한 번 호출하며 취소 시 초안을 폐기한다. 상위 지역을 바꾼 경우 조회 후 새 하위 옵션을 사용할 수 있다. 인자를 생략한 기존 사용처는 이전 동작을 유지한다.
- `bindFilterDraft(dialog,{read,write,values,defaults,apply,submit,reset})`는 서비스가 지정한 필드만 읽는다. 초기화는 초안에만 반영하고 조회 시 apply가 false를 반환하면 창을 유지한다. open과 destroy를 반환한다.
- `createResultReturn({key})`의 capture(rows,id,port,node)는 연결된 행의 첫 순서와 상대 위치(CSS px)를 보관한다. 잘못된 ID나 중복 열기는 false다. order(rows)는 현재 결과만 유지하며 새 ID를 뒤에 둔다. restore(port,find)는 저장한 행을 찾아 복귀하며 기록이 없으면 false다. reset()은 명시적 조회·정렬·사용자 이동 시 지연 복구까지 취소한다. 실제 항목 데이터와 위치 권한은 저장하지 않는다.

### 0.4.60 · 현위치 상위 5개 마커

선택형 `src/ranked-markers.css`를 manifest의 해시로 고정한다. 현위치 결과에서 서비스가 정한 순위를 고정 부모의 `data-hn-rank="1"`부터 `"5"`까지 표시한다. 순위 밖은 속성과 강조 요소를 제거한다. 순위와 상세 선택 상태는 독립적이다. 클릭 영역·위치 기준점·라벨은 고정하고, 직계 자식 `.hn-rank-face`(몸체) 또는 `.hn-rank-chip`(별도 순위 표시)에만 두 번 튀는 효과를 준다. OS 동작 줄이기에서는 강조 테두리만 남는다. 기존 UI와 JS API에는 영향이 없다.

```html
<button data-hn-rank="2" aria-pressed="false"><span class="hn-rank-face">2위</span></button>
```

검색 결과 교체나 필터 적용 후 새 순위로 아이콘 차분을 갱신한다. 5개 미만이면 실제 순위만 사용한다. 가격·상태·대표 좌표 등 서비스별 조건을 유지한다. 적용 취소 시 소비 서비스의 고정 파일과 마커 변경을 함께 되돌린다.

### 0.4.61 · 겹친 순위 마커 선택

- `overlappingMarkerKeys(pins,key)`는 같은 지도에서 측정한 뷰포트 CSS px 사각형 `{key,left,top,right,bottom}` 중 시작 키와 겹치는 연결 그룹의 키 배열을 반환한다. 변만 닿으면 제외한다. 시작 키가 없으면 빈 배열이다.
- 지도별로 `createMarkerPicker(host,{keyOf,choices,select})`를 한 번 호출한다. 마커에서만 `if (picker.open(key)) return`으로 분기한다. 선택창이 없으면 false를 반환하므로 기존 클릭 처리를 계속한다. 지도 폐기 시 `picker.close()`를 호출한다. DOM과 SDK에는 호출 시에만 접근한다.
- 고정 부모의 data-hn-rank 1~5와 keyOf(node)로 식별한다. 기본 키는 data-hn-key다. 최소 터치 크기 44px, 배지 왼쪽 10px와 위쪽 16px을 더해 충돌을 계산한다. 지도나 좌표를 변경하지 않는다.
- choices(key,rank)는 현재 그룹의 {id,name,detail?,rank?} 배열을 반환한다. 순위 생략 시 부모 순위를 사용하며 null은 순위 밖의 동반 항목이다. 문자열 ID를 보존한다. 선택 시 키와 ID, 순위를 다시 검사하고 select(id,key)를 한 번 호출한다. 취소하거나 목록에서 빠졌으면 호출하지 않는다.
- 선택형 독립 모듈이다. 기존 UI와 지도 어댑터의 일반 마커는 그대로 유지한다. 소비 서비스는 release/0.4.61.json의 src/marker-picker.mjs 해시로 고정하며 되돌릴 때 호출부와 파일을 함께 복구한다.

### 0.4.62 · 결과 변경 시 순위 재계산

- `visibleMarkerRanks(rows, keyOf, eligible)`는 현재 정렬 순서에서 표시 가능한 서로 다른 키 최대 5개의 1부터 시작하는 순위를 매번 새 Map으로 반환한다. 빈 결과는 빈 Map이다. 좌표와 원본 목록을 변경하지 않는다.
- 이동·확대·축소 종료 및 필터·정렬·자료 변경 시 다시 호출한다. 화면 경계를 포함하고 바깥쪽 여유 영역은 제외한다. 순위가 사라진 마커에도 새 상태를 적용한다. 상태 갱신은 서비스의 기존 가격·거리·추천 기준을 따른다.
- 독립 ES 모듈이다. 좌표 처리와 지도 SDK, 사용자 위치 권한 동작은 그대로 유지한다. 되돌릴 때 적용 PR과 고정 파일을 함께 복구한다.

### 0.4.63 · 상세 복귀와 목록 교체

- `createResultReturn().restore(port, find, {retain, focus})`는 저장한 행이 없으면 다음 생존 행, 이전 생존 행 순으로 찾는다. `focus(row)`는 초점을 받을 요소를 반환한다. 포커스 대상이 없고 목록이 비면 스크롤 영역을 사용한다. 검색창 등 바깥의 초점은 유지한다.
- 기본은 1회 복귀다. `retain: true`이면 `retained`가 참이 되고 `order`가 기존 순서대로 최신 자료를 정렬한다. `reapply(port, find)`는 연결된 행의 상대 위치(CSS px)를 다시 맞추면 true, 보관 값이나 대상이 없으면 false다. 직접 스크롤, 검색, 지역 및 정렬 변경 시 `reset()`을 호출한다.
- `mountServiceWorkspace`의 선택적 `onListReady(scroller)`는 최신 목록이 붙은 뒤 상세가 닫힌 상태에서만 호출한다. 교체 중 중첩 요청은 임시로 비어 있는 스크롤 값을 읽지 않는다.
- `mountDetailTools`는 유효 사진 0장에서는 갤러리를 생략하고 1장에서는 순번과 넘김을 숨긴다. 실패한 사진은 건너뛰고 지연된 이전 오류는 무시한다.

### 0.4.64 · 필수 필터 버튼과 전용 창

한눈 검색 화면은 mountHannunFilter 또는 attachFilterShell을 반드시 연결한다. 검색어·지역 창에 세부 조건을 섞지 않는다. PC는 가운데 팝업, 1000 CSS px 이하는 하단 시트를 쓴다. 기존 저수준 지도 API의 호환성은 유지한다.

- mountHannunFilter({host,title,fields,read,apply,trigger})는 host에 버튼을 만들거나 기존 trigger를 사용한다. fields 항목은 key, label, initial, options(값과 이름 쌍 배열 또는 반환 함수), type, min, placeholder를 받는다. 값은 문자열이다. read는 적용값을 반환한다. 초기화는 초안만 바꾼다. 조회 시 동기 apply가 false를 반환하면 닫지 않는다. 외부 변경 시 refresh, 해제 시 destroy를 호출한다.
- attachFilterShell({panel,triggers,header,footer,submit,active})은 자체 초안과 조회 동작이 있는 화면의 공통 외형과 접근성을 담당한다. 같은 창을 다른 용도로도 쓰면 active로 범위를 지정한다. 필수 요소가 누락되면 TypeError가 발생한다. 반환 함수로 관찰을 중단한다.
- 서비스는 소스와 커밋을 고정하고 PC·모바일에서 진입, 취소, 초기화, 조회, 재열기, 초점 복귀를 검사한다. 롤백 시 연결 코드와 고정 파일을 함께 되돌린다.
- 0.4.64부터 hannun 프로필의 mountDiscoveryRail은 openFilters가 없으면 초기화 전에 TypeError를 반환한다. 이전 고정본의 통합 창은 자동 이전되지 않는다. 업그레이드 전에 독립 필터를 연결한다.

### 0.4.65 · 지도 옆 검색 목록

`mountDiscoveryRail`을 연결한 다음 `src/map-list-header.css`와 `mountMapListHeader(ui, options)`를 함께 사용한다. `MAP_LIST_HEADER`는 고정된 공통 배치 계약이다.

| 선언 | 동작 |
|---|---|
| `profile: 'care'` | 돌봄한눈 기준이다. 1000 CSS px 초과, 검색 작업 공간의 분할 지도에서만 세 영역을 배치한다. |
| `rows: ['search','results','switches']` | 첫 영역은 지역 선택과 검색어·조회·필터, 다음은 전체 결과 수와 정렬, 마지막은 주요 조건 스위치다. 지역과 검색어는 두 줄로 배치할 수 있다. |
| `viewSelector: 'list-only'` | 지도와 지도 위 부분 목록에서 카드형·목록형·간단형 선택을 숨긴다. 독립 목록의 선택값과 지도·목록 전환은 보존한다. |

```js
const header = mountMapListHeader(ui, {
  total: resultCount, filterButton: railFilterButton,
  switches: [firstToggle, secondToggle], unit: '곳', infoLabel: '검색 정보'
})
```

- `total`은 숫자만 표시하는 전체 결과 요소다. 0을 포함하고 부분 렌더링 수와 구분한다. `unit` 기본값은 ‘곳’이다.
- `filterButton`은 전용 팝업을 이미 여는 button 요소다. `switches`는 서로 다른 aria-pressed 버튼 한 개 이상의 배열이다. 기존 이벤트와 초안 상태를 그대로 사용한다. 누락·중복 또는 이중 마운트는 TypeError를 발생시킨다.
- `infoLabel`을 제공하면 건수 옆 정보 버튼이 사이드바의 `data-hn-info`를 토글한다. 서비스는 해당 속성으로 보조 정보를 펼친다. 경고 안내와 적용 조건 해제는 항상 접근 가능하게 둔다.
- 반환값의 `showInfo()`는 정보 영역을 펼치며 `destroy()`는 원래 노드 위치와 라벨을 복원하고 감시를 해제한다. 워크스페이스를 파기하기 전에 호출한다.
- 기존 소비자는 함수를 호출하지 않으면 변경되지 않는다. 고정 버전 적용 시 두 파일을 함께 검증한다. 되돌릴 때는 마운트와 두 파일 참조를 함께 제거한다.

### 0.4.66 · 적용 조건 앞의 초기화

`MAP_LIST_HEADER.resetPlacement`는 `before-chips`이다. 분할 지도에서 `mountFilterSummary`가 적용 조건을 표시하면 기존 **↻ 조건 초기화**를 조건 목록 맨 앞에 한 번만 표시한다. 요약이 비었거나 연결되지 않았으면 지역 선택 옆 초기화를 유지한다. 모바일 검색 창과 독립 목록에는 영향을 주지 않는다.

서비스가 실제 지도 범위로 결과를 제한하는 경우 `{label: '지도 영역', remove: clearMapArea}`를 요약의 첫 항목으로 전달한다. 개별 해제는 다른 검색 조건을 보존한다. 요약의 전체 초기화와 필터 팝업 내부의 초안 초기화는 각자 기존 콜백을 사용한다.

### 0.4.67 · 목록 카드와 상세 패널

선택 적용이다. src/entity.css를 함께 연결하고, 호스트에서 목록 스크롤 영역과 높이가 정해진 상세 영역을 넘긴다. 기존 mountMapUI, mountServiceWorkspace 및 ui.css의 기본값은 바뀌지 않는다. examples/entities.html은 6개 프로필의 예시 자료이며 운영 데이터가 아니다.

- renderEntitySummary(document, model, {detail, onOpen, onToggle})는 element, update(model), focus()를 제공한다. detail 기본값은 false다. 목록과 상세에서 하나의 지표 배열을 사용한다. onToggle(kind, model)의 kind는 favorite 또는 compared다.
- mountEntityDetail(host, model, {onClose, onToggle})는 element, update(model), jump(sectionId), viewer, destroy()를 반환한다. 같은 항목의 갱신에만 update를 쓴다. 가로 880 CSS px 이하는 높이 손잡이와 스와이프, 그 이상은 사진 두 칸과 우측 닫기를 사용한다. 사진 0장은 탭도 숨기고 1장은 확대하며 2장부터 전체 구역을 만든다. 전달 전 호스트에서 사진 출처와 권한을 검증해야 한다.
- mountEntityResults({list, detail, loadDetail, favorite, compared, limit, persist, onChange, onSelection, onError, history})가 두 컴포넌트를 함께 관리한다. list와 detail은 빈 컨테이너다. setItems(models, {reset:true})는 조건 변경과 정렬에 쓰고 일반 갱신은 reset을 생략해 기존 순서를 보존한다. open(key), close(), refresh(), get(key), selected, update(key,patch), toggle(kind,key), destroy()를 제공한다. history는 기본 false다. 호스트가 직접 뒤로가기를 처리하면 켜지 않는다. onSelection(model|null)으로 마커와 패널을 연결한다.
- 모델의 entityKey는 선행 0을 보존한 고유 문자열이다. title과 metrics 3개가 필수이며 잘못된 입력과 중복 키는 TypeError다. 각 지표는 id, label, 단위가 포함된 display, 선택적 basis를 갖는다. 0은 유지하고 빈 값은 미확인이다. badges는 id, label, kind(warning/award/positive), priority(작을수록 우선), icon이다. 사진은 url(HTTPS), alt, category, source를 받는다. sections는 고유 id, label, title, rows의 label·value·icon, note를 받는다. home과 location을 재정의할 수 있으며 photos는 자동 생성한다. actions의 id, label, icon, primary, run(model)은 서비스가 정한다. 비교 버튼은 자동으로 붙는다.
- loadDetail(model, signal, commit)은 패치를 반환하거나 여러 번 commit(patch)할 수 있다. contextKey는 동일 조건에서 고정하며 revision은 같은 단위의 단조 증가 수를 쓴다. 종료된 요청, 다른 조건, 더 오래된 revision, 미등록 키는 적용하지 않고 false를 반환한다. 실패 시 onError(message)와 이전 표시값을 유지한다. 갱신 주기와 서버 동작은 서비스가 결정한다.
- favorite와 compared는 별개의 Set이다. limit은 비교 개수 상한(포함, 기본 무제한)이다. persist(kind, ids)는 동기 저장 함수로 실패 시 예외를 던진다. 한도 또는 저장 실패 시 원래 값을 보존하고 false를 반환한다. onChange(model)는 표시값과 선택 변경을 전달한다. 서버 저장이 필요한 서비스는 별도로 인증·권한·재시도를 관리한다.
- 이전 고정 버전으로 되돌릴 때 신규 화면의 모듈과 CSS 연결을 먼저 해제한다. 0.4.66 manifest와 기존 서비스의 저장 키를 변경하지 않는다.

## 0.4.68 상세 보조 도구와 복수 선택

- `mountEntityResults`와 `mountEntityDetail`은 선택 사항인 `model.tools`를 핵심 지표 아래에, `sections[].actions`를 해당 섹션 아래에 배치한다. 고정 하단의 `model.actions`는 기존과 동일하다. 정보 행이 없어도 실행할 도구가 있는 섹션은 탭에 표시한다.
- 각 도구에는 그룹 내에서 고유한 문자열 `id`, `label`, `run(currentModel)`을 지정한다. `ariaLabel`, `icon`, `disabled`, `visible`은 생략할 수 있다. 숨기거나 실행 함수를 주지 않은 도구는 제외한다. 새 데이터가 오면 동일 ID의 버튼과 포커스를 유지하고 실행 시 최신 모델을 넘긴다. 업무 동작과 오류 안내는 호출자가 맡는다.
- `mountHannunFilter`의 필드에 `multiple:true`와 `options`를 지정하면 체크박스 그룹으로 표시한다. 선택값과 초기값은 문자열 배열이다. 조회할 때만 반영하고 미선택은 빈 배열로 전달한다. 뱃지는 적용한 필드 수를 센다. 기존 단일 필드는 문자열을 유지한다. `--hn-filter-accent`로 강조색을 지정할 수 있다.
- 좁은 상세 탭에서는 현재 탭을 스크롤해 노출하고 낮은 가로 화면에서는 사진 이동과 닫기 버튼을 분리한다. `mountVisitPlanner`는 도로 경로 제공자가 없을 때 직선거리 기준을 명시한다.
- 새 필드가 필요한 서비스만 해당 커밋과 CSS를 함께 고정한다. 기존 서비스의 호출과 고정 자산은 그대로 둔다. 되돌릴 때는 신규 필드 사용을 제거하고 0.4.67 고정본과 CSS를 함께 복원한다. `tests/entities.py`에서 6개 예시, 상세 갱신, 보조 도구와 복수 선택을 검사한다.
