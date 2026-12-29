import test from 'node:test'
import assert from 'node:assert/strict'
import {mountDetailTools} from '../src/index.mjs'
test('mixed photos retain attribution and ignore stale failures',()=>{
 const doc={createElement:()=>({children:[],querySelector(){return null},querySelectorAll(){return []},remove(){this.parent.children=this.parent.children.filter(v=>v!==this)},append(...nodes){this.children.push(...nodes);for(const n of nodes)n.parent=this},setAttribute(){},removeAttribute(k){delete this[k]},replaceWith(n){const a=this.parent.children;a[a.indexOf(this)]=n;n.parent=this.parent}})}
 const host={ownerDocument:doc,replaceChildren(){}}
 const a='https://example.org/a',b='https://example.org/b'
 const root=mountDetailTools(host,{photos:[null,'javascript:bad',{url:a,label:'객실',source:b},a,b]})
 const gallery=root.children[0], [photo,prev,caption,next,credit]=gallery.children
 assert.equal(credit.href,b);assert.equal(caption.textContent,'객실 · 1 / 2')
 next.onclick();photo.onerror()
 assert.equal(caption.textContent,'2 / 2');assert.ok(credit.hidden)
 gallery.children[0].onerror()
 assert.equal(gallery.children[0].src,a);assert.equal(credit.href,b)
 assert.ok(prev.hidden&&next.hidden);assert.equal(caption.textContent,'객실')
 gallery.children[0].onerror();assert.ok(!root.children.includes(gallery))
 const noImages=mountDetailTools(host,{photos:[]})
 assert.equal(noImages.children.length,1)
 const single=mountDetailTools(host,{photos:[a],photoGrid:true}).children[0]
 assert.ok(single.children[1].hidden&&single.children[2].hidden&&single.children[3].hidden)
 assert.equal(single.children.length,5)
})

test('gallery swipe ignores vertical and zoomed gestures and supports arrows',()=>{
 const doc={defaultView:{visualViewport:{scale:1}},createElement:()=>({children:[],querySelector(){return null},querySelectorAll(){return []},remove(){this.parent.children=this.parent.children.filter(v=>v!==this)},append(...nodes){this.children.push(...nodes);for(const n of nodes)n.parent=this},setAttribute(){},removeAttribute(k){delete this[k]},replaceWith(n){const a=this.parent.children;a[a.indexOf(this)]=n;n.parent=this.parent}})}
 const host={ownerDocument:doc,replaceChildren(){}}
 const a='https://example.org/a',b='https://example.org/b'
 const g=mountDetailTools(host,{photos:[a,b]}).children[0]
 const swipe=y=>{
   g.ontouchstart({touches:[{identifier:1,clientX:100,clientY:0}]})
   g.ontouchend({touches:[],changedTouches:[{identifier:1,clientX:10,clientY:y}]})
 }
 swipe(150);assert.equal(g.children[0].src,a)
 doc.defaultView.visualViewport.scale=2;swipe(0);assert.equal(g.children[0].src,a)
 doc.defaultView.visualViewport.scale=1;swipe(0);assert.equal(g.children[0].src,b)
 g.onkeydown({key:'ArrowLeft',preventDefault(){},stopPropagation(){}})
 assert.equal(g.children[0].src,a)
})
