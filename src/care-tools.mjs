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
  function update(rows,nodes){
    current=rows.map(care.record)
    const stats=care.metrics?.(rows)||[]
    facts.replaceChildren(...[['표시',rows.length+'건'],...stats].map(([label,value])=>{
      const cell=el('span','',label+' ');cell.append(el('b','',value));return cell
    }))
    shareList.disabled=!rows.length
    shareList.title='현재 표시된 '+rows.length+'건 공유'
  }
  return {update}
}
