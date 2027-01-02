import {api,reply,problem} from './api.mjs';
// World Dominion. Only the game function can access the room table.
const gameOrigin='https://dweeb2007.github.io';
const cors={
 'Access-Control-Allow-Origin':gameOrigin,
 'Access-Control-Allow-Headers':'content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS, GET',
 'Access-Control-Max-Age':'3600',
 'Vary':'Origin'
};
async function storeRooms(method,filters,body,preference){
 const root=Deno.env.get('SUPABASE_URL');
 const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
 const key=keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!key||!root)throw new Error('No database configuration');
 const headers={apikey:key,'content-type':'application/json'};
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 if(preference)headers.Prefer=preference;
 const res=await fetch(root+'/rest/v1/wd_online_rooms?'+new URLSearchParams(filters),{
  method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6500)
 });
 if(!res.ok){console.error('Room storage',method,res.status);await res.body?.cancel();throw new Error('Storage failure')}
 return res.status===204?[]:await res.json()
}
const roomDatabase={
 prepare(q){
  return {bind(...args){
   return {
    async first(){
     const [code]=args;
     if(!q.startsWith('SELECT rev,touched,payload FROM rooms WHERE code='))throw Error();
     const rows=await storeRooms('GET',{select:'rev,touched,payload',code:'eq.'+code,limit:1});
     return rows[0]
    },
    async run(){
     let rows;
     if(q.startsWith('INSERT OR IGNORE INTO rooms')){
      const [code,touched,payload]=args;
      rows=await storeRooms('POST',{select:'rev',on_conflict:'code'},{code,touched,payload},'resolution=ignore-duplicates,return=representation');
     }else if(q.startsWith('UPDATE rooms SET rev=rev+1')){
      const [touched,payload,code,rev]=args;
      rows=await storeRooms('PATCH',{code:'eq.'+code,rev:'eq.'+rev,select:'rev'},{rev:rev+1,touched,payload},'return=representation');
     }else if(q.startsWith('DELETE FROM rooms WHERE code IN')){
      rows=await storeRooms('DELETE',{touched:'lt.'+args[0],select:'rev',order:'code.asc',limit:20},null,'return=representation');
     }else throw Error();
     return {meta:{changes:rows.length}}
    }
   }
  }}
 }
};
Deno.serve(async request=>{
 const origin=request.headers.get('origin');
 if(origin&&origin!==gameOrigin)return problem('Недоступный адрес',403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 let result;
 try {
  if(request.method==='GET'){
   await storeRooms('GET',{select:'rev',limit:0});
   result=reply({game:'World Dominion Regional',ready:true,version:25})
  }else result=await api(request,roomDatabase)
 }catch{result=problem('Нет ответа от сервера. Повторите попытку.',503)}
 for(const [k,v] of Object.entries(cors))result.headers.set(k,v);
 return result
});


