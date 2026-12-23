import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import * as core from '../src/index.mjs'

const source = readFileSync(new URL('./original.txt', import.meta.url), 'utf8')
assert.equal(createHash('sha256').update(source).digest('hex'),
  '99b1dbcda4478ccab11ceb1feeee9e77b5c5cf0abe80153ef532a5065a87b777')
const names = 'visibleRect focusCenter fit isTap focusAction canCollapseToolbar swipeStep createSheetState distance shouldTightenRegionFit intersects contains pickSearchScrollRow'.split(' ')
const original = runInNewContext(source + '\n;({' + names.join(',') + '})', {}, {timeout:1000})
function compare(name, args, legacy = args) {
  const value = core[name](...args)
  assert.deepEqual(value, structuredClone(original[name](...legacy)), name)
  return value
}
const rect = (left, top, width, height) => ({left, top, width, height, right:left+width, bottom:top+height})
const bounds = {west:126, south:36, east:128, north:38}
const sdk = {getSW:()=>({lng:()=>126,lat:()=>36}),getNE:()=>({lng:()=>128,lat:()=>38})}
const point = {lat:37,lng:127}

test('ESM surface without browser globals', () => {
  for (const name of names) assert.equal(typeof core[name], "function")
  for (const key of ['CareMarkerPlacement','CarePopupGeometry','CareMapExperience']) assert.equal(globalThis[key], undefined)
})
test('popup and center across desktop, mobile and invalid rectangles', () => {
  for (const map of [rect(0,0,1440,900),rect(10,10,390,844),rect(0,0,20,20),null]) {
    for (const panel of [null,rect(0,0,300,900),rect(0,500,390,344),map]) {
      compare('visibleRect',[map,panel])
      compare('focusCenter',[point,bounds,map,panel])
    }
  }
  assert.equal(core.visibleRect(rect(0,0,1000,800),rect(0,0,300,800)).left,324)
})
test('label direction, collisions and fallback', () => {
  const map=rect(0,0,360,400), pin=rect(160,200,20,20), label=rect(120,160,100,30)
  for (const side of ['top','left','right','bottom','invalid']) {
    for (const obstacles of [[],[label],[map]]) compare('fit',[[label,rect(10,10,500,500)],pin,map,obstacles,side])
  }
  assert.equal(core.fit([label],pin,map,[label]).side,'bottom'/* 5px gap is below the 6px clearance */)
  assert.equal(core.fit([label],pin,map,[rect(120,159,100,30)]).side,'right')
  assert.equal(core.fit([label],pin,map,[map]),null)
})
test('tap and swipe boundaries', () => {
  const start={id:1,time:0,x:0,y:0}
  for (const time of [599,600]) for (const x of [9,10]) {
    const end={...start,time,x,inside:true}
    assert.equal(compare('isTap',[start,end]),time<600 && x<10)
    for(const flag of ['multi','moved']) assert.equal(compare('isTap',[{...start,[flag]:true},end]),false)
  }
  for(const dx of [-64,-63,63,64]) for(const dy of [40,41]) compare('swipeStep',[dx,dy,200])
  assert.equal(core.swipeStep(-64,40,200),'next')
})
test('toolbar gates and mobile focus', () => {
  for(const active of [true,false]) for(const mobile of [true,false]) compare('focusAction',[active,mobile])
  for(const key of ['collapsed','immersive','overlayOpen','filtersOpen','typeOpen','enabled']) {
    compare('canCollapseToolbar',[{enabled:true,mode:'map',[key]:true}])
  }
})
test('sheet drag threshold, previous state and instance isolation', () => {
  const a=core.createSheetState(), b=original.createSheetState(), untouched=core.createSheetState()
  for(const [op,arg] of [['drag',44],['drag',45],['drag',45],['toggle'],['back'],['set','unknown'],['drag',-45],['drag',-44],['set','focus'],['toggle']]) {
    assert.equal(a[op](arg),b[op](arg))
    assert.equal(a.state(),b.state())
  }
  assert.equal(untouched.state(),'split')
  assert.equal(untouched.drag(-45),'list')
})
test('distance in km, edge containment and region scale', () => {
  for(const p of [null,point,{lat:36,lng:128},{lat:39,lng:125},{lat:NaN,lng:1}]) {
    compare('distance',[point,p])
    if(p) compare('contains',[bounds,p],[sdk,p])
  }
  assert.equal(core.contains(bounds,{lat:36,lng:128}),true)
  assert.equal(core.distance(null,point),Infinity)
  for(const box of [null,[126,36,127,37],[128.004,37,129,38],[0,0,0,0],[0,0,2,2]]) {
    for(const name of ['intersects','shouldTightenRegionFit']) compare(name,[box,bounds],[box,sdk])
  }
})
test('scroll selection preserves original row identity across axes', () => {
  for(const horizontal of [false,true]) for(const scrollTop of [0,2,3,55,98,100]) for(const count of [0,1,4]) {
    const rows=Array.from({length:count},(_,i)=>rect(i*50-scrollTop,i*50-scrollTop,50,50))
    const nodes=rows.map(r=>({getBoundingClientRect:()=>r}))
    const args=[rect(0,0,100,100),{scrollTop,scrollHeight:200,clientHeight:100},horizontal]
    const expected=original.pickSearchScrollRow(nodes,...args)
    assert.equal(core.pickSearchScrollRow(rows,...args),expected ? rows[nodes.indexOf(expected)] : null)
  }
})
