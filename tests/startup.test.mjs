import test from 'node:test'
import assert from 'node:assert/strict'
import {mapStartupHTML} from '../src/index.mjs'
test('startup escapes service labels and only uses a local icon',()=>{
 const html=mapStartupHTML({title:'A & B',icon:'./assets/icon.svg',message:'<script>'})
 assert.match(html,/role="status"/)
 assert.match(html,/A &amp; B/)
 assert.match(html,/&lt;script&gt;/)
 for(const icon of ['https://test/icon.png','./x" onerror="x.svg','../logo.svg'])
   assert.throws(()=>mapStartupHTML({title:'test',icon}),TypeError)
})
