import {mapIcon} from './icons.mjs'
const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
export function mountDetailTools(host,{name='',address='',officialUrl='',photos=[],photoGrid=false,onShare,onReport,onExpand,onStatus=()=>{}}={}){
 const doc=host.ownerDocument,win=doc.defaultView,el=(tag,text)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;return n}
 const root=el('section');root.className='hn-detail-tools'
 const bar=el('div');bar.className='hn-detail-tool-bar'
 function button(icon,label,run){const b=el('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.append(mapIcon(doc,icon));b.onclick=run;bar.append(b);return b}
 if(address)button('copy','주소 복사',async()=>{try{await win.navigator.clipboard.writeText(address);onStatus('주소를 복사했습니다.')}catch{win.prompt('주소를 복사하세요.',address)}})
 const url=https(officialUrl);if(url){const a=el('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.title='공식 홈페이지';a.setAttribute('aria-label',a.title);a.append(mapIcon(doc,'external'));bar.append(a)}
 if(onReport)button('report','보고서',onReport)
 if(onShare)button('share','공유',onShare)
 if(onExpand)button('fit','전체 상세 보기 / 축소',onExpand)
 const images=new Map()
 for(const item of Array.isArray(photos)?photos:[]){
   const src=https(typeof item==='string'?item:item?.url)
   if(!src||images.has(src))continue
   images.set(src,{src,category:String(item?.category||'기타').trim()||'기타',label:String(item?.label||'').trim(),source:https(item?.source)})
 }
 const entries=[...images.values()]
 const gallery=el('div');gallery.className='hn-photo-gallery'
 if(entries.length){
   const prev=el('button','이전'),next=el('button','다음'),caption=el('span'),credit=el('a')
   prev.type=next.type='button'
   caption.setAttribute('aria-live','polite')
   credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='사진 출처'
   let index=0,photo=el('img')
   gallery.append(photo,prev,caption,next,credit)
   let viewer=null,start=null
   let album=null,opener=null
   if(photoGrid){
     const all=el('button','사진 모아보기 '+entries.length)
     all.type='button';all.className='hn-photo-all';gallery.append(all)
     all.onclick=()=>{
       if(!album){
         album=el('dialog');album.className='hn-discovery hn-photo-album'
         album.setAttribute('aria-label',name+' 사진 모아보기')
         album.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()}
         const head=el('header'),close=el('button','닫기')
         close.type='button';close.onclick=()=>album.close()
         head.append(el('strong',name+' 사진'),close)
         const choices=el('div'),grid=el('div')
         choices.className='hn-photo-choices';grid.className='hn-photo-grid'
         let observer
         const more=el('button','사진 더 보기')
         more.type='button'
         function select(category){
           observer?.disconnect()
           let limit=10,seen=0
           grid.replaceChildren()
           for(const b of choices.children)b.setAttribute('aria-pressed',String(b.value===category))
           function append(){
             seen=0
             const start=grid.children.length
             entries.forEach(({src,label,category:group},i)=>{
               if(category&&category!==group)return
               seen++
               if(seen<=start||seen>limit)return
               const tile=el('button'),thumb=el('img')
               tile.type='button';thumb.loading='lazy';thumb.alt=''
               thumb.referrerPolicy='no-referrer';thumb.onerror=()=>thumb.remove()
               thumb.src=src;tile.append(thumb,el('span',label||'사진 '+(i+1)))
               tile.onclick=()=>{opener=tile;show(i);expand()}
               grid.append(tile)
             })
             more.hidden=seen<=limit
             if(more.hidden)observer?.disconnect()
           }
           more.onclick=()=>{limit+=10;append()}
           append()
           if(!more.hidden&&win.IntersectionObserver){
             observer=new win.IntersectionObserver(events=>{if(events.some(e=>e.isIntersecting)&&!more.hidden)more.click()},{root:album})
             observer.observe(more)
           }
         }
         for(const key of ['',...new Set(entries.map(p=>p.category))]){
           const b=el('button',(key||'전체')+' '+entries.filter(p=>!key||p.category===key).length)
           b.type='button';b.value=key;b.onclick=()=>select(key);choices.append(b)
         }
         album.append(head,choices,grid,more);root.append(album);select('')
         album.onclose=()=>{if(root.isConnected)all.focus({preventScroll:true})}
       }
       album.showModal()
     }
   }
   function move(delta){
     const i=index+delta
     if(i>=0&&i<entries.length)show(i)
   }
   function expand(){
     if(viewer)return
     const dialog=el('dialog'),close=el('button','닫기')
     if(typeof dialog.showModal!=='function')return
     dialog.className='hn-photo-viewer'
     dialog.onkeydown=e=>{if(e.key==="Escape")e.stopPropagation();else if(!gallery.contains(e.target))gallery.onkeydown(e)}
     dialog.setAttribute('aria-label',name+' 사진 크게 보기')
     close.type='button';close.autofocus=true
     close.onclick=()=>dialog.close()
     const all=gallery.querySelector('.hn-photo-all');if(all)all.hidden=true
     const heading=el('header')
     heading.append(el('strong',name),close)
     root.append(dialog);dialog.append(heading,gallery);viewer=dialog
     dialog.onclose=()=>{
       if(all)all.hidden=false
       root.insertBefore(gallery,bar);dialog.remove();viewer=null;start=null
       if(root.isConnected)(album?.open&&opener?opener:photo.hidden?next:photo).focus({preventScroll:true})
       opener=null
     }
     dialog.showModal()
   }
   gallery.onkeydown=e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault();e.stopPropagation()
       const focused=doc.activeElement===photo
       move(e.key==='ArrowLeft'?-1:1)
       if(focused)photo.focus({preventScroll:true})
     }
   }
   gallery.ontouchstart=e=>{
     const t=e.touches[0]
     start=e.touches.length===1?{id:t.identifier,x:t.clientX,y:t.clientY}:null
   }
   gallery.ontouchcancel=()=>{start=null}
   gallery.ontouchend=e=>{
     const a=start;start=null
     if(!a||e.touches.length||win?.visualViewport?.scale>1.01)return
     const t=Array.from(e.changedTouches).find(t=>t.identifier===a.id)
     if(!t)return
     const dx=t.clientX-a.x,dy=t.clientY-a.y
     if(Math.abs(dx)>=50&&Math.abs(dx)>1.4*Math.abs(dy)){
       if(e.cancelable)e.preventDefault()
       move(dx<0?1:-1)
     }
   }
   function show(i){
     const {src,label,source}=entries[i]
     index=i
     const count=(i+1)+' / '+entries.length
     caption.textContent=[label,count].filter(Boolean).join(' · ')
     prev.disabled=i===0;next.disabled=i===entries.length-1
     credit.hidden=!source
     if(source)credit.href=source
     else credit.removeAttribute('href')
     const current=el('img')
     current.alt=[name,label||'사진'].filter(Boolean).join(' ')
     current.tabIndex=0;current.setAttribute('role','button')
     current.setAttribute('aria-label',current.alt+' 크게 보기 또는 닫기')
     current.onclick=()=>viewer?viewer.close():expand()
     current.onkeydown=e=>{
       if(e.key==='Enter'||e.key===' '){e.preventDefault();current.click()}
     }
     current.loading='lazy';current.referrerPolicy='no-referrer'
     current.onerror=()=>{
       if(photo!==current)return
       current.hidden=true
       caption.textContent=count+' · 사진을 불러올 수 없습니다.'
     }
     photo.replaceWith(current);photo=current;current.src=src
   }
   prev.onclick=()=>{if(index>0)show(index-1)}
   next.onclick=()=>{if(index<entries.length-1)show(index+1)}
   show(0)
 }else gallery.append(el('span','등록된 사진 없음'))
 root.append(gallery,bar);host.replaceChildren(root);return root
}

