/* Сервер-заглушка для проверок в браузере: настоящий server/sql/karavan_1.sql в PGlite, наружу — как у Supabase (/rest/v1/rpc/…).
   Пользователь задаётся заголовком x-user (в проверках вместо входа). POST /__warp {sec} переводит часы сервера вперёд. */
import http from 'node:http';
import { open } from './db.mjs';
const S = await open(), PORT = +(process.env.PORT || 8770);
http.createServer((q, res) => {
  let body = ''; q.on('data', c => { body += c; }); q.on('end', async () => {
    const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    try {
      const a = body ? JSON.parse(body) : {}, uid = q.headers['x-user'] || '';
      if (q.url === '/__warp') { await S.warp(a.sec); return send(200, { ok: true }); }
      if (uid) await S.user(uid);
      if (q.url.endsWith('/rpc/kv_sync')) return send(200, await S.sync(uid, a.p));
      if (q.url.endsWith('/rpc/kv_cmd')) return send(200, await S.cmd(uid, a.p_id, a.p_type, a.p_args));
      send(404, { code: 'PGRST202' });
    } catch (e) { send(500, { message: String(e) }); }
  });
}).listen(PORT, () => console.log('shim ' + PORT));
