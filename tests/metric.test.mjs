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
import {placeMarkerMetrics} from '../src/index.mjs'
test('pins compete for bounded labels, selection wins and narrow layouts lose photos first',()=>{
 const points=[{key:'a',x:80,y:40,image:true},{key:'b',x:80,y:40,selected:true,image:true}]
 const plan=placeMarkerMetrics(points,{width:160,height:120})
 assert.equal(plan.size,1)
 assert.equal(plan.get('b').photo,false)
 assert.equal(placeMarkerMetrics([{key:'c',x:110,y:100,image:true}],{width:220,height:220}).get('c').photo,true)
})
