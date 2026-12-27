import test from 'node:test'
import assert from 'node:assert/strict'
import {locationGuidance,showLocationHelp} from '../src/location-help.mjs'
test('in-app providers and failure reasons stay separate',()=>{
  for(const [ua,app] of [['TwitterAndroid','X'],['KAKAOTALK','카카오톡'],['NAVER(inapp)','네이버'],['Instagram','Instagram'],['Android; wv)','앱'],['Chrome','']]){
    assert.equal(locationGuidance({code:1},ua).app,app)
  }
  for (const code of [1,2,3]) assert.equal(locationGuidance({code}).reason,['','denied','unavailable','timeout'][code])
  assert.match(locationGuidance({reason:'policy'},'iPhone').help,/Safari/)
  assert.equal(showLocationHelp(null,{env:{}}),false)
})
test('manual recovery only, preserve URL and prevent duplicate dialogs',async()=>{
  let active, copied, count=0
  const items=[]
  const env={navigator:{userAgent:'Android TwitterAndroid',clipboard:{async writeText(v){copied=v}}},location:{href:'https://example.org/a?q=1#section'},document:{
    body:{append(d){active=d}},querySelector(){return active},createElement(){return {dataset:{},style:{},setAttribute(){},append(e){items.push(e)},addEventListener(){},showModal(){},close(){},remove(){active=null}}}
  }}
  assert.equal(showLocationHelp({code:1},{env,retry(){count++}}),true)
  assert.equal(showLocationHelp({code:1},{env}),false)
  assert.equal(count,0)
  assert.ok(!items.some(e=>e.textContent==='Chrome에서 열기'))
  await items.find(e=>e.textContent==='링크 복사').onclick()
  assert.equal(copied,env.location.href)
  items.find(e=>e.textContent==='현재 위치 다시 시도').onclick()
  assert.equal(count,1)
})

