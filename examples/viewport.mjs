import {createMapController,gridCluster} from '../src/index.mjs'
const el=id=>document.getElementById(id)
const canvas=el('viewport'), list=el('places')
const listeners=new Map(), nodes=new Map()
let bounds={west:126,east:128,south:36,north:38}, saved
const map={
  view:()=>({width:canvas.clientWidth,height:canvas.clientHeight,bounds:{...bounds},zoom:14}),
  setView:v=>{bounds={...v.bounds}},
  project:({lat,lng})=>({
    x:(lng-bounds.west)/(bounds.east-bounds.west)*canvas.clientWidth,
    y:(bounds.north-lat)/(bounds.north-bounds.south)*canvas.clientHeight
  }),
  on(type,fn){listeners.set(type,fn);return ()=>listeners.delete(type)},
  patch({add,update,remove}){
    for(const key of remove){nodes.get(key).remove();nodes.delete(key)}
    for(const g of [...add,...update]){
      let button=nodes.get(g.key)
      if(!button){
        button=document.createElement('button')
        const key=g.key
        button.onclick=()=>listeners.get('marker')(key)
        nodes.set(key,button)
        canvas.append(button)
      }
      const p=map.project(g.point)
      button.style.left=p.x+'px'
      button.style.top=p.y+'px'
      button.textContent=g.ids.length>1?String(g.ids.length):'•'
      button.setAttribute('aria-label',g.name+' 등 '+g.ids.length+'건')
      button.setAttribute('aria-pressed',g.selected)
      if(g.label){
        const name=document.createElement('span')
        name.textContent=g.name
        name.style.left=(g.label.rect.left-p.x+16)+'px'
        name.style.top=(g.label.rect.top-p.y+16)+'px'
        button.append(name)
      }
    }
  }
}
const small=['숲길 입구','숲길 안내소','전망대','호수 공원'].map((name,i)=>({
  name,id:'00'+i,point:[{lat:37.5,lng:126.5},{lat:37.5,lng:126.5},{lat:37,lng:127.5},{lat:36.5,lng:127}][i]
}))
let large
function source({query}){
  if(!query.large)return {items:small}
  large??=Array.from({length:20000},(_,i)=>({id:'P'+i,name:'지점 '+(i+1),point:{
    lng:126.1+(i%200)*.009,lat:36.2+Math.floor(i/200)*.016
  }}))
  return {items:large}
}
let page=0,last
function showList(state){
  const {items,selectedId}=state
  if(selectedId)page=Math.floor(items.findIndex(item=>item.id===selectedId)/20)
  else if(state.reason!=='layout')page=0
  list.replaceChildren()
  for(const item of items.slice(page*20,page*20+20)){
    const button=document.createElement('button')
    button.textContent=item.name
    button.dataset.id=item.id
    button.setAttribute('aria-pressed',item.id===selectedId)
    button.onclick=()=>controller.select(item.id)
    list.append(button)
  }
  el('prev').disabled=page===0
  el('next').disabled=(page+1)*20>=items.length
  el('pages').hidden=items.length<=20
}
const controller=createMapController({map,source,cluster:gridCluster(72),render(state){
  last=state
  el('total').textContent=state.items.length+'건 · 마커 '+state.groups.size+'개 · 선택 '+(state.selectedId??'없음')
  showList(state)
}})
for(const [id,delta] of [['next',1],['prev',-1]])el(id).onclick=()=>{
  controller.select(null)
  page+=delta
  showList({...last,reason:'layout'})
}
el('save').onclick=()=>{saved=controller.snapshot();el('restore').disabled=false}
el('restore').onclick=()=>controller.restore(saved)
el('east').onclick=()=>{bounds={...bounds,west:127};controller.research()}
el('reset').onclick=()=>{bounds={...bounds,west:126};controller.search({large:false})}
el('many').onclick=async()=>{
  bounds={...bounds,west:126}
  const start=performance.now()
  await controller.search({large:true})
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    el('timing').textContent='2만 건 처리 및 화면 갱신 '+Math.round(performance.now()-start)+' ms'
  }))
}
new ResizeObserver(()=>controller.redraw()).observe(canvas)
await controller.search({large:false})
