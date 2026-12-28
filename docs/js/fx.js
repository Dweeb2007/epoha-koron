/* Эффекты «Небесного каравана»: раскадровки набора SkyCaravan_VFX (лист 6×4, 24 кадра) поверх сцены.
   Листы docs/fx/<id>.webp и список js/fxl.js делает tools/fxpack.py. Это только картинка: правила игры от неё не зависят.

   FX.spawn(parent, id, x, y, size, opt) — эффект с центром в точке (x, y) слоя parent, сторона кадра size (в точках слоя).
        opt.key  — имя: эффект с тем же именем заменяется, им можно управлять (FX.move, FX.stop)
        opt.loop — крутить по кругу (по умолчанию как в наборе); opt.rot — поворот, градусы; opt.flip — зеркально
   FX.move(key, x, y, rot, flip), FX.stop(key), FX.has(key), FX.clear(prefix), FX.stat() */
(function () {
  'use strict';
  const L = window.KVFL || {}, BASE = 'fx/', act = [], img = {}, cnt = {};
  let raf = 0;
  const nowMs = () => performance.now();
  function pre(id) { if (!img[id]) { const m = img[id] = { ok: 0 }, i = new Image(); i.onload = () => { m.ok = 1; }; i.onerror = () => { m.ok = -1; }; i.src = BASE + id + '.webp'; m.i = i; } return img[id]; }
  function kill(k) { const a = act[k]; act.splice(k, 1); if (a.el.parentNode) a.el.parentNode.removeChild(a.el); }
  function tf(a) { a.el.style.transform = 'translate(-50%,-50%)' + (a.g ? ' scaleY(.574)' : '') + (a.rot ? ' rotate(' + a.rot.toFixed(1) + 'deg)' : '') + (a.flip ? ' scaleX(-1)' : ''); }
  function tick(t) {
    raf = 0;
    for (let k = act.length - 1; k >= 0; k--) {
      const a = act[k], m = img[a.id];
      if (!a.el.isConnected || m.ok < 0) { kill(k); continue; }
      if (!m.ok) { if (!a.loop && t - a.born > 800) kill(k); continue; }        // лист не успел загрузиться — разовый эффект пропускаем
      if (!a.t0) { a.t0 = t; a.el.style.backgroundImage = 'url(' + BASE + a.id + '.webp)'; a.el.style.visibility = 'visible'; }
      let f = Math.floor((t - a.t0) / 1000 * a.fps);
      if (f >= 24) { if (a.loop) f %= 24; else { kill(k); continue; } }
      if (f !== a.f) { a.f = f; a.el.style.backgroundPosition = (f % 6) * 20 + '% ' + ((f / 6 | 0) * 100 / 3).toFixed(3) + '%'; }
    }
    if (act.length) raf = requestAnimationFrame(tick);
  }
  function stop(key) { for (let k = act.length - 1; k >= 0; k--) if (act[k].key === key) kill(k); }
  function spawn(parent, id, x, y, size, o) {
    const d = L[id]; o = o || {};
    if (!d || !parent || !(size > 0)) return false;
    if (o.key) { const a = act.find(q => q.key === o.key); if (a && a.id === id && a.el.parentNode === parent) { move(o.key, x, y, o.rot, o.flip); return true; } stop(o.key); }
    if (act.length >= 20) return false;
    pre(id);
    const el = document.createElement('i'); el.className = 'fx'; el.dataset.fx = id;
    el.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;visibility:hidden';
    const a = { id, el, fps: d[1], loop: o.loop != null ? !!o.loop : !!d[2], key: o.key || '', g: d[0] === 'g', rot: o.rot || 0, flip: !!o.flip, born: nowMs(), t0: 0, f: -1 };
    tf(a); parent.appendChild(el); act.push(a); cnt[id] = (cnt[id] || 0) + 1;
    if (!raf) raf = requestAnimationFrame(tick);
    return true;
  }
  function move(key, x, y, rot, flip) { const a = act.find(q => q.key === key); if (!a) return; a.el.style.left = x.toFixed(1) + 'px'; a.el.style.top = y.toFixed(1) + 'px'; if ((rot || 0) !== a.rot || !!flip !== a.flip) { a.rot = rot || 0; a.flip = !!flip; tf(a); } }
  window.FX = {
    list: L, spawn, move, stop, preload: ids => ids.forEach(i => { if (L[i]) pre(i); }),
    has: key => act.some(a => a.key === key),
    clear: p => { for (let k = act.length - 1; k >= 0; k--) if (!p || act[k].key.indexOf(p) === 0) kill(k); },
    stat: () => ({ n: act.length, cnt: Object.assign({}, cnt), keys: act.filter(a => a.key).map(a => a.key + '=' + a.id), live: act.map(a => { const r = a.el.getBoundingClientRect(); return { id: a.id, key: a.key, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), on: !!a.t0, f: a.f, layer: a.el.parentNode && a.el.parentNode.id }; }), bad: Object.keys(img).filter(i => img[i].ok < 0) })
  };
})();
