import {mountMapUI,gridCluster} from '../src/index.mjs'

const names=['솔바람길','느티나무길','물소리길','노을숲길','새벽산책로','햇살마루']
const rows=Array.from({length:60},(_,i)=>({
  id:String(i+1).padStart(3,'0'),name:names[i%6]+' '+(1+Math.floor(i/6))+'코스',
  address:'가상시 '+['서림동','남산동','호수동'][i%3]+' 숲길 '+(10+i),
  summary:((12+i%18)/10).toFixed(1)+' km · 도보 '+(20+i%15)+'분 · '+(i%2?'완만한 숲길':'호수 전망'),
  point:{lat:37.9-Math.floor(i/8)*.11,lng:127.08+(i%8)*.12}
}))
function createMap(host){
  host.classList.add('forest')
  const events=new Map(), pins=new Map()
  let location,zoom=14,type="normal"
  const project=p=>({x:(p.lng-127)*host.clientWidth,y:(38-p.lat)*host.clientHeight})
  return {
    view:()=>({width:host.clientWidth,height:host.clientHeight,zoom,
      bounds:{west:127,east:128,south:37,north:38},center:{lat:37.5,lng:127.5}}),
    setView(v){zoom=v.zoom??zoom},project,
    zoomBy(delta){zoom=Math.max(5,Math.min(20,zoom+delta));events.get("gesture")?.();events.get("zoom")?.();events.get("idle")?.()},
    getMapType:()=>type,setMapType(next){type=next;host.dataset.mapType=next;return true},
    setLocation(point){
      location?.remove();location=null
      if(point){
        location=document.createElement('span')
        location.className='sample-location'
        location.style.left=(point.lng-127)*100+'%'
        location.style.top=(38-point.lat)*100+'%'
        host.prepend(location)
      }
      return true
    },
    on(type,fn){events.set(type,fn);return ()=>events.delete(type)},
    patch({add,update,remove}){
      for(const key of remove){pins.get(key).remove();pins.delete(key)}
      for(const group of [...add,...update]){
        let pin=pins.get(group.key)
        if(!pin){
          pin=document.createElement('button')
          pin.type='button'
          pin.onclick=()=>events.get('marker')?.(group.key)
          pins.set(group.key,pin)
          host.append(pin)
        }
        const {x,y}=project(group.point)
        pin.style.left=(group.point.lng-127)*100+'%'
        pin.style.top=(38-group.point.lat)*100+'%'
        pin.setAttribute('aria-label',group.name)
        pin.setAttribute('aria-pressed',String(group.selected))
        pin.textContent=group.ids.length===1?'●':String(group.ids.length)
        if(group.label){
          const tag=document.createElement('span')
          tag.textContent=group.name
          tag.style.left=group.label.rect.left-x+14+'px'
          tag.style.top=group.label.rect.top-y+14+'px'
          pin.append(tag)
        }
      }
    }
  }
}
let saved,failed=false,workspace="search"
const ws=new URL(location.href).searchParams.has('workspace')
const sampleSlot=document.createElement('div');sampleSlot.textContent='숲길 탐색 · 예제';document.body.append(sampleSlot)
if(!ws)sampleSlot.remove()
else {const m=matchMedia('(max-width:1000px)');const sync=()=>sampleSlot.hidden=m.matches;m.addEventListener('change',sync);sync()}
const ui=mountMapUI(document.querySelector('main'),{
  interactionProfile:new URL(location.href).searchParams.get('profile')==='hannun'?'hannun':undefined,
  workspaceLayout:ws?{header:sampleSlot}:undefined,
  policy:{pullRefresh:true},onRefresh:async app=>{window.refreshCount=(window.refreshCount||0)+1;await app.search(app.controller.snapshot().query,{scope:app.controller.snapshot().scope,preserveSelection:true})},
  controls:{locate:app=>app.setLocation(rows[0].point),fit:app=>app.search(),saved:app=>app.toast('담은 장소 예제'),filter:app=>app.root.querySelector('.hn-search input').focus()},
  bottomNav:[{icon:'search',label:'장소 찾기',run:app=>app.setMode('map')},{icon:'saved',label:'담은 장소',run:app=>app.toast('담은 장소 예제')}],
  title:'한눈 숲길',createMap,cluster:gridCluster(54),history:true,
  returnKey:'sample',onRestoreWorkspace(next){workspace=next},onWorkspace(next,app){workspace=next;app.search({}, {scope:next==='saved'?'saved':'query'})},
  storage:sessionStorage,storageKey:'sample:forest:view:v1',theme:{primary:'#076759'},
  menu:[
    {label:'파란 테마',run:app=>app.setTheme({primary:'#165caa'})},
    {label:'숲 테마',run:app=>app.setTheme({primary:'#076759'})},
    {label:'화면 저장',run:app=>{saved=app.snapshot();app.toast('현재 화면을 저장했습니다')}},
    {label:'화면 복원',run:app=>saved?app.restore(saved):app.toast('저장된 화면이 없습니다')},
    {label:'예제 위치 표시',run:app=>app.setLocation(rows[0].point)},
    {label:'위치 해제',run:app=>app.setLocation(null)},
    {label:'예제 안내',run:async app=>{if(await app.confirm('60개 가상 산책로를 보여주는 예제입니다. 전체 목록을 볼까요?'))app.setMode('list')}}
  ],
  async source({query,signal}){
    const text=query.text?.trim()||''
    await new Promise(resolve=>setTimeout(resolve,90))
    signal.throwIfAborted()
    if(text==='오류'&&!failed){failed=true;throw Error('demo')}
    return {items:rows.filter((row,i)=>workspace!=="saved"||i<3).filter(row=>text==='오류'||(row.name+' '+row.address).includes(text))}
  },
  detail(item,doc){
    const box=doc.createElement('article')
    for(const line of [item.address,item.summary,'산책로 안내','입구에서 오른쪽 오솔길을 따라 전망대까지 걸은 뒤 출발점으로 돌아오는 순환 코스입니다.','가상 장소를 사용한 화면 예제입니다.']){
      const p=doc.createElement('p');p.textContent=line;box.append(p)
    }
    return box
  }
})
await ui.search();window.sampleUI=ui
