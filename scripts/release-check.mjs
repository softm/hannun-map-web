// Local verification only. Never publishes or creates a tag.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import * as api from '../src/index.mjs'
const manifestUrl=new URL('../release/0.4.30.json',import.meta.url)
const root=new URL('../',import.meta.url)
const read=path=>readFileSync(new URL(path,root))
const pkg=JSON.parse(read('package.json'))
const paths=['package.json',...readdirSync(new URL('src/',root)).sort().map(f=>'src/'+f)]
const hash=(b,algorithm)=>createHash(algorithm).update(b).digest('hex')
const entries=Object.fromEntries(paths.map(path=>{
 const b=read(path);return [path,{bytes:b.length,sha256:hash(b,'sha256'),gitBlob:hash(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1')}]
}))
const current={version:pkg.version,publicExports:Object.keys(api).sort(),files:entries}
assert.equal(pkg.version,'0.4.30');assert.equal(pkg.private,true)
assert.deepEqual(pkg.exports,{'.':'./src/index.mjs','./ui.css':'./src/ui.css'})
assert.deepEqual(pkg.files,['src'])
if(process.argv.includes('--write'))writeFileSync(manifestUrl,JSON.stringify(current,null,2)+'\n')
else assert.deepEqual(current,JSON.parse(readFileSync(manifestUrl)), 'Release manifest drift: explicitly review then regenerate')
const [pack]=JSON.parse(execFileSync('npm',['pack','--dry-run','--json','--ignore-scripts'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,pkg.version)
const packed=pack.files.map(f=>f.path).sort()
assert.deepEqual(packed,[...paths,'README.md'].sort(),'Unexpected packaged file or missing runtime asset')
console.log('Release verified:',pkg.version,Object.keys(api).length,'exports,',paths.length,'locked files, private pack dry-run',pack.size,'bytes')
