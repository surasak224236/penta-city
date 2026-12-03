/* นักสำรวจ — เดินทางไปเปิดพื้นที่หมอก */
(function (CG) {
  const cfg = CG.CONFIG;
  CG.registerSystem({
    name: 'exploration',
    onDay(s) {
      s.scouts = s.scouts.filter(sc => {
        if (--sc.left > 0) return true;
        const n = CG.game.reveal(s, sc.target, cfg.SCOUT_RADIUS);
        CG.log(`🧭 นักสำรวจกลับมาแล้ว เปิดเผยพื้นที่ใหม่ ${n} แห่ง`, 'good');
        return false;
      });
    },
  });
})(window.CG);