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
