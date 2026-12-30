import {mapIcon} from './icons.mjs'
import {openPhotoViewer} from './detail-tools.mjs'
import {createResultReturn} from './result-return.mjs'
import {toggleCollectionId} from './comparison-workspace.mjs'

function element(doc,tag,part,text){
  const n=doc.createElement(tag)
  n.className='he-'+part
  if(text!=null)n.textContent=text
  return n
}
function button(doc,part,label,icon,run,text){
  const n=element(doc,'button',part)
  n.type='button'
  n.setAttribute('aria-label',label)
  if(icon)n.append(mapIcon(doc,icon))
  if(text)n.append(text)
  n.onclick=run
  return n
}
function photosOf(model,failed){
  const seen=new Set()
  return (model.photos||[]).filter(p=>{
    try{
      const u=new URL(p.url)
      if(u.protocol!=='https:'||u.username||u.password||seen.has(u.href)||failed.has(p.url))return false
      seen.add(u.href)
      return true
    }catch{return false}
  })
}
function picture(doc,p,part,fail){
  const img=element(doc,'img',part)
  img.loading='lazy'
  img.referrerPolicy='no-referrer'
  img.alt=p.alt||p.label||'등록 사진'
  img.onerror=()=>{if(img.isConnected)fail(p.url)}
  img.src=p.url
  return img
}
function flag(b,pressed,icon,text){
  if(b.getAttribute('aria-pressed')===String(pressed)&&(!text||b.textContent===text))return
  b.setAttribute('aria-pressed',String(pressed))
  b.replaceChildren(mapIcon(b.ownerDocument,icon))
  if(text)b.append(text)
}
function check(model){
  if(typeof model?.entityKey!=='string'||!model.entityKey||!model.title||
     !Array.isArray(model.metrics)||model.metrics.length!==3)throw TypeError('entityKey, title and three metrics required')
  return model
}

// Stable action nodes keep keyboard focus through data and storage updates.
export function renderEntitySummary(doc,model,{detail=false,onOpen,onToggle,failed=new Set(),onFailure}={}){
  const root=element(doc,'article',detail?'identity':'card')
  const main=element(doc,'div','main'),title=element(doc,'h3','title')
  const sub=element(doc,'div','sub'),badges=element(doc,'div','badges')
  const tools=element(doc,'div','tools'),metrics=element(doc,'div','metrics')
  const favorite=button(doc,'heart','즐겨찾기','heart',()=>onToggle?.('favorite',model))
  const compare=button(doc,'plus','비교함 담기','plus',()=>onToggle?.('compared',model))
  const target=button(doc,'open','상세 보기',null,()=>onOpen?.(model))
  tools.append(favorite)
  if(!detail){root.append(target);tools.append(compare)}
  const head=element(doc,'div','head')
  head.append(title,tools)
  main.append(head,sub,badges)
  root.append(main,metrics)
  let thumb,previous
  const cells=Array.from({length:3},()=>{
    const cell=element(doc,'div','metric'),label=element(doc,'span','label'),value=element(doc,'b','value')
    cell.append(label,value);metrics.append(cell)
    return {cell,label,value}
  })
  function update(next){
    model=check(next)
    root.dataset.entity=model.entityKey
    title.textContent=title.title=model.title
    target.setAttribute('aria-label',model.title+' 상세 보기')
    target.setAttribute('aria-pressed',String(!!model.selected))
    root.classList.toggle('he-selected',!!model.selected)
    sub.textContent=model.subtitle||model.address||''
    favorite.setAttribute('aria-label',model.title+' 즐겨찾기')
    compare.setAttribute('aria-label',model.title+(model.compared?' 비교함에서 빼기':' 비교함 담기'))
    flag(favorite,!!model.favorite,'heart')
    flag(compare,!!model.compared,model.compared?'check':'plus')
    const seen=new Set()
    const list=(model.badges||[]).filter(b=>{
      const k=b.id||b.label
      if(!b.label||seen.has(k))return false
      seen.add(k);return true
    }).sort((a,b)=>Number(b.kind==='warning')-Number(a.kind==='warning')||(a.priority??99)-(b.priority??99)).slice(0,detail?3:2)
    const signature=JSON.stringify(list)
    if(signature!==previous){
      previous=signature
      badges.replaceChildren(...list.map(b=>{
        const n=element(doc,'span','badge')
        n.dataset.kind=b.kind||'normal'
        n.append(mapIcon(doc,b.icon||(b.kind==='warning'?'info':'check')),b.label)
        return n
      }))
      badges.hidden=!list.length
    }
    cells.forEach(({cell,label,value},i)=>{
      const m=model.metrics[i]||{}
      label.textContent=m.label||''
      value.textContent=String(m.display??'').trim()||'미확인'
      cell.title=m.basis||''
      cell.dataset.metric=m.id??i
    })
    if(detail)return
    const photo=photosOf(model,failed)[0]
    if(thumb&&thumb.getAttribute('src')!==photo?.url){thumb.remove();thumb=null}
    if(photo&&!thumb){
      thumb=picture(doc,photo,'thumb',url=>{
        failed.add(url)
        if(onFailure)onFailure(url)
        else update(model)
      })
      root.insertBefore(thumb,metrics)
    }
  }
  update(model)
  return {element:root,update,focus:()=>target.focus({preventScroll:true})}
}

