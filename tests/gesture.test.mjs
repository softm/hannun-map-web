import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pullDistance,readingStage,visibleRect} from '../src/index.mjs'
test('pull requires vertical, downward threshold and caps distance',()=>{
 assert.deepEqual(pullDistance(0,75),{distance:75,armed:false})
 assert.deepEqual(pullDistance(0,76),{distance:76,armed:true})
 assert.deepEqual(pullDistance(0,190),{distance:140,armed:true})
 assert.equal(pullDistance(65,80).armed,false)
 assert.equal(pullDistance(1,-80).distance,0)
})
test('reading stages and direction restore',()=>{
 assert.equal(readingStage(0,50),'search')
 assert.equal(readingStage(50,150,'search'),'reading')
 assert.equal(readingStage(150,120,'reading'),'expanded')
 assert.equal(readingStage(150,149,'reading'),'reading')
 assert.equal(readingStage(8,0,'reading'),'expanded')
})
test('detail leaves a safe marker region or no room when fully expanded',()=>{
 const map={left:400,top:180,right:1350,bottom:890}
 const rect=visibleRect(map,{left:625,top:200,right:1340,bottom:880},{top:24,bottom:32,left:24,right:24,gap:12})
 assert.ok(rect.right<=613&&rect.width>=48&&rect.height>=48)
 const full=visibleRect(map,map,{top:24,bottom:32,left:24,right:24,gap:12})
 assert.ok(full.width<48||full.height<48)
})
