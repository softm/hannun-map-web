import {planMarkers,diffMarkers,viewportItems} from './markers.mjs'

export function createZoomResearch({enabled,prepare,search},clock=globalThis) {
  let until=-Infinity, pending=false, timer
  const now=()=>clock.now?.() ?? Date.now()
  const clear=()=>{clock.clearTimeout(timer);timer=null}
  const cancel=()=>{clear();pending=false;until=-Infinity}
  function research(reason='manual') {
    cancel()
    if(!enabled())return
    prepare(reason)
    return search(reason)
  }
  function schedule(){clear();timer=clock.setTimeout(()=>research('zoom'),650)}
  return {
    gesture(){until=now()+2000},
    zoom(){if(enabled() && now()<=until){prepare('zoom');pending=true;schedule()}},
    idle(){if(pending)schedule()},
    drag(){clear();pending=false},
    pending:()=>pending,research,cancel
  }
}

export function createMapController({map,source,cluster,measure,obstacles=()=>[],clock,
  render=()=>{},onError=console.error,enabled=()=>true}) {
  let generation=0, active,disposed=false,items=[],groups=new Map(),selectedId=null,partial=false
  let query={}, mode='map', listView='cards', scrollTop=0
  const off=[]
  function stop() { generation++; active?.abort(); active=null }
  function paint(rows=items,id=selectedId,reason='layout',incomplete=partial) {
    const view=map.view()
    const plan=planMarkers(rows,view,id,groups,{project:p=>map.project(p),cluster,measure,obstacles:obstacles()})
    const patch=diffMarkers(groups,plan.groups)
    map.patch(patch)
    items=rows
    groups=plan.groups
    selectedId=id
    partial=incomplete
    const state={...plan,items,selectedId,partial,reason,mode,listView,scrollTop,patch}
    render(state)
    return state
  }
  async function search(params=query,{reason='search',selection=null}={}) {
    if(disposed) throw Error('Destroyed controller')
    research.cancel()
    stop()
    const view=map.view()
    const next=structuredClone(params)
    const request=active=new AbortController()
    try {
      const cancelled=new Promise(resolve=>request.signal.addEventListener('abort',()=>resolve(null),{once:true}))
      const response=await Promise.race([cancelled,source({query:structuredClone(next),view,signal:request.signal})])
      if(request.signal.aborted)return {cancelled:true}
      const rows=viewportItems(response.items,view.bounds)
      const id=rows.some(row=>row.id===selection)?selection:null
      query=next
      return paint(rows,id,reason,!!response.partial)
    } catch(error) {
      if(request.signal.aborted)return {cancelled:true}
      throw error
    } finally { if(active===request)active=null }
  }
  function select(id,origin='list') {
    if(disposed)return false
    if(id!==null && !items.some(item=>item.id===id))return false
    research.cancel()
    stop()
    paint(items,id,origin)
    return true
  }
  function marker(key) {
    const ids=groups.get(key)?.ids
    if(!ids)return
    select(ids[(ids.indexOf(selectedId)+1)%ids.length],'marker')
  }
  function snapshot() {
    return structuredClone({version:1,view:map.view(),selectedId,query,mode,listView,scrollTop})
  }
  function setListState(state={}) {
    if(['map','list'].includes(state.mode))mode=state.mode
    if(['cards','rows','compact'].includes(state.listView))listView=state.listView
    if(Number.isFinite(state.scrollTop))scrollTop=Math.max(0,state.scrollTop)
  }
  async function restore(state) {
    if(disposed || state?.version!==1 || !state.view)throw Error('Invalid restore')
    cancel()
    setListState(state)
    const restoreToken=generation
    await map.setView(state.view)
    if(disposed || generation!==restoreToken)return {cancelled:true}
    return search(state.query,{reason:'restore',selection:state.selectedId})
  }
  const research=createZoomResearch({
    enabled:()=>!disposed && mode==='map' && enabled(),
    prepare:()=>stop(),
    search:reason=>search(query,{reason}).catch(onError)
  },clock)
  function cancel(){stop();research.cancel()}
  const handlers={
    gesture:research.gesture,zoom:research.zoom,drag:()=>{research.drag();stop()},
    idle:()=>{research.idle();if(!disposed && groups.size)paint()},
    marker
  }
  for(const [event,fn] of Object.entries(handlers))off.push(map.on(event,fn))
  return {
    search,select,snapshot,restore,cancel,
    research:()=>research.research(),
    setListState(state){
      if(disposed)return
      const previous=mode, style=listView
      setListState(state)
      if(previous!==mode)cancel()
      if(previous!==mode || style!==listView)paint()
    },
    redraw(){if(!disposed)return paint()},
    destroy(){
      if(disposed)return
      disposed=true
      cancel()
      for(const remove of off)remove()
      map.patch(diffMarkers(groups,new Map()))
      map.destroy?.()
      items=[];groups.clear()
    }
  }
}
