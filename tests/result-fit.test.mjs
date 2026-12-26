import test from 'node:test'
import assert from 'node:assert/strict'
import {createResultFit,fitPointView} from '../src/index.mjs'

test('fit latest filtered results once when visible',()=>{
  const host={clientWidth:0,clientHeight:500},views=[]
  const fit=createResultFit(host,v=>views.push(v))
  const a={lat:37,lng:127},b={lat:35,lng:129}
  fit.request([a])
  fit.request([a,null,b])
  assert.equal(views.length,0)
  host.clientWidth=390
  fit.flush()
  fit.flush()
  fit.request([])
  fit.request([{lat:90,lng:0}])
  assert.deepEqual(views,[fitPointView([a,b],{width:390,height:500,padding:100,maxZoom:15})])
  fit.request([a,a])
  assert.equal(views[1].zoom,15)
  host.clientWidth=0
  fit.request([b])
  fit.cancel()
  host.clientWidth=800
  fit.flush()
  assert.equal(views.length,2)
})
