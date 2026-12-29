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
