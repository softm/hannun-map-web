import {test} from 'node:test'
import assert from 'node:assert/strict'
import {copyFile,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {group,row,metric,link} from '../adapters/entity-workspace.mjs'

test('adapter retains zero, drops missing values, and accepts only https and phone actions',()=>{
  const g=group('id','heading','title',[row('zero',0),row('none',null),row('space',' '),null])
  assert.deepEqual(g.rows.map(r=>r.value),[0])
  assert.equal(metric('count','count',0).display,0)
  for(const uri of ['','javascript:void(0)','data:text/plain,hi','tel:123','tel:0*12345678','https://a:b@example.org','http://example.org']){
    assert.equal(link('unsafe','link',uri),undefined)
  }
  for(const uri of ['https://example.org','tel:0212345678'])assert.equal(typeof link('go','link',uri).run,'function')
})

test('alternate route keeps runtime configuration and root bytes, detects drift and duplicate bases',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'entity-route-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const at=name=>join(dir,name)
  const read=name=>readFile(at(name),'utf8')
  const write=(name,body)=>writeFile(at(name),body)
  await copyFile(new URL('../adapters/route.mjs',import.meta.url),at('route.mjs'))
  const outputs={}
  for(const name of ['entity.css','entity.mjs']){
    await write(name,name)
    outputs[name]=createHash('sha256').update(name).digest('hex')
  }
  await write('map.lock.json',JSON.stringify({version:'0.4.67',outputs}))
  const source='<html lang="ko"><head><meta name="robots" content="index"></head><body><script src="./app.js?v=123"></script></body></html>'
  await write('index.html',source)
  const {buildEntityRoute}=await import(pathToFileURL(at('route.mjs')))
  const build=()=>buildEntityRoute(dir,'#167858')
  await build()
  assert.equal(await read('index.html'),source)
  const html=await read('new/index.html')
  assert.equal(html.match(/name="robots"/g).length,1)
  assert.match(html,/noindex,nofollow/)
  assert.match(html,/<base href="\.\.\/">/)
  assert.match(html,/app\.js\?v=123/)
  for(const [name,hash] of Object.entries(outputs)){
    const file='entity-0.4.67-'+hash.slice(0,12)+'.'+name.split('.')[1]
    assert.ok(html.includes('./new/'+file))
    assert.equal(await read('new/'+file),name)
  }
  await write('index.html',html)
  await assert.rejects(build)
  await write('index.html',source)
  await write('entity.css','drift')
  await assert.rejects(build,/entity.css/)
})
