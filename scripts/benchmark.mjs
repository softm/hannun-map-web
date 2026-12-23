import assert from 'node:assert/strict'
import {createMapController,gridCluster} from '../src/index.mjs'
const view={bounds:{west:126,east:128,south:36,north:38},width:1200,height:800,zoom:14}
const map={view:()=>view,on:()=>()=>{},patch(){},project:({lat,lng})=>({x:(lng-126)*600,y:(38-lat)*400})}
const percentile=(a,q)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*q)-1].toFixed(2)
const stats=a=>percentile(a,.5)+'/'+percentile(a,.95)
console.log('rows | raw p50/p95 ms | repeated p50/p95 ms | clustered p50/p95 ms | groups')
for(const count of [0,1,217,500,501,1000,5000,10000,20000]){
  const items=Array.from({length:count},(_,i)=>({id:String(i),name:'장소 '+i,point:{
    lng:126.001+(i%200)/100,lat:36.001+Math.floor(i/200)/50
  }}))
  const raw=[],repeat=[],clustered=[]
  let groups
  for(let run=0;run<11;run++) {
    for(const cluster of [undefined,gridCluster()]){
      const c=createMapController({map,source:()=>({items}),cluster})
      let t=performance.now()
      const a=await c.search()
      const elapsed=performance.now()-t
      assert.equal(a.count,count)
      assert.equal(a.dense,count>500)
      if(cluster){
        groups=a.groups.size
        clustered.push(elapsed)
        assert.equal([...a.groups.values()].reduce((sum,g)=>sum+g.ids.length,0),count)
      }else{
        assert.equal(a.patch.add.length,count)
        raw.push(elapsed)
        t=performance.now()
        const b=await c.research()
        repeat.push(performance.now()-t)
        assert.deepEqual(b.patch,{add:[],remove:[],update:[]})
      }
      c.destroy()
    }
  }
  console.log(count,stats(raw),stats(repeat),stats(clustered),groups)
}
