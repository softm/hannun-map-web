import {loadNaverSdk,createNaverAdapter,mountMapUI,gridCluster} from '../src/index.mjs'

const point={lat:37.5665,lng:126.978}
const rows=Array.from({length:16},(_,i)=>({id:String(i+1),name:'가상 장소 '+(i+1),point:{lat:point.lat+i*.002,lng:point.lng+i*.002}}))
const form=document.querySelector('#connect'),message=document.querySelector('#message'),host=document.querySelector('#map-root')
let ui
form.addEventListener('submit',async e=>{
  e.preventDefault()
  const input=document.querySelector('#key'),key=input.value.trim()
  input.value='';form.querySelector('button').disabled=true
  try{
    ui?.destroy()
    const maps=await loadNaverSdk({key,geocoder:false})
    ui=mountMapUI(host,{
      title:'한눈 지도',createMap:canvas=>createNaverAdapter({maps,host:canvas,center:point,zoom:12}),
      cluster:gridCluster(),source:()=>({items:rows}),
      menu:[
        {label:'예제 위치 표시',run:app=>app.setLocation(point)},
        {label:'내 위치 표시',run:app=>navigator.geolocation?.getCurrentPosition(p=>app.setLocation({lat:p.coords.latitude,lng:p.coords.longitude}),()=>app.toast('위치 권한을 확인하세요'))},
        {label:'위치 해제',run:app=>app.setLocation(null)}
      ]
    })
    await ui.ready
    message.textContent='첫 지도 타일 로딩 완료 · 실제 위치 요청은 메뉴에서 실행합니다.'
    form.hidden=true;form.style.display='none'
    await ui.search()
  }catch{ui?.destroy();ui=null;message.textContent='지도 연결 실패 · 공개 Client ID와 등록 웹 주소를 확인하세요.';form.querySelector('button').disabled=false}
})
