# 상세 팝업 회귀 검사

서비스의 PR 빌드 직후에 `uses: softm/hannun-map-web/tests/detail-popup@<커밋 SHA>`를 한 번 실행한다.
기본 빌드 경로는 dist, 모듈 경로 접미사는 /js/app.js다. 각 서비스에서 root, entry, query를 지정할 수 있다.
entry가 빈 문자열인 경우 전역 함수가 있는 페이지가 로드된 후 실행한다.
로컬에서는 호출 저장소 루트에서 같은 환경변수 SITE, ENTRY, QUERY를 설정하고 Playwright Python과 Chrome으로 check.py를 실행한다.

서비스의 tests/detail-popup.js는 브라우저의 로컬 응답에만 추가된다. window.detailFixture에
ready(선택), open, refresh, root, scroller(), badge, target, expected(선택자와 문구 쌍),
prepare(선택), verify(선택)를 정의한다. refresh는 같은 레코드에 대한 실제 렌더러를 다시 호출한다.
문서 전체 재탐색과 다른 항목 선택은 이 검사에 포함하지 않는다.
반복되는 충전기 단위 정보와 공통 안내를 구분하며 폐기된 문구는 retired로 추가할 수 있다.
새 검출 조건에는 selftest.py에서 실패하는 예시를 함께 추가한다.
