import test from 'node:test'
import assert from 'node:assert/strict'
import {createMarkerMetric} from '../src/index.mjs'
test('marker metric preserves zero and uses plain text',()=>{
 const doc={createElement:()=>({})}
 assert.equal(createMarkerMetric(doc),null)
 const node=createMarkerMetric(doc,{value:'<a>',count:0})
 assert.equal(node.textContent,'<a> · 0')
 assert.equal(node.innerHTML,undefined)
})
