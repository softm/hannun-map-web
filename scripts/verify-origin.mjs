import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const commit = '2999fb4e5936b258dcdab7e13b4df4c463086eb5'
const phase2 = process.argv.includes('--phase2')
const phase3 = process.argv.includes('--phase3')
const phase4 = process.argv.includes('--phase4')
const ranges = phase4 ? [['care-list-view.js',5,6],['care-list-view.js',15,21]] : phase3 ? [
  ['index.html',991,991],
  ['map-marker-labels.js',6,7],
  ['map-marker-labels.js',19,25],
  ['map-marker-labels.js',40,42],
  ['map-experience.js',80,94],
  ['viewport-regions.js',60,70]
] : phase2 ? [
  ['care-location.js',4,49],
  ['care-navigation-link.js',3,21],
  ['care-data.js',5,21],
  ['naver-geocoder.js',19,47],
  ['naver-geocoder.js',223,306]
] : [
  ['care-popup-geometry.js', 3, 44],
  ['map-marker-placement.js', 3, 41],
  ['care-map-focus.js', 4, 5],
  ['care-mobile-focus.js', 4, 6],
  ['care-detail-layout.js', 112, 115],
  ['map-experience.js', 49, 78],
  ['map-experience.js', 646, 656],
  ['result-sort.js', 16, 20],
  ['viewport-regions.js', 6, 6],
  ['viewport-regions.js', 25, 32],
  ['viewport-regions.js', 60, 70]
]
const repo = process.argv[2]
if (!repo) throw Error('돌봄한눈 로컬 Git 저장소 경로를 지정하세요.')
const original = ranges.map(([file, start, end]) => {
  const raw = execFileSync('git', ['-C', repo, 'show', commit + ':' + file], { encoding: 'utf8' })
  return '// ' + file + ' L' + start + '-' + end + '\n' + raw.split('\n').slice(start - 1, end).join('\n')
}).join('\n') + '\n'
if (process.argv.includes('--print')) process.stdout.write(original)
else {
  assert.equal(readFileSync(new URL(phase4 ? '../tests/phase4.txt' : phase3 ? '../tests/phase3.txt' : phase2 ? '../tests/phase2.txt' : '../tests/original.txt', import.meta.url), 'utf8'), original)
  console.log('Verified', ranges.length, 'source ranges at', commit)
}
