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
