import {moveSavedItem,createSavedOrderHandle} from './saved-order.mjs'
// Service adapters supply public records. Do not serialize account data or location.
function el(tag,cls,text){
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text!=null)node.textContent=text
  return node
}
function action(label,run){
  const b=el('button','',label);b.type='button';b.onclick=run;return b
}
async function share(title,rows){
  if(!rows.length)return
  const text=[title,...rows.map((r,i)=>[i+1+'. '+r.name,r.address,r.summary,r.url].filter(Boolean).join(' · '))].join('\n')
  try{
    if(navigator.share){await navigator.share({title,text});return}
  }catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text);window.alert('목록을 복사했습니다.')}
  catch{window.prompt('공유할 목록을 복사하세요.',text)}
}
export function mountCareTools({root,care,title,signal,compare}){
  const tools=root.querySelector('.hn-tools')
  const summary=el('div','hn-care-summary')
  const facts=el('div','hn-care-stats')
  let current=[]
  const shareList=action('목록 공유',()=>share(title+' · 표시된 목록 '+current.length+'건',current))
  summary.append(facts,shareList)
  tools.after(summary)
  const saved=el('div','hn-care-actions')
  const key=title+':saved-order:v1'
  let order=[]
  try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))order=a.filter(id=>typeof id==='string')}catch{}
  let pairs=[]
  function arrange(){
    const ranks=new Map(order.map((id,i)=>[id,i]))
    const rank=r=>ranks.get(r.item.id)??Infinity
    pairs.sort((a,b)=>rank(a)-rank(b))
    current=pairs.map(v=>v.item)
    for(const {node} of pairs)if(node?.parentElement)node.parentElement.append(node)
  }
  function move(from,to){
    const ids=current.map(v=>v.id)
    order=moveSavedItem(ids,from,to).concat(order.filter(id=>!ids.includes(id))).slice(0,2000)
    try{localStorage.setItem(key,JSON.stringify(order))}catch{}
    arrange()
    pairs.find(v=>v.item.id===from)?.node?.querySelector('.hn-order-handle')?.focus()
  }
  const openCompare=action('비교하기',compare)
  saved.append(openCompare)
  if(care.manage)saved.append(action('관리',care.manage))
  const panel=root.querySelector('.hn-panel')
  panel.append(saved)
  function update(rows,nodes){
    current=rows.map(care.record)
    const active=root.dataset.workspace==='saved'
    saved.hidden=!active
    pairs=current.map((item,i)=>({item,node:nodes[i]}))
    for(const {item,node} of pairs){
      if(!node)continue
      node.querySelector('.hn-order-handle')?.remove()
      delete node.dataset.hnOrderId
      if(!active||node.tagName==='TR')continue
      node.dataset.hnOrderId=item.id
      const handle=createSavedOrderHandle(document,{id:item.id,name:item.name,getIds:()=>current.map(r=>r.id),onMove:move})
      handle.onclick=e=>e.stopPropagation()
      node.append(handle)
    }
    if(active&&pairs.length&&pairs.every(p=>p.node&&p.node.tagName!=='TR'&&p.node.parentElement===nodes[0].parentElement))arrange()
    const stats=care.metrics?.(rows)||[]
    facts.replaceChildren(...[['표시',rows.length+'건'],...stats].map(([label,value])=>{
      const cell=el('span','',label+' ');cell.append(el('b','',value));return cell
    }))
    shareList.disabled=!rows.length
    shareList.title='현재 표시된 '+rows.length+'건 공유'
  }
  return {update}
}
