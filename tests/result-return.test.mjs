import test from 'node:test';
import assert from 'node:assert/strict';
import {createResultReturn} from '../src/index.mjs';
function fixture(){
 const frame=[];
 const port={scrollTop:1417,scrollLeft:2,contains:e=>!!e,isConnected:true,getBoundingClientRect:()=>({top:200}),ownerDocument:{defaultView:{requestAnimationFrame:cb=>frame.push(cb)}}};
 const row={getBoundingClientRect:()=>({top:1941-port.scrollTop})};
 return {frame,port,row};
}
test('keep the original anchor through next, refresh and return; never resurrect filtered IDs',()=>{
 const {port,row,frame}=fixture(), bookmark=createResultReturn();
 const rows=Array.from({length:60},(_,i)=>({id:i===9?'CV002057':String(i).padStart(2,'0')}));
 assert.ok(bookmark.capture(rows,'CV002057',port,row));
 port.scrollTop=1608;
 assert.equal(bookmark.capture(rows,'12',port,row),false);
 const refreshed=rows.toReversed().map(r=>({...r,live:true}));
 const sorted=bookmark.order(refreshed);
 assert.deepEqual(sorted.map(x=>x.id),rows.map(x=>x.id));
 assert.ok(sorted[9].live);
 assert.deepEqual(bookmark.order([{id:'xx'},{id:'09'},{id:'00'}]).map(x=>x.id),['00','xx','09']);
 assert.ok(bookmark.restore(port,id=>id==='CV002057'?row:null));
 assert.equal(port.scrollTop,1417);
 port.scrollTop=0;frame[0]();assert.equal(port.scrollTop,1417);
 assert.equal(bookmark.order(refreshed),refreshed);
});
test('cancel a stale correction when the user starts a new search',()=>{
 const {port,row,frame}=fixture(), state=createResultReturn();
 assert.equal(state.capture([{id:'01'}],'1',port,row),false);
 state.capture([{id:'01'}],'01',port,row);state.restore(port,()=>row);
 state.reset();port.scrollTop=0;frame[0]();assert.equal(port.scrollTop,0);
});
test('retained order uses fresh records and follows next, then previous, then empty',()=>{
 const {port,frame}=fixture(),r=createResultReturn(), ids=['01','02','03','04'], rows=ids.map(id=>({id}));
 let focused,items=new Map(ids.map((id,index)=>[id,{id,focus:()=>focused=id,
   getBoundingClientRect:()=>({top:320+index*100-port.scrollTop})}]));
 const find=id=>items.get(id);
 port.hasAttribute=()=>true;port.focus=()=>focused='empty';
 r.capture(rows,'02',port,find('02'));items.delete('02');
 r.restore(port,find,{retain:true,focus:row=>row});
 assert.equal(focused,'03');assert.ok(r.retained);assert.equal(r.active,false);
 const fresh=[{id:'04'},{id:'05'},{id:'01',value:0}];
 assert.deepEqual(r.order(fresh),[fresh[2],fresh[0],fresh[1]]);
 items.delete('03');items.delete('04');r.reapply(port,find);assert.equal(focused,'01');
 items.clear();r.reapply(port,find);assert.equal(focused,'empty');
 r.reset();port.scrollTop=19;frame[0]();assert.equal(port.scrollTop,19);assert.equal(r.order(fresh),fresh);
});
test('retained position does not steal focus from the next search',()=>{
 const {port,row}=fixture(),r=createResultReturn();
 port.contains=x=>x===row;
 port.ownerDocument.activeElement={tagName:'INPUT'};
 r.capture([{id:'x'}],'x',port,row);
 r.restore(port,()=>row,{retain:true,focus:()=>assert.fail('search must keep focus')});
 r.reapply(port,()=>row);r.reset();assert.equal(r.reapply(port,()=>row),false);
});
