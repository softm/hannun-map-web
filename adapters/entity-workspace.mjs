// Opt-in host integration for the 0.4.68 entity views. The existing workspace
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

export function mountEntityWorkspace({list,port=list,dialog,primary,describe,change,close,more,
  content=dialog.querySelector('.hn-content'),shortcuts=[],rowActions=[],navigate,key=r=>String(r.id)}) {
  const doc=list.ownerDocument,win=doc.defaultView
  const failed=new Set(),back=createResultReturn({key})
  const cards=new Map()
  let current,panel,previous,anchor,placeholder,items=[],epoch=0
  // The host retains its real subtree, input values, delegated events and request lifecycle.
  // Move it as one unit; never clone forms or synthesize a second detail request.
  function integrate(){
    if(!content||!panel||!more)return
    const section=panel.element.querySelector('[data-block="service"]')
    if(!section||section.contains(content))return
    placeholder=doc.createComment('detail slot')
    content.before(placeholder)
    content.classList.add('he-integrated')
    section.append(content)
  }
  function reveal(entry){
    const target=content?.querySelector(entry.selector)
    if(!target)return
    if(entry.click){target.click();return}
    if(entry.activate)target.click()
    for(let p=target;p&&p!==content;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true
    const scroll=panel.element.querySelector('.he-port')
    if(!target.hasAttribute('tabindex')&&!target.matches('button,input,select,a[href],summary'))target.tabIndex=-1
    target.focus({preventScroll:true})
    scroll.scrollTop+=target.getBoundingClientRect().top-scroll.getBoundingClientRect().top-52-panel.element.querySelector('.he-tabs').offsetHeight
  }
  function tools(item){
    const index=items.findIndex(r=>key(item)===key(r))
    const moves=[]
    for(const [delta,id,label] of [[-1,'previous','이전'],[1,'next','다음']]){
      const other=index<0?null:items[index+delta]
      if(index>=0&&items.length>1)moves.push({id,label,icon:'chevron',disabled:!other,run:()=>{
        if(!other)return
        const button=find(key(other))?.querySelector('.he-open')
        if(navigate)navigate(other)
        else if(button)button.click()
      }})
    }
    const zoom=dialog.querySelector('.hn-expand')
    if(zoom)moves.push({id:'expand',label:dialog.classList.contains('hn-full')?'축소':'전체 보기',icon:'fit',run:()=>{
      zoom.click()
      panel?.update(model(current,true))
    }})
    return moves
  }
  const find=id=>cards.get(id)?.element
  const model=(item,full=false)=>{
    const m=describe(item,full)
    if(full){
      m.tools=[...tools(item),...(m.tools||[])]
      const links=shortcuts.flatMap((entry,i)=>{
        if(!content?.querySelector(entry.selector))return []
        return [{id:'jump-'+i,label:entry.label,icon:entry.icon,run:()=>reveal(entry)}]
      })
      const sections=[...(m.sections||[])]
      const home=sections.findIndex(s=>s.id==='home')
      if(home>=0)sections[home]={...sections[home],actions:[...(sections[home].actions||[]),...links]}
      if(content&&more)sections.push({id:'service',label:'상세',title:more,note:'',actions:[
        {id:'overview',label:'요약으로',icon:'list',run:()=>{panel.element.querySelector('.he-port').scrollTop=0;panel.element.querySelector('.he-close').focus({preventScroll:true})}}
      ]})
      m.sections=sections
    }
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
      const commands=doc.createElement('div')
      commands.className='he-row-actions'
      for(const {selector,label} of rowActions){
        const control=host.querySelector(selector)
        if(!control)continue
        if(label)control.textContent=label
        commands.append(control)
      }
      opener.replaceChildren()
      card.element.querySelector('.he-open').replaceWith(opener)
      host.setAttribute('data-entity-row','')
      host.querySelector(':scope > .he-card')?.remove()
      host.append(card.element)
      if(commands.childElementCount)card.element.append(commands)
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
    if(placeholder){
      placeholder.replaceWith(content)
      content.classList.remove('he-integrated')
      placeholder=null
    }
    panel?.destroy()
    delete dialog.dataset.entityView
    panel=current=null
  }
  function show(item){
    if(current&&key(current)===key(item)){
      current=item
      panel.update(model(item,true))
      integrate()
      return
    }
    clear()
    current=item
    dialog.dataset.entityView='summary'
    panel=mountEntityDetail(dialog,model(item,true),{onClose:close,onToggle:toggle,failed,onFailure:imageFailed,onViewer:viewerOpened})
    integrate()
    // Synchronous renderers may finish filling their host after show().
    const mounted=panel
    win.queueMicrotask(()=>{if(panel===mounted)panel.update(model(current,true))})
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
    close()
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
