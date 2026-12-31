import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import * as T from 'three';
import {palace,tower} from './architecture36.js';
import {quarter} from './quarters36.js';
const script=await readFile('../../docs/js/climate36.js','utf8');
const storage=new Map();
let ms=100,clock=0;
const ctx={
 window:{},document:{createElement:()=>({}),head:{append(){}}},
 matchMedia:()=>({matches:false}),performance:{now:()=>ms},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
};
runInNewContext(script,ctx);
const air=ctx.window.Air36;
air.init('A',()=>clock);
const lights=new Set(),weather=new Set(),seasons=new Set();
for(let minute=0;minute<4*1440;minute++){
 clock=minute*60000;
 const s=air.state();
 assert.ok(s.night>=0&&s.night<=1&&s.dusk>=0&&s.dusk<=1);
 assert.equal(s.season,['spring','summer','autumn','winter'][Math.floor(minute/1440)]);
 if(minute%6===0)assert.equal(s.light,['day','dusk','night','dawn'][Math.floor((minute%24)/6)]||'day',
  'unexpected lighting at '+minute+' minutes')
 lights.add(s.light);weather.add(s.weather);seasons.add(s.season)
}
assert.equal(lights.size,4);assert.equal(weather.size,6);assert.equal(seasons.size,4);
air.remember({self:{land:0},now:1});
ms+=720000;
assert.equal(air.state().light,'night');
assert.equal(air.home,0);
air.init('B',()=>clock);assert.equal(air.home,null);
air.remember({self:{land:4},now:1});assert.equal(air.home,null);
air.init('A',()=>clock);assert.equal(air.home,0);
const lands=[0,1,2,3,5,6,7,8],forms=new Set();
const names='sawmill farm windmill quarry mast tower warehouse academy generator mine infirmary market alliance command workshop tavern post shipyard house'.split(' ');
let checked=0;
function check(model){
 const box=new T.Box3().setFromObject(model);
 const size=box.getSize(new T.Vector3()).toArray();
 assert.ok(size.every(x=>Number.isFinite(x)&&x>0&&x<20),model.name);
 ++checked;
 return size.map(x=>x.toFixed(3)).join()
}
for(const id of lands){
 air.remember({self:{land:id},now:1});assert.equal(air.land(),id);
 forms.add(check(palace(T,id,5)));
 for(const gate of [true,false])check(tower(T,id,gate));
 for(const lv of [1,3,25]){
  check(palace(T,id,lv));
  for(const name of names)check(quarter(T,id,name,lv))
 }
}
assert.equal(forms.size,lands.length);
console.log('Four days of clock transitions, home selection and '+checked+' geometry checks passed.');