// Reorder existing nodes only when necessary. Updates never replace the scroll port.
function sync(parent,nodes){
  const keep=new Set(nodes)
  for(const n of [...parent.children])if(!keep.has(n))n.remove()
  nodes.forEach((n,i)=>{if(parent.children[i]!==n)parent.insertBefore(n,parent.children[i]||null)})
}
export function mountEntityDetail(host,initial,{onClose,onToggle,failed=new Set(),onFailure,onViewer}={}){
  const doc=host.ownerDocument
  const el=(...args)=>element(doc,...args),btn=(...args)=>button(doc,...args)
  const root=el('section','detail'),port=el('div','port'),stage=el('div','stage')
  const compact=el('div','compact'),tabs=el('nav','tabs'),body=el('div','body'),footer=el('footer','actions')
  const grip=btn('grip','상세 높이 조절',null,e=>{
    if(!dragged||!e.detail)resize(!root.classList.contains('he-small'))
    dragged=false
  })
  let y,dragged=false
  function resize(small){root.classList.toggle('he-small',small);grip.setAttribute('aria-expanded',String(!small))}
  grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);y=e.clientY;dragged=false}
  grip.onpointerup=e=>{
    const delta=e.clientY-y
    dragged=Math.abs(delta)>18
    if(dragged)resize(delta>0)
  }
  const close=()=>onClose?.()
  const bar=()=>[btn('back','목록으로','chevron',close),btn('close','상세 닫기','close',close)]
  const [back,x]=bar(),[up,exit]=bar(),top=btn('top','맨 위로',null,()=>{port.scrollTop=0})
  const caption=el('span','caption'),strip=el('div','strip'),counter=el('span','counter')
  const shift=delta=>strip.scrollBy({left:delta*strip.clientWidth,behavior:'smooth'})
  const prev=btn('prev','이전 사진','chevron',()=>shift(-1)),next=btn('next','다음 사진','chevron',()=>shift(1))
  const compare=btn('save','비교함 담기','plus',()=>onToggle?.('compared',model))
  const summary=renderEntitySummary(doc,initial,{detail:true,onToggle})
  root.setAttribute('role','dialog')
  tabs.setAttribute('aria-label','상세 항목')
  compact.append(up,top,exit)
  stage.append(strip,caption,back,x,counter,prev,next)
  const shortcuts=el('div','shortcuts')
  shortcuts.setAttribute('role','group')
  shortcuts.setAttribute('aria-label','상세 도구')
  port.append(stage,summary.element,tabs,body)
  const usable=a=>a?.id&&a.label&&a.visible!==false&&typeof a.run==='function'
  function toolbar(bar,items){
    const existing=new Map(Array.from(bar.children,b=>[b.dataset.tool,b]))
    const children=[]
    for(const action of items||[]){
      if(!usable(action))continue
      const b=existing.get(String(action.id))||btn('tool',action.label)
      b.dataset.tool=action.id
      b.setAttribute('aria-label',action.ariaLabel||action.label)
      b.disabled=!!action.disabled
      b.onclick=()=>action.run(model)
      if(b.dataset.icon!==action.icon||b.textContent!==action.label){
        b.replaceChildren(...(action.icon?[mapIcon(doc,action.icon)]:[]),action.label)
        if(action.icon)b.dataset.icon=action.icon
        else delete b.dataset.icon
      }
      children.push(b)
    }
    sync(bar,children)
    if(!children.length)bar.remove()
    return children.length
  }
  root.append(grip,port,compact,footer)
  host.append(root)
  let model,photos=[],signature,viewer,active,disposed=false
  const sections=new Map(),actions=new Map()
  function fail(url){
    if(disposed||failed.has(url))return
    failed.add(url)
    if(onFailure)onFailure(url)
    else update(model)
  }
  function expand(i,opener){
    if(viewer?.open)return
    const ordered=photos.slice(i).concat(photos.slice(0,i))
    viewer=openPhotoViewer(root,{name:model.title,photos:ordered.map(p=>({...p,label:p.alt||p.label})),opener})
    if(viewer)onViewer?.(viewer)
  }
  function tile(p,i,small=false){
    const b=btn(small?'tile':'slide',(p.alt||'사진')+' 확대',null,()=>expand(i,b))
    b.append(picture(doc,p,'image',fail))
    return b
  }
  function count(){
    const i=Math.round(strip.scrollLeft/(strip.clientWidth||1))
    counter.textContent=(i+1)+' / '+photos.length
    prev.disabled=i<=0;next.disabled=i>=photos.length-1
  }
  strip.onscroll=count
  function position(node){return node.getBoundingClientRect().top-port.getBoundingClientRect().top}
  const offset=()=>48+tabs.offsetHeight
  function jump(id){
    const entry=sections.get(id)
    if(entry?.single)return expand(0,entry.tab)
    if(entry)port.scrollTop+=position(entry.block)-offset()
    track()
  }
  function track(){
    const pinned=position(body)<=offset()+1
    compact.hidden=!pinned
    active='home'
    for(const {block,single,id} of sections.values())if(!single&&position(block)<=offset()+2)active=id
    for(const {tab,id} of sections.values()){
      if(active===id&&tab.getAttribute('aria-current')!=='true'&&tabs.scrollWidth>tabs.clientWidth){
        const r=tab.getBoundingClientRect(),wrap=tabs.getBoundingClientRect()
        tabs.scrollLeft+=r.left<wrap.left?r.left-wrap.left:Math.max(0,r.right-wrap.right)
      }
      tab.setAttribute('aria-current',String(active===id))
    }
  }
  port.onscroll=track
  function section(s,changed){
    const id=s.id
    let entry=sections.get(id)
    if(!entry){
      const tab=btn('tab',s.label,null,()=>jump(id),s.label)
      tab.dataset.section=id
      const block=el('section','section'),title=el('h3','heading'),content=el('div','rows')
      block.dataset.block=id
      block.append(title,content)
      entry={id,tab,block,title,content,links:el('div','links')}
    }
    const {tab,title,content}=entry
    tab.textContent=s.label
    tab.setAttribute('aria-label',s.label)
    title.textContent=s.title||s.label
    entry.single=id==='photos'&&photos.length===1
    if(id==='photos'){
      if(changed||!content.childElementCount){
        content.className='he-grid'
        content.replaceChildren(...(entry.single?[]:photos.map((p,i)=>tile(p,i,true))))
      }
    }else{
      const rows=(s.rows||[]).filter(r=>r.value!=null&&String(r.value).trim())
      const data=JSON.stringify([rows,s.note])
      if(data!==entry.data){
        entry.data=data
        content.replaceChildren(...rows.map(r=>{
          const row=el('div','row')
          if(r.icon)row.append(mapIcon(doc,r.icon))
          row.append(el('span','label',r.label),el('b','data',r.value))
          return row
        }))
        if(s.note)content.append(el('p','note',s.note))
      }
    }
    if(toolbar(entry.links,s.actions)&&!entry.links.parentNode)entry.block.append(entry.links)
    return entry
  }
  function update(nextModel){
    if(disposed)return
    const before=sections.get(active)?.block,anchor=before&&port.scrollTop>0&&!compact.hidden?position(before):null
    const focused=doc.activeElement,wasTab=tabs.contains(focused)
    model=check(nextModel)
    summary.update(model)
    if(toolbar(shortcuts,model.tools)&&!shortcuts.parentNode)tabs.before(shortcuts)
    root.setAttribute('aria-label',model.title)
    top.textContent=model.title
    caption.textContent=model.category||''
    const valid=photosOf(model,failed)
    const token=JSON.stringify(valid),changed=token!==signature
    if(changed){
      const index=Math.round(strip.scrollLeft/(strip.clientWidth||1))
      const kept=valid.findIndex(p=>(p.id??p.url)===(photos[index]?.id??photos[index]?.url))
      signature=token;photos=valid
      strip.replaceChildren(...photos.map((p,i)=>tile(p,i)))
      stage.classList.toggle('he-empty',!photos.length)
      strip.hidden=!photos.length
      caption.hidden=!!photos.length
      counter.hidden=prev.hidden=next.hidden=photos.length<2
      strip.scrollLeft=(kept>=0?kept:Math.max(0,Math.min(index,photos.length-1)))*strip.clientWidth
      count()
    }
    const input=(model.sections||[]).filter(s=>s.visible!==false)
    const parts=[input.find(s=>s.id==='home')||{id:'home',label:'홈',title:'기본 정보',rows:[{label:'주소',value:model.address}]}]
    for(const s of input)if(!['home','photos','location'].includes(s.id)&&(s.note||s.rows?.length||s.actions?.some(usable)))parts.push(s)
    if(photos.length)parts.push({id:'photos',label:'사진',title:'등록 사진'})
    if(model.address||model.point)parts.push(input.find(s=>s.id==='location')||{id:'location',label:'위치',rows:[{label:'소재지',value:model.address||[model.point.lat,model.point.lng].join(', ')}]})
    const fallback=[...sections.keys()].slice(0,[...sections.keys()].indexOf(active)+1).reverse()
    const entries=parts.map(s=>section(s,changed))
    sections.clear()
    entries.forEach(e=>sections.set(e.id,e))
    sync(tabs,entries.map(e=>e.tab));tabs.hidden=entries.length===1
    sync(body,entries.filter(e=>!e.single).map(e=>e.block))
    const buttons=[]
    for(const a of model.actions||[]){
      if(a.visible===false||typeof a.run!=='function')continue
      let b=actions.get(a.id)
      if(!b){b=btn('action',a.label);actions.set(a.id,b)}
      b.classList.toggle('he-primary',!!a.primary)
      b.setAttribute('aria-label',a.label)
      b.onclick=()=>a.run(model)
      b.replaceChildren(mapIcon(doc,a.icon||'external'),a.label)
      buttons.push(b)
    }
    flag(compare,!!model.compared,model.compared?'check':'plus',model.compared?'담김':'담기')
    compare.setAttribute('aria-label',model.compared?'비교함에서 빼기':'비교함 담기')
    sync(footer,[...buttons,compare])
    if(anchor!==null){
      if(before.isConnected)port.scrollTop+=position(before)-anchor
      else jump(fallback.find(k=>sections.has(k)&&!sections.get(k).single)||'home')
    }
    track()
    if(wasTab&&!focused.isConnected)sections.get(active)?.tab.focus({preventScroll:true})
  }
  const observer=new doc.defaultView.ResizeObserver(()=>{
    body.style.setProperty("--he-tail",Math.max(0,port.clientHeight-offset())+"px")
    track()
  })
  observer.observe(port)
  update(initial)
  x.focus({preventScroll:true})
  return {element:root,update,jump,get viewer(){return viewer},destroy(){
    disposed=true;observer.disconnect();viewer?.close();root.remove()
  }}
}

