# hannun-map-web

한눈 지도 서비스에서 함께 사용하는 ES 모듈 모음입니다. 0.4.2는 선택적 한눈 탐색 프로필을 추가하며, 기존 0.4.1의 반응형 화면, 지도 영역 검색·마커 차분 갱신·선택 동기화와 위치·주소·길찾기·데이터 전송을 지원합니다. 기본 기능은 화면 좌표 계산, 라벨 배치, 제스처, 시트 상태, 목록 선택, 거리 및 경계 판정입니다. 브라우저 전역, 지도 SDK, 외부 패키지 없이 동작합니다.

## 실행

Node 22 이상에서 저장소 루트에서 실행합니다.

- `npm test`로 독립 테스트와 고정 원본 비교를 실행합니다.
- `npm run demo`로 로컬 서버를 열고 [샘플](http://127.0.0.1:8080/examples/)에서 핀을 이동하거나 패널과 겹치는 라벨의 방향을 확인합니다. Python 3이 필요합니다.
- `node scripts/verify-origin.mjs ../dolbomhannun`으로 기준 커밋이 있는 로컬 Git 저장소에서 비교용 원본을 직접 대조합니다.

```js
import { contains, createSheetState } from './src/index.mjs'

const viewport = { west: 126, east: 128, south: 36, north: 38 }
console.log(contains(viewport, { lat: 37, lng: 127 })) // true
const sheet = createSheetState()
console.log(sheet.drag(-45)) // list
```

[API 및 원본](docs/API.md) · [개발 지침](AGENTS.md) · [구현 계획](docs/PLAN.md)

샘플은 기본적으로 가상 좌표를 사용합니다. 내 위치 버튼을 누를 때만 위치를 요청합니다. 실제 주소 변환은 등록된 웹 주소에서 공개 Client ID로 연결하세요. 서버 비밀키는 입력하지 마세요. 패키지 발행과 자동 배포는 설정하지 않습니다.

## 0.2.0 주소 검색

```js
import { loadNaverSdk, createGeocoder, createDataLoader } from './src/index.mjs'

async function connect(publicClientId) {
  const maps = await loadNaverSdk({key:publicClientId})
  const geocoder = createGeocoder(maps)
  const data = createDataLoader({baseURL: new URL('./data/', document.baseURI)})
  return {maps, geocoder, data}
}
```

두 번째 원본 비교용 파일은 `node scripts/verify-origin.mjs ../dolbomhannun --phase2`로 확인합니다. [샘플 구현](examples/services.mjs)에서 요청 취소와 모바일 길찾기 연결 방법을 볼 수 있습니다.

## 0.3.0 지도와 목록

`npm run demo`에서 세 번째 예제의 숫자 핀을 반복 선택하거나 목록을 클릭한다. 상태 저장 → 동쪽 영역 재검색 → 저장 상태 복원으로 선택 복귀를 확인한다. 2만 건 버튼은 가상 좌표 생성부터 격자 마커와 목록 첫 20건을 갱신한 다음 두 번째 애니메이션 프레임까지의 경과 시간을 표시한다.

- `npm run bench`는 0, 1, 217, 500, 501, 1000, 5000, 10000, 20000건을 각각 11회 실행하고 p50/p95(ms)를 출력한다. 네트워크와 DOM은 제외한다.
- `node scripts/verify-origin.mjs ../dolbomhannun --phase3`으로 원본 6개 구간을 대조한다.
- [컨트롤러 API](docs/API.md) · [브라우저 예제](examples/viewport.mjs) · [성능 측정 코드](scripts/benchmark.mjs)

## 0.4.0 반응형 지도 화면

`npm run demo` 실행 후 [지도와 목록 예제](http://127.0.0.1:8080/examples/ui.html)를 연다. 외부 키 없이 가상 산책로 60건을 탐색할 수 있다. 작은 화면에서는 손잡이를 위아래로 끌고, 메뉴에서 테마를 변경하거나 화면을 저장·복원한다. 검색어 ‘오류’는 재시도 화면을 한 번 보여준다.

- [실행 예제](examples/ui.mjs) · [공통 스타일](src/ui.css) · [API](docs/API.md)
- 원본 대조는 `node scripts/verify-origin.mjs ../dolbomhannun --phase4`로 실행한다.
- UI 회귀 검사는 Python Playwright 1.56.0과 Chrome 환경에서 `python3 tests/ui.py`로 실행한다.


## 0.4.1 작은 화면과 네이버 지도 안정화

휴양림한눈 Draft PR #2의 실지도 검증에서 발견한 크기 동기화와 현재 위치 겹침 문제를 일반화했다. 작은 세로 화면의 지도와 시트가 겹치지 않고, 가로 화면(1000px 이하, 높이 600px 이하)은 지도와 목록을 좌우로 표시한다. SDK의 픽셀 크기는 내부 요소에 적용된다. 첫 타일 이벤트를 기다리는 `ready`와 현재 위치 표시를 위한 `setLocation(point|null)`을 추가했다.

- [가상 지도·반응형 예제](http://127.0.0.1:8080/examples/ui.html)
- [네이버 실지도 예제](http://127.0.0.1:8080/examples/naver.html) — 서비스 전용 공개 Client ID와 등록된 웹 주소 필요.
- 기존 API는 유지한다. 실제 인증과 타일 네트워크는 소비 서비스 검증에서 확인하며, 기본 CI는 SDK 대역과 브라우저 크기 변경 검사를 수행한다.

## 0.4.2 릴리스 후보

- [릴리스 검수 및 버전·롤백](docs/RELEASE-0.4.2.md) · [Android WebView 호스트 연동](docs/ANDROID-WEBVIEW.md) · [서비스별 적용 템플릿](templates/README.md) · [31+26 검수 추적](docs/INTERACTION-AUDIT-042.md) · [최종 변경 내역·실지도 증빙](docs/RELEASE-EVIDENCE-0.4.2.md)
- `npm run check:release`: 공개 API/런타임 무결성 및 private package dry-run.
- `npm run check:compat -- /path/to/041 --browser`: 0.4.1 고정 원본 테스트/샘플을 후보 소스로 실행. 0.4.1 snapshot v1 왕복 검증.
- `examples/ui.html?profile=hannun`에서 신규 지도·목록·상세 흐름을 확인한다. 생략 시 기존 UI 유지.
- 휴양림한눈 Draft PR #2 7e08520에서 검증된 runtime pin은 822fcf2이다. 검토 문서 후속 커밋과 구분한다. 후보는 아직 main 병합, tag/release, npm publish 및 운영 배포되지 않았다.

### 0.4.3 workspace candidate

Opt-in desktop header/sidebar composition, slim non-modal detail, map status overlay, persistent service action dock, metric cards, and defensive projection bounds checks. Existing 0.4.2 consumers retain their default layout. See `docs/API.md`. No release tag or deployment until review.

### 0.4.6 source candidate
- Opt-in `mountFilterPopup` uses existing filter elements in a responsive native modal; no service-specific filtering or data logic. See API docs. Previous source locks remain intact.

### 0.4.10
Optional shared road Directions adapter, visit PDF report, saved order handles and badge, detail tools and photo gallery. See [API](docs/API.md).
0.4.11 · 상세 사진별 설명과 출처를 지원합니다. 기존 URL 배열도 호환됩니다. 도로 조회 실패 시 보고서에 직선거리만 표시합니다.
0.4.12 · 사진 확대창과 가로 스와이프, 방향키, WebView 뒤로가기를 지원합니다.
0.4.13 · 카드 사진 옵션 추가 및 확대 직후 방향키 이동 수정.
0.4.14 · 시군구 선택, 주소·음성 검색, 분류별 사진 모아보기, 설치 및 웹 업데이트 안내를 선택적으로 연결할 수 있습니다.
0.4.15 · 선택형 상세 카탈로그와 항목별 사진·속성을 지연 로드하는 mountDetailCatalog 추가.
0.4.16 · 선택형 입력 폼과 위치 권한 안내, 사진 열 배치와 10개 단위 추가 표시.
0.4.17 · 사진 분류 전환 시 처음부터 표시하고 더 보기 시 기존 사진 유지.
0.4.18 · 선택형 사진 카드 createMediaCard 추가. 기존 화면 유지.
0.4.19 · 현위치 조회 후 사용자 지도 이동에 따른 영역 재검색을 선택 적용한다.
0.4.20 · 적용 조건 요약, 조건별 삭제, 개수 배지 및 조건 초기화 UI.

0.4.21 adds optional marker metrics and customizable saved list descriptions. Consumers can revert to the previous pin without migrating data.
0.4.22 adds opt-in photo previews and collision-aware marker metrics. Revert the consumer pin and integration together.
0.4.23 extends the photo viewer and adds optional card activation. Revert the consumer pin and integration together. No storage changes.
0.4.24 adds an optional desktop results rail, header actions and four-metric result layouts. Revert host integration and pin together.

0.4.25 adds optional saved collection tabs, comparison reports and mobile filter shortcuts. See docs/API.md.

0.4.26 supports fallback card images and consistent floating saved navigation.

0.4.27 adds comparison highlights, PDF row emphasis and exact straight-line visit ordering through 16 stops.
0.4.28 adds optional saved cards and compares up to three road ETAs. Roll back with the complete 0.4.27 manifest.
0.4.29 keeps the saved action dock independent of desktop sidebar relocation.
0.4.30 optional account icon mode and comparison briefing in saved list, table and PDF. Rollback: 0.4.29.

0.4.31 · 담은 카드 및 비교표 순번, 세 곳 단위 PDF와 별도 비교 브리핑. 소비 서비스 롤백은 직전 0.4.30 고정 SHA와 잠금 파일을 함께 복원한다.

0.4.32 · 모바일 지도 메뉴를 접으면 검색어·필터·스위치 적용 여부를 표시한다. 서비스별 조건은 [API 문서](docs/API.md)의 filtersActive 항목을 참고한다. 이전 버전 복귀 시 0.4.31 소스와 잠금 파일을 함께 복원한다.

0.4.33 · locationFeedback(error, {manual:true})는 위치 권한·정책 제한에 settings, 일시 오류에 toast를 반환한다. 자동 요청과 취소는 silent로 처리하며 기존 위치 API는 유지한다.

0.4.34 · mountServiceWorkspace는 기존 서비스의 지도·목록과 공통 탐색, 검색, 빠른 필터, 담은 목록 복귀 및 상세 하단 액션을 연결한다. 기존 mountMapUI 호출은 유지된다.
