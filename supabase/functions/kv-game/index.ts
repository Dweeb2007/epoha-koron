// Авторитетный API. Вход через Supabase Auth, серверные состояния и приватный атлас.
import rules from "./rules.generated.mjs";
import { play } from "./core.mjs";
const url = Deno.env.get("SUPABASE_URL");
const anon = Deno.env.get("SUPABASE_ANON_KEY");
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const headers = {
  "Content-Type": "application/json", "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers});
async function rpc(name: string, args: unknown) {
  const response = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST", headers: {apikey: secret!, Authorization: "Bearer " + secret, "Content-Type": "application/json"},
    body: JSON.stringify(args), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Database request failed");
  return await response.json();
}
async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder("utf-8", {fatal: true});
  let text = "", size = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) { await reader.cancel(); throw new Error("Body too large"); }
      text += decoder.decode(value, {stream: true});
    }
    return JSON.parse(text + decoder.decode());
  } finally { reader.releaseLock(); }
}
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, {status:204, headers});
  if (req.method !== "POST") return reply({ok:false,code:"METHOD_NOT_ALLOWED"},405);
  if (!url || !anon || !secret) return reply({ok:false,code:"SERVER_UNAVAILABLE"},503);
  const token = req.headers.get("authorization");
  if (!token || !/^Bearer [^\s]+$/.test(token)) return reply({ok:false,code:"NO_ACCESS"},401);
  try {
    // Auth проверяет токен на сервере, uid никогда не берётся из тела запроса.
    const user = await fetch(url + "/auth/v1/user", {
      headers:{apikey:anon, Authorization:token}, signal:AbortSignal.timeout(10000)
    });
    if (!user.ok) return reply({ok:false,code:user.status >= 500 ? "SERVER_UNAVAILABLE" : "NO_ACCESS"},user.status >= 500 ? 503 : 401);
    const {id, is_anonymous} = await user.json();
    if (typeof id !== "string" || is_anonymous) return reply({ok:false,code:"NO_ACCESS"},401);
    let payload;
    try { payload = await readBody(req); }
    catch { return reply({ok:false,code:"BAD_REQUEST"},400); }
    if (payload && typeof payload === "object" && payload.op === "map") {
      if (Object.keys(payload).length !== 1) return reply({ok:false,code:"BAD_REQUEST"},400);
      return reply(await rpc("kv_map_snapshot",{p_user:id}));
    }
    if (payload && typeof payload === "object" && ["map_tick","map_action"].includes(payload.op)) {
      if (payload.op === "map_tick" && Object.keys(payload).every(k=>["op","fleet"].includes(k)) &&
          (payload.fleet===undefined || typeof payload.fleet==="string" && /^[1-3]$/.test(payload.fleet)))
        return reply(await rpc("kv_map_play",{p_user:id,p_action:null,p_id:null,p_args:payload.fleet?{fleet:payload.fleet}:{}}));
      if (payload.op !== "map_action" || Object.keys(payload).some(k=>!["op","action","id","args"].includes(k)) ||
          typeof payload.action!=="string" || !/^[a-z_]{2,30}$/.test(payload.action) ||
          typeof payload.id!=="string" || !/^[A-Za-z0-9_-]{8,80}$/.test(payload.id) ||
          !payload.args || typeof payload.args!=="object" || Array.isArray(payload.args))
        return reply({ok:false,code:"BAD_REQUEST"},400);
      return reply(await rpc("kv_map_play",{p_user:id,p_action:payload.action,p_id:payload.id,p_args:payload.args}));
    }
    const repo = {
      load: (uid: string, commandId: string | null, req: {op:string; type?:string; args?:{run?:string;code?:string}}) => rpc("kv_world_load",{p_user:uid,p_id:commandId,p_target:req.op==="world" && req.type==="party.join" ? req.args?.run ?? null : null,p_code:req.op==="world" && req.type==="party.join" ? req.args?.code ?? null : null}),
      commit: (x: {uid:string;expected:number;id:string|null;request:unknown;state:unknown;result:unknown;run:unknown;membership:string|null}) =>
        rpc("kv_world_commit",{p_user:x.uid,p_expected:x.expected,p_id:x.id,p_request:x.request,p_state:x.state,p_result:x.result,p_run:x.run,p_membership:x.membership})
    };
    const result = await play({rules, repo, uid:id, request:payload});
    return reply(result, result.code === "BAD_REQUEST" ? 400 : 200);
  } catch {
    // Не возвращаем детали БД, ключи, JWT или исходное состояние других аккаунтов.
    return reply({ok:false,code:"SERVER_UNAVAILABLE"},503);
  }
});
