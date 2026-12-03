/* การค้า: ราคาผันผวน ความสัมพันธ์ ความตึงเครียดตามชายแดน */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG;
  CG.trade = {
    price(s, c, res, mode) {
      const base = cfg.PRICES[res], tb = s.stats ? s.stats.tradeBonus : 0, rel = c.relation * 0.002, m = c.prices[res];
      return mode === 'sell' ? base * m * Math.min(0.95, 0.6 + tb + rel) : base * m * Math.max(1.05, 1.4 - tb - rel);
    },
    borders(s, c) { return c.tiles.some(id => CG.grid.byId[id].neighbors.some(n => s.tiles[n].owner === 'P')); },
  };
  CG.registerSystem({
    name: 'trade',
    onDay(s) {
      for (const c of s.cities) {
        if (!c.alive) continue;
        for (const r in cfg.PRICES) {
          const center = r === c.specialty ? 0.7 : 1.0;
          c.prices[r] = U.clamp(c.prices[r] + (center - c.prices[r]) * 0.02 + (Math.random() - 0.5) * 0.04, 0.4, 1.8);
        }
        c.relation += (50 - c.relation) * 0.003;
        if (s.day % 30 === 0 && CG.trade.borders(s, c)) {
          const before = c.relation;
          c.relation = Math.max(0, c.relation - 2);
          if (before >= cfg.HOSTILE_RELATION && c.relation < cfg.HOSTILE_RELATION)
            CG.log(`😠 ${c.name}ไม่พอใจที่ดินแดนเราประชิดชายแดน และกลายเป็นศัตรู!`, 'bad');
        }
      }
    },
  });
})(window.CG);