# Android WebView 0.4.2 호스트 적용 계약

현재 라이브러리는 웹 ESM이다. Android Activity, 계정/광고 SDK, APK 배포를 포함하지 않는다. UI 호스트는 기존 서비스 앱에 연결한다.

## 뒤로가기

신뢰할 수 있는 HTTPS 서비스 origin(정확한 scheme/host/port 및 허용 path)에서만 페이지의 명시적 `window.hannunMapHost.handleBack()`을 호출한다. 페이지에는 `Object.freeze({handleBack:()=>ui.handleBack()})`만 노출하고 destroy 때 해당 객체를 제거한다. 웹이 제공하는 문자열/URL을 Android 명령으로 실행하지 않는다. 외부/예약/로그인 origin에는 bridge를 노출·호출하지 않는다.

Android OnBackPressedDispatcher/기존 back handler에서 현재 origin과 page generation을 확인한다. `evaluateJavascript`의 결과는 JSON boolean 문자열 `"true"`만 처리됨으로 해석한다. pending 동안 중복 back을 소비하고 callback이 현재 문서/Activity generation과 일치하는지 확인한다.

```kotlin
// 개념 템플릿: isTrustedCurrentPage, navigationGeneration, fallbackBack은 앱에서 구현.
// UI thread에서만 호출, dispose/navigation 시 backPending 초기화 및 generation 증가.
if (!backPending) {
    if (!isTrustedCurrentPage()) {
        fallbackBack()
    } else {
        val generation = navigationGeneration
        backPending = true
        webView.evaluateJavascript(
            "Boolean(window.hannunMapHost?.handleBack?.())"
        ) { value ->
            if (generation == navigationGeneration) {
                backPending = false
                if (value != "true") fallbackBack()
            }
        }
    }
}
```

fallbackBack은 WebView.canGoBack 확인 또는 기존 앱 종료 확인 정책으로 위임. JS 호출 true일 때 goBack을 또 호출하지 않는다. IME back은 Android가 먼저 처리하는 경우 해당 이벤트를 다시 JS에 전달하지 않는다. timeout/lifecycle/Activity 죽음 처리 및 예외는 호스트 책임. 위 코드는 설계 예시이며 Android 컴파일이나 실기기 검증을 완료한 코드가 아니다.

## 화면·위치·로그인

- viewport meta: width=device-width, initial-scale=1, viewport-fit=cover. 사용자 페이지 확대를 차단하지 않는다. native edge-to-edge와 WebView safe-area 중 한 곳만 처리한다. 이미 native padding이면 CSS 추가 inset은 0. 아직 처리하지 않은 inset은 CSS px로 변환해 외곽 host에 `--hn-inset-top/right/bottom/left`를 제공; 외곽 소비 시 `--hn-safe-bottom:0px`. UI map container에는 명시 높이, vh/dvh fallback.
- IME adjustResize/VisualViewport 연동. 확대 상태의 visualViewport 변화를 키보드로 오인하지 않는다. 지도 SDK 핀치와 목록 수직/가로 제스처를 분리하고 IME 내·외부 포커스 복귀 시험.
- 네이버 공개 Client ID는 서비스 등록 웹 URL에서만 사용. Android 권한과 WebChromeClient geolocation callback을 서비스 동의 정책과 origin allowlist로 연결. 실제 요청은 사용자 동작에서, 거부/취소/timeout 시 기존 결과 유지. 서버 키는 웹/앱 bundle에 두지 않는다.
- 계정 시작 직전 `ui.saveReturn()`은 같은 origin sessionStorage의 탐색 snapshot을 보관하고 10분 일회용 토큰을 반환한다. 호스트가 인증 성공을 검증한 뒤 `ui.restoreReturn(token)`, `onRestoreWorkspace`로 서비스 필터/저장 workspace 복원. 토큰을 URL, 외부 OAuth, 로그에 넣지 않는다. 인증 자체나 사용자 권한을 snapshot으로 대체하지 않는다. 프로세스 종료/다른 탭/스토리지 삭제 시 fallback은 정상 초기 조회. 인증 실패/취소 시 기존 화면 유지. 로그아웃은 서비스 데이터/권한·캐시 전환 정책에 따르고 지도 복귀만 수행한다.
- 네이티브 AdMob 적용 앱은 기존 AdMobNative/1 UA 및 웹 AdFit 차단 규칙 유지; 라이브러리는 광고/인앱 업데이트를 소유하지 않는다. 서비스별 광고 비활성화 우선.

## 실기기 체크리스트 (아직 미검증)

| 항목 | 검수 조건 |
|---|---|
| 기기 | Android 최소 지원 버전·최신 버전, Samsung/Pixel 등 실제 System WebView 버전 기록 |
| 입력 | 지도 drag/pinch/double tap, 목록 수직/카드 가로, 상세 swipe/사진/버튼, 다중 터치·cancel |
| back | IME→서비스 modal→메뉴→상세→시트→지도→앱 기본 종료; 빠른 연속 back, 외부 링크에서 복귀 |
| 회전 | 세로↔가로 3회, 상세/선택/줌/스크롤, 지도 타일 및 resize |
| 안전 영역 | 컷아웃·gesture bar·3버튼 navigation·edge-to-edge·시스템 글꼴 확대 |
| 위치 | 허용/거부/영구 거부/timeout/설정 변경, 느린 위치 응답 중 검색 |
| 계정 | 서비스 실제 로그인·로그아웃·취소·권한전환·재개·프로세스 종료, 토큰 TTL 및 one-shot |
| 생명주기 | background/foreground, offline/reconnect, PWA cache, Activity recreation, 메모리 |
| 광고/예약 | 기존 광고 SDK/인앱 업데이트/예약앱/전화/길찾기 외부 intent 변화 없음 |

공통 browser tests/webview.py는 Android형 UA, CDP 터치 및 주입 geometry, same-tab 문서 이동을 테스트한다. 실제 기기, IME, native back dispatcher, 생체/SNS 인증, WebView 버전별 API 호환성의 증거는 아니다.

## 0.4.5 보고서 파일 다운로드 및 카카오톡 공유
웹은 `HannunReportNative.postMessage(JSON.stringify({type:"saveAndSharePdf",name,base64}))`를 우선 사용하며, 이전 호스트의 `window.HannunReportHost.saveAndSharePdf(filename,pdfBase64)`도 지원한다. 공통 Android 모듈의 선택형 HannunReportShare를 Activity 생성 시 등록하고 신뢰 origin WebView에 attach한다. 앱은 trusted origin allowlist를 적용한 WebView 메시지 브리지로 이 이름을 구현해야 한다. 임의 외부 URL의 JS 호출을 허용하지 않는다. filename은 basename만 허용, 확장자는 .pdf, base64 디코딩 및 PDF 헤더/최대 파일 크기 검증 후 앱 전용 임시 저장소 또는 사용자 다운로드 폴더에 저장한다. 파일 URI를 노출하지 않고 FileProvider/MediaStore content URI, FLAG_GRANT_READ_URI_PERMISSION, ACTION_SEND application/pdf 사용. 카카오톡(com.kakao.talk)이 설치되어 있으면 사용자 요청으로 해당 앱 공유 화면을 열고, 없으면 Android 공유 선택창으로 대체한다. 수신자 선택 및 전송은 사용자가 수행한다. 저장 실패는 false를 반환하거나 오류를 사용자에게 표시한다. 호스트 미지원 시 브라우저 파일 다운로드 및 Web Share files 지원 여부에 따른 공유를 사용한다. WebView 네이티브 브리지 구현, 설치 APK 및 실제 카카오톡은 별도 검증 대상이다.
