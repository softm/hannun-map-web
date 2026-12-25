// Copy into a consumer's isolated feature branch; adjust the import to the pinned bundle.
// This is an integration template, NOT another public library entry point.
import {mountMapUI,gridCluster} from '../src/index.mjs'

const presets=Object.freeze({
  dolbomhannun:{title:'돌봄한눈',primary:'#075b52',shareFilterKeys:['serviceType','region'],viewport:'manual'},
  huyanghannun:{title:'휴양림한눈',primary:'#176248',shareFilterKeys:['region','type','stay','facility'],viewport:'manual'},
  juyuhannun:{title:'주유한눈',primary:'#275a91',shareFilterKeys:['fuel','region'],viewport:'manual'},
  evchargingstation:{title:'전기차충전소',primary:'#166d50',shareFilterKeys:['region','connector'],viewport:'manual'},
  hydrogenstation:{title:'수소차충전소',primary:'#326c89',shareFilterKeys:['region'],viewport:'manual'},
  auctionhannun:{title:'경매한눈',primary:'#875128',shareFilterKeys:['region','category'],viewport:'manual'}
})
// Names of filters are proposals to map to actual service fields; not claims about existing schema.
export function servicePreset(service){
  if(!Object.hasOwn(presets,service))throw Error('Unknown service preset')
  return structuredClone(presets[service])
}

// Never coerce numeric IDs: leading zeros and provider prefixes are significant.
export function adaptRows(rows,adapt){
  if(!Array.isArray(rows)||typeof adapt!=='function')throw Error('rows and adapter required')
  const ids=new Set()
  return rows.map(raw=>{
    const item=adapt(raw)
    if(typeof item?.id!=='string'||!item.id||ids.has(item.id))throw Error('Invalid or duplicate string ID')
    ids.add(item.id)
    if(item.point!=null&&(!Number.isFinite(item.point.lat)||!Number.isFinite(item.point.lng)||Math.abs(item.point.lat)>90||Math.abs(item.point.lng)>180))throw Error('Invalid coordinates')
    return item
  })
}

// Host owns filters, accounts, saved data, comparison, live availability, reservation, and errors.
// queryRows returns {rows,partial} and must honor signal. No network at import/mount until start().
export function mountServiceMap(host,{service,createMap,queryRows,adapt,card,detail,controls={},bottomNav=[],menu=[],storage,
  getFilters=()=>({}),filtersActive,restoreFilters,refreshRows,onError=console.error,policy={},shareFilterKeys,cluster=gridCluster(),onBack,onWorkspaceChange,savedEnabled=false}){
  const preset=servicePreset(service)
  let workspace='search',filterState={}
  const scoped=()=>workspace==='saved'?'saved':'query'
  const ui=mountMapUI(host,{
    interactionProfile:'hannun',filtersActive,title:preset.title,theme:{primary:preset.primary},history:true,
    policy:{viewport:preset.viewport,initialSheet:'focus',pullRefresh:typeof refreshRows==='function',...policy},
    returnKey:service,storage,storageKey:service+':list:v1',createMap,cluster,card,detail,controls,menu,bottomNav,onBack,onError,
    shareFilterKeys:shareFilterKeys??preset.shareFilterKeys,shareState:()=>({filters:getFilters()}),
    source:async({query,view,signal})=>{
      const result=await queryRows({query,view,workspace,filters:structuredClone(query.filters??filterState),signal})
      signal.throwIfAborted()
      return {items:adaptRows(result.rows,adapt),partial:!!result.partial}
    },
    onWorkspace:savedEnabled?(next,app)=>{workspace=next;onWorkspaceChange?.(next);return app.search({...app.controller.snapshot().query,filters:filterState},{scope:scoped()})}:undefined,
    onRestoreWorkspace:async(next,snapshot)=>{
      workspace=savedEnabled?next:'search'
      filterState=structuredClone(snapshot.controller.query.filters??{})
      await restoreFilters?.(filterState,next)
    },
    onSearch(text){return search(text)},
    onRefresh:async app=>{
      await refreshRows?.()
      const result=await app.search(app.controller.snapshot().query,{scope:scoped(),preserveSelection:true})
      if(result?.error)throw result.error
    }
  })
  async function search(text=''){
    filterState=structuredClone(getFilters())
    return ui.search({text,filters:filterState},{scope:scoped()})
  }
  return {ui,start:()=>ui.ready.then(()=>search()),search,handleBack:()=>ui.handleBack(),destroy:()=>ui.destroy()}
}
