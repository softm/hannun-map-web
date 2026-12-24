# 돌봄한눈 → 휴양림한눈 공통화 기능 감사 (2026-12-24)
정적 소스 기준: 돌봄한눈 3cdf6756b9da7ab74be1dd5c7caf5b3cda661bd2 / 휴양림한눈 6365a41d33d5932566021bc50f42829820114ce4 / map-web 0.4.8 → 0.4.9. 
검토 근거: 돌봄 index.html의 CSS/JS 진입점과 이벤트 연결, map-experience.js, care-basket-share.js/.css, care-basket-tray.css, care-comparison-workspace.js/.css, care-pages.mjs, care-list-view.js, care-list-mode.js, care-route-report.js, care-detail-layout.css, map-marker-labels.js, care-web-config.js 및 휴양림 forest-shell.mjs, forest-discovery.mjs, forest-state.mjs, forest-preview-map.mjs, pilot/forest-pilot.mjs, pilot/forest-pilot-map.mjs, pilot.css, 공통 src/API/manifest. 아래는 지도·목록·상세 및 관련 진입점 기준 기능 단위 감사이며, 실제 화면/기기·계정 검수 또는 모든 서비스 업무 코드의 전수 실행을 뜻하지 않는다.

| 영역 | 돌봄한눈 기준 | 현재 공통·휴양림 | 후속 우선순위 |
|---|---|---|---|
| PC/모바일 틀 | stitch-desktop, mobile-map-clean, care-detail-layout | 전체 지도/목록, 슬림 상세, 상하단·햄버거·드래그 패널 | P1 정밀 시각 검수 |
| 지도 SDK | 지도 인증/타일/현재 위치/확대, map-marker-density, map-marker-labels | SDK·위치·클러스터·라벨·지도 유형·차분 갱신 | P1 실제 소형 화면/마커 라벨 충돌 |
| 검색 | care-region-entry, naver-geocoder, search-tools | 지역·시설 필터 팝업, 상하위 옵션, 지역 줌, 텍스트·거리 검색 | P1 시군구 다단계·주소 자동완성, P2 최근 지역 |
| 검색 보조 | voice-search, advanced-search, result-sort | 서비스 필터·거리/지역 정렬, 음성·복합 조건 UI 차이 | P2 음성 검색 선택적 모듈, 공통 복수 조건 칩 |
| 지도/목록 전환 | care-list-mode, care-list-view, care-list-sticky, care-mobile-focus | 지도·목록·3가지 표현·스크롤 동기·상태 복원 | P1 sticky 헤더/최초 초점/복귀 회귀 |
| 검색 결과 카드 | care-list-summary, care-list-card-compact, photo pagination | 휴양림 유형·시설·수용·거리 카드, 실사진 자료 없음 | P1 공통 사진/빈 사진/갤러리 슬롯; 사진 원본 별도 |
| 상세 | care-detail-layout, care-popup-geometry, detail actions | 비모달·상하좌우 크기·이전/다음·전화·길찾기·예약·PDF | P1 주소 복사/대표 사진·전체 상세 진입/공식 링크 도구 |
| 담기 | map-experience, basket tray, saved-card, map-marker-labels | 플러스, 비교함 오버레이, 즐겨찾기, 직접 해제·계정 보관 | P1 저장 표시 마커 배지, 순서 저장·드래그 편집, 저장 지도 전용 상태 |
| 공유 | care-basket-share, care-share-activity, map-share-state | 0.4.9 즐겨찾기/비교함 URL, 수신 미리보기·일시 지도/목록·명시 합치기, Web Share/복사 | P1 Android 호스트 링크 공유(지원 버전 필요), P2 만료/회수 가능한 서버 링크 별도 설계 |
| 비교표 | care-comparison-workspace, care-compare-evidence | 0.4.8 sticky 비교표, 빼기, PDF; 0.4.9 읽기 전용 수신 비교표·공유·경로 | P2 비교 항목 강조/정렬·가이드 카드/엑셀; 휴양림의 의미 있는 공공 지표만 |
| 방문 경로 | nearestRoute/findRoute, care-basket-map, route-simulation, care-route-report | 0.4.9 순서 편집/직선 제안/번호·점선/개별 네이버 길찾기, 선택적 도로 provider | P1 휴양림 전용 승인 도로 API(CORS/비용/쿼터) 후 실제 도로 거리·시간·노선; P2 경로 보고서/시뮬레이션 및 출발지 주소검색 |
| 위치 | care-location-state/startup, care-list-location | 현재 위치 중심 이동·권한·표시 | P1 위치 실패/권한 UX·최근 위치/지역 복원 정책 별도 |
| 공유/보관 개인정보 | care-basket-share, account, tombstone | 0.4.8 명시적 보관소 암호화·revision·백업; 0.4.9 URL에는 공개 ID만 | P1 삭제 동기화 정책·동시 편집 검수; 자동 업로드 금지 |
| PWA | hannun-pwa, startup, pull-refresh | cache revision·offline data·새로고침 | P2 설치 안내·업데이트 토스트; Android 호스트와 중복 방지 |
| 계정 | care-shell / care-pages / care-member-api | 한눈 계정·기기 자료 연동 | P1 Android 외부 로그인 복귀 실기기 및 다계정 검수; 돌봄 전용 보호자/기관 권한 이식 금지 |
| 서비스 특화 | care-match, care-cost, care-analysis, 상담, institution-content, 평가/정원/인력/비용/가족 공유 | 휴양림 예약·시설·소유 구분·공공자료가 별도 의미 | 공통 제외: 도메인별 비즈니스 규칙/민감 데이터; 공통 UI 슬롯만 |
| 광고·운영 | care-list-ads, route ad, partner-inquiry, 승인 광고 ID | 휴양림의 기존 승인 지면/Android 광고 유지 | 별도 승인 없이는 변경 금지 |
| 데이터/정합성 | care-data, region-bounds, viewport-regions, 각 공공기관 자료 | 휴양림 worker 217건 기반, 시설/예약 출처 보존 | P1 최신 자료·좌표·사진/공식 URL 정합성 서비스별 관리 |
| 접근성 | 아이콘 라벨, 키보드, 팝업 포커스, mobile gesture | 공통 aria/state/스크롤/뒤로가기 | P1 Android 실제 기기·핀치·가로·폰트, 화면낭독 및 터치 검수 |

## 적용 순서
P0 이번 적용: 명시적 공개 목록 공유/수신과 선택 방문 순서, 실제 도로와 직선 구분, 기존 자료 보호. 공통 API 및 고정 source commit 적용.
P1 다음: 승인된 실제 도로 provider, 저장 순서/마커 배지/검색 복귀, 상세 도구와 사진 슬롯, 화면 및 WebView 회귀, 계정 다기기 데이터 충돌 검수.
P2 후속: 음성·최근 검색, 비교 고급 기능/엑셀, 경로 보고서·시뮬레이션, PWA 설치·갱신 안내, 서버 링크 정책. 
서비스 특화 기능은 돌봄한눈의 코드/데이터/브랜치/운영을 변경하지 않는다. 확인되지 않은 기능이나 동일한 실화면을 보증하지 않는다.
