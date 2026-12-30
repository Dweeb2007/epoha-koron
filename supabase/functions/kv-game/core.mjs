// Входные данные — лишь намерение игрока, а не состояние, время или uid.
// Репозиторий загружает серверное состояние и атомарно сохраняет с compare-and-swap.
const own = (o, k) => Object.hasOwn(o, k);
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const exact = (o, keys) => obj(o) && Object.keys(o).every(k => keys.includes(k));
const word = v => typeof v === 'string' && /^[a-zA-Z0-9_.:-]{1,100}$/.test(v) && !['__proto__','constructor','prototype'].includes(v);
const commandId = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(v);
const validRev = v => Number.isSafeInteger(v) && v >= 1;
const school = v => ['blue','green','red','amber'].includes(v);
const noArgs = a => exact(a, []);
const one = (a, key) => exact(a, [key]) && word(a[key]);
// События от общего неба (run.assist*, run.delivered) намеренно отсутствуют:
// их можно применять только от достоверного серверного рейса, не от клиента.
const validators = {
  'letter.read': a => one(a, 'id'),
  'scene.seen': a => exact(a, ['ids']) && Array.isArray(a.ids) && a.ids.length > 0 && a.ids.length <= 30 && a.ids.every(word),
  'crew.assign': a => one(a, 'id') && a.id === 'nika',
  'trip.dispatch': a => one(a, 'to'),
  'trip.return': noArgs, 'scout.send': noArgs, 'run.tether': noArgs,
  'run.board': a => exact(a, ['n']) && Number.isInteger(a.n) && a.n >= 1 && a.n <= 6,
  'run.pickup': noArgs, 'dock.repair': noArgs, 'run.land': noArgs,
  'build.start': a => one(a, 'kind'), 'build.upgrade': a => one(a, 'kind'),
  'radio.install': noArgs, 'shipyard.restore': noArgs, 'radio.listen': noArgs,
  'ship.upgrade': noArgs, 'craft.start': a => one(a, 'item'), 'mail.claim': noArgs,
  'story.do': a => noArgs(a) || one(a, 'opt') || one(a, 'port') || (exact(a, ['done']) && a.done === 1)
};
export function validate(raw) {
  if (!obj(raw) || typeof raw.op !== 'string') return null;
  if (raw.op === 'sync') return exact(raw, ['op']) ? { op: 'sync' } : null;
  if (raw.op === 'create') {
    if (!exact(raw, ['op','id','name','school']) || !commandId(raw.id) || typeof raw.name !== 'string' ||
        !school(raw.school)) return null;
    const name = raw.name.trim();
    if (name.length < 2 || name.length > 20 || /[\x00-\x1f\x7f]/.test(name)) return null;
    return { op: 'create', id: raw.id, name, school: raw.school };
  }
  if (raw.op !== 'command' || !exact(raw, ['op','id','revision','type','args']) || !commandId(raw.id) ||
      !validRev(raw.revision) || typeof raw.type !== 'string' || !own(validators, raw.type) ||
      !validators[raw.type](raw.args)) return null;
  return { op: 'command', id: raw.id, revision: raw.revision, type: raw.type, args: raw.args };
}
const err = code => ({ ok: false, code });
const snapshot = (head, result = { ok: true }) => ({
  ...result, revision: head.revision || 0, serverTime: head.now, state: head.state ?? null
});
const canonical = x => Array.isArray(x) ? x.map(canonical) : obj(x) ?
  Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])])) : x;
const same = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
export async function play({ rules, repo, uid, request }) {
  if (typeof uid !== 'string' || !uid) return err('NO_ACCESS');
  const req = validate(request);
  if (!req) return err('BAD_REQUEST');
  // При повторе команды revision может уже измениться; id связан с исходным намерением.
  const body = req.op === 'command' ? { op: req.op, type: req.type, args: req.args } :
    req.op === 'create' ? { op: req.op, name: req.name, school: req.school } : null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const head = await repo.load(uid, req.id ?? null);
    if (!Number.isSafeInteger(head.now) || head.now < 0) throw new Error('Invalid database time');
    if (head.receipt) {
      if (!same(head.receipt.request, body)) return snapshot(head, err('ID_REUSED'));
      // Возвращаем актуальное состояние, а не старый снимок/повтор старых визуальных событий.
      return snapshot(head, { ...head.receipt.result, events: [], repeat: true });
    }
    if (req.op === 'create' && head.state) return snapshot(head, err('ALREADY_CREATED'));
    if (req.op !== 'create' && !head.state) return snapshot(head, req.op === 'sync' ? { ok: true } : err('NO_PORT'));
    if (req.op === 'command' && head.revision !== req.revision) return snapshot(head, err('STALE_REV'));
    let state = head.state ? structuredClone(head.state) : rules.newState(uid, req.name, req.school, head.now);
    if (state.uid !== uid || !rules.ok(state)) throw new Error('Invalid stored state');
    const t = Math.max(head.now, state.prodAt, state.ts);
    let result = { ok: true, events: [] };
    if (req.op === 'sync') result.events = rules.advance(state, t);
    else if (req.op === 'command') {
      // Не используем ограниченный клиентский кеш rc: квитанции хранятся в БД.
      // Внутренние поля только из сохранённого состояния. Проверяем также ключи словарей.
      if ((req.type.startsWith('build.') && !own(rules.KIND, req.args.kind)) ||
          (req.type === 'craft.start' && !own(rules.GD.RECIPE, req.args.item)) ||
          (req.type === 'trip.dispatch' && !own(rules.nodes(state), req.args.to))) return snapshot(head, err('BAD_REQUEST'));
      result = rules.cmd(state, { type: req.type, args: req.args }, t);
    }
    // Отклонённая команда тоже фиксируется: повтор не может превратиться в успешную покупку.
    // Время продвигается при sync/команде; обработчики не должны менять состояние при отказе,
    // кроме advance(). Сохраняем advance независимо от ошибок игрового действия.
    if (!result.ok) {
      const advanced = structuredClone(head.state);
      result.events = rules.advance(advanced, t);
      state = advanced;
    }
    state.ts = t;
    const committed = await repo.commit({ uid, expected: head.revision || 0, id: req.id ?? null,
      request: body, state, result });
    if (committed.conflict) continue;
    if (committed.code) return snapshot(committed, err(committed.code));
    return snapshot(committed, { ...committed.result, ...(committed.repeat ? { events: [], repeat: true } : {}) });
  }
  return err('QUEUE_BUSY');
}
