import { createSheetState, fit, visibleRect } from '../src/index.mjs'
const [map, safe, pin, label, panel] = ['map','safe','pin','label','panel'].map(id=>document.getElementById(id))
const sheet = createSheetState()
const modes = document.querySelectorAll('[data-mode]')
let x=.5, y=.34, start
function place(el,left,top) {
  el.style.left=left+'px'
  el.style.top=top+'px'
}
function draw() {
  const w=map.clientWidth, h=map.clientHeight
  const height=Math.round(h*({focus:0,map:.19,split:.36,list:.65}[sheet.state()]))
  panel.hidden=!height
  panel.style.height=height+'px'
  const bounds={left:0,top:0,width:w,height:h,right:w,bottom:h}
  const block={...bounds,top:h-height,height}
  const area=visibleRect(bounds,block,{top:16,left:16,right:16,bottom:16,gap:12})
  place(safe,area.left,area.top)
  safe.style.width=area.width+'px'
  safe.style.height=area.height+'px'
  const cx=Math.max(11,Math.min(w-11,x*w)), cy=Math.max(11,Math.min(h-11,y*h))
  const marker={left:cx-11,top:cy-11,width:22,height:22,right:cx+11,bottom:cy+11}
  place(pin,marker.left,marker.top)
  const source={left:cx-52,right:cx+52,top:cy-55,bottom:cy-21,width:104,height:34}
  const result=fit([source],marker,bounds,[block])
  label.hidden=!result
  if(result) place(label,result.rect.left,result.rect.top)
  for(const button of modes) button.setAttribute('aria-pressed',button.dataset.mode===sheet.state())
  const side={top:'위',right:'오른쪽',bottom:'아래',left:'왼쪽'}[result?.side]
  document.querySelector('#layout-status').textContent='라벨 '+(side||'숨김')+' · 표시 영역 '+Math.round(area.width)+' × '+Math.round(area.height)+' px'
}
map.onclick=e=>{
  if(e.target!==map)return
  x=e.offsetX/map.clientWidth
  y=e.offsetY/map.clientHeight
  draw()
}
map.onkeydown=e=>{
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!move)return
  e.preventDefault()
  x=Math.min(1,Math.max(0,x+move[0]*.05))
  y=Math.min(1,Math.max(0,y+move[1]*.05))
  draw()
}
panel.onpointerdown=e=>{start=e.clientY;panel.setPointerCapture(e.pointerId)}
panel.onpointercancel=()=>{start=undefined}
panel.onpointerup=e=>{if(start!==undefined)sheet.drag(e.clientY-start);start=undefined;draw()}
for(const button of modes)button.onclick=()=>{sheet.set(button.dataset.mode);draw()}
document.querySelector('#back').onclick=()=>{sheet.back();draw()}
new ResizeObserver(draw).observe(map)
draw()
import './services.mjs'
import './viewport.mjs'
