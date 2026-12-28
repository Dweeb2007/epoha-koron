#!/usr/bin/env node
/* «Небесный караван»: открытые таблицы баланса для клиента.

     node tools/gamedata.mjs [папка с таблицами] [куда писать]

   Читает shared/balance/v1_0_0_beta_1/*.json (набор SkyCaravan_GameData, версия правил 1.0.0-beta.1) и пишет docs/js/gd.js.
   В файл попадает только то, чем игра пользуется сейчас: названия предметов, рецепты, награды за главы, сюжетные предметы,
   узлы сбора, капитаны, главы и их условия, шесть портов, исходы сезона, режимы навигации, уровни профиля.
   Противники, боссы и остальные таблицы в клиент не идут (CLAUDE.md набора, раздел 2, пункт 3).
   Числа здесь не правят руками: меняется таблица — запускается этот файл заново. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.argv[2] || path.join(HERE, '..', 'shared', 'balance', 'v1_0_0_beta_1');
const OUT = process.argv[3] || path.join(HERE, '..', 'docs', 'js', 'gd.js');
const T = n => JSON.parse(fs.readFileSync(path.join(SRC, n + '.json'), 'utf8'));
const bad = [];
const need = (c, m) => { if (!c) bad.push(m); };
const int = (v, m) => { need(Number.isInteger(v) && v >= 0, m + ': ' + v); return v; };

const items = T('items'), ITEM = {};
for (const x of items) ITEM[x.id] = { n: x.name_ru, k: x.kind, ch: x.chapter_min, max: x.max_stack };

const RECIPE = {};
for (const r of T('recipes')) {
  need(ITEM[r.item_id], 'рецепт ' + r.id + ': нет предмета ' + r.item_id); need(!RECIPE[r.item_id], 'два рецепта на ' + r.item_id); need(r.output_qty === 1, r.id + ': выход не 1');
  RECIPE[r.item_id] = { c: [int(r.cost_wood, r.id), int(r.cost_metal, r.id), int(r.cost_crystal, r.id)], sec: int(r.duration_s, r.id), b: r.building_id, lv: r.building_level, ch: r.chapter_min };
}

const chapters = T('chapters').sort((a, b) => a.chapter - b.chapter), rewards = {}; for (const r of T('rewards')) rewards[r.id] = r;
const CHAPTER = {}, CHREW = {};
for (const c of chapters) {
  CHAPTER[c.chapter] = { n: c.name_ru, season: c.season_id, week: c.week, party: [c.min_party, c.max_party] };
  const r = rewards[c.reward_id]; need(r, 'нет награды ' + c.reward_id); if (!r) continue;
  need(r.once === true && !r.item_id, c.reward_id + ': ждали разовую награду без предмета');
  CHREW[c.chapter] = [int(r.wood, c.reward_id), int(r.metal, c.reward_id), int(r.crystal, c.reward_id), int(r.xp, c.reward_id)];
}
need(chapters.length === 21, 'глав не 21');

const OBJ = {};
for (const o of T('chapter_objectives').sort((a, b) => a.chapter_id < b.chapter_id ? -1 : a.chapter_id > b.chapter_id ? 1 : a.sequence - b.sequence)) {
  const n = +o.chapter_id.slice(2); need(CHAPTER[n], 'условие ' + o.id + ': нет главы'); (OBJ[n] = OBJ[n] || []).push([o.event_type, o.target, o.aggregate]);
}

const GRANT = [];
for (const g of T('story_grants')) { need(ITEM[g.item_id], 'выдача ' + g.id + ': нет предмета'); need(g.once_per_account === true && g.qty === 1, g.id + ': ждали одну штуку один раз'); GRANT.push([g.item_id, +g.chapter_id.slice(2), g.grant_event]); }
GRANT.sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));

const NODE = {};
for (const x of T('resource_nodes')) if (x.tier === 1) NODE[x.resource_id] = { total: x.capacity, per: x.batch_units, every: x.tick_s * 1000, regen: x.respawn_s * 1000 };
need(NODE.wood && NODE.metal && NODE.crystal, 'узлы сбора первого уровня');

const CAPTAIN = {}; for (const c of T('captains')) CAPTAIN[c.id] = { n: c.name_ru, r: c.role_ru, ch: c.unlock_chapter, ev: c.unlock_event };

const stages = T('port_stages'), PORT = [];
for (const p of T('shared_ports')) {
  const s = k => stages.find(x => x.port_id === p.id && x.stage === k); need(s('A') && s('B') && s('C'), p.id + ': три этапа');
  need(s('A').target === 100 && s('B').lens_qty === 1 && s('B').winch_qty === 1 && s('C').window_s === 90, p.id + ': этапы не как на стр. 25');
  PORT.push({ id: p.id, n: p.name_ru, job: p.stage_a_task_ru, unlock: p.success_unlock });
}
need(PORT.length === 6, 'портов не 6');
const set = {}; for (const s of T('settings')) set[s.id] = s.value;
const SEASON = { work: set['season.stage_work_goal'], window: set['season.tow_window_s'], windows: set['season.tow_windows_min'], ports: set['season.shared_ports'] };
need(SEASON.window === 90 && SEASON.ports === 6, 'сезон: окно 90 с и шесть портов');

const OUTCOME = T('season_outcomes').map(o => ({ id: o.id, min: o.min_ports, max: o.max_ports, scene: o.scene_ru })).sort((a, b) => a.min - b.min);
const NAV = T('navigation_modes').map(m => ({ id: m.id, n: m.name_ru, d: m.description_ru }));
const XP = T('player_levels').sort((a, b) => a.level - b.level).map(l => l.xp_total);
need(XP[0] === 0 && XP.every((v, i) => !i || v > XP[i - 1]), 'уровни профиля растут');

if (bad.length) { console.error('ТАБЛИЦЫ НЕ СОШЛИСЬ:\n  ' + bad.join('\n  ')); process.exit(1); }
const prov = T('provenance').find(p => p.id === 'proposed_v1');
const data = { VER: set['server.default_rules_version'], NOTE: prov ? prov.meaning_ru : '', ITEM, RECIPE, CHAPTER, CHREW, OBJ, GRANT, NODE, CAPTAIN, PORT, SEASON, OUTCOME, NAV, XP, OVERFLOW_TO_MAIL: set['economy.overflow_to_mail_rewards'] === true };
const body = Object.keys(data).map(k => '    ' + k + ': ' + JSON.stringify(data[k])).join(',\n');
fs.writeFileSync(OUT, `/* «Небесный караван» — открытые таблицы баланса (версия правил ${data.VER}).
   Собрано tools/gamedata.mjs из shared/balance/v1_0_0_beta_1 — руками не править. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.KVG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
${body}
  };
});
`);
console.log('gd.js: предметов ' + Object.keys(ITEM).length + ', рецептов ' + Object.keys(RECIPE).length + ', глав ' + chapters.length + ', условий ' + Object.values(OBJ).reduce((a, b) => a + b.length, 0)
  + ', выдач ' + GRANT.length + ', портов ' + PORT.length + ', уровней ' + XP.length + ' · ' + fs.statSync(OUT).size + ' байт');
