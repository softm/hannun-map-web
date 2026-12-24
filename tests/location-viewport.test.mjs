import test from 'node:test'
import assert from 'node:assert/strict'
import {createLocationViewport} from '../src/index.mjs'
test('location viewport follows user zoom and drag, cancels stale moves and ignores focus',()=>{
 const listeners={},seen=[]
 let active=false,zoom=9,task
 const bounds={west:126,east:127,south:36,north:37}
 const v=createLocationViewport({enabled:()=>active,apply:b=>seen.push(b),clock:{now:()=>0,setTimeout:f=>{task=f;return 1},clearTimeout:()=>{task=null}}})
 v.attach({on(k,f){listeners[k]=f;return ()=>delete listeners[k]},view:()=>({bounds,zoom})})
 listeners.drag();listeners.idle();assert.ok(!task)
 active=true;listeners.zoom();listeners.idle();assert.ok(!task)
 listeners.gesture();zoom++;listeners.idle();task()
 listeners.drag();assert.ok(!task);listeners.idle();bounds.east=128;task()
 assert.deepEqual(seen.map(s=>s.east),[127,128])
 listeners.gesture();listeners.zoom();active=false;task();assert.equal(seen.length,2)
 v.detach();assert.equal(Object.keys(listeners).length,0)
 active=true;v.moved(bounds);v.cancel();assert.ok(!task)
 v.moved(bounds);task();assert.equal(seen.length,3)
})
