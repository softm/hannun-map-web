import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMapShareUrl,readMapShareUrl,createReturnStore} from '../src/index.mjs'
test('public share strips private state and validates only explicit filters',()=>{
 const opts={includeCenter:true,filterKeys:['region']}
 const href=createMapShareUrl('https://example.com/map?token=secret#private',{mode:'map',listView:'rows',center:{lat:37.123456,lng:127},zoom:12,id:'national:101',account:'secret',saved:['private'],filters:{region:'경기',query:'secret'}},opts)
 assert.ok(!href.includes('secret')&&!href.includes('private'))
 assert.deepEqual(readMapShareUrl(href,opts),{v:1,mode:'map',listView:'rows',id:'national:101',center:{lat:37.12346,lng:127},zoom:12,filters:{region:'경기'}})
 assert.equal(readMapShareUrl('https://example.com/?hn=bad'),null)
 assert.equal(readMapShareUrl(href).center,undefined)
})
test('account return is service scoped, expiring and one shot',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
 let now=100;const options={storage,now:()=>now,nonce:()=>String(now),ttl:10}
 const a=createReturnStore({...options,key:'a'}),b=createReturnStore({...options,key:'b'})
 const state={anchor:{id:'id'},detailId:'id',workspace:'saved'}
 let token=a.save(state)
 assert.equal(b.consume(token),null);assert.equal(a.consume('wrong'),null);assert.deepEqual(a.consume(token),state);assert.equal(a.consume(token),null)
 token=a.save(state);now+=11;assert.equal(a.consume(token),null)
})
