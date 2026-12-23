import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {createMapController,createNaverAdapter,createZoomResearch,gridCluster,markerDensityLimit,markerScale,labelBudget,viewportItems} from '../src/index.mjs'

const raw=readFileSync(new URL('./phase3.txt',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(raw).digest('hex'),'da699e60edc8650747b065b53ead738d9b8a842ad5eff484ed84e872c4c4a411')
const size={}
const orig=runInNewContext(raw+'\n;({careMarkerDensityLimit,markerScale,labelBudget,createZoomResearch,compareLabels,contains})',{$:()=>size,Date},{timeout:1000})
const view={width:800,height:600,zoom:14,center:{lat:37.5,lng:127.5},bounds:{west:127,east:128,south:37,north:38}}
const item=(id,n=.5)=>({id,name:'장소 '+id,point:{lat:37+n,lng:127+n}})
function harness(){
  const handlers=new Map(), live=new Map()
  let current=view
  return {
    handlers,live,
    view:()=>current,setView:v=>{current=v},
    project:p=>({x:(p.lng-127)*800,y:(38-p.lat)*600}),
    on(k,fn){handlers.set(k,fn);return ()=>handlers.delete(k)},
    emit(k,v){handlers.get(k)?.(v)},
    patch({add,update,remove}){
      for(const k of remove)assert.ok(live.delete(k))
      for(const g of add){assert.ok(!live.has(g.key));live.set(g.key,g)}
      for(const g of update){assert.ok(live.has(g.key));live.set(g.key,g)}
    }
  }
}
function timer(){
  const tasks=new Map()
  return {setTimeout(fn,t){tasks.set(fn,t);return fn},clearTimeout(fn){tasks.delete(fn)},
    run(){for(const [fn,t] of [...tasks]){assert.equal(t,650);tasks.delete(fn);fn()}}}
}
test('original density, marker scale, label budget and boundary parity',()=>{
  for(const [w,h] of [[0,0],[390,844],[1440,900],[844,390]]) {
    size.clientWidth=w;size.clientHeight=h
    assert.equal(markerDensityLimit(w,h),orig.careMarkerDensityLimit())
    for(let z=7;z<=19;z++){
      assert.equal(markerScale(z),orig.markerScale(z))
      assert.equal(labelBudget(z,w,h),orig.labelBudget(z,w,h))
    }
  }
  const b={getSW:()=>({lat:()=>37,lng:()=>127}),getNE:()=>({lat:()=>38,lng:()=>128})}
  const rows=[-1,0,.5,1,2].map(n=>item(String(n),n))
  assert.deepEqual(viewportItems(rows,view.bounds),rows.filter(i=>orig.contains(b,i.point)))
})
test('original user zoom debounce, manual, drag and cancellation parity',()=>{
  function trace(factory){
    const clock=timer(), log=[]
    const r=factory({enabled:()=>true,prepare:x=>log.push('prepare '+x),search:x=>log.push(x)},clock)
    r.zoom();clock.run();r.gesture();r.zoom();r.idle();r.idle();clock.run()
    r.gesture();r.zoom();r.drag();clock.run();r.research();r.gesture();r.zoom();r.cancel();clock.run()
    return log
  }
  assert.deepEqual(trace(createZoomResearch),trace(orig.createZoomResearch))
})
test('out of order and ignored signals cannot overwrite newer results',async()=>{
  let release,signal
  const map=harness()
  const c=createMapController({map,source:r=>{
    if(r.query.old){signal=r.signal;return new Promise(resolve=>{release=resolve})}
    return {items:[item('002')]}
  }})
  const stale=c.search({old:true})
  await c.search({})
  assert.equal(signal.aborted,true)
  assert.equal((await stale).cancelled,true)
  release({items:[item('001')]})
  await Promise.resolve()
  assert.deepEqual([...map.live.values()][0].ids,['002'])
  const next=c.search({old:true});c.cancel()
  assert.equal((await next).cancelled,true)
  c.destroy()
})
test('stable diff, selection, marker cycling, missing coordinates, partial response and restore',async()=>{
  const map=harness()
  let items=[item('01'),item('02'),item('03',.7),{id:'04',name:'미정'},item('05',2)], state
  const c=createMapController({map,source:()=>({items,partial:true}),render:s=>{state=s}})
  await c.search({term:'공원'})
  assert.equal(state.items.length,4)
  assert.equal(state.partial,true)
  assert.equal(state.patch.add.length,2)
  const key=[...state.groups.keys()][0]
  map.emit('marker',key);assert.equal(state.selectedId,'01')
  map.emit('marker',key);assert.equal(state.selectedId,'02')
  c.select('03');assert.equal([...map.live.values()].find(g=>g.selected).ids[0],'03')
  c.setListState({mode:'list',scrollTop:120,listView:'compact'})
  const saved=JSON.parse(JSON.stringify(c.snapshot()))
  c.select(null);assert.equal(state.selectedId,null)
  map.setView({...view,zoom:18})
  await c.restore(saved)
  assert.deepEqual(c.snapshot(),saved)
  assert.equal(state.selectedId,'03')
  c.setListState({mode:'map'})
  await c.research()
  assert.equal(state.selectedId,null)
  await c.research()
  assert.deepEqual(state.patch,{add:[],update:[],remove:[]})
  items=[{...item('01'),name:'수정'},item('06',.1)]
  await c.research()
  assert.deepEqual([state.patch.add.length,state.patch.update.length,state.patch.remove.length],[1,1,1])
  assert.throws(()=>viewportItems([item('01'),item('01')],view.bounds))
  c.destroy();c.destroy()
  assert.equal(map.live.size+map.handlers.size,0)
})
test('cluster separates on zoom, labels prioritize selection and avoid obstacles',async()=>{
  const map=harness(), items=[item('a',.502),item('b',.503)]
  const c=createMapController({map,source:()=>({items}),cluster:gridCluster(1000),measure:(_,p)=>[
    {left:p.left-38,right:p.left+58,top:p.top-34,bottom:p.top-10,width:96,height:24}
  ]})
  const state=await c.search()
  assert.equal(state.groups.size,1)
  assert.equal([...state.groups.values()][0].clustered,true)
  map.setView({...view,zoom:18})
  c.select('b')
  const all=[...map.live.values()]
  assert.equal(all.length,2)
  assert.equal(all.filter(g=>g.label).length,2)
  assert.notEqual(all[0].label.side,all[1].label.side)
  assert.equal(all.sort((a,b)=>orig.compareLabels(a,b,new Set()))[0].label.side,'top')
  c.destroy()
})
test('Naver adapter initializes, patches in place, restores and cleans listeners on ten mounts',async()=>{
  let listeners=0,created=0,removed=0,updates=0
  class LatLng{constructor(lat,lng){this.lat=()=>lat;this.lng=()=>lng}}
  const maps={LatLng,Event:{addListener(){listeners++;return {}},removeListener(){listeners--}},
    Map:class {
      constructor(host,{center,zoom}){this.center=center;this.zoom=zoom}
      getCenter(){return this.center} getZoom(){return this.zoom}
      getBounds(){return {getSW:()=>new LatLng(37,127),getNE:()=>new LatLng(38,128)}}
      getProjection(){return {fromCoordToOffset:()=>({x:400,y:300})}}
      setCenter(p){this.center=p} setZoom(z){this.zoom=z}
    },Marker:class{constructor(){created++}setOptions(){updates++}setMap(p){if(!p)removed++}}}
  for(let i=0;i<10;i++) {
    const host=Object.assign(new EventTarget(),{clientWidth:800,clientHeight:600})
    const map=createNaverAdapter({maps,host,center:view.center,icon:g=>g.name})
    const c=createMapController({map,source:()=>({items:[item('01')]})})
    await c.search();c.select('01')
    await c.restore({...c.snapshot(),view})
    assert.equal(map.view().zoom,14)
    c.destroy()
    assert.equal(listeners,0)
  }
  assert.equal(created,10);assert.equal(removed,10);assert.ok(updates>=10)
})
test('moving an ID updates one marker and errors preserve the last result',async()=>{
  const map=harness()
  let x=.5
  const c=createMapController({map,source:()=>{
    if(!x)throw Error('offline')
    return {items:[item('01',x)]}
  }})
  await c.search()
  x=.6
  const {patch}=await c.search()
  assert.deepEqual([patch.add.length,patch.update.length,patch.remove.length],[0,1,0])
  x=null
  await assert.rejects(c.search(),/offline/)
  assert.equal(map.live.size,1)
  c.destroy()
})
test('list mode and programmatic zoom do not launch viewport requests',async()=>{
  const map=harness(),clock=timer()
  let calls=0
  const c=createMapController({map,clock,source:()=>{calls++;return {items:[]}}})
  map.emit('zoom');map.emit('idle');clock.run()
  assert.equal(calls,0)
  map.emit('gesture');map.emit('zoom');map.emit('idle');clock.run()
  assert.equal(calls,1)
  c.setListState({mode:'list'})
  map.emit('gesture');map.emit('zoom');map.emit('idle');clock.run()
  assert.equal(calls,1)
  c.destroy()
})
test('hannun viewport policy waits for drag idle and respects region/saved/list scope',async()=>{
  const map=harness(),clock=timer()
  let calls=0
  const c=createMapController({map,clock,viewportPolicy:'idle',source:()=>{calls++;return {items:[item('a'),item('b',2)]}}})
  await c.search({}, {scope:'region'})
  map.emit('drag');map.emit('idle');clock.run()
  assert.equal(calls,1)
  c.setScope('viewport')
  map.emit('drag');clock.run();assert.equal(calls,1)
  map.emit('idle');clock.run();assert.equal(calls,2)
  c.setScope('saved');map.emit('drag');map.emit('idle');clock.run()
  assert.equal(calls,2)
  c.destroy()
})
