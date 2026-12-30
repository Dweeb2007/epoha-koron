import { worldStep, publicSky } from './world.mjs';
// Входные данные — лишь намерение игрока, а не состояние, время или uid.
// Репозиторий загружает серверное состояние и атомарно сохраняет с compare-and-swap.
const own = (o, k) => Object.hasOwn(o, k);
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const exact = (o, keys) => obj(o) && Object.keys(o).every(k => keys.includes(k));
const word = v => typeof v === 'string' && /^[a-zA-Z0-9_.:-]{1,100}$/.test(v) && !['__proto__','constructor','prototype'].includes(v);
const commandId = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(v);
const validRev = v => Number.isSafeInteger(v) && v >= 1;
const school = v => ['blue','green','red','amber'].includes(v);
const uuid = v => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const noArgs = a => exact(a, []);
const one = (a, key) => exact(a, [key]) && word(a[key]);
// События от общего неба (run.assist*, run.delivered) намеренно отсутствуют:
// их можно применять только от достоверного серверного рейса, не от клиента.
const validators = {
  'capital.manage': a=>exact(a,['op','key','value'])&&word(a.op)&&word(a.key)&&word(a.value),
  'letter.read': a => one(a, 'id'),
  'scene.seen': a => exact(a, ['ids']) && Array.isArray(a.ids) && a.ids.length > 0 && a.ids.length <= 128 && a.ids.every(word),
  'crew.assign': a => one(a, 'id') && a.id === 'nika',
  'trip.dispatch': a => one(a, 'to'),
  'trip.return': noArgs, 'scout.send': noArgs, 'run.tether': noArgs,
  'run.board': a => exact(a, ['n']) && Number.isInteger(a.n) && a.n >= 1 && a.n <= 6,
  'run.pickup': noArgs, 'dock.repair': noArgs, 'run.land': noArgs,
  'build.start': a => one(a, 'kind'), 'build.upgrade': a => one(a, 'kind'),
  'radio.install': noArgs, 'shipyard.restore': noArgs, 'radio.listen': noArgs,
  'ship.upgrade': noArgs, 'research.start': a=>one(a,'id'), 'market.start': a=>one(a,'id'), 'craft.start': a => one(a, 'item'), 'mail.claim': noArgs,
  'story.do': a => noArgs(a) || one(a, 'opt') || one(a, 'port') || (exact(a, ['done']) && a.done === 1)
};
const worldValidators = {
  'party.create': a => exact(a,['open']) && typeof a.open==='boolean',
  'party.join': a => (exact(a,['run']) && uuid(a.run)) || (exact(a,['code']) && typeof a.code==='string' && /^[A-Z2-9]{6}$/.test(a.code)),
  'party.leave': a => exact(a,['run']) && uuid(a.run), 'run.close': noArgs,
  'run.pickup': a => exact(a,['run']) && uuid(a.run), 'trip.return': a => exact(a,['run']) && uuid(a.run)
};
export function validate(raw) {
  if (!obj(raw) || typeof raw.op !== 'string') return null;
  if (raw.op === 'sync') return exact(raw, ['op']) ? { op: 'sync' } : null;
  if (raw.op === 'create') {
    if (!exact(raw, ['op','id','name','school','confirmLegacy']) || !commandId(raw.id) || typeof raw.name !== 'string' ||
        !school(raw.school) || (raw.confirmLegacy!==undefined && typeof raw.confirmLegacy!=='boolean')) return null;
    const name = raw.name.trim();
    if (name.length < 2 || name.length > 20 || /[\x00-\x1f\x7f]/.test(name)) return null;
    return { op: 'create', id: raw.id, name, school: raw.school, confirmLegacy:raw.confirmLegacy===true };
  }
  const handlers=raw.op==='command'?validators:raw.op==='world'?worldValidators:null;
  if (!handlers || !exact(raw, ['op','id','revision','type','args']) || !commandId(raw.id) ||
      !validRev(raw.revision) || typeof raw.type !== 'string' || !own(handlers, raw.type) ||
      !handlers[raw.type](raw.args)) return null;
  return { op: raw.op, id: raw.id, revision: raw.revision, type: raw.type, args: raw.args };
}
const err = code => ({ ok: false, code });
const snapshot = (head, result = { ok: true }, uid) => ({
  ...result, revision: head.revision || 0, serverTime: head.now, state: head.state ?? null, legacy:!!head.legacy, sky:publicSky(head,uid)
});
const canonical = x => Array.isArray(x) ? x.map(canonical) : obj(x) ?
  Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])])) : x;
