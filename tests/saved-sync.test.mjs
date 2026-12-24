import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeSavedData,planSavedSync} from '../src/index.mjs'
const data=(favorites,comparison)=>({schema:1,favorites,comparison})
test('saved data preserves IDs/order and removes duplicates without mutating source',()=>{
 const local=data(['001','001','002'],['003']);const remote=data(['002','004'],['005'])
 const plan=planSavedSync(local,remote)
 assert.deepEqual(plan.merged,data(['001','002','004'],['003','005']))
 assert.deepEqual(local,data(['001','001','002'],['003']))
})
test('comparison overflow never truncates or replaces',()=>{
 const plan=planSavedSync(data([],['1','2','3','4']),data([],['5']))
 assert.equal(plan.merged,null);assert.equal(plan.mergedCompareCount,5)
 assert.deepEqual(plan.local.comparison,['1','2','3','4'])
})
test('malformed and oversized vault is refused, empty vault supported',()=>{
 for(const d of [null,{schema:2,favorites:[],comparison:[]},data([1],[]),data([],['1','2','3','4','5'])])assert.throws(()=>normalizeSavedData(d))
 assert.deepEqual(planSavedSync(data(['01'],[]),null).merged,data(['01'],[]))
})
