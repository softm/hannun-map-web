// Inject the maps namespace returned by loadNaverSdk.
export function createNaverAdapter({maps,host,center,zoom=12,options={},icon}) {
  const position=p=>new maps.LatLng(p.lat,p.lng)
  const instance=new maps.Map(host,{...options,center:position(center),zoom})
  const entries=new Map(), subscribers=new Map(), cleanup=[]
  const emit=(event,value)=>subscribers.get(event)?.forEach(fn=>fn(value))
  function listen(target,event,fn) {
    const handle=maps.Event.addListener(target,event,fn)
    return ()=>maps.Event.removeListener(handle)
  }
  for(const [event,alias] of [['zoom_changed','zoom'],['idle','idle'],['dragstart','drag']]) {
    cleanup.push(listen(instance,event,()=>emit(alias)))
  }
  const gesture=e=>{
    if(e.type==='touchstart' && e.touches.length<2)return
    if(e.type==='pointerdown' && !e.target.closest?.('button,[role=button]'))return
    if(e.type==='keydown' && !['+','-','='].includes(e.key))return
    emit('gesture')
  }
  for(const event of ['wheel','touchstart','dblclick','pointerdown','keydown']) {
    host.addEventListener(event,gesture,{passive:true,capture:true})
    cleanup.push(()=>host.removeEventListener(event,gesture,true))
  }
  function defaultIcon(g) {
    const node=host.ownerDocument.createElement('div')
    const size=g.selected || g.ids.length>1?28:g.compact?10:20
    node.style.cssText='position:relative;border-radius:50%;color:white;text-align:center;font: bold 12px/'+size+'px system-ui;background:'+(g.selected?'#bd4423':'#006b61')+';width:'+size+'px;height:'+size+'px'
    if(g.ids.length>1)node.textContent=String(g.ids.length)
    if(g.label) {
      const text=host.ownerDocument.createElement('span')
      const {x,y}=project(g.point), r=g.label.rect
      text.style.cssText='position:absolute;background:white;color:#143644;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;left:'+(r.left-x+size/2)+'px;top:'+(r.top-y+size/2)+'px;width:'+r.width+'px;line-height:'+r.height+'px'
      text.textContent=g.name
      node.append(text)
    }
    return {content:node.outerHTML,anchor:new maps.Point(size/2,size/2)}
  }
  function project(p) {
    return instance.getProjection().fromCoordToOffset(position(p))
  }
  function remove(key) {
    const entry=entries.get(key)
    if(!entry)return
    entry.off()
    entry.marker.setMap(null)
    entries.delete(key)
  }
  function patch({add,update,remove:keys}) {
    keys.forEach(remove)
    for(const g of [...add,...update]) {
      const props={position:position(g.point),icon:(icon||defaultIcon)(g),zIndex:g.selected?1000:1}
      if(entries.has(g.key))entries.get(g.key).marker.setOptions(props)
      else {
        const marker=new maps.Marker({...props,map:instance})
        const key=g.key
        entries.set(key,{marker,off:listen(marker,'click',()=>emit('marker',key))})
      }
    }
  }
  return {
    instance,project,patch,
    resize(){if(maps.Size)instance.setSize?.(new maps.Size(host.clientWidth,host.clientHeight))},
    view(){
      const b=instance.getBounds(),sw=b.getSW(),ne=b.getNE(),p=instance.getCenter()
      return {center:{lat:p.lat(),lng:p.lng()},zoom:instance.getZoom(),width:host.clientWidth,height:host.clientHeight,
        bounds:{west:sw.lng(),south:sw.lat(),east:ne.lng(),north:ne.lat()}}
    },
    setView(v){instance.setZoom(v.zoom,false);instance.setCenter(position(v.center))},
    on(type,fn){
      if(!subscribers.has(type))subscribers.set(type,new Set())
      const set=subscribers.get(type)
      set.add(fn)
      return ()=>set.delete(fn)
    },
    destroy(){
      for(const key of entries.keys())remove(key)
      cleanup.splice(0).forEach(fn=>fn())
      subscribers.clear()
      instance.destroy?.()
    }
  }
}
