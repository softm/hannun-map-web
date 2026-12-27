import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cityHall,createRegionFallback} from '../src/region-fallback.mjs'
test('first visit, interrupted requests and manual region history',()=>{
 let moved=[]
 const cache=new Map(),env={localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}}
 const make=site=>createRegionFallback({site,env,move:p=>moved.push(p)})
 const m=make('care')
 assert.deepEqual(m.restore(),cityHall)
 assert.equal(cache.size,0)
 const id=m.begin()
 m.cancel()
 assert.equal(m.restore(id),null)
 assert.equal(m.remember({lat:0,lng:0}),false)
 m.remember({lat:37.44123,lng:126.85101,name:'광명시',zoom:15})
 assert.deepEqual(make('care').restore(),{lat:37.441,lng:126.851,label:'최근 탐색 지역 · 광명시',zoom:15})
 assert.deepEqual(make('other').restore(),cityHall)
 const key=[...cache.keys()][0]
 for(const raw of ['{',JSON.stringify({lat:37,lng:127,at:0}),JSON.stringify({lat:37,lng:127,at:Date.now()+50000})]){
  cache.set(key,raw);assert.deepEqual(make('care').restore(),cityHall)
 }
 m.destroy();assert.equal(m.restore(),null)
})
test('blocked storage and invalidated response',()=>{
 const m=createRegionFallback({site:'test',env:{get localStorage(){throw Error()}},move:()=>{}})
 assert.equal(m.restore().label,'기본 지역 · 서울시청')
 const a=m.begin();m.begin();assert.equal(m.restore(a),null)
 m.remember({lat:36,lng:128,zoom:50});assert.equal(m.recent().zoom,19)
})
