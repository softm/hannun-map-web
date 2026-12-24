// Browser report preview; users choose Print/Save as PDF. No remote service or private data upload.
export function openMapReport(doc,{title,items,fields,note='',comparison=false}){
  if(!items.length)return null
  doc.querySelector('.hn-report')?.remove()
  const dialog=doc.createElement('dialog');dialog.className='hn-report';dialog.dataset.comparison=String(comparison)
  const el=(tag,text)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=String(text);return e}
  const header=el('header'),heading=el('h2',title),print=el('button','인쇄 / PDF 저장'),close=el('button','닫기')
  dialog.setAttribute('aria-label',title);print.type=close.type='button';print.onclick=()=>doc.defaultView.print();close.onclick=()=>dialog.close()
  header.append(heading,print,close);dialog.append(header,el('p','작성일: '+new Date().toLocaleDateString('ko-KR')))
  const scroll=el('div');scroll.className='hn-report-scroll';const table=el('table'),head=el('thead'),tr=el('tr')
  tr.append(el('th','항목'));for(const item of items)tr.append(el('th',item.name));head.append(tr);table.append(head)
  const body=el('tbody')
  for(const field of fields){const row=el('tr');row.append(el('th',field.label));for(const item of items){const val=field.value(item);row.append(el('td',val==null||String(val).trim()===''?'정보 없음':val))}body.append(row)}
  table.append(body);scroll.append(table);dialog.append(scroll);if(note)dialog.append(el('p',note))
  doc.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return dialog
}
