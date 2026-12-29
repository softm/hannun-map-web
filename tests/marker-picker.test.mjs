import test from 'node:test'
import assert from 'node:assert/strict'
import {overlappingMarkerKeys} from '../src/index.mjs'

test('overlap is transitive, respects boundaries and preserves leading zeros and input',()=>{
  const pins=[0,0,35,70,114,0].map((x,i)=>Object.freeze({
    key:'0'+i,left:x,right:x+44,top:i===5?44:0,bottom:i===5?88:44
  }))
  assert.deepEqual(overlappingMarkerKeys(pins,'03'),['03','02','00','01'])
  assert.deepEqual(overlappingMarkerKeys(pins,'04'),['04'])
  assert.deepEqual(overlappingMarkerKeys(pins,'00').sort(),['00','01','02','03'])
  assert.deepEqual(overlappingMarkerKeys(pins,'0'),[])
})
