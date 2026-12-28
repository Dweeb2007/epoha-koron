/* База для проверок: Postgres в памяти (PGlite) + заглушка auth.uid(), как в Supabase. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
const here = path.dirname(fileURLToPath(import.meta.url));
export const U = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0');
export async function open() {
  const db = new PGlite();
  await db.exec(`create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon; create role authenticated;`);
  const sql = fs.readFileSync(path.join(here, '../sql/karavan_1.sql'), 'utf8');
  await db.exec(sql); await db.exec(sql);   // второй раз — проверка, что повторный запуск безопасен
  let chain = Promise.resolve();
  const one = f => (chain = chain.then(f, f));   // запросы строго по очереди: соединение одно
  const call = (uid, text, args) => one(async () => {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid || '']);
    return (await db.query(text, args)).rows[0].r;
  });
  return {
    db,
    user: uid => one(() => db.query('insert into auth.users(id) values ($1) on conflict do nothing', [uid])),
    sync: (uid, p) => call(uid, 'select public.kv_sync($1::jsonb) r', [JSON.stringify(p || {})]),
    cmd: (uid, id, type, args) => call(uid, 'select public.kv_cmd($1, $2, $3::jsonb) r', [id, type, JSON.stringify(args || {})]),
    /* перевести часы вперёд: все сроки сдвигаются на sec секунд назад */
    warp: sec => one(() => db.exec(`update kv.members set arrive_at = arrive_at - interval '${+sec} seconds';
      update kv.runs set hold_until = hold_until - interval '${+sec} seconds', home_at = home_at - interval '${+sec} seconds', code_until = code_until - interval '${+sec} seconds';`)),
    sql: (text, args) => one(async () => (await db.query(text, args)).rows)
  };
}
