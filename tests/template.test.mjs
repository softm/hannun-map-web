import {test} from 'node:test'
import assert from 'node:assert/strict'
import {servicePreset,adaptRows} from '../templates/service.mjs'
test('six service presets are independent and never share runtime keys',()=>{
 for(const id of ['dolbomhannun','huyanghannun','juyuhannun','evchargingstation','hydrogenstation','auctionhannun']){
  const a=servicePreset(id),b=servicePreset(id)
  a.shareFilterKeys.push('private')
  assert.ok(!b.shareFilterKeys.includes('private'))
  assert.equal(b.viewport,'manual')
  assert.ok(!('clientId' in b))
 }
 assert.throws(()=>servicePreset('toString'))
})
test('service adapter preserves string IDs, allows no-coordinate list items and rejects duplicates',()=>{
 const raw=[{id:'001',point:{lat:37,lng:127}},{id:'002',point:null}]
 assert.deepEqual(adaptRows(raw,x=>({...x})),raw)
 assert.throws(()=>adaptRows([{id:1}],x=>x))
 assert.throws(()=>adaptRows([{id:'01'},{id:'01'}],x=>x))
 assert.throws(()=>adaptRows([{id:'1',point:{lat:91,lng:127}}],x=>x))
})
