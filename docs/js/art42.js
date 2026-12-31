// Art catalogue: stable game IDs map to original medieval portrait sheets.
// Only rendering is changed: captain ownership, avatar indices and ranks stay intact.
;(()=>{
'use strict';
const groups=[
 Array.from({length:16},(_,i)=>'sky'+(i+7)),
 Array.from({length:16},(_,i)=>'sky'+(i+23)),
 ['sky39','sky40','sky41','sky42','sky45','sky46','sky47','sky48','sky49','sky50','realm1','realm2','realm3','realm4','realm5','realm6'],
 ['realm7','realm8']
];
const core=new Set(['nika','bram','iva','tikhon','klim','mira','maren','yara','lea','baker','roland','eira','orhan','astrid','marshal','queen']);
const slots=new Map(groups.flatMap((list,j)=>list.map((id,i)=>[id,{file:'kv/cap/catalog42_'+String.fromCharCode(97+j)+'.webp',pos:(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%'}])));
const avatar=['eagle','fox','dragon','owl','lion','wolf','octopus','dolphin'];
const hero=['roland','eira','orhan','astrid'];
const unit=['troop_infantry','troop_cavalry','troop_archer','troop_siege'];
function paint(el,id){
 if(!el)return false;
 if(!core.has(id)&&!slots.has(id))return false;
 const p=slots.get(id);
 el.classList.add('harbor-art','portrait-art42');
 el.style.setProperty('--harbor-art','url("'+(p?p.file:'kv/cap/'+id+'.webp')+'")');
 el.style.setProperty('--portrait-size42',p?'400% 400%':'cover');
 el.style.setProperty('--portrait-pos42',p?p.pos:'center');
 return true
}
window.CrownArt42={paint,has:id=>core.has(id)||slots.has(id),avatar,hero,unit,catalog:[...core,...slots.keys()]};
})();