// One independent, lazy catalogue per detail. Remounting detaches pending results.
export function mountDetailCatalog(host,{title,load,source,sourceLabel='출처',empty='등록된 항목이 없습니다.',failure='불러오지 못했습니다. 다시 열어 주세요.'}){
 const doc=host.ownerDocument
 const el=(tag,text)=>{const node=doc.createElement(tag);if(text!=null)node.textContent=text;return node}
 const root=el('details'),summary=el('summary',title),body=el('div'),status=el('p')
 root.className='hn-detail-catalog'
 status.setAttribute('role','status')
 root.append(summary,status,body)
 const url=https(source)
 if(url){
   const link=el('a',sourceLabel)
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';root.append(link)
 }
 let busy=false,done=false
 root.ontoggle=async()=>{
   if(!root.open||busy||done)return
   busy=true;status.textContent='불러오는 중…'
   try{
     const {items,note}=await load()
     if(root.parentNode!==host)return
     if(!items.length){status.textContent=empty;return}
     const select=el('select'),panel=el('div')
     select.setAttribute('aria-label',title)
     for(const item of items)select.append(el('option',item.label))
     function render(){
       const item=items[select.selectedIndex],fields=el('dl'),media=el('div')
       for(const [key,value] of item.fields)fields.append(el('dt',key),el('dd',value))
       panel.replaceChildren(fields)
       if(item.photos?.length){
         panel.append(media)
         mountDetailTools(media,{name:item.label,photos:item.photos,photoGrid:true})
       }
     }
     select.onchange=render;body.replaceChildren(select,panel);render()
     summary.textContent=title+' ('+items.length+')';status.textContent=note||'';done=true
   }catch{body.replaceChildren();status.textContent=failure}
   finally{busy=false}
 }
 host.replaceChildren(root)
 return root
}

// Presentation only. The host supplies actions, labels and selection state.
export function createMediaCard(doc,{title,subtitle,value,image,alt='',fallback='사진 없음',actions=[]}){
 const el=(tag,text)=>{const node=doc.createElement(tag);if(text!=null)node.textContent=text;return node}
 const card=el('article'),media=el('div',fallback),body=el('div'),bar=el('div')
 card.className='hn-media-card';media.className='hn-media-cover';body.className='hn-media-body';bar.className='hn-media-actions'
 const url=https(image)
 if(url){
   const img=el('img')
   img.loading='lazy';img.decoding='async';img.alt=alt;img.referrerPolicy='no-referrer'
   img.onerror=()=>{media.textContent=fallback}
   media.replaceChildren(img);img.src=url
 }
 body.append(el('strong',title),el('small',subtitle),el('b',value))
 bar.append(...actions);card.append(media,body,bar)
 return card
}

export function createThumbnail(doc,src,alt=''){
 const frame=doc.createElement('span'),url=https(src)
 frame.className='hn-thumb'
 frame.textContent='사진 없음'
 if(url){
   const img=doc.createElement('img')
   img.alt=alt;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer'
   img.onerror=()=>img.remove()
   frame.append(img);img.src=url
 }
 return frame
}