const same = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
export async function play({ rules, repo, uid, request }) {
  if (typeof uid !== 'string' || !uid) return err('NO_ACCESS');
  const req = validate(request);
  if (!req) return err('BAD_REQUEST');
  // При повторе команды revision может уже измениться; id связан с исходным намерением.
  const body = ['command','world'].includes(req.op) ? { op: req.op, type: req.type, args: req.args } :
    req.op === 'create' ? { op: req.op, name: req.name, school: req.school, confirmLegacy:req.confirmLegacy } : null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const head = await repo.load(uid, req.id ?? null, req);
    const respond = (h,r) => snapshot(h,r,uid);
    if (!Number.isSafeInteger(head.now) || head.now < 0) throw new Error('Invalid database time');
    if (head.receipt) {
      // Backward-compatible receipt created by original isolated prototype.
      const recorded=head.receipt.request;
      if (!same(recorded, body) && !(req.op==='create'&&!own(recorded,'confirmLegacy')&&same({...recorded,confirmLegacy:false},body))) return respond(head, err('ID_REUSED'));
      return respond(head, { ...head.receipt.result, events: [], repeat: true });
    }
    if (req.op === 'create' && head.state) return respond(head, err('ALREADY_CREATED'));
    if (req.op === 'create' && head.legacy && !req.confirmLegacy) return respond(head, err('LEGACY_CONFIRM'));
    if (req.op !== 'create' && !head.state) return respond(head, req.op === 'sync' ? { ok: true } : err('NO_PORT'));
    if (['command','world'].includes(req.op) && head.revision !== req.revision) return respond(head, err('STALE_REV'));
    const state = head.state ? structuredClone(head.state) : rules.newState(uid, req.name, req.school, head.now);
    if (state.uid !== uid || !rules.ok(state)) throw new Error('Invalid stored state');
    const t = Math.max(head.now, state.prodAt, state.ts);
    const knownScene=id=>['intro','adrift','six','homefull','landed','wh','engine','mast','yard','clocks','mira'].includes(id) || (
      /^c(?:[4-9]|1[0-9]|2[01]):(?:in|out|[0-9]{1,3})$/.test(id) &&
      (()=>{const [n,i]=id.slice(1).split(':');const c=rules.STORY.CH[Number(n)];return !!c && (i==='in'||i==='out'||Number(i)<c.steps.length);})()
    );
    if (req.op==='command' && ((req.type==='scene.seen'&&!req.args.ids.every(knownScene)) || (req.type.startsWith('build.') && !own(rules.KIND, req.args.kind)) ||
        (req.type==='research.start'&&!own(rules.GD.TECH,req.args.id)) || (req.type==='market.start'&&!own(rules.GD.CONTRACT,req.args.id)) ||
        (req.type==='craft.start' && !own(rules.GD.RECIPE,req.args.item)) ||
        (req.type==='trip.dispatch' && !own(rules.nodes(state),req.args.to)))) return respond(head,err('BAD_REQUEST'));
    const next=worldStep({rules,state,head,req,uid,now:t});
    state.ts=t;
    const committed=await repo.commit({uid,expected:head.revision||0,id:req.id??null,
       request:body,state,result:next.result,run:next.run,membership:next.membership});
    if(committed.conflict)continue;
    if(committed.code)return respond(head,err(committed.code));
    const fresh=await repo.load(uid,null,{op:'sync'});
    return respond(fresh,{...committed.result,...(committed.repeat?{events:[],repeat:true}:{})});
  }
  return err('QUEUE_BUSY');
}
