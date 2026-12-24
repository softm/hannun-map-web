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
 const images=[...new Set((Array.isArray(photos)?photos:[]).map(https).filter(Boolean))]
 const gallery=el('div');gallery.className='hn-photo-gallery'
 let index=0
 if(images.length){const photo=el('img');photo.alt=name+' 사진';photo.loading='lazy';photo.referrerPolicy='no-referrer';const caption=el('span');const prev=el('button','이전'),next=el('button','다음');prev.type=next.type='button'
 const show=()=>{photo.src=images[index];caption.textContent=(index+1)+' / '+images.length;prev.disabled=index===0;next.disabled=index===images.length-1}
 prev.onclick=()=>{if(index>0){index--;show()}};next.onclick=()=>{if(index<images.length-1){index++;show()}};photo.onerror=()=>{caption.textContent='사진을 불러올 수 없습니다.'};gallery.append(photo,prev,caption,next);show()
 }else gallery.append(el('span','등록된 사진 없음'))
 root.append(gallery,bar);host.replaceChildren(root);return root
}
