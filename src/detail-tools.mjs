import {mapIcon} from './icons.mjs'
const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
export function mountDetailTools(host,{name='',address='',officialUrl='',photos=[],onShare,onReport,onExpand,onStatus=()=>{}}={}){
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
   images.set(src,{src,label:String(item?.label||'').trim(),source:https(item?.source)})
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
     const heading=el('header')
     heading.append(el('strong',name),close)
     root.append(dialog);dialog.append(heading,gallery);viewer=dialog
     dialog.onclose=()=>{
       root.insertBefore(gallery,bar);dialog.remove();viewer=null;start=null
       if(root.isConnected)(photo.hidden?credit:photo).focus({preventScroll:true})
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
