import test from 'node:test'
import assert from 'node:assert/strict'
import {createMapReportPdf} from '../src/report.mjs'

test('comparison pages keep order, page headings, and a single briefing', async()=>{
  const pages=[]
  const doc={createElement(){
    const text=[]
    pages.push(text)
    return {getContext:()=>({fillText:s=>text.push(s),measureText:s=>({width:s.length*20}),fillRect(){},strokeRect(){}}),toBlob:done=>done(new Blob(['jpg']))}
  }}
  const items=Array.from({length:7},(_,i)=>({name:'장소'+(i+1)}))
  const pdf=await createMapReportPdf(doc,{title:'비교',comparison:true,items,
    fields:[{label:'구분',value:r=>r.name}],briefing:{sections:[{title:'안내',lines:['질문']} ]}})
  assert.equal(pdf.type,'application/pdf')
  assert.equal(pages.length,4)
  assert.deepEqual(pages.map(p=>p.filter(s=>/^\d+\. 장소/.test(s)).length),[3,3,1,0])
  assert.ok(pages[2].includes('7. 장소7'))
  assert.deepEqual(pages.flat().filter(s=>s.includes('질문')),['• 질문'])
})
