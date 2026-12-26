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

import {createCollectionMenu} from '../src/index.mjs'
test('heart and plus always open their own lists, even on repeated taps',()=>{
 const calls=[]
 const menu=createCollectionMenu(key=>calls.push(key))
 assert.deepEqual(menu.map(x=>[x.icon,x.label]),[['heart','즐겨찾기'],['plus','비교함']])
 for(const i of [0,0,1,0,1])menu[i].run()
 assert.deepEqual(calls,['favorites','favorites','comparison','favorites','comparison'])
 assert.throws(()=>createCollectionMenu(null),TypeError)
})

import {appendSavedCard} from '../src/index.mjs'
test('collection card preserves zero and uses plain text, with four metrics at most',()=>{
 const doc={createElement(){return {ownerDocument:doc,children:[],append(...children){this.children.push(...children)},get childElementCount(){return this.children.length}}}}
 const button=Object.assign(doc.createElement(),{classList:{add(){}},querySelector:()=>null})
 const result=appendSavedCard(button,{name:'<name>',metrics:[['대기',0],['요금',null],['a',2],['b',3],['c',4]],tags:['A','A',null]})
 assert.equal(result.children[0].textContent,'<name>')
 const cells=result.children[2].children
 assert.equal(cells.length,4)
 assert.equal(cells[0].children[1].textContent,'0')
 assert.equal(cells[1].children[1].textContent,'미확인')
 assert.equal(result.children[3].children.length,1)
 assert.throws(()=>appendSavedCard(null),TypeError)
})

import {createComparisonView} from '../src/index.mjs'
test('a comparison visit retains removed IDs only on screen, including the last ID',()=>{
 const view=createComparisonView(),live=new Set(['001','002'])
 assert.deepEqual(view.update(live),['001','002'])
 live.delete('001')
 assert.deepEqual(view.update(live),['001','002'])
 assert.deepEqual([...live],['002'])
 live.add('001')
 assert.deepEqual(view.update(live),['001','002'])
 live.clear()
 assert.deepEqual(view.update(live),['001','002'])
 view.update(live,false)
 assert.deepEqual(view.update(live),[])
})
test('retained records are scoped to a single dialog and refreshed by ID',()=>{
 const a=createComparisonView(row=>row.id),b=createComparisonView()
 a.update([{id:'01',name:'first'}])
 assert.equal(a.update([])[0].name,'first')
 assert.deepEqual(b.update([]),[])
 assert.equal(a.update([{id:'01',name:'new'}])[0].name,'new')
 a.reset()
 assert.deepEqual(a.update([]),[])
})
