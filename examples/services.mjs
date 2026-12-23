import { loadNaverSdk, createLocation, createDataLoader, createGeocoder,
  navigationLinks, armNavigationFallback } from '../src/index.mjs'

const el = id => document.getElementById(id)
const status = el('status')
const locationClient = createLocation()
const rows = [
  {roadAddress:'한눈로 12',x:'127.01',y:'37.51'},
  {roadAddress:'한눈로 20',x:'127.02',y:'37.52'}
]
const mock = {
  LatLng:class { constructor(lat,lng){Object.assign(this,{lat,lng})} },
  Service:{
    Status:{OK:200},OrderType:{ROAD_ADDR:'roadaddr',ADDR:'addr'},
    geocode({query},cb) {
      cb(200,{v2:{addresses:rows.filter(row=>row.roadAddress.includes(query))}})
    },
    reverseGeocode({coords},cb) {
      const row=rows.find(r=>Number(r.x)===coords.lng)
      cb(200,{v2:{results:[{name:'roadaddr',region:{area1:{name:'예시시'}},land:{name:row.roadAddress}}]}})
    }
  }
}
let geo=createGeocoder(mock), selected, cancel, revision=0
function run(id,action) {
  const target=el(id)
  target.addEventListener(target.tagName==='FORM'?'submit':'click',async e=>{
    e.preventDefault()
    const token=++revision
    status.textContent='처리 중…'
    try { await action(()=>revision===token) }
    catch(error) { if(token===revision) status.textContent=error.message }
  })
}
function reset() {
  selected=null
  el('results').replaceChildren()
  el('reverse').disabled=true
  el('route').hidden=true
  cancel?.()
}
run('sdk',async current=>{
  const maps=await loadNaverSdk({key:el('key').value.trim()})
  if(!current())return
  geo=createGeocoder(maps)
  reset()
  el('source').textContent='네이버 지도 · 실시간 주소 검색'
  status.textContent='연결 완료'
  el('address').value=''
})
run('lookup',async current=>{
  reset()
  const found=await geo.searchAddresses(el('address').value)
  if(!current())return
  status.textContent='검색 결과 '+found.length+'건'
  for(const item of found) {
    const button=document.createElement('button')
    button.textContent=item.label
    button.onclick=()=>{
      ++revision
      cancel?.()
      selected=item.point
      status.textContent=selected.lat+', '+selected.lng
      el('reverse').disabled=false
      const route=el('route')
      const link=navigationLinks({name:item.label,point:selected},{ua:navigator.userAgent,appName:location.origin})
      route.href=link.href
      route.hidden=false
      route.onclick=()=>{cancel?.();cancel=armNavigationFallback(link)}
    }
    el('results').append(button)
  }
})
run('reverse',async current=>{
  const result=await geo.reverseGeocode(selected.lat,selected.lng)
  if(current())status.textContent=result.address
})
run('locate',async current=>{
  const point=await locationClient.request({isCurrent:current})
  if(current())status.textContent='내 위치 '+point.lat.toFixed(5)+', '+point.lng.toFixed(5)
})
const loader=createDataLoader({maxEntries:0})
for(const id of ['plain','gzip'])run(id,async current=>{
  const blob=new Blob([JSON.stringify(rows)])
  const bytes=id==='gzip'?await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob():blob
  const url=URL.createObjectURL(bytes)
  try {
    const data=await loader.load(url)
    if(current())status.textContent=(id==='gzip'?'GZIP':'JSON')+' · 연습 데이터 '+data.length+'건'
  } finally { URL.revokeObjectURL(url) }
})
