/* เศรษฐกิจ: ผลิต/บริโภค ประชากร ความสุข (ค่าใน stats เป็น "ต่อเดือน" จึงหารด้วยจำนวนวัน) */
(function (CG) {
  const cfg = CG.CONFIG, G = () => CG.game;
  CG.registerSystem({
    name: 'economy',
    onDay(s) {
      const st = G().computeStats(s), k = 1 / cfg.DAYS_PER_MONTH;
      s.stats = st;
      for (const r in CG.RESOURCES) {
        s.res[r] += st.net[r] * k;
        if (r !== 'gold') s.res[r] = Math.max(0, s.res[r]); // ทองติดลบได้ (เป็นหนี้)
      }
      const starving = s.res.food <= 0 && st.net.food < 0;
      const growth = 1 + (st.bonus.growth || 0);
      if (starving) {
        s.pop = Math.max(1, s.pop * 0.997);
        if (s.soldiers > 0 && Math.random() < 0.05) s.soldiers--;
        if (s.day % 15 === 0) CG.log('🍂 ขาดแคลนอาหาร! ประชากรลดลง', 'bad');
      } else if (s.pop < st.housing && s.happiness >= cfg.GROWTH_MIN_HAPPINESS) {
        s.pop = Math.min(st.housing, s.pop + Math.max(0.03, (st.housing - s.pop) * cfg.GROWTH_RATE * growth * s.happiness / 100));
      } else if (s.pop > st.housing) {
        s.pop -= (s.pop - st.housing) * 0.02;
      }
      s.happiness += (st.happinessTarget - s.happiness) * 0.03;
      if (s.res.gold < 0 && s.day % 30 === 0) CG.log('💸 คลังติดลบ! ประชาชนไม่พอใจ', 'bad');
    },
  });
})(window.CG);