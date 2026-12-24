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
