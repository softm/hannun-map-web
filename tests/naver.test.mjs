import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createNaverAdapter} from '../src/index.mjs'

function fixture(){
  const handlers=new Map(),sizes=[],markers=[]
  let observed,disconnected=0,destroyed=0
  const child={style:{},remove(){this.removed=true}}
  const host=Object.assign(new EventTarget(),{clientWidth:390,clientHeight:400,append(el){this.child=el},
    ownerDocument:{createElement:()=>child,defaultView:{ResizeObserver:class {
      constructor(fn){this.fn=fn}observe(el){observed={el,fn:this.fn}}disconnect(){disconnected++}
    }}}})
  class LatLng{constructor(lat,lng){this.lat=()=>lat;this.lng=()=>lng}}
  class Pair{constructor(x,y){this.x=x;this.y=y}}
  const maps={LatLng,Point:Pair,Size:Pair,Event:{
    addListener(target,name,fn){const handle={target,name,fn};handlers.set(handle,fn);return handle},
    removeListener(handle){handlers.delete(handle)}
  },Map:class{
    constructor(el,{center,zoom}){assert.equal(el,child);this.center=center;this.zoom=zoom}
    setSize(size){sizes.push([size.x,size.y]);child.style.width=size.x+'px';child.style.height=size.y+'px'}
    getZoom(){return this.zoom}getCenter(){return this.center}
    getBounds(){return {getSW:()=>new LatLng(36,126),getNE:()=>new LatLng(38,128)}}
    destroy(){destroyed++}
  },Marker:class{
    constructor(opts){this.opts=opts;markers.push(this)}
    setOptions(opts){Object.assign(this.opts,opts)}
    setMap(map){this.opts.map=map}
  }}
  const emit=(name)=>{for(const h of handlers.keys())if(h.name===name)h.fn()}
  return {host,maps,child,sizes,markers,handlers,emit,observed:()=>observed,clean:()=>[disconnected,destroyed,handlers.size]}
}
test('Naver isolates SDK pixels, deduplicates resize, handles hidden and rotated hosts',async()=>{
  const f=fixture(),map=createNaverAdapter({maps:f.maps,host:f.host,center:{lat:37,lng:127}})
  assert.equal(f.host.child,f.child)
  assert.equal(f.observed().el,f.host)
  f.observed().fn();assert.equal(map.resize(),false)
  assert.deepEqual(f.sizes,[[390,400]])
  f.host.clientWidth=0;f.observed().fn()
  f.host.clientWidth=844;f.host.clientHeight=238;f.observed().fn()
  assert.deepEqual(f.sizes,[[390,400],[844,238]])
  assert.deepEqual([map.view().width,map.view().height],[844,238])
  assert.equal(map.view().center.lat,37)
  let tiles=0;const off=map.on('tiles',()=>tiles++)
  f.emit('tilesloaded');await map.ready;f.emit('tilesloaded');assert.equal(tiles,2);off()
  map.destroy();map.destroy();assert.deepEqual(f.clean(),[1,1,0]);assert.ok(f.child.removed)
})
test('location overlay stays separate, updates without duplicates and is cleaned up',()=>{
  const f=fixture(),map=createNaverAdapter({maps:f.maps,host:f.host,center:{lat:37,lng:127}})
  assert.equal(map.setLocation({lat:91,lng:127}),false)
  assert.equal(map.setLocation({lat:37,lng:127}),true)
  assert.equal(map.setLocation({lat:37.1,lng:127.1}),true)
  assert.equal(f.markers.length,1)
  assert.equal(f.markers[0].opts.clickable,false)
  assert.match(f.markers[0].opts.icon.content,/13px/)
  assert.equal(f.markers[0].opts.position.lat(),37.1)
  assert.equal(map.view().center.lat,37)
  map.setLocation(null);assert.equal(f.markers[0].opts.map,null)
  map.setLocation({lat:37,lng:127});map.destroy();assert.equal(f.markers[1].opts.map,null)
  assert.equal(map.setLocation({lat:37,lng:127}),false)
})
test('tile timeout and destruction reject readiness without leaving listeners',async()=>{
  const f=fixture(),map=createNaverAdapter({maps:f.maps,host:f.host,center:{lat:37,lng:127},tileTimeoutMs:4})
  // Keep the test process alive while exercising the browser timeout.
  await Promise.all([assert.rejects(map.ready,/NAVER_TILE_TIMEOUT/),new Promise(r=>setTimeout(r,15))])
  map.destroy();assert.deepEqual(f.clean(),[1,1,0])
  const next=fixture(),other=createNaverAdapter({maps:next.maps,host:next.host,center:{lat:37,lng:127}})
  other.destroy();await assert.rejects(other.ready,/NAVER_MAP_DESTROYED/)
})
test('popup avoidance restores only an untouched programmatic center',()=>{
  const f=fixture(),map=createNaverAdapter({maps:f.maps,host:f.host,center:{lat:37,lng:127}})
  const m=map.instance
  m.setCenter=p=>{m.center=p};m.setZoom=z=>{m.zoom=z}
  m.getProjection=()=>({
    fromCoordToOffset:p=>({x:195+(p.lng()-m.center.lng())*1000,y:200-(p.lat()-m.center.lat())*1000}),
    fromOffsetToCoord:p=>new f.maps.LatLng(m.center.lat()-(p.y-200)/1000,m.center.lng()+(p.x-195)/1000)
  })
  const rect={left:30,right:130,top:50,bottom:350,width:100,height:300}
  assert.equal(map.focusPoint({lat:37,lng:127},rect),true)
  assert.equal(map.focusPoint({lat:37,lng:127},rect),false)
  assert.equal(map.releaseFocus(),true)
  assert.equal(map.view().center.lng,127)
  map.focusPoint({lat:37,lng:127},rect)
  m.setCenter(new f.maps.LatLng(37,128))
  assert.equal(map.releaseFocus(),false)
  assert.equal(map.view().center.lng,128)
  map.destroy()
})

test('stale inverse projection cannot move the camera outside the selected area',()=>{
 const f=fixture(),map=createNaverAdapter({maps:f.maps,host:f.host,center:{lat:37,lng:127}})
 const m=map.instance;m.setCenter=p=>{m.center=p}
 m.getProjection=()=>({fromCoordToOffset:()=>({x:195,y:200}),fromOffsetToCoord:()=>new f.maps.LatLng(0,0)})
 assert.equal(map.focusPoint({lat:37.1,lng:127.1},{left:30,right:130,top:50,bottom:350,width:100,height:300}),false)
 assert.deepEqual(map.view().center,{lat:37.1,lng:127.1});map.destroy()
})
