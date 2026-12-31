// Canvas budgets are in physical pixels. HUD and hit targets stay in CSS pixels.
(()=>{
'use strict';
const low=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
const quality=()=>window.Sky28?.quality?.()||'auto';
const eco=()=>quality()==='eco'||quality()==='auto'&&low;
function ratio(w,h){
 const rich=quality()==='rich',limit=rich?2600000:eco()?720000:1250000;
 return Math.min(devicePixelRatio||1,rich?2:eco()?1.2:1.65,Math.sqrt(limit/Math.max(1,w*h)));
}
function resize(fn){
 let job;
 return ()=>{cancelAnimationFrame(job);job=requestAnimationFrame(fn)};
}
function preload(){return !document.hidden&&navigator.onLine!==false&&!eco()&&!navigator.connection?.saveData&&!['slow-2g','2g'].includes(navigator.connection?.effectiveType)}
window.Mobile30={ratio,eco,resize,preload};
const note=document.createElement('div');
note.setAttribute('role','status');
note.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(5px + env(safe-area-inset-top));z-index:9999;background:#102b49ef;color:#ffe5a2;padding:6px 12px;border-radius:10px;font:600 13px system-ui;text-align:center;pointer-events:none;width:max-content;max-width:84vw';
document.body.append(note);
let lost=false;
function update(){
 note.textContent=lost?'Восстанавливаем 3D…':navigator.onLine===false?'Нет сети · ждём подключения':'';
 note.hidden=!note.textContent;
}
addEventListener('offline',update);addEventListener('online',update);update();
const gl=document.getElementById('gl');
gl.addEventListener('webglcontextlost',()=>{lost=true;update()});
gl.addEventListener('webglcontextrestored',()=>{lost=false;update();dispatchEvent(new Event('resize'))});
})();
