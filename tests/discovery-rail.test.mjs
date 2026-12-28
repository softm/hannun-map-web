import test from 'node:test';
import assert from 'node:assert/strict';
import {districtName,readSearchArea,writeSearchArea} from '../src/discovery-rail.mjs';
test('share the applied rectangle independently from marker count or display size',()=>{
 const params=new URLSearchParams('q=강남');
 const area={south:37.4,west:126.99,north:37.55,east:127.1};
 writeSearchArea(params,area);
 assert.deepEqual(readSearchArea(params.get('area')),area);
 writeSearchArea(params,null);
 assert.equal(params.get('area'),null);
 assert.equal(params.get('q'),'강남');
});
test('invalid link never replaces the default viewport',()=>{
 for(const v of [null,'','0,1,0,2','37,127,38,126','34,128,NaN,129','1,2,3,181','1,2,3,4,5'])assert.equal(readSearchArea(v),null);
});
test('district names preserve nested districts',()=>{
 assert.equal(districtName('경기도 수원시 영통구 광교로'),'수원시 영통구');
 assert.equal(districtName('서울특별시 강남구 테헤란로'),'강남구');
});
