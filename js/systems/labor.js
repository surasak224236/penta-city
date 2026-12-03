/* ระบบแรงงาน — ทุกอาคารต้องมีคนงาน ประชากรที่ไม่มีงานทำ = คนว่างงาน (เกณฑ์เป็นทหารได้)
   ลำดับการจัดคน: ความสำคัญ สูง → ปกติ → ต่ำ (ตั้งได้ในแท็บแรงงาน)
   อาคารที่ได้คนไม่ครบจะทำงานตามสัดส่วน เช่น ได้ 3/5 คน = ผลผลิต 60% */
(function (CG) {
  const cfg = CG.CONFIG;

  CG.labor = {
    // จำนวนคนงานที่อาคารต้องใช้ (คิดส่วนลดจากเทคโนโลยี/โบราณสถานแล้ว)
    need(s, type, level, bonus) {
      const b = CG.BUILDINGS[type], saving = Math.min(0.6, (bonus && bonus.workerSaving) || 0);
      return b.workers ? Math.max(1, Math.ceil(b.workers * level * (1 - saving))) : 0;
    },
    priority(s, key) { return s.laborPriority[key] ?? 1; },

    allocate(s, mine, bonus) {
      const jobs = [];
      for (const id of mine) {
        const t = s.tiles[id];
        if (t.build) jobs.push({ id, key: 'build', need: cfg.CONSTRUCTION_CREW });
        if (t.building) {
          const need = this.need(s, t.building, t.level, bonus);
          if (need > 0) jobs.push({ id, key: t.building, need: t.paused ? 0 : need, paused: t.paused });
        }
      }
      jobs.forEach((j, i) => { j.prio = this.priority(s, j.key); j.i = i; });
      jobs.sort((a, b) => b.prio - a.prio || a.i - b.i);

      const total = Math.max(0, Math.floor(s.pop));
      let pool = total, needTotal = 0;
      const work = {}, crew = {}, byKey = {};
      for (const j of jobs) {
        const staff = Math.min(j.need, pool);
        pool -= staff; needTotal += j.need;
        const rec = { need: j.need, staff, ratio: j.need ? staff / j.need : 0, paused: !!j.paused };
        (j.key === 'build' ? crew : work)[j.id] = rec;
        const k = (byKey[j.key] = byKey[j.key] || { need: 0, staff: 0, count: 0 });
        k.need += j.need; k.staff += staff; k.count++;
      }
      return {
        total, employed: total - pool, idle: pool, need: needTotal,
        shortage: Math.max(0, needTotal - (total - pool)), work, crew, byKey,
        ratio: id => (work[id] ? work[id].ratio : 1), // อาคารที่ไม่ใช้คนงาน = 1
      };
    },
  };

  // แจ้งเตือนกลางเดือนเมื่อขาดแรงงาน
  CG.registerSystem({
    name: 'labor',
    onDay(s) {
      if (s.day % cfg.DAYS_PER_MONTH !== 15 || !s.stats) return;
      const L = s.stats.labor;
      if (L.shortage > 0) CG.log(`👷 ขาดแรงงาน ${L.shortage} คน — อาคารบางแห่งทำงานไม่เต็มที่ (ดูแท็บแรงงาน)`, 'warn');
      const stalled = Object.values(L.crew).filter(c => c.staff === 0).length;
      if (stalled) CG.log(`🔨 งานก่อสร้าง ${stalled} แห่งหยุดชะงักเพราะไม่มีคนงาน`, 'bad');
    },
  });
})(window.CG);