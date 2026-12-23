# 0.4.2 릴리스 검토 기록 (2026-12-24 KST)

검토 대상은 private ESM 공통 라이브러리의 웹 릴리스 후보이다. main 병합, 운영 배포, 정식 태그와 GitHub Release/npm publish는 승인하지 않는다. 이 문서의 수치는 해당 과거 실행의 관측값이다. 문서 전용 후속 PR의 CI 결과는 PR Checks에서 확인한다.

## 1. 변경 내역 및 호환성

| 범위 | 0.4.1 → 0.4.2 변경 |
|---|---|
| 지도 코어 | viewport 정책·검색 scope·취소와 선택 동기화, overlay 피하기, SDK 크기 및 위치 조정 |
| 탐색 UI | opt-in hannun 프로필, 전체 지도/목록, 비모달 상세, 공유, 메뉴·시트·스크롤과 제스처, 상세 확장/축소 |
| 호스트 | 공개 공유 상태, TTL/one-shot 복귀 상태, 명시 back 처리, WebView 안전 영역 및 life-cycle 지침 |
| 검수 | 21개 파일 무결성, 고정 0.4.1 비교, 12개 화면·반복 destroy/remount, 20k 데이터 벤치마크 |
| 적용 | 서비스별 어댑터 예시 6개(서비스 업무/인증/광고/운영 데이터는 호스트) |

