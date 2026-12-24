import test from 'node:test'
import assert from 'node:assert/strict'
import {createCollectionShareUrl,readCollectionShareUrl,clearCollectionShareUrl,shareCollectionLink,planVisitRoute,resolveVisitRoute,visitLegNavigation} from '../src/index.mjs'
const ids=['national:001','national:002']
test('share includes only ordered public IDs; site guard and missing IDs',()=>{
 const url=createCollectionShareUrl('https://example.org/?token=secret#private',{site:'forest',kind:'comparison',ids:[...ids,ids[0]],uid:'secret',origin:{lat:37,lng:127}})
 assert.deepEqual(readCollectionShareUrl(url,{site:'forest',validIds:new Set([ids[1]])}).ids,[ids[1]])
 assert.equal(readCollectionShareUrl(url,{site:'forest',validIds:new Set([ids[1]])}).missing,1)
 assert.ok(readCollectionShareUrl(url,{site:'wrong'}).error)
 assert.ok(!url.includes('secret'));assert.equal(clearCollectionShareUrl(url),'https://example.org/')
 assert.throws(()=>createCollectionShareUrl(url,{site:'forest',kind:'comparison',ids:['<invalid>']}))
})
test('cancel does not copy; fallback copies',async()=>{
 let copied=0;const env={navigator:{share:async()=>{throw Object.assign(Error(),{name:'AbortError'})},clipboard:{writeText:async()=>copied++}}}
 assert.equal(await shareCollectionLink({url:'https://example.org/',title:'test'},env),'cancelled');assert.equal(copied,0)
 delete env.navigator.share;assert.equal(await shareCollectionLink({url:'https://example.org/',title:'test'},env),'copied');assert.equal(copied,1)
})
const items=[['a',37,127],['b',37.3,127],['c',37.1,127]].map(([id,lat,lng])=>({id,name:id,point:{lat,lng}}))
test('manual order and fixed initial stop, optimized distance, no false time',()=>{
 const manual=planVisitRoute(items,{optimize:false}),auto=planVisitRoute(items)
 assert.deepEqual(manual.stops.map(x=>x.id),['a','b','c'])
 assert.deepEqual(auto.stops.map(x=>x.id),['a','c','b']);assert.ok(auto.distanceKm<manual.distanceKm)
 assert.equal(auto.kind,'straight');assert.equal(auto.legs[0].hasLeg,false);assert.equal(auto.durationSeconds,undefined)
 assert.match(visitLegNavigation(auto.legs[1].from,auto.stops[1]),/^https:\/\/map.naver.com\/p\/directions\//)
 assert.throws(()=>planVisitRoute([...items,items[0]]))
})
test('optional road provider validates response and falls back without fabricated distance',async()=>{
 const a=planVisitRoute(items)
 assert.equal((await resolveVisitRoute(a,{provider:async()=>({path:a.path,distanceMeters:999,durationSeconds:120})})).kind,'road')
 assert.equal((await resolveVisitRoute(a,{provider:async()=>({path:[],distanceMeters:0,durationSeconds:0})})).roadUnavailable,true)
})
test('open path agrees with brute force, fixed origin and 16 stop boundary',()=>{
 const stops=Array.from({length:16},(_,i)=>({id:String(i),point:{lat:35+i%4,lng:126+(i*7)%11/4}}))
 const permutations=a=>a.length?a.flatMap((p,i)=>permutations(a.filter((_,j)=>j!==i)).map(rest=>[p,...rest])):[[]]
 for(const origin of [null,{lat:35.9,lng:127}]){
   const small=stops.slice(0,6)
   const choices=permutations(small).filter(a=>origin||a[0]===small[0])
   const best=Math.min(...choices.map(a=>planVisitRoute(a,{origin,optimize:false}).distanceKm))
   assert.ok(Math.abs(best-planVisitRoute(small,{origin}).distanceKm)<1e-8)
   const result=planVisitRoute(stops,{origin})
   assert.equal(new Set(result.stops.map(p=>p.id)).size,16)
   assert.ok(result.distanceKm<=result.baselineKm+1e-8)
 }
})
test('road candidates retain fastest complete route, deduplicate and tolerate failure',async()=>{
 const rows=[0,1,2,3].map(i=>({id:String(i),point:{lat:36+i/10,lng:127}}))
 const a=planVisitRoute(rows),b=planVisitRoute([rows[0],rows[2],rows[1],rows[3]],{optimize:false})
 let calls=0
 const provider=async({start,goal})=>({path:[start,goal],distanceMeters:12500,durationSeconds:300-60*++calls})
 const best=await resolveVisitRoute(a,{provider,candidates:[a,b]})
 assert.equal(calls,2);assert.equal(best.roadCount,2);assert.equal(best.stops[1].id,'2')
 assert.equal(best.durationSeconds,180)
 assert.equal((await resolveVisitRoute(a,{provider:async()=>{throw Error()},candidates:[b]})).kind,'straight')
})
