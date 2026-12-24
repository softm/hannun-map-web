import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirectionsProvider,planVisitRoute,resolveVisitRoute,visitRouteSummary,moveSavedItem,savedMarkerBadge} from '../src/index.mjs'
const items=[{id:'01',name:'A',point:{lat:37,lng:127}},{id:'02',name:'B',point:{lat:37.1,lng:127.1}}]
test('shared directions sends explicit points, normalizes road units',async()=>{
 const plan=planVisitRoute(items)
 const provider=createDirectionsProvider({endpoint:'https://example.test/directions',fetcher:async(url,init)=>{
  assert.equal(init.credentials,'omit');assert.deepEqual(JSON.parse(init.body).start,items[0].point)
  return {ok:true,json:async()=>({path:[[127,37],[127.1,37.1]],summary:{distance:15000,duration:1200000}})}
 }})
 const route=await resolveVisitRoute(plan,{provider})
 assert.equal(route.kind,'road');assert.equal(route.distanceMeters,15000);assert.equal(route.durationSeconds,1200);assert.match(visitRouteSummary(route),/도로 거리 15.0km/)
})
test('invalid road result never claims road distance',async()=>{
 const plan=planVisitRoute(items)
 const provider=createDirectionsProvider({endpoint:'https://example.test/directions',fetcher:async()=>({ok:true,json:async()=>({path:[[127,37],[127.1,37.1]],summary:{distance:100}})})})
 const route=await resolveVisitRoute(plan,{provider})
 assert.equal(route.kind,'straight');assert.equal(route.roadUnavailable,true);assert.match(visitRouteSummary(route),/도로 거리 아님/)
})
test('saved identity and badge are deterministic',()=>{
 const ids=['001','missing','003'];assert.deepEqual(moveSavedItem(ids,'003','001'),['003','001','missing']);assert.deepEqual(ids,['001','missing','003']);assert.deepEqual(moveSavedItem(ids,'bad','001'),ids);assert.equal(savedMarkerBadge({saved:2,compared:1}).text,'★');assert.equal(savedMarkerBadge({compared:1}).text,'+')
})