- stable main: [6130ed2 / 0.4.1](https://github.com/softm/hannun-map-web/commit/6130ed213afc50cb4520e795d660a4367c1f0815).
- 검증된 runtime: [822fcf2 / 0.4.2](https://github.com/softm/hannun-map-web/commit/822fcf2d669f9f04c4656d0737df34ca9f10752d).
- [stable→runtime diff](https://github.com/softm/hannun-map-web/compare/6130ed2...822fcf2), 문서 후속 변경 전 12 commits, 34 files. 공개 이름 기존 34/34 유지, 신규 8개, 총 42개. legacy profile 기본 유지, enhanced 상태의 모든 0.4.1 역호환을 보증하지 않는다.
- 공통 패키지 lock: [release/0.4.2.json](../release/0.4.2.json); 21개 runtime/package 파일 bytes, gitBlob, SHA-256. 소비 lock: [pilot/library.json](https://github.com/softm/huyanghannun/blob/7e085209b09418b64823f31002514572aed5c479/pilot/library.json). 모든 경로의 Git blob와 SHA-256 및 pin을 비교해 일치 확인. 문서 전용 후속 commit은 21개 파일을 바꾸지 않는다. 소비 lock의 commit을 문서 head로 자동 교체할 필요 없다.

## 2. 공통 CI

[Map core checks 51391328706](https://github.com/softm/hannun-map-web/actions/runs/51391328706) — 822fcf2, 8/8 job 성공: Node22, Node24, compatibility, demo, UI, interaction, WebView, release. npm test 40/40 (Node별), 0.4.1 고정 테스트 31/31 및 legacy 34 exports 유지, 21파일 무결성, private npm pack dry-run 36,333 bytes. 원본 기준과 fixture를 임의로 변경하지 않았다.

Node22 20,000개 fixture 처리(ms, p50/p95): raw 23.42/25.74, 반복 32.87/50.91, cluster 18.47/22.35, 247 groups. 네트워크/실제 SDK DOM 성능과 구분한다. [공통 release screenshots](https://github.com/softm/hannun-map-web/actions/runs/51391328706/artifacts/17685649253), [0.4.1 compatibility screenshots](https://github.com/softm/hannun-map-web/actions/runs/51391328706/artifacts/17688261023).

## 3. 소비 서비스 실지도 증빙

[휴양림한눈 Draft PR #2](https://github.com/softm/huyanghannun/pull/2), [검증 head 7e08520](https://github.com/softm/huyanghannun/commit/7e085209b09418b64823f31002514572aed5c479), [Actions 51393899575](https://github.com/softm/huyanghannun/actions/runs/51393899575), job 158795352154 성공. 217건 고정 데이터, 24개 단위 테스트, 8개 반응형 크기 및 PC/모바일 시범 검수. PWA, 검색/시설/거리 필터·비교함·즐겨찾기·예약 링크의 서비스 기능은 유지.

| 항목 | 실행 기록 / 범위 |
|---|---|
| 네이버 실제 SDK/타일 | PC 151 tile HTTP 응답, 모바일 84 tile HTTP 응답, 각각 동일 실행 중 누적. 디코딩된 타일 49점 coverage |
| 지도·목록·상세 | PC 목록 wheel 후 선택/상세/마커 national:101 → national:103 변경, 실제 마커 클릭 및 클러스터 확대 |
| 화면 | 실제 PC 1360×900↔1024×600, 모바일 390×844↔844×390, 568×320 상세/확장. 모바일 CDP pinch 별도 흐름 성공 |
| 위치 | 브라우저 고정 좌표로 주변 50km 18건, 실제 GPS 아님 |
| 복귀 | PC/모바일 same-tab 테스트 문서에서 돌아올 때 center/zoom/detail/token one-shot 성공; 필터·모드·앵커의 모의 테스트 성공. 실제 OAuth 아님; 문서 교체 후 GPS/거리마커 재요청 필요 |
| 비교 | 이전 pin 2303dbb 대비 PC 분할·상세, 모바일 전체 지도·focus 상세·회전·핀치, 최종 568×320와 계정 전후 캡처 직접 비교. 서비스 헤더 압축(지도 111→157px, 목록 40→95px)은 소비 코드 개선이며 공통 변경과 구분 |

- [이전 캡처](https://github.com/softm/huyanghannun/actions/runs/51387417348/artifacts/17687065059).
- [최종 캡처 110장(실지도 33장)](https://github.com/softm/huyanghannun/actions/runs/51393899575/artifacts/17687408390). artifact SHA-256: `caf163b18f7842ae740833357027eaeefc9d94b95d18cc5877595e60cb128ee6`; GitHub 표기 만료 2027-01-07 02:27:25 KST. 아티팩트 조회에는 저장소 접근권한이 필요하고 만료 이후에는 exact SHA로 검사를 재실행한다. 캡처를 공통 runtime에 복제하지 않는다.
- [시범 빌드](https://github.com/softm/huyanghannun/actions/runs/51393899575/artifacts/17688676713) 및 [소비 서비스 적용/호스트 계약](https://github.com/softm/huyanghannun/blob/7e085209b09418b64823f31002514572aed5c479/docs/map-pilot.md).

## 4. 적용·승인·롤백

1. 서비스마다 기준 main/기존 정상 pin·adapter·CSS·cache revision 고정 및 고유 기능 목록화. 새 feature branch에서 822fcf2를 pin하고 21개 파일 해시 검증. 실제 서비스 코드는 전체 복제하지 않고 [템플릿](../templates/README.md)으로 필요한 호출만 연동한다.
2. legacy 기본 모드의 회귀부터 실행한 뒤 hannun 프로필을 opt-in한다. 데이터/계정/광고/Android 호스트 설정은 분리한다. [API](API.md), [Android 계약](ANDROID-WEBVIEW.md), [31+26 추적표](INTERACTION-AUDIT-042.md) 참조.
3. G1–G7 공통 CI와 G8 휴양림 최종 pin은 통과. 다른 서비스의 고유 데이터·SDK 등록 도메인 검증 및 G9 실제 Android/OAuth/스크린리더 검수는 미완. 이 결과만으로 전체 서비스 운영 승인을 간주하지 않는다.
4. 오류 시 독립 소비 PR에서 enhanced opt-in 해제 또는 지도 변경 commit만 revert. 휴양림 이전 검증 pin의 서비스 커밋은 2303dbb; 0.4.1로 되돌릴 때는 stable 6130ed2의 runtime/CSS/lock 및 대응 adapter와 PWA 캐시 revision을 원자적으로 복구. 계정·저장 목록·비교 데이터 전체 삭제 금지. rollback CI, 동일 viewport/fixture, 실지도 및 offline 확인. 운영 rollback 역시 별도 승인 필요.
5. Draft PR의 head CI와 21파일 동일성을 확인한 뒤 승인 여부 결정. 정식 tag는 승인 받은 commit에만 1회 부여하고 이동 금지. release/tag/publish/merge/deploy는 별도 지시 전 하지 않는다.
