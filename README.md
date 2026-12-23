# hannun-map-web

한눈 지도 서비스에서 함께 사용하는 ES 모듈 모음입니다. 0.1.0 개발 범위는 화면 좌표 계산, 라벨 배치, 제스처, 시트 상태, 목록 선택, 거리 및 경계 판정입니다. 브라우저 전역, 지도 SDK, 외부 패키지 없이 동작합니다.

## 실행

Node 22 이상에서 저장소 루트에서 실행합니다.

- `npm test`로 독립 테스트와 고정 원본 비교를 실행합니다.
- `npm run demo`로 로컬 서버를 열고 [샘플](http://127.0.0.1:8080/examples/)에서 핀을 이동하거나 패널과 겹치는 라벨의 방향을 확인합니다. Python 3이 필요합니다.
- `node scripts/verify-origin.mjs ../dolbomhannun`으로 기준 커밋이 있는 로컬 Git 저장소에서 비교용 원본을 직접 대조합니다.

```js
import { contains, createSheetState } from './src/index.mjs'

const viewport = { west: 126, east: 128, south: 36, north: 38 }
console.log(contains(viewport, { lat: 37, lng: 127 })) // true
const sheet = createSheetState()
console.log(sheet.drag(-45)) // list
```

[API 및 원본](docs/API.md) · [개발 지침](AGENTS.md) · [구현 계획](docs/PLAN.md)

샘플은 가상 좌표를 사용합니다. 네이버 지도 연결과 위치 권한 요청은 후속 단계입니다. 패키지 발행과 자동 배포는 설정하지 않습니다.
