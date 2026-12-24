import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {resolveListView,mountMapUI} from '../src/index.mjs'

test('UI import needs no document',()=>assert.equal(typeof mountMapUI,'function'))
test('shared view takes precedence only on valid list URLs',()=>{
  const raw=readFileSync(new URL('./phase4.txt',import.meta.url),'utf8')
  const legacy=runInNewContext(raw+'\n;({sharedView,resolveView})',{URL})
  for(const mode of ['map','list'])for(const view of ['cards','rows','compact','bad'])for(const saved of ['cards','rows','compact','bad',null]){
    const url='https://example.org/?mode='+mode+'&listView='+view
    assert.equal(resolveListView(url,saved),legacy.sharedView(url)||legacy.resolveView(saved))
  }
  assert.equal(resolveListView('invalid','rows'),'rows')
})

test('0.4.2 public API remains available and font assets are identifiable',async()=>{
  const previous=JSON.parse(readFileSync(new URL('../release/0.4.2.json',import.meta.url)))
  const current=await import('../src/index.mjs')
  for(const name of previous.publicExports)assert.equal(typeof current[name],'function',name)
  assert.equal(readFileSync(new URL('../src/pretendard-variable.woff2',import.meta.url)).subarray(0,4).toString(),'wOF2')
  assert.match(readFileSync(new URL('../src/pretendard-license.txt',import.meta.url),'utf8'),/SIL OPEN FONT LICENSE/i)
})
