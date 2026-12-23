// Run immutable 0.4.1 tests and samples against candidate runtime; never edit the reference.
import assert from 'node:assert/strict'
import {readFileSync,cpSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import * as current from '../src/index.mjs'
const root=new URL('../',import.meta.url)
const baseline=resolve(process.argv[2]??'.compat-041')
const lock=JSON.parse(readFileSync(new URL('../release/compat-0.4.1.json',import.meta.url)))
for(const [path,sha] of Object.entries(lock.files)){
 const b=readFileSync(join(baseline,path))
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,'Reference mismatch: '+path)
}
const previous=await import(pathToFileURL(join(baseline,'src/index.mjs')).href)
assert.deepEqual(Object.keys(previous).sort(),lock.publicExports)
for(const name of lock.publicExports)assert.equal(typeof current[name],typeof previous[name],name)
const mapView={width:400,height:300,zoom:13,center:{lat:37.5,lng:127.5},bounds:{west:127,south:37,east:128,north:38}}
const source=()=>({items:[{id:'001',name:'inside',point:{lat:37.5,lng:127.5}},{id:'002',name:'outside',point:{lat:36,lng:126}}]})
const harness=api=>api.createMapController({source,map:{view:()=>mapView,project:()=>({x:40,y:40}),patch(){},setView(){},on:()=>()=>{}}})
const a=harness(previous),b=harness(current)
try{
 await a.search({text:'old'});a.select('001');a.setListState({mode:'list',listView:'compact',scrollTop:20})
 const snapshot=a.snapshot()
 await b.restore(snapshot);assert.deepEqual(b.snapshot(),snapshot)
 const result=await b.search({text:'old'});assert.deepEqual(result.items.map(x=>x.id),['001'],'Legacy viewport filtering')
 const back=await a.restore(b.snapshot());assert.deepEqual(back.items.map(x=>x.id),['001'],'Legacy rollback snapshot')
}finally{a.destroy();b.destroy()}
const work=mkdtempSync(join(tmpdir(),'hannun-041-compat-'))
try{
 for(const dir of ['examples','tests'])cpSync(join(baseline,dir),join(work,dir),{recursive:true})
 cpSync(new URL('src/',root),join(work,'src'),{recursive:true})
 execFileSync(process.execPath,['--test'],{cwd:work,stdio:'inherit'})
 if(process.argv.includes('--browser')){
  mkdirSync(join(work,'.screenshots'),{recursive:true})
  for(const script of ['tests/demo.py','tests/ui.py'])execFileSync('python3',[script],{cwd:work,stdio:'inherit'})
  cpSync(join(work,'.screenshots'),new URL('.screenshots/compat-041/',root),{recursive:true})
 }
 console.log('0.4.1 compatibility passed:',lock.commit,lock.publicExports.length,'retained exports')
}finally{rmSync(work,{recursive:true,force:true})}
