// Cached vector miniatures. All geometry uses a 120 by 100 design grid.
const RealmArt=(()=>{
 const cache=new Map(),gold='#ffc45e',cream='#ffedc0',dark='#18253c';
 const colors=['','#e47119','#318be4','#00aa79','#16bbdc','#ce4d34','#78a831','#cb286a','#8851f6'];
 const roofs=['','M-21 0Q-25 -16 0 -33Q25 -16 21 0Z','M-24 2L0 -39L24 2L0 -9Z','M-29 -7Q-13 -4 0 -25Q13 -4 29 -7L22 1H-22Z','M-18 0L-15 -11L0 -18L15 -11L18 0Z','M-21 0V-17H-12V-10H-5V-17H5V-10H12V-17H21V0Z','M-24 0Q-5 -6 0 -40Q5 -6 24 0L0 -6Z','M-17 0C-40 -19 -6 -17 0 -35C6 -17 40 -19 17 0Z','M-22 0L-9 -19L0 -42L9 -19L22 0L0 -10Z'];
 const hull=['','M13 50Q13 18 58 18Q95 18 110 49Q96 70 59 68Q16 70 13 50','M14 40L35 21H81L114 46L81 64H30Z','M9 56Q36 -4 93 31L115 50L90 46Q48 39 19 66Z','M5 55Q39 -5 114 42Q82 67 5 55','M12 35L25 21H88L106 35V57L86 66H25L12 57Z','M9 55Q28 11 110 16Q100 79 9 55','M7 41Q57 -1 113 41Q68 92 7 41','M6 44L49 15L112 43L52 67Z'];
 function art(i,kind,tier=1){
  i=Number(i);if(!colors[i])return null;
  const key=[i,kind,tier].join('/');if(cache.has(key))return cache.get(key);
  const el=document.createElement('canvas');el.width=360;el.height=300;const g=el.getContext('2d');g.scale(3,3);
  const color=colors[i];g.lineJoin='round';g.lineCap='round';
  function wash(top,bottom,c=color){const grad=g.createLinearGradient(0,top,0,bottom);[cream,c,c,dark].forEach((x,j)=>grad.addColorStop([0,.22,.6,1][j],x));return grad}
  function paint(p,c,l=dark,w=2){g.fillStyle=c;g.fill(p);g.strokeStyle=l;g.lineWidth=w;g.stroke(p)}
  function path(s,...a){paint(new Path2D(s),...a)}
  function oval(x,y,w,h,...a){let p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);paint(p,...a)}
  function flag(x,y,s){
   g.save();g.translate(x,y);g.scale(s,s);path('M0 60V0H3V60Z',gold);
   path('M2 4Q20 -3 40 7L34 18L41 33Q20 24 2 32Z',wash(0,34),gold,2);
   g.save();g.translate(19,16);
   const seals=['','M0 -12L3 -5L9 -8L6 -2L13 0L6 3L8 9L2 5L0 12L-3 5L-9 8L-6 2L-13 0L-6 -2L-8 -9L-2 -5Z','M-14 8L-7 -5L-4 0L2 -11L14 8H8L2 -2L-3 8Z','M-12 8L-3 -3L-6 -6L7 -10L13 -2L5 -4L2 1L11 4L5 10Z','M-14 -6Q-3 -5 0 1Q4 -6 14 -7L8 2L0 10L-8 2Z','M-14 -7H14L10 -2L4 0V5L9 9H-9L-4 5V0L-10 -2Z','M-10 10Q-13 -8 11 -10Q10 10 -7 7L5 -4Z','M-12 3L-1 -11L-3 -3L9 -9L6 0L13 -1L1 10L-2 3Z','M0 -12L5 -4L13 0L5 4L0 12L-5 4L-13 0L-5 -4Z'];
   path(seals[i],cream,dark,1.3);
   if(i===1||i===8)oval(0,0,3,3,'#37eeea',dark,1);
   g.restore();g.restore()
  }
  if(kind==='flag')flag(28,6,1.45);
  if(kind==='hall'){
   oval(60,82,54,13,'#624432');oval(60,78,54,12,'#dbbf83',gold);
   function tower(x,y,s){
    g.save();g.translate(x,y);g.scale(s,s);
    path('M-17 -2H17L20 33L0 38L-20 33Z',wash(-4,45,'#e8c18b'));
    path('M0 1H17L20 33L0 38Z','#633c4355','#976047',1);
    path('M-7 35V19Q0 6 7 19V35Z',dark,gold);
    for(const a of [-12,12])oval(a,9,2,4,dark,gold,1);
    path(roofs[i],wash(-35,6),dark,3);path('M-20 -1L0 -4L20 -1L18 3H-18Z',gold,'#854a25',1);
    if(i===3){g.translate(0,-14);g.scale(.7,.7);path(roofs[i],wash(-26,3),gold)}
    g.restore()
   }
   flag(81,3,.82);tower(21,57,.72);tower(98,57,.72);tower(58,45,1.13)
  }
  if(kind==='ship'){
   path('M27 55L42 81H81L94 52M60 48V81',dark,gold,3);
   path('M34 75L5 65L24 42L37 46L30 60Z',color,gold);
   path('M26 70L77 72L104 63L86 88L49 92L32 84Z',wash(64,93,'#884122'),gold,3);
   for(let n=0;n<Math.min(5,tier);n++)oval(44+n*9,80,3,3,'#47faff',cream,1);
   path(hull[i],wash(16,70),dark,4);path(hull[i],'#ffffff05',tier>=5?gold:cream,2);
   g.save();g.clip(new Path2D(hull[i]));for(const x of [30,55,81]){g.beginPath();g.moveTo(x,10);g.quadraticCurveTo(x-18,42,x,77);g.strokeStyle=gold;g.lineWidth=3;g.stroke()}g.restore();
   path('M47 42L61 28L78 41L61 55Z','#1b4859',gold,3);path('M55 40L61 33L69 41L61 49Z','#4bffff',cream,1);
   flag(9,3,.54)
  }
  cache.set(key,el);return el
 }
 function read(id){try{return id?Number(localStorage.getItem('sky.realm.'+id)):0}catch{return 0}}
 function save(id,n){try{if(id&&read(id)!==Number(n))localStorage.setItem('sky.realm.'+id,n||0)}catch{}}
 return {art,read,save}
})();
