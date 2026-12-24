import test from 'node:test'
import assert from 'node:assert/strict'
import {mountDetailTools} from '../src/index.mjs'
test('mixed photos retain attribution and ignore stale failures',()=>{
 const doc={createElement:()=>({children:[],append(...nodes){this.children.push(...nodes);for(const n of nodes)n.parent=this},setAttribute(){},removeAttribute(k){delete this[k]},replaceWith(n){const a=this.parent.children;a[a.indexOf(this)]=n;n.parent=this.parent}})}
 const host={ownerDocument:doc,replaceChildren(){}}
 const a='https://example.org/a',b='https://example.org/b'
 const root=mountDetailTools(host,{photos:[null,'javascript:bad',{url:a,label:'객실',source:b},a,b]})
 const gallery=root.children[0], [photo,prev,caption,next,credit]=gallery.children
 assert.equal(credit.href,b);assert.equal(caption.textContent,'객실 · 1 / 2')
 next.onclick();photo.onerror()
 assert.equal(caption.textContent,'2 / 2');assert.ok(credit.hidden)
 gallery.children[0].onerror();assert.match(caption.textContent,/불러올/)
 prev.onclick();assert.equal(gallery.children[0].src,a)
})
