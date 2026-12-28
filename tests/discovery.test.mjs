import test from 'node:test';
import assert from 'node:assert/strict';
import {updateResultView,shouldFitResults} from '../src/discovery.mjs';
for(const intent of ['filter','reset','sort','refresh','area',undefined,'region','keyword','nationwide','location','selection']){
  test('camera intent '+intent,()=>{
    let calls=[];
    updateResultView(intent,()=>calls.push('cancel'),()=>calls.push('move'));
    const allow=['region','keyword','nationwide','location','selection'].includes(intent);
    assert.equal(shouldFitResults(intent),allow);
    assert.deepEqual(calls,allow?['cancel','move']:['cancel']);
  });
}
