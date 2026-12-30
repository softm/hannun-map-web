// Opt-in host integration for the 0.4.67 entity views. The existing workspace
// remains the single owner of selection, data refresh, history and saved sets.
import {renderEntitySummary,mountEntityDetail} from '../src/entity.mjs'
import {createResultReturn} from '../src/result-return.mjs'

export const metric=(id,label,display,basis)=>({id,label,display,basis})
export const badge=(label,kind)=>label?{label,kind}:null
export const row=(label,value,icon)=>({label,value,icon})
export const group=(id,label,title,rows,note)=>({id,label,title,note,
  rows:rows.filter(r=>r&&r.value!=null&&String(r.value).trim())})
export const action=(label,icon,run,primary=false)=>({id:icon,label,icon,primary,run})
export function link(label,icon,href,primary=false) {
  try {
    const url=new URL(href)
    if(url.username||url.password||!(url.protocol==='https:'||/^tel:\+?\d{7,15}$/.test(url.href)))return
    return action(label,icon,()=>url.protocol==='tel:'?location.assign(url.href):window.open(url.href,'_blank','noopener,noreferrer'),primary)
  } catch { return }
}

export function mountEntityWorkspace({list,port=list,dialog,primary,describe,change,close,more,key=r=>String(r.id)}) {
  const doc=list.ownerDocument,win=doc.defaultView
  const failed=new Set(),back=createResultReturn({key})
  const cards=new Map()
  let current,panel,previous,anchor,returnButton,items=[],epoch=0
  const find=id=>cards.get(id)?.element
  const model=(item,full=false)=>{
    const m=describe(item,full)
    return {...m,entityKey:key(item),badges:(m.badges||[]).filter(Boolean),actions:(m.actions||[]).filter(Boolean)}
  }
  function toggle(kind,m){
    const item=cards.get(m.entityKey)?.item??current
    if(!item||key(item)!==m.entityKey)return
    change(kind,item)
    refresh()
  }
  function refresh(){
    for(const card of cards.values())card.update(model(card.item))
    if(current&&panel)panel.update(model(current,true))
  }
  function imageFailed(url){
    for(const card of cards.values()){
      if(card.element.querySelector('.he-thumb')?.getAttribute('src')===url)card.update(model(card.item))
    }
    if(current&&panel)panel.update(model(current,true))
  }
  function render(rows,nodes){
    items=rows
    cards.clear()
    for(const [i,item] of rows.entries()){
      const host=nodes[i]
      if(!host)break
      const id=key(item)
      const opener=host.querySelector(primary)
      if(!opener)continue
      const card=renderEntitySummary(doc,model(item),{failed,onToggle:toggle,onFailure:imageFailed})
      // Keep the real, delegated selector. The native controller still sees
      // the full button rectangle for scrolling, marker focus and restoration.
      opener.classList.add('he-open')
      opener.setAttribute('aria-label',card.element.querySelector('.he-open').getAttribute('aria-label'))
      opener.replaceChildren()
      card.element.querySelector('.he-open').replaceWith(opener)
      host.setAttribute('data-entity-row','')
      host.querySelector(':scope > .he-card')?.remove()
      host.append(card.element)
      cards.set(id,{...card,item})
    }
    if(panel&&current){
      const selected=cards.get(key(current))?.item
      if(selected&&!selected.summaryOnly)current=selected
      panel.update(model(current,true))
    }
  }
  function capture(e){
    const button=e.target.closest('.he-open')
    if(!button||!list.contains(button))return
    const id=button.closest('.he-card').dataset.entity
    back.reset()
    back.capture(items,id,port,find(id))
    anchor=id
  }
  list.addEventListener('click',capture,true)
  function setFull(on){
    dialog.dataset.entityView=on?'full':'summary'
    if(on){
      returnButton.hidden=false
      returnButton.focus({preventScroll:true})
    }else{
      returnButton.hidden=true
      panel.element.querySelector('.he-more')?.focus({preventScroll:true})
    }
  }
  function viewerOpened(viewer){
    // The host already owns one detail entry. Add only a photo layer.
    const token='photo-'+ ++epoch
    win.history.pushState({...win.history.state,entityViewer:token},'')
    const pop=()=>viewer.close()
    win.addEventListener('popstate',pop,{once:true})
    viewer.addEventListener('close',()=>{
      win.removeEventListener('popstate',pop)
      if(win.history.state?.entityViewer===token)win.history.back()
    },{once:true})
  }
  function clear(){
    panel?.destroy()
    returnButton?.remove()
    delete dialog.dataset.entityView
    panel=current=returnButton=null
  }
  function show(item){
    if(current&&key(current)===key(item)){
      current=item
      panel.update(model(item,true))
      return
    }
    clear()
    current=item
    dialog.dataset.entityView='summary'
    panel=mountEntityDetail(dialog,model(item,true),{onClose:close,onToggle:toggle,failed,onFailure:imageFailed,onViewer:viewerOpened})
    // Domain-specific forms, maps and reports stay mounted with their original
    // listeners. Opening one never creates a second detail or data request.
    returnButton=doc.createElement('button')
    returnButton.type='button'
    returnButton.className='he-return'
    returnButton.textContent='‹ 요약으로'
    returnButton.hidden=true
    returnButton.onclick=()=>setFull(false)
    dialog.prepend(returnButton)
    if(more){
      const button=doc.createElement('button')
      button.type='button'
      button.className='he-more'
      button.textContent=more+'  ›'
      button.onclick=()=>setFull(true)
      panel.element.querySelector('[data-block="home"]').append(button)
    }
    previous=key(item)
    cards.get(previous)?.update(model(item))
    const active=panel
    win.requestAnimationFrame(()=>{if(active===panel&&dialog.open)panel.element.querySelector('.he-close').focus({preventScroll:true})})
  }
  function closed(){
    if(dialog.open)return
    clear()
    if(anchor)back.restore(port,find,{focus:el=>el.querySelector('.he-open')})
    anchor=null
    const card=cards.get(previous)
    if(card)card.update(model(card.item))
  }
  function escape(e){
    if(e.key!=='Escape'||!panel||!dialog.open||panel.viewer?.open||e.defaultPrevented)return
    if(doc.querySelector('dialog:modal')&&!dialog.matches(':modal'))return
    e.stopImmediatePropagation()
    e.preventDefault()
    if(dialog.dataset.entityView==='full')setFull(false)
    else close()
  }
  dialog.addEventListener('close',closed)
  doc.addEventListener('keydown',escape,true)
  return {render,show,refresh,clear,destroy(){
    list.removeEventListener('click',capture,true)
    doc.removeEventListener('keydown',escape,true)
    dialog.removeEventListener('close',closed)
    clear()
    cards.clear()
    back.reset()
  }}
}
