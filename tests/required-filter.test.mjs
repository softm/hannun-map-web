import test from 'node:test'
import assert from 'node:assert/strict'
import {mountDiscoveryRail,mountHannunFilter,attachFilterShell} from '../src/index.mjs'
test('한눈 프로필은 검색 창을 필터 대체 수단으로 허용하지 않는다',()=>{
  const ui={root:{dataset:{profile:'hannun'},ownerDocument:{}}}
  assert.throws(()=>mountDiscoveryRail(ui,{}),/openFilters/)
  assert.throws(()=>mountHannunFilter(),/필터/)
  assert.throws(()=>attachFilterShell({}),/필터/)
})
