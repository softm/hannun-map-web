# 0.4.3 최종 재검수 추적표
기존 구현 명세 기준 31+26 항목. 아래는 코드·테스트 범위 분류이며 CI 최종 결과 자체는 Actions의 해당 SHA에서 확인한다. 부분/미완 항목을 통과로 간주하지 않는다.
| ID | 항목 | 근거 / 남은 범위 |
|---|---|---|
| F01 | 초기 지도 접속 | 부분: SDK/data 상태는 기존 테스트, 모든 최초 위치 우선순위 미검증 |
| F02 | 독립 목록 최초 진입 | 자동: release.py 12개 크기 독립 목록 초기 URL·compact·60건 검사. 서비스 실제 데이터/초기 쿼리는 호스트. |
| F03 | 검색어 명시 조회 | 부분: 검색 217→1; 돌봄의 초기화 정책은 호스트별 |
| F04 | 시·도/시군구 조회 | 부분: 지역 필터 유지; 시군구 cascade는 휴양림 미사용 |
| F05 | 필터 추가/제거/초기화 | 부분: 필터·취소 세대 테스트, draft/apply는 호스트 |
| F06 | 정렬/보기 변경 | 기존 테스트: 보기 3종·정렬, 동일 ID |
| F07 | 지도 drag | 기존 테스트: drag/idle 수동 재검색 |
| F08 | wheel/pinch/doubletap/± | 부분: debounce, 실지도 CDP 핀치 타일/마커 변화 및 ±; 물리 기기·doubletap 전체 조합 미검증. |
| F09 | 이 지역 재검색 | 기존 테스트: bounds 재검색 |
| F10 | 현재 위치 | 부분: 위치 fixture/실지도, 느린 응답 사용자 검색 취소 구현 |
| F11 | 지도 유형 | 자동: 유형 3회 왕복, aria-pressed 및 data-map-type 확인; 실 SDK는 서비스 CI. |
| F12 | 전체 위치/전체 지도 | 회귀 대상: focus/split, fit, resize |
| F13 | 목록 행 탭 | 회귀 대상: 행→상세 및 선택 |
| F14 | 핀/라벨 클릭 | 회귀 대상: 실제 marker→상세, 동일좌표 그룹 |
| F15 | 사용자 목록 스크롤, 상세 닫힘 | 부분: scroll anchor 단위 테스트; 모든 축/경계 미검증 |
| F16 | 사용자 목록 스크롤, 상세 열림 | 자동/실지도: interaction.py와 최종 휴양림 PC 목록 스크롤→선택/상세/마커 변경 |
| F17 | 상세 이전·다음/스와이프 | 부분: 이전/다음·gesture 단위 테스트, 실제 touch 사진 충돌 미검증 |
| F18 | 상세 닫기 | 자동: ui.py, webview.py 상세 닫기·연속 back·history 경합·선택 복원. |
| F19 | 전용 목록↔지도 | 회귀 대상: 양방향 전환; 모든 빠른 전환 미검증 |
| F20 | 모바일 햄버거/배경 탭 | 부분: 메뉴·tap 단위/스크린샷; 실제 pinch/long press 미검증 |
| F21 | 시트 drag/tap/keyboard | 회귀 대상: 드래그/keyboard snap; cancel 단위 테스트 |
| F22 | 상세 확장/축소 | 자동/실지도: release.py 12개 화면 및 휴양림 568×320 일반/확장 상세 action dock 가시성 |
| F23 | 지도/목록/상세 공유 | 신규: session.test + sample 공유 mock; 실제 외부 공유 앱 미검증 |
| F24 | 저장 workspace | 신규: workspace 전환 및 host 검색 복원; 브라우저 회귀 대상 |
| F25 | 회전/창 크기/키보드 | 자동/부분: release.py 3회 회전, 실제 지도 타일 resize, 모의 키보드; 실제 IME 미검증. |
| F26 | 독립 목록 스크롤 | 자동: readingStage/상향 복원/검색 focus, 실제 브라우저 wheel. 기존 UI 외부 서비스 도구는 호스트. |
| F27 | 로그인/외부 상세/뒤로 | 부분: 동일 탭 문서 이동 후 저장/선택/줌 복귀, TTL/one-shot 및 back. 최종 휴양림 PC/모바일 실지도 복귀 fixture 성공. 실제 OAuth 미연동. |
| F28 | 요청 실패/취소, 0/부분 | 기존 테스트: 요청 순서·실패·GZIP |
| F29 | 키보드/접근성 | 부분: 키보드/aria, 실제 스크린리더 미검증 |
| F30 | 페이지 생명주기 | 기존 테스트: 10회 adapter cleanup, PWA 오프라인 |
| F31 | 모바일 pull-to-refresh | 자동: 독립 목록 상단 CDP 수평 무시·76px 수직 1회 refresh, 멀티/취소 제한. 물리 터치 미검증. |
| A01 | 1680×843, 1440×900, 1280×720, 1024×768 PC | 자동: release.py 지정 PC 4개 크기 지도/목록/상세 및 overflow. |
| A02 | 390×844, 375×667, 320×568, 412×915, 768×1024 | 자동: release.py 지정 모바일/태블릿 5개 크기 지도/목록/상세. |
| A03 | 844×390, 667×375, 568×320, 양방향 회전 3회 | 자동: release.py 지정 가로 3개와 390↔844 세 번 상세 선택 유지. 물리 회전 미검증. |
| A04 | 햄버거 펼침→배경 tap / drag / pinch / long press / marker / modal | 부분: gesture 단위·메뉴 화면; 모든 실기 제스처 미검증 |
| A05 | 현재 위치 수락/거부/timeout/unavailable, 느린 응답 중 검색 | 부분: 단위 권한·지연·실지도 허용, 모든 실기 권한 미검증 |
| A06 | 검색→필터→정렬→보기 3종→목록/지도 | 기존 회귀: 필터, 정렬, 보기 및 전환 |
| A07 | region 검색 후 확대/drag/resize→재검색 | 부분: 영역 정책/명시 재검색 |
| A08 | wheel/pinch/± 연속, programmatic pan/resize | 부분: debounce 및 실제 SDK CDP 핀치/클러스터 확대·타일, 물리 터치 미검증. |
| A09 | 마커 클릭(현재 렌더 범위 밖 행 포함) | 회귀 대상: 실제 marker 상세/목록 |
| A10 | 목록 user scroll(팝업 닫힘) 첫/중간/끝/가로 카드 | 부분: scroll 단위, 전체 경계/가로 미검증 |
| A11 | PC 상세 열림→목록 10회 스크롤 | 자동: release.py PC 상세 열림 상태 10회 wheel 및 선택 ID/상세 제목 일치. 실지도에서는 휴양림 목록 스크롤로 national:101→national:103 상세와 마커 변경 확인. |
| A12 | 상세 swipe/이전 다음/사진 swipe/수직 스크롤/양끝 | 부분: swipe 단위 및 이전 다음; 사진 실제 터치 미검증 |
| A13 | marker 상세 닫기/row 상세 닫기/연속 열고 닫기 | 자동: 닫기·다시 열기 경합/연속 back browser 및 기존 marker/row 상세. |
| A14 | back/forward, 공유 URL, 로그인/외부 상세 복귀(테스트 계정 또는 host stub) | 부분: 공개 공유 URL·이전/다음·back·same-tab 복원, nonce TTL. 실제 계정/외부 앱 미검증. |
| A15 | 드래그 핸들 up/down, cancel, 키보드와 list-only 전환 | 기존 regression: drag/keyboard 및 sheet 단위 |
| A16 | SDK auth fail, tile fail, 데이터 실패, 0건, 일부 미좌표/GZIP 오류 | 부분: SDK fallback 및 GZIP 오류 단위, 모든 장애 실제 재현 아님 |
| A17 | 정상 등록 URL 실지도 | 실지도: 휴양림 PR #2 7e08520, Actions 51393899575 인증, tile HTTP 및 49점 decode. |
| A18 | map type/fit/share/전체 지도 각각 3회 | 부분: 유형·fit·공유·focus; 각 3회 미검증 |
| A19 | 동일 좌표/클러스터 확대/선택 | 기존 회귀: 217 cluster/동일좌표 |
| A20 | 저장 토글/비교 workspace 왕복/예약 링크 | 회귀 대상: saved/compare 예약, 신규 workspace |
| A21 | 0/1/217/1k/5k/20k fixture, rapid searches | 부분: 0/1/217/500/501/1k/5k/10k/20k fixture p50/p95(11회), 차분/군집 정확성 및 요청 취소. 실제 DOM/SDK 20k 성능 미검증. |
| A22 | 접근성 keyboard/tab/Escape/screen reader/reduced motion | 부분: aria/keyboard, 실제 스크린리더 대비 미검증 |
| A23 | PWA 및 Android WebView, keyboard popup, safe-area | 부분: PWA offline, Android형 UA/브라우저 주입 keyboard/safe area; 실제 System WebView·IME·컷아웃 미검증. |
| A24 | destroy→remount 10회, 2개 인스턴스 | 자동: release.py enhanced template 10회 destroy/remount + 2개 인스턴스 선택 격리 및 구독/DOM 정리. heap 측정 아님. |
| A25 | PC/mobile screenshot compare(동일 fixture·동일 viewport·모드) | 부분: 돌봄 참조 화면은 동일 fixture/viewport 비교 아님. 휴양림 이전/최종 pin의 동일 fixture와 주요 viewport 캡처 비교 완료. |
| A26 | 휴양림 Draft PR #2 GitHub Actions | 실지도: PR #2 7e08520 Actions 51393899575 성공, 822fcf2 최종 pin 및 21개 Git blob/SHA-256 확인. |

