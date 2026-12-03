/* การก่อสร้าง / อัปเกรด / ขุดค้น — ความเร็วขึ้นกับจำนวนช่างที่ได้รับ */
(function (CG) {
  const G = () => CG.game;
  CG.registerSystem({
    name: 'construction',
    onDay(s) {
      const crew = s.stats.labor.crew;
      for (const id of s.stats.mine) {
        const t = s.tiles[id];
        if (!t.build) continue;
        t.build.left -= crew[id] ? crew[id].ratio : 0; // ไม่มีช่าง = งานหยุด
        if (t.build.left > 0) continue;
        const w = t.build;
        t.build = null; t.fx = { type: 'build', days: 3 };
        if (w.kind === 'new') {
          t.building = w.type; t.level = 1; t.paused = false;
          CG.log(`✅ สร้าง${CG.BUILDINGS[w.type].name}เสร็จแล้ว`, 'good');
        } else if (w.kind === 'upgrade') {
          t.level++;
          CG.log(`✅ อัปเกรด${CG.BUILDINGS[t.building].name}เป็นระดับ ${t.level} แล้ว`, 'good');
        } else if (w.kind === 'dig') {
          const r = CG.RUINS[t.ruin];
          t.ruinActive = true;
          for (const k in r.reward || {}) s.res[k] += r.reward[k];
          if (r.revealRadius) G().reveal(s, id, r.revealRadius);
          CG.log(`🏺 ขุดค้น${r.name}สำเร็จ! ${r.desc}`, 'era');
          CG.events.emit('ruinActivated', t.ruin);
        }
        const b = t.building && CG.BUILDINGS[t.building];
        if (b && b.reveal && w.kind !== 'dig') G().reveal(s, id, b.reveal);
      }
    },
  });
})(window.CG);