import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('the opt-in detail stylesheet is pinned and leaves native popup behavior to consumers',()=>{
  const css=readFileSync(new URL('../src/detail-cards.css',import.meta.url),'utf8')
  const lock=JSON.parse(readFileSync(new URL('../release/0.4.58.json',import.meta.url)))
  assert.equal(createHash('sha256').update(css).digest('hex'),lock.files['src/detail-cards.css'].sha256)
  assert.match(css,/\[data-hn-badges\]\s*\{[^}]*flex-wrap: wrap/)
  assert.doesNotMatch(css,/overflow:\s*hidden|position:\s*fixed|!important/)
})
