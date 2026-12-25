# 서비스별 적용 템플릿

단일 범용 어댑터 `service.mjs`를 서비스 feature 브랜치에 복사하고 import를 고정 vendor path로 변경한다. 여섯 preset은 **예시 설정**이며 최신 각 서비스 repo의 실제 schema/업무 규칙을 조사·매핑해야 한다. 앱 전체 템플릿을 복제하지 않는다.

| 서비스 preset | 호스트 유지 기능 | 적용 시 유의점 |
|---|---|---|
| dolbomhannun | 기관 평가·정원·상담·가족 공유·계정·담은 기관 | 사진·점수 pin·기관별 상세·권한/인증 보존 |
| huyanghannun | 지역/숙박/시설·비교함·즐겨찾기·예약 | 217건 시범·실지도 검증 완료(822fcf2, PR #2 7e08520); 다른 버전/서비스 적용 시 lock 및 자체 CI 재검증 |
| juyuhannun | 유종·가격·주행 방향·가격 순위 | 주행 모드/경로 예측은 공통 탐색과 분리, 주행 중 자동 영역 정책 별도 |
| evchargingstation | 커넥터·충전기 상태·실시간 가용성 | 시설 ID/충전기 ID 분리, 조회 주기·상태 색상 유지 |
| hydrogenstation | 공급/영업 상태·압력/예약 | 데이터 출처/갱신 시각·예약 링크 유지 |
| auctionhannun | 사건/물건 번호·온비드/법원·상세·진행 상태 | 공급자+물건 복합 문자열 ID, 상세 lazy load 및 기록 유지 |

코드 예시(호스트가 실제 데이터·키·필터 연결):

```js
import {mountServiceMap} from './service.mjs'
import {loadNaverSdk,createNaverAdapter} from './vendor/hannun-map-web/src/index.mjs'
const maps=await loadNaverSdk({key:PUBLIC_CLIENT_ID,geocoder:false})
const app=mountServiceMap(document.querySelector('#map-shell'),{
  service:'huyanghannun',
  savedEnabled:true, // enable only if host actually owns a saved workspace
  storage:sessionStorage,
  createMap:host=>createNaverAdapter({maps,host,center:{lat:36.5,lng:127.8},zoom:7}),
  queryRows:async({query,view,workspace,filters,signal})=>queryExistingDataset({query,view,workspace,filters,signal}),
  // existing row ID MUST already be a string; do not String() a number that lost zeros
  adapt:row=>({id:row.forestId,name:row.name,address:row.address,
    point:Number.isFinite(row.latitude)&&Number.isFinite(row.longitude)?{lat:row.latitude,lng:row.longitude}:null,raw:row}),
  getFilters:()=>readServiceFilters(),
  restoreFilters:(filters,workspace)=>restoreServiceFilters(filters,workspace),
  refreshRows:()=>refreshExistingSnapshot(),
  controls:{filter:()=>openServiceFilters(),locate:()=>requestServiceLocation()},
  onBack:()=>closeServiceComparisonIfOpen(),
  card:(item,doc)=>renderExistingCard(item.raw,doc),
  detail:(item,doc)=>renderExistingDetail(item.raw,doc)
})
await app.start()
window.hannunMapHost=Object.freeze({handleBack:app.handleBack})
// On host teardown: delete window.hannunMapHost; app.destroy()
```

`queryExistingDataset` etc. are **host-supplied placeholders**, not library methods. The app must provide these with existing API or immutable snapshot, error/cancel handling, service-specific controls and DOM-safe card/detail. Default cluster is grid; preserve provider cluster strategy if different. Preset policy manual avoids automatic requests until explicitly reviewed. Template `start()` awaits adapter readiness; app must catch auth/tile failure and mount its existing fallback without losing list access. Do not auto-request location at startup. `storage` obtain with try/catch on browsers where access can throw. `shareFilterKeys` only public optional values; center is intentionally part of map share, might coincide with location, configure UX consent or disable share control. For services without saved workspace keep savedEnabled=false and omit controls.saved; never invent accounts. Template does not own service permissions, booking, ad SDK or operational data.

Validate in isolated Draft PR via release gates, then exact commit pin, no production deploy until explicit approval. Rollback per [release guide](../docs/RELEASE-0.4.2.md).

기존 자체 메뉴가 있는 지도는 v0.4.32의 mapIcon과 condition-indicator.mjs를 함께 고정한다. bindConditionIndicator(button, mapIcon)의 update에 active, map, search, expanded를 전달한다. 서비스는 기본 필터와 접힘 상태를 판정하고 기존 버튼의 위치와 터치 영역을 보존한다. 배지 스타일은 src/ui.css의 hn-condition-indicator 규칙을 버튼 범위로 한정한다. 전체 mountMapUI 사용 시 추가로 연결하지 않는다.
