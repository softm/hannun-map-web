import test from 'node:test'
import assert from 'node:assert/strict'
import {toggleCollectionId as toggle} from '../src/index.mjs'
test('legacy overlap and independent heart / comparison changes',()=>{
  const favorites=new Set(['001','retained']), compared=new Set(['001','other'])
  assert.ok(toggle(favorites,'001'))
  assert.deepEqual([...compared],['001','other'])
  assert.ok(toggle(favorites,'001'))
  assert.ok(toggle(compared,'001',2))
  assert.deepEqual([...favorites],['retained','001'])
  assert.ok(toggle(compared,'new',2))
  assert.equal(toggle(compared,'extra',2),false)
  assert.ok(toggle(favorites,'extra'))
  assert.deepEqual([...compared],['other','new'])
  assert.deepEqual([...favorites],['retained','001','extra'])
})
test('zero slots allow removals but never insertions',()=>{
  const ids=new Set(['01'])
  assert.ok(toggle(ids,'01',0))
  assert.equal(toggle(ids,'01',0),false)
  assert.throws(()=>toggle(ids,1),TypeError)
  assert.throws(()=>toggle(ids,'01',-1),RangeError)
  assert.equal(ids.size,0)
})
