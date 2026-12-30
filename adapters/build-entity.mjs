// Generate the opt-in distributable only. Pass a separate service scripts/entity directory.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const root=new URL('../',import.meta.url),out=resolve(process.argv[2])
const base=pathToFileURL(resolve(process.argv[3])+'/')
const commit='88b9397cce0d980438726dbb5631d24aa1fe8282'
const head=cwd=>execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim()
assert.equal(head(base),commit,'Please use a detached checkout of the 0.4.67 release')
const read=name=>readFileSync(new URL(name,root))
const pinned=name=>readFileSync(new URL(name,base))
const sha=b=>createHash('sha256').update(b).digest('hex')
const manifest=read('release/0.4.67.json')
const adapter=head(root)
assert.match(adapter,/^[a-f0-9]{40}$/)
for(const [name,entry] of Object.entries(JSON.parse(manifest).files))assert.equal(sha(pinned(name)),entry.sha256,name)
assert.equal(execFileSync('esbuild',['--version'],{encoding:'utf8'}).trim(),'0.27.2')
const outputs={}
mkdirSync(out,{recursive:true})
const put=(name,data)=>{writeFileSync(resolve(out,name),data);outputs[name]=sha(data)}
put('entity.mjs',execFileSync('esbuild',['--bundle','--format=esm','--target=es2021','--charset=utf8','--minify'],{cwd:new URL('src/',base),input:read('adapters/entity-workspace.mjs')}))
put('entity.css',Buffer.concat([pinned('src/entity.css'),read('adapters/entity-workspace.css')]))
put('route.mjs',read('adapters/route.mjs'))
writeFileSync(resolve(out,'map.lock.json'),JSON.stringify({
  repo:'softm/hannun-map-web',version:'0.4.67',commit,
  manifestHash:sha(manifest),adapter,outputs
},null,2)+'\n')
