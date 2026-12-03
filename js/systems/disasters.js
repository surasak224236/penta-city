/* ภัยพิบัติ + เหตุการณ์ดี — เพิ่มเหตุการณ์ใหม่: CG.EVENTS.push({ id, weight, good?, canHappen?, apply(s) }) */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game;
  const built = s => s.stats.mine.filter(id => s.tiles[id].building && s.tiles[id].building !== 'castle');

  CG.EVENTS = [
    { id: 'fire', weight: 3, canHappen: s => built(s).length > 0,
      apply(s) {
        const ids = built(s), houses = ids.filter(id => s.tiles[id].building === 'house');
        const target = U.pick(houses.length && Math.random() < 0.7 ? houses : ids), burned = [target];
        CG.grid.byId[target].neighbors.forEach(n => {
          if (s.tiles[n].owner === 'P' && s.tiles[n].building && Math.random() < 0.3) burned.push(n);
        });
        const n = burned.filter(id => G().damageBuilding(s, id, 'fire')).length;
        return `🔥 ไฟไหม้! อาคารเสียหาย ${n} แห่ง`;
      } },
    { id: 'flood', weight: 2, canHappen: s => s.stats.mine.some(id => G().nearWater(s, id)),
      apply(s) {
        const ids = s.stats.mine.filter(id => G().nearWater(s, id)); let dmg = 0;
        ids.forEach(id => {
          s.tiles[id].fx = { type: 'flood', days: 5 };
          if (s.tiles[id].building && Math.random() < 0.3 && G().damageBuilding(s, id, 'flood')) dmg++;
        });
        s.res.food *= 0.8;
        return `🌊 น้ำท่วม ${ids.length} พื้นที่! อาคารเสียหาย ${dmg} แห่ง อาหารเสีย 20%`;
      } },
    { id: 'quake', weight: 1, canHappen: s => built(s).length > 0,
      apply(s) {
        const ids = built(s), n = Math.min(ids.length, U.randInt(1, 3));
        for (let i = 0; i < n; i++) G().damageBuilding(s, ids.splice(Math.floor(Math.random() * ids.length), 1)[0], 'quake');
        s.happiness = Math.max(0, s.happiness - 5);
        return `🌋 แผ่นดินไหว! อาคารเสียหาย ${n} แห่ง`;
      } },
    { id: 'plague', weight: 2, canHappen: s => s.pop > 30,
      apply(s) {
        const loss = Math.round(s.pop * U.range(0.1, 0.25) * (1 - s.stats.plagueResist));
        s.pop -= loss;
        G().addEffect(s, { id: 'plague', name: 'โรคระบาด', icon: '🤢', days: 45, mods: { happiness: -10 } });
        return `🤢 โรคระบาด! ประชากรเสียชีวิต ${loss} คน`;
      } },
    { id: 'drought', weight: 2,
      apply(s) {
        G().addEffect(s, { id: 'drought', name: 'ภัยแล้ง', icon: '🏜️', days: 60, mods: { food: 0.5 } });
        return '🏜️ ภัยแล้ง! ผลผลิตอาหารลดครึ่งหนึ่ง 2 เดือน';
      } },
    // ---- เหตุการณ์ดี ----
    { id: 'harvest', good: true, weight: 2,
      apply(s) {
        G().addEffect(s, { id: 'harvest', name: 'ข้าวอุดม', icon: '🌾', days: 60, mods: { food: 1.5 } });
        return '🌾 ข้าวอุดมสมบูรณ์! อาหาร +50% 2 เดือน';
      } },
    { id: 'merchants', good: true, weight: 2,
      apply(s) { const g = Math.round(80 + s.day * 0.15); s.res.gold += g; return `🐪 กองคาราวานแวะมาค้าขาย ได้ ${g} ทอง`; } },
    { id: 'festival', good: true, weight: 1,
      apply(s) {
        G().addEffect(s, { id: 'festival', name: 'งานเทศกาล', icon: '🎉', days: 30, mods: { happiness: 10 } });
        return '🎉 จัดงานเทศกาล! ความสุข +10 เป็นเวลา 1 เดือน';
      } },
    { id: 'scholar', good: true, weight: 1,
      apply(s) { s.research.progress += 80; return '🧙 นักปราชญ์พเนจรมาเยือน ได้วิทยาการ +80'; } },
    { id: 'migrants', good: true, weight: 2,
      apply(s) { const n = 5 + Math.floor(s.day / 200); s.pop += n; return `🧳 ผู้อพยพ ${n} คนเข้ามาอยู่ในเมือง (แรงงานเพิ่มขึ้น)`; } },
  ];

  function trigger(s, good) {
    const se = G().season(s);
    const pool = CG.EVENTS.filter(e => !!e.good === good && (!e.canHappen || e.canHappen(s)))
      .map(e => ({ ev: e, weight: e.weight * ((se.events || {})[e.id] || 1) }));
    if (!pool.length) return;
    const ev = U.weightedPick(pool).ev;
    CG.log(ev.apply(s), good ? 'good' : 'bad');
    CG.events.emit('gameEvent', { id: ev.id, good });
  }

  CG.registerSystem({
    name: 'events',
    onDay(s) {
      s.effects = s.effects.filter(e => {
        if (--e.days <= 0) { CG.log(`${e.icon} ${e.name}สิ้นสุดลงแล้ว`); return false; }
        return true;
      });
      for (const id in s.tiles) { const t = s.tiles[id]; if (t.fx && --t.fx.days <= 0) t.fx = null; }
      if (s.day < cfg.DISASTER_GRACE_DAYS) return;
      if (Math.random() < cfg.DISASTER_CHANCE * s.stats.mods.disaster) trigger(s, false);
      else if (Math.random() < cfg.GOOD_EVENT_CHANCE * (s.era === 'golden' ? 2 : 1)) trigger(s, true);
    },
  });
})(window.CG);