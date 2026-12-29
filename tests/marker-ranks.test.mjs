import test from 'node:test'
import assert from 'node:assert/strict'
import {visibleMarkerRanks} from '../src/index.mjs'
test('pan, zoom, refilter, reorder and empty results replace ranks without moving pins',()=>{
 const rows=Array.from({length:10},(_,n)=>Object.freeze({id:'0'+n,x:Math.floor(n/2)}))
 const ranks=(lo,hi,list=rows)=>visibleMarkerRanks(list,r=>r.id,r=>r.x>=lo&&r.x<=hi)
 const initial=ranks(0,4)
 assert.deepEqual([...initial.keys()],['00','01','02','03','04'])
 assert.deepEqual([...ranks(2,4).keys()],['04','05','06','07','08'])
 assert.deepEqual([...ranks(3,3)], [['06',1],['07',2]])
 assert.deepEqual([...ranks(0,4,[rows[4],rows[4],rows[2]])],[['04',1],['02',2]])
 assert.equal(ranks(5,7).size,0)
 assert.equal(initial.get('04'),5)
})
test('discard invalid keys without consuming rank slots',()=>{
 assert.deepEqual([...visibleMarkerRanks([null,{}, {id:''},{id:'001'}, {id:'1'}],r=>r.id)],[['001',1],['1',2]])
})
