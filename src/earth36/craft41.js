// Original hand-painted terrain and reusable material shading. World position and
// game logic never depend on the asset loading successfully.
export const grass41={tile:null,revision:0};
if(typeof window!=='undefined'){
 const img=new Image();
 img.onload=()=>{
  // Reflect edges for seamless sampling at every zoom. Luminosity texture is
  // blended with the seasonal palette instead of hard-coding a green season.
  const s=img.naturalWidth,c=document.createElement('canvas');c.width=c.height=s*2;
  const x=c.getContext('2d');x.filter='grayscale(1)';
  for(let i of [0,1])for(let j of [0,1]){
   x.setTransform(i?-1:1,0,0,j?-1:1,i?s*2:0,j?s*2:0);x.drawImage(img,0,0,s,s)
  }
  x.setTransform(1,0,0,1,0,0);grass41.tile=c;grass41.revision++;window.dispatchEvent(new Event('terrain41'))
 };
 img.src=new URL('kv/terrain/meadow41.webp',document.baseURI).href;
 window.CrownGrass41=grass41;
}
// Local surface categories (0 plain, 1 masonry, 2 tiles, 3 timber, 4 foliage,
// 5 rock, 6 cloth & metal, 7 dirt). Mesh vertex colors remain authoritative.
export function surface41(color,kind='',hint=''){
 if(hint==='lit')return 0;
 const c=color.getHex(),r=c>>16&255,g=c>>8&255,b=c&255,max=Math.max(r,g,b),min=Math.min(r,g,b),sat=(max-min)/Math.max(1,max);
 const green=g>r*1.05&&g>b*1.10,blue=b>r*1.13&&b>g*1.04,red=r>g*1.4&&r>b*1.28;
 const vegetation=['grove','oak','pine','shrub','meadow','shore','nature'].includes(kind),rock=['ridge','peak','boulder'].includes(kind);
 if(hint==='wood')return 3;if(hint==='leaf')return 4;if(hint==='rock')return 5;if(hint==='stone')return 1;if(hint==='roof')return 2;
 if(vegetation&&green)return 4;
 if(rock)return green?4:5;
 if(kind==='grain'||kind==='fields')return r>g&&g>b*1.36?7:green?4:sat>.35?3:1;
 if(['stone','metal','gold'].includes(kind)&&sat<.22)return 5;
 if(blue||red||green&&['castle','capital','throne','fort','home','bridge','beacon'].includes(kind))return 2;
 if(r>g*1.15&&g>b*1.13&&max<185)return 3;
 if(max>130&&sat<.36)return 1;
 if(green)return 4;
 return 6
}
export function decorate41(mat,scale=1){
 // Triplanar-like projection on the dominant face. Fine patterns are faded by
 // derivatives at distance; no raster atlas seam or per-building texture calls.
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute float craft; varying float vCraft41; varying vec3 vPos41; varying vec3 vNormal41;\n'+sh.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvPos41=position*'+Number(scale).toFixed(3)+';vNormal41=normal;vCraft41=craft;');
  sh.fragmentShader=`varying float vCraft41; varying vec3 vPos41; varying vec3 vNormal41;
float hash41(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float seam41(float v,float width){float d=min(fract(v),1.0-fract(v));return 1.0-smoothstep(width,width+max(fwidth(v),.015),d);}
float texture41(vec3 p,vec3 n,float k){
 vec3 an=abs(normalize(n));
 vec2 uv=an.y>.7?p.xz:(an.x>an.z?vec2(p.z,p.y):p.xy);
 float grain=hash41(floor(p*34.0)),mottled=hash41(floor(p*8.0)),v=.95+.07*grain+.045*mottled;
 if(k>0.5&&k<1.5){
  float row=floor(uv.y*4.4);vec2 brick=vec2(uv.x*2.45+mod(row,2.0)*.5,uv.y*4.4);
  float s=max(seam41(brick.x,.030),seam41(brick.y,.045));
  return v*(.95+.10*hash41(vec3(floor(brick),0.0)))*(1.0-.20*s);
 }else if(k>1.5&&k<2.5){
  float row=floor(uv.y*6.8);vec2 tile=vec2(uv.x*4.8+mod(row,2.0)*.5,uv.y*6.8);
  float edge=max(seam41(tile.x,.022),seam41(tile.y,.046));
  return v*(.91+.17*hash41(vec3(floor(tile),2.0)))*(1.0-.24*edge);
 }else if(k>2.5&&k<3.5){
  float g=sin(uv.x*51.0+sin(uv.y*3.6)*1.75+sin(uv.x*10.0+uv.y*1.5)*.8);
  float band=seam41(uv.x*5.7,.022);
  return v*(.96+.08*g)*(1.0-.16*band);
 }else if(k>3.5&&k<4.5){
  return .86+.16*grain+.13*mottled+.045*sin(p.x*21.0+p.y*17.0+p.z*11.0);
 }else if(k>4.5&&k<5.5){
  float strata=sin(p.y*17.5+p.x*2.0+p.z*1.4+sin(p.x*6.0)*.55);
  return v*(.94+.085*strata+.10*mottled);
 }else if(k>6.5)return v*(.94+.12*mottled);
 return .97+.07*grain;
}\n`+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=texture41(vPos41,vNormal41,vCraft41);');
 };
 mat.customProgramCacheKey=()=> 'craft41:'+scale;
 return mat
}
