import {execFileSync} from 'node:child_process'
import {test} from 'node:test'

test('new-route rejects old links and missing packaged files without a browser', () => {
  execFileSync('python3', ['-B', 'tests/new-route/test_sitecheck.py'], {stdio: 'inherit'})
  execFileSync(process.execPath, ['--check', 'tests/new-route/map.js'])
})
