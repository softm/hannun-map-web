# hannun-map-web 0.4.2 릴리스 후보 검수 기준

상태: **release candidate / Draft PR 검토 준비**. 패키지는 private이며 이 작업은 main 병합, tag/release 생성, npm 발행, Pages/운영 배포를 하지 않는다. 커밋 SHA가 배포 후보의 식별자이다.

## 1. 고정 기준과 호환성

| 구분 | 고정 버전 |
|---|---|
| 이전 stable | 0.4.1, `6130ed213afc50cb4520e795d660a4367c1f0815` |
| 실지도까지 검증된 runtime pin | 0.4.2, `822fcf2d669f9f04c4656d0737df34ca9f10752d` |
| 휴양림한눈 Draft PR #2 검증 commit | `7e085209b09418b64823f31002514572aed5c479` |
| 릴리스 검토 PR | `feature/map-interactions-042 → main`의 문서 전용 후속 commit; runtime pin과 매니페스트를 변경하지 않는다. |

0.4.2 최종 runtime은 휴양림한눈 Draft PR #2에서 동일 SHA로 검증됐다. 기존 pin 7bc8a09 대비 20개 src 중 19개는 동일하고, ui.css만 짧은 가로 화면의 상세 높이·확장 규칙을 보정했다. 휴양림 서비스 자체의 568×320 헤더 압축과 호스트 탐색 복귀 연결은 소비 서비스 코드에 있으며 공통 UI/CSS 변경으로 간주하지 않는다. 휴양림의 pilot/library.json과 공통 release/0.4.2.json의 21개 파일 Git blob 및 SHA-256 일치를 확인했다.

검토 문서 후속 커밋은 runtime·package.json·manifest·CI 설정을 변경하지 않는다. 따라서 검토 PR head와 소비 runtime pin은 다를 수 있으며, 소비자는 이미 검증한 822fcf2를 그대로 고정한다. 추후 다른 SHA를 릴리스 대상으로 승인할 경우 파일 21개 동일성 및 그 SHA의 CI를 확인한다. [변경 내역 및 검수 증빙](RELEASE-EVIDENCE-0.4.2.md)에 정확한 실행 ID, 기준 SHA, 한계 및 증빙 보존 정책을 기록했다. 휴양림 PR #2는 이번 검토 작업에서 변경하지 않는다.

- 0.4.1 이름 34개를 유지한다. 0.4.2는 42개(8개 추가). `release/compat-0.4.1.json`은 원본 파일별 Git blob과 API 이름, `release/0.4.2.json`은 후보 21개 런타임/패키지 파일의 바이트 수·SHA-256·Git blob 및 공개 이름을 고정한다.
- ESM `.`과 `./ui.css`만 공개 엔트리다. `src` 내부 직접 import는 소비 서비스가 동일 SHA 묶음으로 복사하는 정적 웹 방식을 제외하면 계약하지 않는다. DOM 내부 클래스/데이터 속성은 안정 공개 API가 아니다. UI 테마 토큰 및 명시 API 우선.
- `interactionProfile:'hannun'`은 opt-in. 지정하지 않으면 0.4.1 지도 영역/zoom 자동 재검색/모달 상세 동작 및 snapshot version 1 유지. 0.4.2 render에는 `scope`가 추가될 수 있고 enabled 콜백에 reason이 전달될 수 있다(기존 무인수 함수 허용, 정확한 Object.keys/arguments.length 의존 금지). 기능 플래그 없이 새 UI 강제 적용하지 않는다.
- 서비스 데이터 ID는 비어 있지 않은 고유 문자열. 선행 0 보존. 좌표는 위/경도 유한값, 지도/팝업 위치는 CSS px, 거리 km, 시각 ms. 검색 소스는 AbortSignal, 조회 scope 및 실패 처리를 준수한다.
- controller snapshot v1은 legacy 양방향 복원 테스트 대상이다. hannun 전용 workspace, detailId, mapType, surface 및 가로 anchor는 0.4.1이 모두 이해하지 못한다. 다운그레이드 시 지도 모드·보기·검색·줌 등 검증된 공통 범위만 복원하거나 임시 탐색 상태를 초기화한다.

