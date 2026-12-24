// Consumer-side integrity verification. Run with manifest from reviewed pinned commit.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
const [manifestFile,dir]=process.argv.slice(2)
assert.ok(manifestFile&&dir,'Usage: node verify-vendor.mjs <reviewed manifest.json> <vendored repository root>')
const manifest=JSON.parse(readFileSync(manifestFile,'utf8')),root=resolve(dir)
const allowed=['package.json',...readdirSync(join(root,'src')).map(f=>'src/'+f)].sort()
assert.deepEqual(Object.keys(manifest.files).sort(),allowed,'Unexpected/missing runtime file')
for(const path of allowed){
 assert.ok(path==='package.json'||/^src\/[a-z-]+\.(mjs|css)$/.test(path)||['src/pretendard-variable.woff2','src/pretendard-license.txt'].includes(path),'Unexpected path: '+path)
 const b=readFileSync(join(root,path)),entry=manifest.files[path]
 assert.equal(b.length,entry.bytes,path+' size')
 assert.equal(createHash('sha256').update(b).digest('hex'),entry.sha256,path+' SHA-256')
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),entry.gitBlob,path+' Git blob')
}
const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'))
assert.equal(pkg.version,manifest.version)
console.log('Vendor verified:',manifest.version,allowed.length,'files')
