import test from 'node:test'
import assert from 'node:assert/strict'
import {districtName,districtOptions,createPlaceSearch,photoCategory} from '../src/index.mjs'
test('districts retain city and child ward; no invented districts',()=>{
 assert.equal(districtName('대구광역시 달성군 유가읍'),'달성군')
 assert.equal(districtName('경기도 용인시 처인구 모현읍'),'용인시 처인구')
 assert.equal(districtName('대구 중구 중앙로'),'중구')
 assert.equal(districtName('가평군 설악면'),'가평군')
 assert.equal(districtName(''),'')
 const choices=districtOptions([{address:'경기도 양평군'},{address:'경기 양평군'},{address:null}])
 assert.equal(choices.find(o=>o.value==='양평군').count,2)
 assert.equal(choices[0].count,3)
})
test('search tolerates missing SDK, filters invalid points and deduplicates',async()=>{
 const local=()=>[{label:'가평군 설악면',point:{lat:37,lng:127}},{label:'가평군',point:{lat:999,lng:0}}]
 const lookup=createPlaceSearch({getMaps:()=>null,local})
 assert.deepEqual(await lookup('가평군'),{items:local().slice(0,1),offline:true})
 const sdk={Service:{Status:{OK:200},reverseGeocode(){},geocode(q,done){done(200,{v2:{addresses:[{roadAddress:'가평군 설악면',x:'127',y:'37'}]}})}}}
 const online=createPlaceSearch({getMaps:()=>sdk,local})
 assert.deepEqual(await online('가평군'),{items:local().slice(0,1),offline:false})
})
test('first matching category wins',()=>{
 assert.equal(photoCategory('실내 풍경',[['전경',v=>v.includes('풍경')],['내부',v=>v.includes('실내')]]),'전경')
 assert.equal(photoCategory('',[]),'기타')
})
