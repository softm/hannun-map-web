import test from 'node:test'
import assert from 'node:assert/strict'
import {bindConditionIndicator} from '../templates/condition-indicator.mjs'
test('existing menu keeps label, action and breakpoint behavior',()=>{
 let change, label='검색', attached
 const media={matches:true,addEventListener(_,fn){change=fn},removeEventListener(){change=null}}
 const button={ownerDocument:{defaultView:{matchMedia:()=>media}},getAttribute:()=>label,setAttribute:(_,s)=>label=s,append(el){attached=el}}
 const ui=bindConditionIndicator(button,()=>({classList:{add(){}},style:{},remove(){attached=null}}))
 for(const opt of [{active:false},{active:true,map:false},{active:true,search:false},{active:true,expanded:true}]){
   ui.update(opt); assert.equal(attached.style.display,'none')
 }
 ui.update({active:true}); assert.equal(attached.style.display,'block');assert.match(label,/조회 조건/)
 media.matches=false;change();assert.equal(label,'검색')
 ui.destroy(); assert.equal(attached,null);assert.equal(change,null)
})