// One instance per workspace. Keys include service type, never transient sort position.
export function mountEntityResults({list,detail,loadDetail,onSelection,onChange,onError,
  favorite=new Set(),compared=new Set(),limit=Infinity,persist,history=false}){
  const doc=list.ownerDocument,win=doc.defaultView
  const cards=new Map(),rows=new Map(),failed=new Set()
  const back=createResultReturn({key:m=>m.entityKey})
  const collections={favorite,compared}
  const token='he-'+Math.random().toString(36).slice(2)
  let selected=null,panel,request,disposed=false,layer=0
  const find=k=>cards.get(k)?.element
  const message=err=>onError?.(err instanceof Error?err.message:String(err))
  function display(k){
    const item=rows.get(k)
    return {...item,selected:selected===k,favorite:favorite.has(k),compared:compared.has(k)}
  }
  function repaint(k){
    if(!rows.has(k))return
    const m=display(k)
    cards.get(k)?.update(m)
    if(selected===k)panel?.update(m)
    onChange?.(m)
  }
  function toggle(kind,k){
    const set=collections[kind]
    if(!set||disposed||!rows.has(k))return false
    const next=new Set(set)
    if(!toggleCollectionId(next,k,kind==='compared'?limit:Infinity)){
      message('비교함에는 최대 '+limit+'개까지 담을 수 있습니다.');return false
    }
    try{persist?.(kind,[...next])}catch(err){message('저장할 수 없습니다. '+err.message);return false}
    set.clear();next.forEach(id=>set.add(id))
    repaint(k)
    return true
  }
  const options={
    failed,onToggle:(kind,m)=>toggle(kind,m.entityKey),
    onFailure:url=>{for(const [k,m] of rows)if(m.photos?.some(p=>p.url===url))repaint(k)},
    onOpen:m=>open(m.entityKey),onClose:()=>close(),onViewer:viewer=>{
      if(!history)return
      push(2)
      viewer.addEventListener('close',()=>{if(layer===2){layer=1;win.history.back()}},{once:true})
    }
  }
  function update(k,patch){
    const old=rows.get(k)
    if(!old||!patch||disposed||patch.entityKey!=null&&patch.entityKey!==k||
       patch.contextKey!=null&&patch.contextKey!==old.contextKey||
       patch.revision!=null&&old.revision!=null&&patch.revision<old.revision)return false
    const node=find(k),before=node?.getBoundingClientRect(),edge=list.getBoundingClientRect().top
    const value=check({...old,...patch,entityKey:k})
    rows.set(k,value);repaint(k)
    if(before&&before.bottom<=edge)list.scrollTop+=node.getBoundingClientRect().height-before.height
    return true
  }
  function setItems(items,{reset=false}={}){
    if(disposed)return
    const incoming=new Map(items.map(m=>[check(m).entityKey,m]))
    if(incoming.size!==items.length)throw TypeError('duplicate entityKey')
    if(reset){back.reset();if(selected)close();list.scrollTop=0}
    const oldKey=selected
    const removed=selected&&(!incoming.has(selected)||incoming.get(selected).contextKey!==rows.get(selected).contextKey)
    const ordered=back.order(items)
    const previous=new Map(rows)
    rows.clear()
    for(const k of cards.keys())if(!incoming.has(k))cards.delete(k)
    for(const m of ordered){
      const k=m.entityKey,old=previous.get(k)
      rows.set(k,old&&old.contextKey===m.contextKey&&old.revision>m.revision?old:m)
      if(!cards.has(k))cards.set(k,renderEntitySummary(doc,display(k),options))
      else cards.get(k).update(display(k))
    }
    sync(list,[...rows.keys()].map(find))
    if(removed)close()
    else if(oldKey)panel?.update(display(oldKey))
  }
  function push(n){
    layer=n
    win.history.pushState({...win.history.state,heOwner:token,heLayer:n},'')
  }
  function pop(e){
    if(!layer)return
    const target=e.state?.heOwner===token?e.state.heLayer:0
    if(target<2&&panel?.viewer?.open){layer=1;panel.viewer.close()}
    if(!target)close(true)
  }
  function escape(e){
    if(e.key!=='Escape'||!selected||e.defaultPrevented||doc.querySelector('dialog[open]'))return
    e.preventDefault();close()
  }
  if(history)win.addEventListener('popstate',pop)
  doc.addEventListener('keydown',escape)
  async function refresh(){
    const k=selected
    if(!loadDetail||!k)return
    request?.abort()
    const {signal}=request=new win.AbortController()
    const context=rows.get(k).contextKey
    const commit=patch=>!signal.aborted&&selected===k&&rows.get(k)?.contextKey===context&&update(k,patch)
    try{
      const patch=await loadDetail(display(k),signal,commit)
      if(patch)commit(patch)
    }catch(err){if(!signal.aborted)message(err)}
  }
  function open(k){
    if(disposed||!rows.has(k)||panel?.viewer?.open)return false
    if(k===selected)return true
    const old=selected
    if(old){panel.destroy();panel=null;back.reset()}
    back.capture([...rows.values()],k,list,find(k))
    selected=k
    if(old)repaint(old)
    detail.hidden=false
    cards.get(k).update(display(k))
    panel=mountEntityDetail(detail,display(k),options)
    if(history&&!old)push(1)
    onSelection?.(display(k))
    void refresh()
    return true
  }
  function close(fromHistory=false){
    if(!selected)return
    const depth=layer,k=selected
    layer=0;selected=null;request?.abort()
    panel.destroy();panel=null;detail.hidden=true
    repaint(k)
    onSelection?.(null)
    back.restore(list,find,{retain:true,focus:n=>n.querySelector('.he-open')})
    if(history&&depth&&!fromHistory&&win.history.state?.heOwner===token)win.history.go(-depth)
  }
  return {setItems,update,open,close,refresh,toggle,get selected(){return selected},
    get:k=>rows.has(k)?display(k):null,
    destroy(){
      disposed=true;close();back.reset()
      doc.removeEventListener('keydown',escape);win.removeEventListener('popstate',pop)
      cards.clear();rows.clear();list.replaceChildren()
    }}
}
