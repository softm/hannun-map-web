import test from 'node:test'
import assert from 'node:assert/strict'
import {locationFeedback, createLocation} from '../src/location.mjs'

test('only explicit requests surface errors', () => {
  for (const reason of ['timeout','unavailable','insecure','unsupported','policy','denied']) {
    assert.equal(locationFeedback({reason}), 'silent')
    assert.equal(locationFeedback({reason},{manual:true}), ['policy','denied'].includes(reason)?'settings':'toast')
  }
  assert.equal(locationFeedback({code:1},{manual:true}), 'settings')
  assert.equal(locationFeedback({name:'AbortError'},{manual:true}), 'silent')
})
test('retry once on transient failure and report final reason', async () => {
  const attempts=[]
  const api=createLocation({navigator:{geolocation:{getCurrentPosition(ok,fail,opts){
    attempts.push(opts.timeout)
    fail({code:attempts.length===1?2:3})
  }}}})
  await assert.rejects(api.request({quick:true}),{reason:'timeout'})
  assert.deepEqual(attempts,[5000,7000])
})