## 2. 승인 게이트

| Gate | 증빙 / 성공 조건 |
|---|---|
| G1 API·원본 회귀 | Node 22/24 npm test, 돌봄 원본 SHA 및 비교 전부 성공 |
| G2 이전 버전 독립 회귀 | 고정 0.4.1 원본 테스트 31개 + 원래 demo/UI 11개 화면을 후보 src로 실행, 양방향 legacy snapshot 비교, 34개 export 유지 |
| G3 새 상호작용 | demo, legacy UI, interaction, WebView, release.py 전부 성공 |
| G4 반응형 | 1680×843, 1440×900, 1280×720, 1024×768, 390×844, 375×667, 320×568, 412×915, 768×1024, 844×390, 667×375, 568×320; 목록 최초 진입, 지도/목록·선택·비모달 상세·확장/축소·하단 action dock 가시성·가로 overflow; 390↔844 3회 |
| G5 생명주기 | template 2개 인스턴스 선택 격리 + 10회 mount/destroy/중복 destroy, DOM/어댑터 구독 정리; heap 누수 측정과는 구분 |
| G6 성능 | 0/1/217/500/501/1000/5000/10000/20000 데이터 count/density/cluster/차분 불변조건, p50/p95 기록; 네트워크와 DOM 제외; 환경별 절대 시간 보장 없음 |
| G7 패키지 무결성 | `npm run check:release`: 정확한 private 버전·exports·21개 파일 잠금·npm pack --dry-run 내용 검증. npm publish 실행 금지 |
| G8 실지도 및 서비스 기능 | 최종 runtime pin 822fcf2 ↔ 휴양림 7e08520의 21개 파일 잠금 일치; [최종 실지도 CI](https://github.com/softm/huyanghannun/actions/runs/51393899575) 성공(실지도 33장, 전체 110장). SDK 인증·49점 타일·마커·스크롤 동기화·핀치·회전·가로 상세·동일 탭 복귀; 217개 데이터·필터·예약·비교함·즐겨찾기·PWA. 다른 소비 서비스는 자체 CI/실지도 검수 필수 |
| G9 물리 환경 | [Android WebView 체크리스트](ANDROID-WEBVIEW.md), 실제 SNS, 실기기/키보드/컷아웃/시스템 back, 스크린리더는 미검증. 필요한 서비스에서는 운영 배포 전 승인 필수 |

공통 31개 F + 26개 A에는 서비스 고유 필터와 실제 권한·계정·기기 항목이 포함된다. [추적표](INTERACTION-AUDIT-042.md)에서 부분/미검증을 별도 기록한다. mock/브라우저 자동화 성공을 모든 물리적 조건의 통과로 바꾸지 않는다.

## 3. 버전 / 배포 계약

- 0.4.2는 기존 API 유지, 선택적 hannun UI·호스트 계약 추가, 안정화. 이 private 0.x 계열은 자체 정책으로 호환 변경 patch/minor, 공개 계약 제거/변경은 minor를 올리고 migration 문서 필수(1.x 이후 SemVer major).
- 승인 전 검증된 runtime SHA(822fcf2)만 소비한다. main/브랜치 또는 latest URL을 제품에서 직접 참조하지 않는다. 승인 뒤 태그 `v0.4.2`는 확인된 커밋에 한 번만 부여, 이동/재사용 금지. 태그는 검토 PR head 또는 병합 SHA 등 승인 대상 커밋의 21개 파일 동일성과 해당 CI 성공을 확인한 뒤에만 부여한다. tag/release 생성·main 병합·publish/deploy는 별도 승인 사항.
- 정적 웹: 동일 SHA의 src 전체 + package.json을 임시 격리 디렉터리에 받는다. manifest 21개 파일을 `node scripts/verify-vendor.mjs release/0.4.2.json /path/to/vendor`로 검증한다(검토한 동일 SHA manifest 사용). 브라우저는 vendored src/index.mjs 또는 번들러 package export와 src/ui.css를 같은 버전으로 사용. raw CDN main import 금지.
- 소비 측 lock: `version`, 40자리 `commit`, `files`(Git blob 또는 SHA-256, manifest와 일치), 기존 0.4.1 rollback commit. pin 변경, 코드, PWA shell revision은 하나의 consumer commit으로 기록. 키/비밀/서비스 운영 설정을 매니페스트에 저장하지 않는다.
- PWA/정적 파일은 서비스의 원자적 빌드/캐시 revision으로 묶고 다른 버전의 mjs/CSS를 섞지 않는다. 운영 데이터 수집/DB/Supabase/계정/광고 설정은 릴리스 대상 아님.

## 4. 단계 및 롤백

1. 대상 서비스별 최신 main commit, 기존 데이터/필터/공유/클러스터/예약/계정/광고/권한과 스크린샷을 고정하고 change-free baseline CI.
2. feature branch + Draft PR에서 pin·adapter·theme·host controls만 연결. 첫 PR에서 opt-in을 끄고 기존 기능 확인 후 두 번째 변경으로 hannun profile 활성화.
3. 0.4.2 manifest 및 runtime source hash, 서비스별 회귀·실지도·실기기 조건을 확인. 운영 데이터/환경은 수정하지 않는다.
4. 변경 승인 전은 후보 preview에서만 확인. 별도 승인 때만 main merge → 서비스 배포 → 모니터링 순서 진행.
5. 치명적 지도 미표시, 검색/예약/계정 회귀, 상태 이탈, 비정상 광고/권한, 타일 인증 실패시 즉시 중단. 먼저 독립 PR에서 opt-in 플래그를 끄고 legacy 화면 확인. 문제가 지속되면 해당 서비스 PR의 map-library 변경만 revert하여 기존 SHA/runtime CSS/lock, PWA 캐시 revision/asset 목록을 함께 복구. 사용자 데이터 캐시/즐겨찾기/계정 전체 삭제 금지.
6. 0.4.1 복귀 시 0.4.2 일회성 return storage key와 지도 탐색 전용 상태만 필요한 범위에서 정리(서비스 key 명시, 저장 목록/개인 데이터 건드리지 않음). 0.4.2 특화 상태는 0.4.1로 강제 전달하지 않는다. 이전 검색 데이터/권한 정책 그대로 유지. 복구 후 pre-change 스크린샷·CI·실지도·오프라인 재검증. 운영 rollback도 개발자의 별도 승인 범위.

## 5. 재현 명령

```sh
npm test
npm run bench
npm run check:release
node scripts/verify-vendor.mjs release/0.4.2.json .
# 이전 reference를 별도 디렉터리에 준비한 뒤:
npm run check:compat -- /path/to/hannun-map-web-041 --browser
python3 tests/demo.py
python3 tests/ui.py
python3 tests/interaction.py
python3 tests/webview.py
python3 tests/release.py
```
Python Playwright 1.56.0, Chrome/Chromium 및 Noto CJK 한글 폰트 필요. npm pack은 dry-run만 실행. 로컬 업데이트가 의도적이면 source 변경 검토 후 `node scripts/release-check.mjs --write`로 manifest를 다시 생성하고 diff를 리뷰한다. 0.4.1 reference lock은 절대로 재생성해 실패를 숨기지 않는다.

## 6. 리뷰 및 승인 상태

- G1–G7: runtime 822fcf2의 [공통 CI](https://github.com/softm/hannun-map-web/actions/runs/51391328706) 성공. 문서 후속 PR도 동일 8개 job이 통과해야 한다.
- G8: 휴양림 Draft PR #2 7e08520에 한하여 최종 pin 실지도 성공. 다른 한눈 서비스에는 아직 적용/승인되지 않았다.
- G9: 실제 Android System WebView/기기·OAuth·접근성 등 미검증. 웹 후보 검토와 운영/앱 배포 승인을 구분한다.
- 승인 전 리뷰어는 PR의 Files changed, CI, evidence 및 rollback 기준을 확인한다. PR은 Draft로 유지한다. main 병합, 정식 태그/release, npm 게시, 운영 배포는 수행하지 않는다.
