import {test} from 'node:test'
import assert from 'node:assert/strict'
import {watchShellUpdates} from '../src/shell-update.mjs'
function fixture(){
  const sw=new EventTarget(),doc=new EventTarget(),win=new EventTarget(),data=new Map()
  const counts={checks:0,reloads:0}
  doc.querySelector=()=>null
  doc.lastModified='2025-01-01T00:00:00Z'
  sw.getRegistration=async()=>({scope:'https://test.invalid/app/',active:true,update:async()=>{counts.checks++}})
  Object.assign(win,{document:doc,navigator:{serviceWorker:sw,onLine:true},location:{href:'https://test.invalid/app/',reload:()=>counts.reloads++},
    sessionStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},setInterval:()=>1,clearInterval:()=>{}})
  function claim(){sw.controller={scriptURL:'https://test.invalid/app/sw.js'};sw.dispatchEvent(new Event('controllerchange'))}
  return {sw,doc,win,claim,counts}
}
test('first install is quiet, offline and hidden changes coalesce on return',async()=>{
  const {doc,win,claim,counts}=fixture()
  const stop=watchShellUpdates(win)
  await Promise.resolve()
  claim()
  assert.equal(counts.reloads,0)
  doc.hidden=true
  claim()
  win.navigator.onLine=false
  doc.hidden=false
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(counts.reloads,0)
  win.navigator.onLine=true
  win.dispatchEvent(new Event('online'))
  claim()
  await Promise.resolve()
  assert.deepEqual(counts,{checks:1,reloads:1})
  stop()
  watchShellUpdates(win)()
  claim()
  assert.equal(counts.reloads,1)
})
test('edits, deep links and recent reloads block automatic reload',()=>{
  for(const kind of ['input','pointerdown','wheel','query','loop']){
    const {win,claim,counts}=fixture()
    claim()
    const stop=watchShellUpdates(win)
    if(kind==='query')win.location.search='?share=1'
    else if(kind==='loop')win.sessionStorage.setItem('hn-shell-reload:/app/',String(Date.now()))
    else win.dispatchEvent(new Event(kind))
    claim()
    assert.equal(counts.reloads,0)
    stop()
  }
})
test('static sites check only public index metadata',async()=>{
  const {win,counts}=fixture()
  win.fetch=async(url,opts)=>{
    assert.equal(url.href,'https://test.invalid/app/index.html')
    assert.equal(opts.method,'HEAD')
    return {ok:true,headers:{get:()=> '2026-01-01T00:00:00Z'}}
  }
  const stop=watchShellUpdates(win,{staticPage:true})
  await Promise.resolve()
  assert.equal(counts.reloads,1)
  stop()
})
