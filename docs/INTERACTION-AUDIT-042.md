# 0.4.2 최종 재검수 추적표
기존 구현 명세 기준 31+26 항목. 아래는 코드·테스트 범위 분류이며 CI 최종 결과 자체는 Actions의 해당 SHA에서 확인한다. 부분/미완 항목을 통과로 간주하지 않는다.
| ID | 항목 | 근거 / 남은 범위 |
|---|---|---|
| F01 | 초기 지도 접속 | 부분: SDK/data 상태는 기존 테스트, 모든 최초 위치 우선순위 미검증 |
| F02 | 독립 목록 최초 진입 | 부분: SDK fallback 및 목록 전환; 독립 목록 초기 URL 추가 검증 필요 |
| F03 | 검색어 명시 조회 | 부분: 검색 217→1; 돌봄의 초기화 정책은 호스트별 |
| F04 | 시·도/시군구 조회 | 부분: 지역 필터 유지; 시군구 cascade는 휴양림 미사용 |
| F05 | 필터 추가/제거/초기화 | 부분: 필터·취소 세대 테스트, draft/apply는 호스트 |
| F06 | 정렬/보기 변경 | 기존 테스트: 보기 3종·정렬, 동일 ID |
| F07 | 지도 drag | 기존 테스트: drag/idle 수동 재검색 |
| F08 | wheel/pinch/doubletap/± | 부분: debounce 단위 테스트, 실기기 pinch 미검증 |
| F09 | 이 지역 재검색 | 기존 테스트: bounds 재검색 |
| F10 | 현재 위치 | 부분: 위치 fixture/실지도, 느린 응답 사용자 검색 취소 구현 |
| F11 | 지도 유형 | 부분: 지도 유형 토글; fallback 안내, 모든 버튼 동기화 미검증 |
| F12 | 전체 위치/전체 지도 | 회귀 대상: focus/split, fit, resize |
| F13 | 목록 행 탭 | 회귀 대상: 행→상세 및 선택 |
| F14 | 핀/라벨 클릭 | 회귀 대상: 실제 marker→상세, 동일좌표 그룹 |
| F15 | 사용자 목록 스크롤, 상세 닫힘 | 부분: scroll anchor 단위 테스트; 모든 축/경계 미검증 |
| F16 | 사용자 목록 스크롤, 상세 열림 | 회귀 대상: 비모달 기존 interaction.py |
| F17 | 상세 이전·다음/스와이프 | 부분: 이전/다음·gesture 단위 테스트, 실제 touch 사진 충돌 미검증 |
| F18 | 상세 닫기 | 회귀 대상: close/anchor; 연속 history 추가 검증 필요 |
| F19 | 전용 목록↔지도 | 회귀 대상: 양방향 전환; 모든 빠른 전환 미검증 |
| F20 | 모바일 햄버거/배경 탭 | 부분: 메뉴·tap 단위/스크린샷; 실제 pinch/long press 미검증 |
| F21 | 시트 drag/tap/keyboard | 회귀 대상: 드래그/keyboard snap; cancel 단위 테스트 |
| F22 | 상세 확장/축소 | 부분: expand 기존 UI 테스트 |
| F23 | 지도/목록/상세 공유 | 신규: session.test + sample 공유 mock; 실제 외부 공유 앱 미검증 |
| F24 | 저장 workspace | 신규: workspace 전환 및 host 검색 복원; 브라우저 회귀 대상 |
| F25 | 회전/창 크기/키보드 | 회귀 대상: SDK resize + 실지도 회전 |
| F26 | 독립 목록 스크롤 | 미완: 돌봄 sticky reading 동작 전체 이관 아님 |
| F27 | 로그인/외부 상세/뒤로 | 신규: nonce TTL 일회성 + sample host stub; 실제 계정 미연동 |
| F28 | 요청 실패/취소, 0/부분 | 기존 테스트: 요청 순서·실패·GZIP |
| F29 | 키보드/접근성 | 부분: 키보드/aria, 실제 스크린리더 미검증 |
| F30 | 페이지 생명주기 | 기존 테스트: 10회 adapter cleanup, PWA 오프라인 |
| F31 | 모바일 pull-to-refresh | 미완: pull-to-refresh 전체 제스처 미이관 |
| A01 | 1680×843, 1440×900, 1280×720, 1024×768 PC | 부분: PC 1360 기준 및 responsive matrix; 지정 전 사이즈 아님 |
| A02 | 390×844, 375×667, 320×568, 412×915, 768×1024 | 부분: 모바일 320/390 및 기존 matrix, 지정 전 사이즈 아님 |
| A03 | 844×390, 667×375, 568×320, 양방향 회전 3회 | 부분: 실제 390↔844 및 PC resize, 회전 3회 요건 미검증 |
| A04 | 햄버거 펼침→배경 tap / drag / pinch / long press / marker / modal | 부분: gesture 단위·메뉴 화면; 모든 실기 제스처 미검증 |
| A05 | 현재 위치 수락/거부/timeout/unavailable, 느린 응답 중 검색 | 부분: 단위 권한·지연·실지도 허용, 모든 실기 권한 미검증 |
| A06 | 검색→필터→정렬→보기 3종→목록/지도 | 기존 회귀: 필터, 정렬, 보기 및 전환 |
| A07 | region 검색 후 확대/drag/resize→재검색 | 부분: 영역 정책/명시 재검색 |
| A08 | wheel/pinch/± 연속, programmatic pan/resize | 부분: debounce 단위, 실제 pinch 미검증 |
| A09 | 마커 클릭(현재 렌더 범위 밖 행 포함) | 회귀 대상: 실제 marker 상세/목록 |
| A10 | 목록 user scroll(팝업 닫힘) 첫/중간/끝/가로 카드 | 부분: scroll 단위, 전체 경계/가로 미검증 |
| A11 | PC 상세 열림→목록 10회 스크롤 | 부분: PC scroll 실제 브라우저 1회; 10회 및 전체 지표 미검증 |
| A12 | 상세 swipe/이전 다음/사진 swipe/수직 스크롤/양끝 | 부분: swipe 단위 및 이전 다음; 사진 실제 터치 미검증 |
| A13 | marker 상세 닫기/row 상세 닫기/연속 열고 닫기 | 부분: close 테스트, history 연속 검증 부족 |
| A14 | back/forward, 공유 URL, 로그인/외부 상세 복귀(테스트 계정 또는 host stub) | 신규: 공개 URL·nonce/TTL 및 host stub, 실제 인증 미연동 |
| A15 | 드래그 핸들 up/down, cancel, 키보드와 list-only 전환 | 기존 regression: drag/keyboard 및 sheet 단위 |
| A16 | SDK auth fail, tile fail, 데이터 실패, 0건, 일부 미좌표/GZIP 오류 | 부분: SDK fallback 및 GZIP 오류 단위, 모든 장애 실제 재현 아님 |
| A17 | 정상 등록 URL 실지도 | CI 대상: 실제 SDK 인증 HTTP decoded 49점 marker/location |
| A18 | map type/fit/share/전체 지도 각각 3회 | 부분: 유형·fit·공유·focus; 각 3회 미검증 |
| A19 | 동일 좌표/클러스터 확대/선택 | 기존 회귀: 217 cluster/동일좌표 |
| A20 | 저장 토글/비교 workspace 왕복/예약 링크 | 회귀 대상: saved/compare 예약, 신규 workspace |
| A21 | 0/1/217/1k/5k/20k fixture, rapid searches | 부분: 20k benchmark 실행, p50/p95 및 전체 지정 조합 미검증 |
| A22 | 접근성 keyboard/tab/Escape/screen reader/reduced motion | 부분: aria/keyboard, 실제 스크린리더 대비 미검증 |
| A23 | PWA 및 Android WebView, keyboard popup, safe-area | 부분: PWA offline; Android WebView/키보드 실기 미검증 |
| A24 | destroy→remount 10회, 2개 인스턴스 | 부분: adapter 10회 단위; 전체 UI 누수 측정 아님 |
| A25 | PC/mobile screenshot compare(동일 fixture·동일 viewport·모드) | 부분: 돌봄 참조 화면 및 CI 스크린샷; 동일 fixture/viewport 비교 아님 |
| A26 | 휴양림 Draft PR #2 GitHub Actions | CI 대상: 최종 SHA의 workflow 결과 확인 필요 |

## 추가 검수 (모바일 지도 오버레이, F26/F31)
- F26: 독립 목록 scroll expanded/search/reading, 위로 스크롤·검색 focus 시 복원. 실제 브라우저 wheel 및 anchor 검사; 터치 물리 기기 별도.
- F31: opt-in, 76px/140px, 단일 터치, 상단·독립 목록 제한. CDP 터치 입력으로 수평 무시와 수직 새로고침 1회 검증. 실제 Android WebView 별도.
- F13–17: 상세 패널 제외 안전 좌표 전달, 실제 마커 DOM hit-test 및 타일 49점 검사. 완전히 가리는 상세 상태에서는 강제 이동하지 않는다.
- A02/A25: focus 상단 오버레이/저작권 30px 여유의 실제 지도 및 반응형 스크린샷을 CI에서 검수한다. 최종 SHA의 실행 결과를 확인한다.