## 추가 검수 (모바일 지도 오버레이, F26/F31)
- F26: 독립 목록 scroll expanded/search/reading, 위로 스크롤·검색 focus 시 복원. 실제 브라우저 wheel 및 anchor 검사; 터치 물리 기기 별도.
- F31: opt-in, 76px/140px, 단일 터치, 상단·독립 목록 제한. CDP 터치 입력으로 수평 무시와 수직 새로고침 1회 검증. 실제 Android WebView 별도.
- F13–17: 상세 패널 제외 안전 좌표 전달, 실제 마커 DOM hit-test 및 타일 49점 검사. 완전히 가리는 상세 상태에서는 강제 이동하지 않는다.
- A02/A25: focus 상단 오버레이/저작권 30px 여유의 실제 지도 및 반응형 스크린샷을 CI에서 검수한다. 최종 SHA의 실행 결과를 확인한다.

## 0.4.2 이전 릴리스 후보 증빙 연결
- [최종 휴양림 PR #2 실지도 검수](https://github.com/softm/huyanghannun/actions/runs/51393899575), [전체 스크린샷 110장(실지도 33장)](https://github.com/softm/huyanghannun/actions/runs/51393899575/artifacts/17687408390), [공통 후보 CI 8개 job](https://github.com/softm/hannun-map-web/actions/runs/51391328706). 최종 822fcf2 pin 검증 완료. [이전 pin 실지도 증빙](https://github.com/softm/huyanghannun/actions/runs/51387417348)은 비교 기준으로 보존한다. 상세 증빙은 [릴리스 검수 기록](RELEASE-EVIDENCE-0.4.2.md).
- 신규 release.py, check-compat.mjs 및 release-check.mjs는 후보 Actions에서 실행. 코드·모의·서비스 실지도·실기기 검수는 서로 다른 증거로 유지한다.
- 전체 항목은 [릴리스 승인 기준](RELEASE-0.4.2.md)과 [실기기 체크리스트](ANDROID-WEBVIEW.md)에 연결한다. 부분 항목을 완료 처리하거나 인증·실제 계정 및 기존 서비스 배포를 추정하지 않는다.

## 0.4.3 추가 검수
- [이전 후보 실지도 비교 4/4](https://github.com/softm/huyanghannun/actions/runs/51473006191/artifacts/17722502734), [공통 CI](https://github.com/softm/hannun-map-web/actions/runs/51472701436). A25: 2048×1071/390×844 혼합지도 지도/상세 실제 캡처; 서비스 데이터·지도 중심/줌은 다름. 최종 후보 재실행은 PR #3의 head CI 확인.
- F11/A18 유형 3회 왕복 확대. A22 아이콘 aria-hidden과 라벨 유지. A25 로컬 한글 폰트 로딩 검수. A26 신규 PR #3 CI 참조.
- Android 물리 기기, 실제 OAuth/스크린리더/외부 공유 앱, 전체 제스처 조합 및 서비스별 시군구 카스케이드는 미검증. 57개 행은 검수 범위 추적이지 전부 실기 성공을 뜻하지 않는다.
