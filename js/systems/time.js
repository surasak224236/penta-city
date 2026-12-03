/* ปฏิทิน ฤดูกาล และสภาพอากาศ */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game;
  CG.registerSystem({
    name: 'time',
    onDay(s) {
      const se = G().season(s);
      if (se.id === 'rainy') { if (Math.random() < 0.12) s.rain = !s.rain; } else s.rain = false;
      if (s.day % cfg.DAYS_PER_MONTH === 0) {
        const d = G().date(s);
        if (d.month === 0) {
          CG.log(`🎆 เข้าสู่ปีที่ ${d.year}! ประชากร ${Math.floor(s.pop)} คน · ทอง ${U.fmt(s.res.gold)} · ดินแดน ${s.stats.mine.length} พื้นที่`, 'era');
          CG.events.emit('newYear', d.year);
        }
        if (G().season({ day: s.day - 1 }).id !== se.id) CG.log(`${se.icon} เข้าสู่${se.name}`, 'info');
      }
    },
  });
})(window.CG);