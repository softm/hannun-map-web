import test from 'node:test'
import assert from 'node:assert/strict'
import {linkActionPolicy,bindLinkActions} from '../src/link-actions.mjs'
test('desktop, phone, iPad, app and unsupported browser',()=>{
 for(const [userAgent,maxTouchPoints,expected] of [['Windows',10,'copy'],['iPhone',1,'share'],['Macintosh',5,'share'],['Android',1,'share'],['AdMobNative/1',0,'share']])
  assert.equal(linkActionPolicy({navigator:{userAgent,maxTouchPoints,share(){}}}).primary,expected)
 assert.equal(linkActionPolicy({navigator:{userAgent:'Android'}}).primary,'copy')
 assert.equal(linkActionPolicy({HannunTextShare:{postMessage(){}}}).primary,'share')
})
test('gesture dispatches synchronously, cancellation does not copy, invalid URL blocked',async()=>{
 const actions=[],url='https://example.org/#abc'
 const win={navigator:{userAgent:'Mobile',share:()=>{actions.push('share');throw {name:'AbortError'}},clipboard:{writeText:s=>actions.push(s)}}}
 const button=()=>({style:{},dataset:{},ownerDocument:{defaultView:win}})
 const share=button(),copy=button(),status={}
 let value=url
 assert.equal(bindLinkActions({share,copy,status,resolve:()=>({url:value})}),share)
 const pending=share.onclick();assert.deepEqual(actions,['share']);await pending
 assert.match(status.textContent,/취소/)
 await copy.onclick();value='javascript:void(0)';await share.onclick()
 assert.deepEqual(actions,['share',url])
})
