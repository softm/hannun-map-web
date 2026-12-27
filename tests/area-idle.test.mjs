import test from 'node:test'
import assert from 'node:assert/strict'
import {createLocationViewport} from '../src/index.mjs'
test('latest bounds after idle and cancellation',()=>{
 const timers=new Set(),seen=[]
 const clock={setTimeout(fn,ms){assert.equal(ms,400);timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)}}
 const area=createLocationViewport({clock,delay:400,enabled:()=>true,apply:b=>seen.push(b.west)})
 const box={west:126,south:35,east:129,north:37}
 area.moved(box);area.moved({...box,west:127})
 assert.equal(timers.size,1)
 for(const fn of timers)fn()
 assert.deepEqual(seen,[127])
 area.moved(box);area.cancel();assert.equal(timers.size,0)
})
