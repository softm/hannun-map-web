# 0.4.3 릴리스 검토 (Draft)
- 이전 정식 버전 0.4.2: 6a765fe. 신규 후보는 PR #2 최종 head이며 정식 tag가 아니다.
- 휴양림 파일 pin과 CI는 PR #3 최종 head를 확인한다. 기존 운영 소스, credentials, data pipeline 및 배포 환경을 변경하지 않는다.
- 변경 범위: opt-in workspace 레이아웃, 지역/검색/필터/목록, 상세 액션, 공통 아이콘, map type 상태, 로컬 한글 폰트. 업무 데이터·비교·예약·권한은 host 책임.
- 폰트: official orioncactus/pretendard v1.3.9 packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2, Git blob 49c54b5152a184a243e85f7281ed338b6569987e, SIL OFL 1.1. 라이선스 동봉. 전체 variable 파일 약 2.06 MB 로컬 제공; CDN 의존 없음, 초기 전송 및 PWA 캐시 용량 증가. 별도 승인 후 unicode-range subset 최적화 가능.
- 검증: npm test, npm run bench(2만 건 fixture), npm run check:release, verify-vendor, 0.4.1 고정 호환 테스트, 0.4.2 public export 보존, release.py 반응형/회전/10회 생명주기/타입 왕복/폰트 로딩. 실제 SDK 및 시각 비교는 휴양림 CI Naver/독립 참조 스텝. [57개 기준](INTERACTION-AUDIT-043.md).
- runtime lock 23개 파일(기존 21개 + woff2/라이선스), 공개 exports 42개. npm pack dry-run만 실시; private 유지.
## 적용
1. 독립 서비스 PR에 후보 SHA를 고정하고 release/0.4.3.json inventory/bytes/SHA-256/Git blob 검증.
2. UI CSS와 폰트/라이선스를 동일 상대 경로에 배포. Android host에 기존 safe-area/back 지침 적용.
3. 도메인별 SDK 인증, 고유 필터/예약, 지도·목록·상세, 오프라인 및 실제 기기 검증.
4. 서비스별 검토 후 별도 승인으로 merge/tag/release/deploy.
## 롤백
- 미배포 후보: 서비스 PR에서 이전 lock/checkout SHA와 UI 변경을 revert. 데이터 원본과 회원 상태 변경 금지.
- 배포 후: 이전 0.4.2 pin 및 해당 서비스 이전 UI/빌드 설정 복구, PWA cache revision 재생성. immutable commit hash 비교, 실지도/데이터/예약/비교 재검증.
- 승인 전 main 병합·tag·npm 게시·운영 배포 금지.
