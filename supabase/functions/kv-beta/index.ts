// The authenticated beta operations API. No anonymous signup or client-side admin key.
const url=Deno.env.get("SUPABASE_URL"), anon=Deno.env.get("SUPABASE_ANON_KEY"), secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type"};
const reply=(j:unknown,status=200)=>new Response(JSON.stringify(j),{status,headers});
const service=()=>({apikey:secret!,Authorization:"Bearer "+secret,"Content-Type":"application/json"});
async function rpc(id:string,cmd:string,args:unknown){
 const r=await fetch(url+"/rest/v1/rpc/kv_beta",{method:"POST",headers:service(),body:JSON.stringify({p_user:id,p_cmd:cmd,p_args:args}),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("rpc");
 return await r.json();
}
async function read(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error("body");
 let buf="",size=0;const d=new TextDecoder("utf-8",{fatal:true});
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();throw Error("size")}buf+=d.decode(value,{stream:true})}return JSON.parse(buf+d.decode())}finally{reader.releaseLock()}
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({ok:false,code:"METHOD_NOT_ALLOWED"},405);
 if(!url||!anon||!secret)return reply({ok:false,code:"SERVER_UNAVAILABLE"},503);
 const token=req.headers.get("authorization");
 if(!token||!/^Bearer [^\s]+$/.test(token))return reply({ok:false,code:"NO_ACCESS"},401);
 try{
  const user=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:token},signal:AbortSignal.timeout(8000)});
  if(!user.ok)return reply({ok:false,code:"NO_ACCESS"},401);
  const {id,is_anonymous}=await user.json();
  if(typeof id!=="string"||is_anonymous)return reply({ok:false,code:"NO_ACCESS"},401);
  let p;try{p=await read(req)}catch{return reply({ok:false,code:"BAD_REQUEST"},400)}
  if(!p||Array.isArray(p)||typeof p!=="object"||Object.keys(p).some(k=>!["cmd","args"].includes(k))||!["status","feedback","report","invite"].includes(p.cmd)||!p.args||typeof p.args!=="object"||Array.isArray(p.args))return reply({ok:false,code:"BAD_REQUEST"},400);
  if(p.cmd!=="invite")return reply(await rpc(id,p.cmd,p.args));
  // DB verifies operator identity, caps invitation requests, and reserves request ID first.
  const a=await rpc(id,"invite_begin",p.args);if(!a.ok)return reply(a);
  const args=p.args;
  let link="";
  try{
   // Official GoTrue admin generate-link API. Does not send email or expose service credentials.
   const r=await fetch(url+"/auth/v1/admin/generate_link",{method:"POST",headers:service(),body:JSON.stringify({type:"invite",email:String(args.email).trim().toLowerCase()}),signal:AbortSignal.timeout(8000)});
   if(r.ok){
    const j=await r.json();
    const hash=j.hashed_token||j.properties?.hashed_token;
    if(typeof hash==="string"&&/^[a-fA-F0-9]{64}$/.test(hash))
     link="https://dweeb2007.github.io/epoha-koron/?server=1#beta_invite="+hash;
   }
  }catch{/* do not expose auth details */}
  await rpc(id,"invite_finish",{id:args.id,status:link?"issued":"failed"});
  return reply(link?{ok:true,link}:{ok:false,code:"INVITE_FAILED"});
 }catch{return reply({ok:false,code:"SERVER_UNAVAILABLE"},503)}
});
