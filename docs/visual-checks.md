# 운영 화면 비교

공통 저장소 Actions의 Care production visual regression을 배포 완료 뒤 실행한다.
공통 src 변경 PR과 main 반영 시에도 현재 운영본을 읽는다. PR 후보 검사는 기존 Map core checks 및 각 서비스의 브라우저 검사가 담당한다.

- 1440×844, 390×844의 독립 Chrome 세션으로 돌봄 요양원과 네 서비스의 지도와 목록을 캡처한다.
- 네 서비스에서 첫 카드를 담고 비교함을 접었다가 복원한다. 상세와 지도 복귀를 검증한다.
- 지도 타일과 시시각각 바뀌는 건수는 전체 화면 검토용으로 남긴다. 고정된 모드 전환, 보기, 하단 탐색, 비교 액션, 상세 닫기 38개 영역은 크기와 40×12 명도 표본을 자동 비교한다. 너비 6px, 높이 4px 또는 평균 밝기 차이 12 초과 시 실패한다.
- 결과물 care-production-visual을 풀어 index.html로 나란히 확인한다. 실패 시 error 또는 diff PNG와 observed.json을 확인한다.
- Chrome, Noto CJK, Python Playwright와 Pillow가 필요하다. 로컬에서 python tests/live_visual.py 실행. 의도한 변경을 검토한 뒤에만 --record로 기준 파일을 재생성한다. CI에서는 자동 갱신하지 않는다.
- 지도 인증, 실제 GPS, 계정 동기화 및 외부 예약의 완료 여부는 판정하지 않는다.
- 돌봄 기준 화면에는 Chrome 위치 에뮬레이션으로 서울시청 좌표를 지정한다. 나머지 서비스는 새 세션 기본 위치를 사용한다.
