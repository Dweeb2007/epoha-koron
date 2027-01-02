const colors={grass:0x798d51,road:0x858982,forest:0x506d42,rock:0xa6a89a,water:0x408d9f,ford:0x9ca998};
const team=[0xcbbb78,0x439fd7,0x55b99c,0xdb695e,0xa992d7];
const RGB=c=>typeof c==='number'?[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]:c;
const mul=(c,v)=>RGB(c).map(x=>Math.max(0,Math.min(1,x*v)));
function hash(a,b,k=123){let n=Math.imul(a+876,374761393)^Math.imul(b+345,668265263)^k;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
export const palette=team.map(c=>'#'+c.toString(16).padStart(6,'0'));
export function terrainHeight(s,x,y){
 const n=s.size;
 const get=(x,y)=>s.terrain[Math.max(0,Math.min(n-1,y))*n+Math.max(0,Math.min(n-1,x))];
 const i=Math.floor(x-.5),j=Math.floor(y-.5),a=x-.5-i,b=y-.5-j;
 const center=get(Math.floor(x),Math.floor(y));if(center.type==='water'||center.type==='ford')return .035;
 const ht=(i,j)=>{const t=get(i,j);return t.type==='water'||t.type==='ford'?0.035:t.h};
 return (ht(i,j)*(1-a)+ht(i+1,j)*a)*(1-b)+(ht(i,j+1)*(1-a)+ht(i+1,j+1)*a)*b
}
class Geometry{
 constructor(){this.v=[]}
 tri(a,b,c,col,shade=true){let light=1;
  if(shade){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...n)||1;light=.69+.34*Math.max(0,(n[0]*-.41+n[1]*.81+n[2]*-.42)/d);if(n[1]/d<-.5)light=.93}
  const rgb=mul(col,light);for(const p of [a,b,c])this.v.push(...p,...rgb)
 }
 quad(a,b,c,d,col,shade=true){this.tri(a,b,c,col,shade);this.tri(a,c,d,col,shade)}
 box(x,z,h,w,d,ht,col,rot=0){
  const c=Math.cos(rot),s=Math.sin(rot),p=(a,b,y)=>[x+a*c-b*s,h+y,z+a*s+b*c],a=p(-w/2,-d/2,0),b=p(w/2,-d/2,0),e=p(w/2,d/2,0),f=p(-w/2,d/2,0),A=p(-w/2,-d/2,ht),B=p(w/2,-d/2,ht),E=p(w/2,d/2,ht),F=p(-w/2,d/2,ht);
  this.quad(A,F,E,B,col);this.quad(a,A,B,b,mul(col,.84));this.quad(b,B,E,e,mul(col,.71));this.quad(e,E,F,f,mul(col,.8));this.quad(f,F,A,a,mul(col,.92))
 }
 cylinder(x,z,h,r,r2,ht,col,n=9){const at=(i,r,y)=>[x+Math.cos(i/n*Math.PI*2)*r,h+y,z+Math.sin(i/n*Math.PI*2)*r];for(let i=0;i<n;i++){const a=at(i,r,0),b=at(i+1,r,0),c=at(i+1,r2,ht),d=at(i,r2,ht);this.quad(a,b,c,d,mul(col,.86+i%3*.05));this.tri([x,h+ht,z],c,d,col)}}
 disc(x,z,h,r,col,n=12){for(let i=0;i<n;i++){const a=i*6.283/n,b=(i+1)*6.283/n;this.tri([x,h,z],[x+r*Math.cos(b),h,z+r*Math.sin(b)],[x+r*Math.cos(a),h,z+r*Math.sin(a)],col,false)}}
 tree(x,z,h,t,seed){const r=.18+t*.17,ht=.85+t*.85;this.cylinder(x,z,h,.055,.035,ht*.58,0x7d6043,5);
  if(seed%3===0){this.cylinder(x,z,h+ht*.20,r*1.5,.01,ht*.8,0x315c43,6);this.cylinder(x,z,h+ht*.46,r*1.2,0,ht*.7,0x497953,7)}
  else{this.cylinder(x,z,h+ht*.31,r*.88,r*1.35,ht*.38,0x3f693a,7);this.cylinder(x,z,h+ht*.69,r*1.35,.06,ht*.49,0x5c8646,7)}
 }
}
export class RegionRenderer{
 constructor(canvas,overlay){this.canvas=canvas;this.overlay=overlay;this.ctx=overlay.getContext('2d');const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false});if(!gl)throw Error('Для игры требуется WebGL 2. Включите аппаратное ускорение.');
  const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader};
  const p=this.program=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;layout(location=1) in vec3 rgb;
 uniform vec4 cam;uniform vec4 view;uniform vec2 rot;
 out vec3 color;out vec3 world;
 void main(){vec2 d=pos.xz-cam.xy;d=vec2(dot(rot,d),dot(vec2(-rot.y,rot.x),d));
 float v=d.y*cam.w-pos.y*view.w;vec2 q=vec2(d.x,v)*cam.z;
 gl_Position=vec4(q*vec2(2./view.x,-2./view.y)+vec2(0.,view.z),-(d.y*view.w+pos.y*cam.w)/170.,1.);color=rgb;world=pos;}`));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 color;in vec3 world;uniform sampler2D fog;uniform float size;uniform float ground;out vec4 outColor;
 float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 uv=clamp((floor(world.xz)+.5)/size,0.,1.);float f=texture(fog,uv).r;float grain=(r(floor(world.xz*30.))-.5)*.065*ground;
 vec3 c=color*(.97+grain);float fogv=mix(.18,1.,f);c=mix(vec3(dot(c,vec3(.25,.55,.2)))*vec3(.61,.76,.78),c,smoothstep(.15,.85,f));c*=fogv;
 outColor=vec4(c,1.);}`));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));this.uni={};for(const k of ['cam','view','rot','fog','size','ground'])this.uni[k]=gl.getUniformLocation(p,k);
  this.buffers=[this.buffer(),this.buffer()];this.fog=gl.createTexture();this.lastMap='';this.camera={x:10,y:10,zoom:37,yaw:-.42,tilt:.68,co:Math.sqrt(1-.68*.68)};this.smooth=new Map();this.resize()
 }
 buffer(){const gl=this.gl,vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindVertexArray(null);return {vao,buf,count:0}}
 upload(i,g){const gl=this.gl,b=this.buffers[i];gl.bindBuffer(gl.ARRAY_BUFFER,b.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.v),i?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);b.count=g.v.length/6}
 resize(){const d=Math.min(1.7,devicePixelRatio||1);this.W=innerWidth;this.H=innerHeight;this.d=d;for(const c of [this.canvas,this.overlay]){c.width=Math.round(this.W*d);c.height=Math.round(this.H*d)}this.ctx.setTransform(d,0,0,d,0,0);this.oy=this.H*.45}
 project(x,y,h=0){const c=this.camera,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),dx=x-c.x,dy=y-c.y;return {x:this.W/2+(dx*cs+dy*sn)*c.zoom,y:this.oy+((dy*cs-dx*sn)*c.tilt-h*c.co)*c.zoom}}
 ground(x,y,s){const c=this.camera,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),dx=(x-this.W/2)/c.zoom;let h=0,p;
  for(let i=0;i<5;i++){const dy=((y-this.oy)/c.zoom+h*c.co)/c.tilt;p={x:c.x+dx*cs-dy*sn,y:c.y+dy*cs+dx*sn};if(p.x<0||p.y<0||p.x>=s.size||p.y>=s.size)break;h=terrainHeight(s,p.x,p.y)}return p
 }
 setFog(s,full=false){const gl=this.gl,n=s.size,seen=new Set(s.seen||[]),known=new Set(s.explored||[]),data=new Uint8Array(n*n);for(let i=0;i<data.length;i++)data[i]=full?255:seen.has(i)?255:known.has(i)?115:7;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fog);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 map(s,full=false){const stamp=s.size+':'+s.seed+':'+s.preset+':'+s.terrain.filter(t=>t.type==='forest').length;if(stamp!==this.lastMap){this.lastMap=stamp;let g=new Geometry();const n=s.size;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const t=s.terrain[y*n+x],v=.89+t.v*.025+hash(x,y)*.055,col=mul(colors[t.type]||colors.grass,v),water=t.type==='water'||t.type==='ford';
    const p=(X,Y)=>[X,water?.025:terrainHeight(s,X,Y),Y];
    const A=p(x,y),B=p(x+1,y),C=p(x+1,y+1),D=p(x,y+1),M=[x+.5,water?.025:terrainHeight(s,x+.5,y+.5),y+.5];
    const light=t.type==='rock';g.tri(A,D,M,col,light);g.tri(D,C,M,col,light);g.tri(C,B,M,col,light);g.tri(B,A,M,col,light);
    if(t.type==='water'){if(hash(x,y,7)>.48){const k=hash(x,y,3);g.quad([x+.08,.032,y+k*.65],[x+.08,.032,y+k*.65+.021],[x+.9,.032,y+k*.65+.021],[x+.9,.032,y+k*.65],0x70adb4,false)}}
    if(t.type==='road'){const H=terrainHeight(s,x+.5,y+.5)+.025;if((x+y)%2===0)g.box(x+.5,y+.5,H,.042,.40,.009,0xd3c9a2,Math.abs(x-y)<2?-Math.PI/4:Math.PI/4)}
    if(t.type==='forest'){for(let k=0;k<3;k++){const X=x+.17+hash(x,y,k+71)*.68,Y=y+.17+hash(x,y,k+117)*.68;g.tree(X,Y,terrainHeight(s,X,Y),hash(x,y,k+87),x+y+k)}}
    if(t.type==='rock'&&hash(x,y,128)>.55){const h=terrainHeight(s,x+.5,y+.5),r=.22+hash(x,y,9)*.23;g.cylinder(x+.47,y+.48,h,r,r*.36,.18+hash(y,x,9)*.44,0x898e82,6)}
    if(t.type==='grass'&&hash(x,y,914)>.973&&!s.nodes?.some(p=>Math.floor(p.x)===x&&Math.floor(p.y)===y)){const X=x+.48,Y=y+.53,h=terrainHeight(s,X,Y);g.tree(X,Y,h,.15,x+y)}
   }
   this.upload(0,g)
  }
  this.setFog(s,full)
 }
 building(g,s,b){const {x,y,type,pid}=b,h=terrainHeight(s,x,y)+.025,col=team[pid]||team[0],f=Math.max(.07,b.progress),steel=0x889a9a,wall=0xb7c0b2,roof=0x566c72;
  const box=(X,Y,H,W,D,T,C,R=0)=>g.box(x+X,y+Y,h+H*f,W,D,T*f,C,R);
  if(type==='bridge'){g.box(x,y,.15,.95,.96,.17,0x737b7c);for(const z of [-.42,.42])g.box(x,y+z,.31,.95,.06,.12,0xa8c2ba);return}
  box(0,0,0,.96,.96,.025,0x555f59);box(.03,.05,.025,.86,.86,.04,0x838c7c);
  if(type==='hq'){box(0,0,.06,.76,.62,.5,wall);box(0,0,.56,.82,.68,.1,roof);box(-.22,-.19,.66,.34,.32,.29,steel);box(-.22,-.19,.95,.37,.36,.07,col);for(const i of [-1,0,1])box(i*.22,.316,.31,.13,.014,.14,0x263e48);box(.15,.35,.06,.24,.06,.25,0x394449);box(.26,-.15,.66,.027,.027,.65,0xcbd8d2);box(.34,-.15,1.15,.17,.028,.13,col)}
  else if(type==='house'){box(0,0,.06,.69,.65,.49,wall);box(0,0,.54,.77,.73,.12,0x92634f);box(0,.33,.15,.16,.03,.23,0x395361);box(-.22,.33,.31,.13,.03,.13,0x416777);box(.22,.33,.31,.13,.03,.13,0x416777);box(.2,-.15,.66,.17,.17,.18,steel);box(-.3,0,.67,.14,.7,.025,col)}
  else if(type==='barracks'||type==='factory'||type==='depot'||type==='market'||type==='port'){const factory=type==='factory',depot=type==='depot';box(0,0,.07,.77,.67,factory?.63:.37,depot?0xa8ae9b:0x9ba9a5);box(0,0,factory?.70:.44,.84,.74,.095,roof);box(0,.34,.07,.39,.03,factory?.44:.3,0x35464a);for(const i of [-1,1])box(i*.30,.35,.22,.17,.018,.13,col);if(factory){box(-.31,-.22,.71,.13,.13,.5,0x9b8175);box(-.31,-.22,1.2,.17,.17,.05,0x342f2d);box(.15,-.18,.8,.37,.17,.17,steel)}if(type==='market'){for(const i of [-1,0,1])box(i*.25,-.25,.56,.2,.35,.055,col)}if(type==='port'){box(0,.62,.02,.72,.48,.08,0x716f5c);box(-.35,.08,.48,.055,.055,.8,col);box(-.13,.08,1.23,.48,.055,.055,col)}}
  else if(type==='farm'){for(let i=0;i<4;i++){box(i*.18-.27,0,.05,.13,.76,.035,0x695234);for(let j=0;j<5;j++)box(i*.18-.27,j*.14-.28,.09,.095,.09,.14,0xb6bd59)}box(-.3,-.25,.06,.24,.23,.29,col)}
  else if(type==='refinery'){for(const i of [-1,1]){g.cylinder(x+i*.22,y,h+.05,.17,.17,.48*f,steel,12);g.cylinder(x+i*.22,y,h+.52*f,.18,.05,.13*f,0xb7c1bb,12)}box(0,-.32,.10,.7,.18,.24,roof);box(.23,-.22,.59,.065,.065,.48,col)}
  else if(type==='tower'){box(0,0,.05,.39,.39,.89,0x8f9b96);box(0,0,.91,.68,.68,.29,steel);box(0,0,1.2,.73,.73,.07,col);box(0,.345,1.0,.46,.025,.11,0x213b45);box(.26,.12,1.26,.025,.025,.48,col)}
  else if(type==='wall'){box(0,0,.05,.92,.32,.49,0x9d9b81);for(let i=0;i<3;i++)box(i*.3-.3,0,.54,.24,.38,.08,0xb5ae92)}
  if(f<1){for(const i of [-.42,.42]){for(const j of [-.41,.41])box(i,j,0,.026,.026,1.2,0xe3c065);box(i,0,1.1,.03,.88,.03,0xe3c065)}}
 }
 node(g,s,n){if(n.amount<=0)return;const h=terrainHeight(s,n.x,n.y)+.03,x=n.x,y=n.y;
  if(n.type==='wood')return;
  if(n.type==='food'){for(let i=0;i<5;i++){const X=x+(i%3-1)*.17,Y=y+(Math.floor(i/3)-.5)*.25;g.cylinder(X,Y,h,.13,.11,.19,0x87ad52,6);g.cylinder(X,Y,h+.16,.085,.01,.09,0xd4ae53,6)}}
  else if(n.type==='fuel'){g.disc(x,y,h,.41,0x444e48);for(let i=0;i<3;i++)g.cylinder(x+(i-1)*.24,y+.04,h+.03,.103,.103,.27,0x2a3434,9);g.box(x,y-.22,h+.04,.45,.21,.12,0x917c42)}
  else{for(let i=0;i<5;i++){const a=i*2.4,r=.15+i*.025;g.cylinder(x+Math.cos(a)*r,y+Math.sin(a)*r,h,.15,.09,.21+i%3*.08,0xb4b9ba,6)}}
 }
 unit(g,s,u,now){const x=u.x,y=u.y,h=terrainHeight(s,x,y)+.04,col=team[u.pid]||team[0],rot=u.yaw||0,c=Math.cos(rot),sn=Math.sin(rot),b=(X,Y,H,W,D,T,C,R=0)=>g.box(x+X*c-Y*sn,y+X*sn+Y*c,h+H,W,D,T,C,rot+R);
  const foot=['worker','eng','inf'].includes(u.type),moving=u.moving,walk=moving?Math.sin(now*10+u.x*3)*.025:0;
  if(foot){const size=u.type==='inf'?1:1.04;
   b(0,-.046,.015,.065,.069,.19,0x324349,walk*5);b(0,.046,.015,.065,.069,.19,0x324349,-walk*5);b(0,0,.18,.14,.16,.18,col);b(-.05,0,.20,.07,.145,.151,0x627365);g.cylinder(x,y,h+.36,.073,.066,.095,u.type==='eng'?0xe6b85b:u.type==='worker'?0xe0ba86:0x6b8066,8);b(.05,-.10,.225,.13,.06,.105,0x9a9c7f);b(.10,.10,.22,.19,.04,.045,u.type==='inf'?0x1e3033:0xc7a667)}
  else if(u.type==='tank'){b(0,0,0,.49,.34,.11,0x243132);for(const j of [-1,1]){b(0,j*.16,.02,.53,.09,.115,0x242c2e);for(let i=0;i<5;i++)b(i*.096-.19,j*.206,.035,.048,.018,.08,0x697370)}b(0,0,.10,.48,.31,.12,col);b(-.04,0,.22,.28,.25,.115,0x687b70);b(.23,0,.28,.28,.035,.038,0x344744);b(-.1,0,.338,.12,.1,.015,col)}
  else if(u.type==='boat'||u.type==='transport'){b(0,0,.03,.67,.32,.13,0x344e59);b(0,0,.16,.57,.27,.08,col);b(-.12,0,.24,.22,.18,.19,0xa2b5b5);if(u.type==='boat')b(.19,0,.25,.16,.04,.055,0x506261);else b(.22,0,.24,.23,.22,.07,0x9c987c)}
  else{b(0,0,.03,.42,.24,.13,0x425151);for(const i of [-1,1])for(const j of [-1,1])b(i*.13,j*.14,.01,.10,.07,.12,0x18282b);b(0,0,.15,.38,.23,.12,col);b(.12,0,.27,.15,.21,.09,0x77999e);if(u.type==='trader')b(-.10,0,.27,.17,.23,.15,0xb5b3a2);else b(-.08,0,.27,.2,.16,.06,0x617f79)}
 }
 render(s,now,selection,preview=false,placement,drag){const gl=this.gl,c=this.camera,ctx=this.ctx;
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.145,.225,.226,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(this.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fog);gl.uniform1i(this.uni.fog,0);gl.uniform1f(this.uni.size,s.size);gl.uniform4f(this.uni.cam,c.x,c.y,c.zoom,c.tilt);gl.uniform4f(this.uni.view,this.W,this.H,1-2*this.oy/this.H,c.co);gl.uniform2f(this.uni.rot,Math.cos(c.yaw),Math.sin(c.yaw));gl.uniform1f(this.uni.ground,1);
  gl.bindVertexArray(this.buffers[0].vao);gl.drawArrays(gl.TRIANGLES,0,this.buffers[0].count);
  const g=new Geometry(),pick=[],visible=(x,y,extra=70)=>{const p=this.project(x,y);return p.x>-extra&&p.y>-extra&&p.x<this.W+extra&&p.y<this.H+extra};
  for(const n of s.nodes||[])if(visible(n.x,n.y))this.node(g,s,n);
  for(const p of s.points||[]){const h=terrainHeight(s,p.x,p.y)+.03,col=team[p.owner]||team[0];g.disc(p.x,p.y,h,.48,0x596d68);g.disc(p.x,p.y,h+.012,.37,col);g.box(p.x,p.y,h+.03,.44,.44,.11,0x718381);g.cylinder(p.x,p.y,h+.13,.038,.038,.78,0xc9d1c4,7);g.box(p.x+.17,p.y,h+.77,.33,.035,.19,col)}
  for(const b of s.buildings||[])if(visible(b.x,b.y)){this.building(g,s,b);pick.push({...b,renderX:b.x,renderY:b.y})}
  for(const u of s.units||[])if(!u.aboard){let pos=this.smooth.get(u.id);if(!pos||Math.hypot(pos.x-u.x,pos.y-u.y)>5)pos={x:u.x,y:u.y};const dx=u.x-pos.x,dy=u.y-pos.y,moving=Math.hypot(dx,dy)>.008;pos.x+=dx*.15;pos.y+=dy*.15;this.smooth.set(u.id,pos);if(!visible(pos.x,pos.y))continue;const o={...u,...pos,moving};this.unit(g,s,o,now);pick.push({...u,renderX:pos.x,renderY:pos.y})}
  for(const id of this.smooth.keys())if(!s.units.some(u=>u.id===id))this.smooth.delete(id);
  this.upload(1,g);gl.uniform1f(this.uni.ground,0);gl.bindVertexArray(this.buffers[1].vao);gl.drawArrays(gl.TRIANGLES,0,this.buffers[1].count);gl.bindVertexArray(null);
  ctx.clearRect(0,0,this.W,this.H);this.picks=[];
  if(preview)return;
  ctx.lineWidth=1.2;
  for(const p of s.points||[]){const q=this.project(p.x,p.y,terrainHeight(s,p.x,p.y)+1);ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillStyle=p.owner?palette[p.owner]:'#e6d39b';ctx.strokeStyle='#192b32';ctx.lineWidth=3;ctx.strokeText('◈  '+(p.id.slice(1)*1+1),q.x,q.y-4);ctx.fillText('◈  '+(p.id.slice(1)*1+1),q.x,q.y-4)}
  for(const n of s.nodes||[])if(n.amount>0&&visible(n.x,n.y)&&c.zoom>15){const q=this.project(n.x,n.y,terrainHeight(s,n.x,n.y)+(n.type==='wood'?1.1:.45));ctx.font='bold 11px Segoe UI';ctx.textAlign='center';const sym={wood:'♠',metal:'◆',fuel:'◉',food:'✚'}[n.type];ctx.fillStyle='#132a2dd9';ctx.beginPath();ctx.arc(q.x,q.y,8,0,Math.PI*2);ctx.fill();ctx.fillStyle={wood:'#c2e3a8',metal:'#dae1e1',fuel:'#82cfdf',food:'#f5d37b'}[n.type];ctx.fillText(sym,q.x,q.y+4);this.picks.push({obj:n,x:q.x,y:q.y,r:12,resource:true})}
  for(const u of pick){
   const isB=u.id[0]==='b',sel=selection.has(u.id),h=terrainHeight(s,u.renderX,u.renderY);const p=this.project(u.renderX,u.renderY,h+.04),q=this.project(u.renderX,u.renderY,h+(isB?u.type==='hq'?1.4:1.05:.47));
   const r=Math.max(5,c.zoom*(isB?.54:.25));if(sel){ctx.strokeStyle='#fff0ae';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*c.tilt,0,0,6.283);ctx.stroke();if(u.goal){const dest=this.project(u.goal.x,u.goal.y,terrainHeight(s,u.goal.x,u.goal.y));ctx.strokeStyle='#f6df8990';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(dest.x,dest.y);ctx.stroke();ctx.setLineDash([])}}
   const max=u.maxHp||(isB?u._max||1:u._max||1),ratio=Math.max(0,Math.min(1,u.hp/max));
   if(sel||u.type==='hq'||u.progress<1||ratio<.97||c.zoom<13){const w=Math.max(12,Math.min(41,r*2));ctx.fillStyle='#122026c9';ctx.fillRect(q.x-w/2,q.y-6,w,4);ctx.fillStyle=palette[u.pid];ctx.fillRect(q.x-w/2,q.y-6,w*(u.progress<1?u.progress:ratio),3)}
   if(isB&&u.type==='hq'){ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#102329';ctx.strokeText(s.players.find(p=>p.id===u.pid)?.country||'Штаб',q.x,q.y-11);ctx.fillStyle='#e8f0ec';ctx.fillText(s.players.find(p=>p.id===u.pid)?.country||'Штаб',q.x,q.y-11)}
   this.picks.push({obj:u,x:q.x,y:(p.y+q.y)/2,r:Math.max(9,r),p})
  }
  for(const shot of s.shots||[]){const p=this.project(shot.x,shot.y,terrainHeight(s,shot.x,shot.y)+.3),q=this.project(shot.tx,shot.ty,terrainHeight(s,shot.tx,shot.ty)+.25);ctx.strokeStyle=shot.type==='tank'?'#ffe2a6d9':'#fff1b9a0';ctx.lineWidth=shot.type==='tank'?2:1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.fillStyle='#fff0ac';ctx.beginPath();ctx.arc(p.x,p.y,3,0,6.28);ctx.fill()}
  if(placement){const {x,y,ok}=placement;ctx.fillStyle=ok?'#70d9b341':'#f16d634d';ctx.strokeStyle=ok?'#91f1ce':'#ff9a8d';ctx.lineWidth=2;ctx.beginPath();for(const [i,[dx,dy]] of [[0,0],[1,0],[1,1],[0,1]].entries()){const X=x+dx,Y=y+dy,p=this.project(X,Y,terrainHeight(s,X,Y)+.06);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.closePath();ctx.fill();ctx.stroke()}
  if(drag){ctx.fillStyle='#e1d9a326';ctx.strokeStyle='#ffe4a2';ctx.lineWidth=1.3;ctx.fillRect(drag.x,drag.y,drag.X-drag.x,drag.Y-drag.y);ctx.strokeRect(drag.x,drag.y,drag.X-drag.x,drag.Y-drag.y)}
 }
 hit(x,y){return this.picks.filter(p=>Math.hypot(p.x-x,p.y-y)<p.r||(p.p&&Math.hypot(p.p.x-x,p.p.y-y)<p.r)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]?.obj}
}

