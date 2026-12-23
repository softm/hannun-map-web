import { createMapController } from './controller.mjs'
import { createSheetState } from './sheet.mjs'
import { swipeStep } from './interaction.mjs'

const views = ['cards','rows','compact']
const modes = ['focus','map','split','list']
export function resolveListView(href, saved) {
  try {
    const params = new URL(href).searchParams
    const view = params.get('listView')
    if (params.get('mode') === 'list' && views.includes(view)) return view
  } catch {}
  return views.includes(saved) ? saved : 'cards'
}

export function mountMapUI(host, {
  title='한눈 지도', createMap, source, menu=[], card, detail, theme={}, storage, storageKey,
  history=false, href=host.ownerDocument.location.href, ...options
}) {
  if (host.querySelector(':scope > [data-hannun-map]')) throw Error('Already mounted')
  const doc=host.ownerDocument, win=doc.defaultView
  const life=new win.AbortController()
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:life.signal})
  const root=doc.createElement('div')
  root.setAttribute('data-hannun-map','')
  root.innerHTML=`
    <header class="hn-header">
      <button class="hn-toggle" aria-expanded="false" aria-label="메뉴">☰</button>
      <strong class="hn-brand"></strong>
      <form class="hn-search" role="search"><input type="search" aria-label="검색어" placeholder="이름 또는 지역 검색"><button>검색</button></form>
      <button class="hn-mode"></button>
    </header>
    <nav class="hn-menu" aria-label="서비스 메뉴" hidden></nav>
    <div class="hn-stage">
      <div class="hn-canvas" aria-label="지도"></div>
      <button class="hn-research">↻ 이 지역 재검색</button>
      <section class="hn-panel" aria-label="검색 결과">
        <button class="hn-grip" aria-label="목록 높이 조절"><span></span></button>
        <div class="hn-tools"><strong class="hn-count"></strong><div class="hn-views" role="group" aria-label="목록 보기"></div></div>
        <div class="hn-list" tabindex="0" aria-label="장소 목록"></div>
      </section>
      <div class="hn-feedback" role="status" hidden><span></span><button hidden>다시 시도</button></div>
    </div>
    <dialog class="hn-detail" aria-label="장소 상세">
      <div class="hn-bar"><strong></strong><button class="hn-expand">전체 보기</button><button class="hn-close" aria-label="상세 닫기">×</button></div>
      <div class="hn-content"></div>
      <div class="hn-foot"><button class="hn-prev">이전</button><span></span><button class="hn-next">다음</button></div>
    </dialog>
    <dialog class="hn-confirm" aria-label="확인"><p></p><div class="hn-foot"><button>취소</button><button>확인</button></div></dialog>
    <div class="hn-toast" role="status" hidden></div>`
  for(const b of root.querySelectorAll('button')) b.type=b.closest('form')?'submit':'button'
  const get=key=>root.querySelector('.hn-'+key)
  const list=get('list'), canvas=get('canvas'), panel=get('panel'), grip=get('grip')
  const input=get('search').querySelector('input'), dialog=get('detail'), content=get('content')
  const nav=get('menu'), toggle=get('toggle'), confirmBox=get('confirm')
  const sheet=createSheetState()
  const mobile=win.matchMedia('(max-width: 1000px)')
  const landscape=win.matchMedia('(max-width: 1000px) and (max-height: 600px) and (orientation: landscape)')
  const historyKey='hn-'+win.crypto.randomUUID()
  let saved
  try { if(storageKey) saved=storage?.getItem(storageKey) } catch {}
  let view=resolveListView(href,saved), mode='map'
  try { if(new URL(href).searchParams.get('mode')==='list')mode='list' } catch {}
  let rows=[], buttons=new Map(), selected=null, trigger, position, touch, drag
  let dead=false, version=0, toastTimer, resolveConfirm, restoring=false, lastState
  function setTheme(values) {
    for(const key of ['primary','accent','surface','text','radius','sidebar','font']) {
      if(Object.hasOwn(values,key))root.style.setProperty('--hn-'+key,values[key])
    }
  }
  setTheme(theme)
  get('brand').textContent=title
  host.append(root)
  function button(text) {
    const b=doc.createElement('button')
    b.type='button'
    b.textContent=text
    return b
  }
  function showMenu(open) {
    nav.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    if(open)nav.querySelector('button')?.focus()
  }
  const actions=menu.length?menu:[{label:'지도 보기',run:()=>setMode('map')},{label:'목록 보기',run:()=>setMode('list')}]
  for(const action of actions) {
    const b=button(action.label)
    on(b,'click',()=>{showMenu(false);toggle.focus();action.run(api)})
    nav.append(b)
  }
  on(toggle,'click',()=>showMenu(nav.hidden))
  on(doc,'pointerdown',e=>{if(!nav.hidden && !nav.contains(e.target) && !toggle.contains(e.target))showMenu(false)})
  on(root,'keydown',e=>{if(e.key==='Escape' && !nav.hidden){showMenu(false);toggle.focus()}})
  function toast(message,ms=2400) {
    const node=get('toast')
    win.clearTimeout(toastTimer)
    node.hidden=false
    node.textContent=message
    toastTimer=win.setTimeout(()=>{node.hidden=true},ms)
  }
  function confirm(message) {
    if(dead || confirmBox.open)return Promise.resolve(false)
    confirmBox.querySelector('p').textContent=message
    confirmBox.returnValue=''
    confirmBox.showModal()
    return new Promise(resolve=>{resolveConfirm=resolve})
  }
  confirmBox.querySelectorAll('button').forEach((b,i)=>on(b,'click',()=>confirmBox.close(String(i))))
  on(confirmBox,'close',()=>{resolveConfirm?.(confirmBox.returnValue==='1');resolveConfirm=null})
  function feedback(text='',retry=false) {
    const node=get('feedback')
    node.hidden=!text
    node.firstElementChild.textContent=text
    node.lastElementChild.hidden=!retry
    list.setAttribute('aria-busy',String(!!text&&!retry))
  }
  function capture() {
    const top=list.getBoundingClientRect().top
    const row=Array.from(list.children).find(n=>n.getBoundingClientRect().bottom>top)
    return {scroll:list.scrollTop,id:row?.dataset.id,offset:row?row.getBoundingClientRect().top-top:0}
  }
  function rebase(anchor) {
    if(!anchor)return
    list.scrollTop=anchor.scroll
    const row=buttons.get(anchor.id)
    if(row && anchor.scroll>0){
      const rect=row.getBoundingClientRect()
      const offset=anchor.offset<=-rect.height+24?0:Math.min(0,anchor.offset)
      list.scrollTop+=Math.ceil(rect.top-list.getBoundingClientRect().top-offset)
    }
  }
  function layout(){
    root.dataset.mode=mode
    root.dataset.sheet=sheet.state()
    root.dataset.view=view
    get('mode').textContent=mode==='map'?'목록':'지도'
    const collapsed=mobile.matches && mode==="map"
    list.inert=collapsed && ["map","focus"].includes(sheet.state())
    get("tools").inert=collapsed && sheet.state()==="focus"
    grip.setAttribute('aria-expanded',String(sheet.state()==='list'))
    for(const b of get('views').children)b.setAttribute('aria-pressed',String(b.dataset.view===view))
  }
  on(mobile,"change",layout)
  function setMode(next){
    if(!['map','list'].includes(next))return
    const anchor=capture()
    mode=next
    layout()
    controller.setListState({mode})
    rebase(anchor)
  }
  function setView(next){
    const anchor=capture()
    view=resolveListView('',next)
    layout()
    try { if(storageKey)storage?.setItem(storageKey,view) } catch {}
    controller.setListState({listView:view})
    rebase(anchor)
  }
  for(const [i,label] of ['카드형','목록형','간단형'].entries()){
    const b=button(label)
    b.dataset.view=views[i]
    on(b,'click',()=>setView(views[i]))
    get('views').append(b)
  }
  on(get('mode'),'click',()=>setMode(mode==='map'?'list':'map'))
  on(grip,'pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return
    drag={id:e.pointerId,y:e.clientY,height:panel.offsetHeight}
    grip.setPointerCapture(e.pointerId)
  })
  on(grip,'pointermove',e=>{
    if(drag?.id===e.pointerId && !landscape.matches)root.style.setProperty('--hn-drag-height',Math.max(38,Math.min(panel.parentElement.clientHeight,drag.height+drag.y-e.clientY))+'px')
  })
  function finishDrag(e){
    if(drag?.id!==e.pointerId)return
    if(e.type==='pointerup'){
      const delta=e.clientY-drag.y
      if(Math.abs(delta)<6)sheet.toggle()
      else sheet.drag(delta)
    }
    drag=null
    root.style.removeProperty('--hn-drag-height')
    layout()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(grip,event,finishDrag)
  on(grip,'click',e=>{if(e.detail===0){sheet.toggle();layout()}})
  on(grip,'keydown',e=>{
    if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();sheet.drag(e.key==='ArrowUp'?-45:45);layout()}
  })
  function fill(node,item,slot) {
    node.replaceChildren()
    if(slot){node.append(slot(item,doc));return}
    for(const [tag,value] of [['strong',item.name],['span',item.address],['small',item.summary]]){
      if(!value)continue
      const part=doc.createElement(tag)
      part.textContent=value
      node.append(part)
    }
  }
  function expand(value){
    dialog.classList.toggle('hn-full',value)
    get('expand').textContent=value?'축소':'전체 보기'
    get('expand').setAttribute('aria-expanded',String(value))
  }
  function openDetail(id,origin){
    const index=rows.findIndex(r=>r.id===id)
    if(index<0)return
    if(!dialog.open){
      trigger=origin==='list'?buttons.get(id):doc.activeElement
      position=capture()
      expand(false)
      if(history)win.history.pushState({...win.history.state,[historyKey]:true},'')
      dialog.showModal()
    }
    get('bar').firstElementChild.textContent=rows[index].name
    fill(content,rows[index],detail)
    content.scrollTop=0
    get('prev').disabled=index===0
    get('next').disabled=index===rows.length-1
    get('foot').querySelector('span').textContent=(index+1)+' / '+rows.length
  }
  function closeDetail(back=false,clear=true){
    if(!dialog.open)return
    dialog.close()
    if(history && !back && win.history.state?.[historyKey])win.history.back()
    if(clear)controller.select(null)
    if(position)list.scrollTop=position.scroll
    if(trigger?.isConnected)trigger.focus({preventScroll:true})
    trigger=position=null
  }
  function move(delta){
    const index=rows.findIndex(r=>r.id===selected)
    if(rows[index+delta])controller.select(rows[index+delta].id,'detail')
  }
  on(get('prev'),'click',()=>move(-1))
  on(get('next'),'click',()=>move(1))
  on(get('expand'),'click',()=>expand(!dialog.classList.contains('hn-full')))
  on(get('close'),'click',()=>closeDetail())
  on(dialog,'cancel',e=>{e.preventDefault();closeDetail()})
  on(dialog,'click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail()
  })
  on(content,'pointerdown',e=>{touch=e.isPrimary?e:null})
  on(content,'pointercancel',()=>{touch=null})
  on(content,'pointerup',e=>{
    if(touch?.pointerId!==e.pointerId)return
    const step=swipeStep(e.clientX-touch.clientX,e.clientY-touch.clientY,e.timeStamp-touch.timeStamp)
    touch=null
    if(step)move(step==='next'?1:-1)
  })
  if(history)on(win,'popstate',()=>{if(!win.history.state?.[historyKey])closeDetail(true)})
  on(list,'click',e=>{
    const b=e.target.closest('.hn-row')
    if(b)controller.select(b.dataset.id)
  })
  function render(state){
    lastState=state
    if(rows!==state.items){
      rows=state.items
      const fragment=doc.createDocumentFragment()
      buttons=new Map()
      for(const row of rows){
        const b=button('')
        b.dataset.id=row.id
        b.className='hn-row'
        fill(b,row,card)
        buttons.set(row.id,b)
        fragment.append(b)
      }
      if(!rows.length){
        const empty=doc.createElement('p')
        empty.textContent='검색 결과가 없습니다. 다른 검색어나 지역을 선택하세요.'
        fragment.append(empty)
      }
      list.replaceChildren(fragment)
      list.scrollTop=state.reason==='restore'?state.scrollTop:0
      get('count').textContent=rows.length.toLocaleString('ko-KR')+'건'+(state.partial?' · 일부':'')
    }
    buttons.get(selected)?.removeAttribute('aria-current')
    selected=state.selectedId
    buttons.get(selected)?.setAttribute('aria-current','true')
    if(selected && ['marker','list','detail'].includes(state.reason)){
      if(state.reason==='marker' && !mobile.matches)buttons.get(selected)?.scrollIntoView({block:'nearest'})
      openDetail(selected,state.reason)
    }else if(!selected && dialog.open)closeDetail(false,false)
    options.render?.(state)
  }
  layout()
  const map=createMap(canvas)
  let mapReady=!map.ready
  get('research').disabled=!mapReady
  const controller=createMapController({...options,map,source,render,
    enabled:()=>mapReady&&!dialog.open && (options.enabled?.()??true),
    obstacles:()=>{
      const bounds=canvas.getBoundingClientRect()
      const occupied=[...(options.obstacles?.()??[])]
      for(const node of [panel,get('research')]){
        const r=node.getBoundingClientRect()
        if(r.width && r.height && r.left<bounds.right && r.right>bounds.left)
          occupied.push({left:r.left-bounds.left,right:r.right-bounds.left,top:r.top-bounds.top,bottom:r.bottom-bounds.top,width:r.width,height:r.height})
      }
      return occupied
    }})
  controller.setListState({mode,listView:view})
  const ready=Promise.resolve(map.ready)
  ready.then(()=>{
    if(dead)return
    mapReady=true
    get('research').disabled=false
    if(lastState)controller.redraw()
  }).catch(error=>{if(!dead)options.onError?.(error)})

  async function search(query={text:input.value.trim()}){
    const token=++version
    feedback('검색 중…')
    try {return await controller.search(query)}
    catch(error){
      if(token===version){feedback('검색에 실패했습니다.',true);options.onError?.(error)}
      return {error}
    } finally {if(token===version && get('feedback').lastElementChild.hidden)feedback()}
  }
  on(get('search'),'submit',e=>{e.preventDefault();search()})
  on(get('feedback').lastElementChild,'click',()=>search())
  on(get('research'),'click',()=>controller.research())
  function snapshot(){
    return {controller:controller.snapshot(),anchor:capture(),sheet:sheet.state(),text:input.value}
  }
  async function restore(data){
    if(!data?.controller || data.controller.version!==1)throw Error('Invalid UI state')
    closeDetail()
    const token=++version
    feedback()
    mode=data.controller.mode
    view=resolveListView('',data.controller.listView)
    sheet.set(data.sheet)
    input.value=data.text??''
    layout()
    restoring=true
    try {
      const result=await controller.restore(data.controller)
      if(!result.cancelled && token===version)rebase(data.anchor)
      return result
    }finally{restoring=false}
  }
  const observer=new win.ResizeObserver(()=>{
    if(dead||restoring)return
    map.resize?.()
    controller.redraw()
  })
  observer.observe(canvas)
  observer.observe(panel)
  function destroy(){
    if(dead)return
    dead=true
    version++
    if(dialog.open)closeDetail(false,false)
    resolveConfirm?.(false)
    observer.disconnect()
    life.abort()
    win.clearTimeout(toastTimer)
    controller.destroy()
    root.remove()
  }
  const api={root,controller,ready,setLocation:point=>!dead&&(map.setLocation?.(point)??false),search,setMode,setView,setTheme,toast,confirm,closeDetail,snapshot,restore,destroy}
  return api
}
