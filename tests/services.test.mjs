import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'
import { setTimeout as delay } from 'node:timers/promises'
import * as api from '../src/index.mjs'

const source = readFileSync(new URL('./phase2.txt',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(source).digest('hex'),'b2ea36563586954b47f14971b1a50a31f98d2a6ce8c35b34e02937a1efb3e403')
function reference(fetch) {
  return runInNewContext(source+'\n;({requestPosition,links,load,normalizeAddressKey,simplifyAddress,buildReverseResult})',
    {URL,URLSearchParams,TextDecoder,Response,Blob,DecompressionStream,fetch,base:'https://example.org/'},{timeout:1000})
}
const original = reference()
const point = {lat:37,lng:127}
const region = {area1:{name:'경기도'},area2:{name:'수원시'},area3:{name:'영통구'},area4:{name:'매탄동'}}
const results = [{name:'addr',region,land:{number1:'12',number2:'3'}}]
const success = {coords:{latitude:37,longitude:127}}
function environment(sequence, calls, state='granted') {
  return {navigator:{permissions:{query:async()=>({state})},geolocation:{
    getCurrentPosition(ok,fail,opts) {
      calls.push(structuredClone(opts))
      const next=sequence.shift()
      if(next?.coords) ok(next)
      else fail(next)
    }
  }}}
}
test('location parity: accuracy, permission, retries and errors',async()=>{
  for(const quick of [true,false]) for(const state of ['denied','granted']) {
    for(const sequence of [[success],[{code:3},success],[{code:2},{code:3}],[{code:1}]]) {
      const a=[], b=[]
      const result = promise => promise.then(p=>structuredClone(p),e=>e.reason)
      assert.deepEqual(await result(api.createLocation(environment([...sequence],a,state)).request({quick})),
        await result(original.requestPosition(environment([...sequence],b,state),{quick})))
      assert.deepEqual(a,b)
    }
  }
})
test('position requests share one fix, isolate cancellation and reject stale results',async()=>{
  let calls=0, done
  const location=api.createLocation({navigator:{geolocation:{getCurrentPosition(ok){calls++;done=ok}}}})
  assert.equal(await location.permission(),'unknown')
  const abort=new AbortController()
  let current=true
  const a=location.request({signal:abort.signal}), b=location.request(), c=location.request({isCurrent:()=>current})
  await Promise.resolve()
  abort.abort()
  current=false
  done(success)
  await Promise.all([assert.rejects(a,{name:'AbortError'}),assert.rejects(c,{name:'AbortError'})])
  assert.deepEqual(await b,point)
  assert.equal(calls,1)
  for(const [env,reason] of [[{},'unsupported'],[{isSecureContext:false},'insecure'],
    [{document:{permissionsPolicy:{allowsFeature:()=>false}}},'policy']]) {
    await assert.rejects(api.createLocation(env).request(),{reason})
  }
})
test('SDK single insertion, readiness stages, key conflict, error and timeout recovery',async()=>{
  const scripts=[]
  const env={document:{scripts,createElement:()=>({remove(){scripts.splice(scripts.indexOf(this),1)}}),
    head:{appendChild:s=>scripts.push(s)}}}
  const load=options=>api.loadNaverSdk({env,key:'sample',poll:1,...options})
  const a=load({geocoder:false}), b=load()
  assert.equal(scripts.length,1)
  assert.match(scripts[0].src,/ncpKeyId=sample&submodules=geocoder/)
  env.naver={maps:{Map:class{}}}
  scripts[0].onload()
  assert.equal(await a,env.naver.maps)
  await assert.rejects(load({key:'different'}),/CONFLICT/)
  await assert.rejects(load({serviceTimeout:0}),/SERVICE_TIMEOUT/)
  env.naver.maps.Service={geocode(){},reverseGeocode(){}}
  assert.equal(await b,env.naver.maps)
  const other={document:env.document}
  other.document={...env.document,scripts:[]}
  const retry=()=>load({env:other})
  const failed=retry()
  scripts.at(-1).onerror()
  await assert.rejects(failed,/LOAD_FAILED/)
  await assert.rejects(load({env:other,loadTimeout:0}),/SDK_TIMEOUT/)
  const recovered=retry()
  other.naver=env.naver
  assert.equal(await recovered,env.naver.maps)
})
test('navigation parity and app fallback cancellation',async()=>{
  for(const ua of ['Android','iPad','iPhone','Desktop']) for(const p of [null,point,{lat:0,lng:0}]) {
    const item={name:'공원 & 1',address:'중앙로 2',point:p}
    assert.deepEqual(api.navigationLinks(item,{ua,appName:'https://dolbomhannun.kr'}),
      structuredClone(original.links({n:item.name,a:item.address},p,ua)))
  }
  const env=Object.assign(new EventTarget(),{document:new EventTarget(),location:{},setTimeout,clearTimeout})
  const link=api.navigationLinks({name:'A',point},{ua:'iPhone',appName:'https://example.org'})
  api.armNavigationFallback(link,env,1)
  env.dispatchEvent(new Event('pagehide'))
  await delay(10)
  assert.equal(env.location.href,undefined)
  api.armNavigationFallback(link,env,1)
  await delay(10)
  assert.equal(env.location.href,link.web)
})
test('Korean address and ward formatting parity',()=>{
  for(const name of ['normalizeAddressKey','simplifyAddress']) {
    for(const raw of ['  도로명길 １０-２ (본동) 2층','일동 산 12번지 3호','가로 23, 1층','']) {
      assert.equal(api[name](raw),original[name](raw))
    }
  }
  for(const list of [results,[],[{...results[0],name:'roadaddr'},...results]]) {
    assert.deepEqual(api.buildReverseResult(list),structuredClone(original.buildReverseResult(list)))
  }
})
test('queue respects FIFO and limit, releases slots on exceptions',async()=>{
  const enqueue=api.createQueue(2), order=[]
  let running=0,peak=0
  const settled=await Promise.allSettled([1,2,3,4].map(i=>enqueue(async()=>{
    order.push(i); peak=Math.max(peak,++running)
    await delay(2); running--
    if(i===1) throw Error('failed')
    return i
  })))
  assert.deepEqual(order,[1,2,3,4])
  assert.equal(peak,2)
  assert.equal(settled[3].value,4)
  assert.throws(()=>api.createQueue(0))
})
function maps(geocode,reverseGeocode) {
  return {LatLng:class {constructor(lat,lng){Object.assign(this,{lat,lng})}},
    Service:{Status:{OK:200},OrderType:{ROAD_ADDR:'roadaddr',ADDR:'addr'},geocode,reverseGeocode}}
}
const row={x:'127',y:'37',roadAddress:'중앙로 2'}
test('address search, simplified retry, deduplication, reverse lookup and expiration',async()=>{
  let now=0, reverse=0
  const calls=[]
  const geo=api.createGeocoder(maps(({query},cb)=>{
    calls.push(query)
    cb(200,{v2:{addresses:query.endsWith('층')?[]:[row,row,{...row,y:'91'}]}})
  },({orders},cb)=>{
    reverse++
    assert.equal(orders,'roadaddr,addr')
    cb(200,{v2:{results}})
  }),{now:()=>now,ttl:5})
  const [a,b]=await Promise.all([geo.geocodeAddress('중앙로 2 3층'),geo.geocodeAddress('중앙로 2 3층')])
  assert.deepEqual([a,b],[point,point])
  assert.deepEqual(await geo.searchAddresses('중앙로 2'),[{label:'중앙로 2',point}])
  assert.deepEqual(calls,['중앙로 2 3층','중앙로 2'])
  assert.equal((await geo.reverseGeocode(37,127)).city,'수원시 영통구')
  await geo.reverseGeocode(37.000001,127)
  assert.equal(reverse,1)
  now=6
  await geo.reverseGeocode(37,127)
  assert.equal(reverse,2)
  await assert.rejects(geo.reverseGeocode(91,127),RangeError)
})
test('timeout and service failures never poison geocoder cache',async()=>{
  let n=0
  const g=api.createGeocoder(maps((_,cb)=>{
    if(++n===1)return
    cb(n===2?500:200,{v2:{addresses:[row]}})
  },()=>{}),{timeout:5,concurrency:1})
  await assert.rejects(g.geocodeAddress('x'),/TIMEOUT/)
  await assert.rejects(g.geocodeAddress('x'),/STATUS/)
  assert.deepEqual(await g.geocodeAddress('x'),point)
})
test('plain JSON and gzip parity, preserves leading zeros and shares reads',async()=>{
  const raw='[{"id":"001","name":"샘플"}]'
  for(const body of [raw,gzipSync(raw)]) {
    let n=0
    const loader=api.createDataLoader({baseURL:'https://example.org/',fetcher:async()=>{n++;return new Response(body)}})
    const [a,b]=await Promise.all([loader.load('data'),loader.load('data')])
    assert.deepEqual(a,structuredClone(await reference(async()=>new Response(body)).load('data')))
    assert.equal(a,b)
    assert.equal(n,1)
    loader.clear()
    await loader.load('data')
    assert.equal(n,2)
  }
})
test('bad HTTP, invalid JSON, truncated gzip, abort and recovery',async()=>{
  const responses=[new Response('',{status:503}),new Response('{'),new Response(Uint8Array.of(31,139)),new Response('42')]
  const loader=api.createDataLoader({baseURL:'https://example.org/',fetcher:()=>responses.shift()})
  await assert.rejects(loader.load('x',{signal:AbortSignal.abort()}),{name:'AbortError'})
  for(let i=0;i<3;i++) await assert.rejects(loader.load('x'))
  assert.equal(await loader.load('x'),42)
})
