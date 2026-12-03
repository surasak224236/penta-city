/* การวิจัย — วิทยาการสะสมทุกวัน เมื่อครบจะได้เทคโนโลยี */
(function (CG) {
  const cfg = CG.CONFIG;
  CG.registerSystem({
    name: 'research',
    onDay(s) {
      const R = s.research;
      R.progress += s.stats.prod.science / cfg.DAYS_PER_MONTH;
      if (!R.current) {
        if (s.day % 90 === 0) CG.log('🔬 ยังไม่ได้เลือกงานวิจัย — วิทยาการกำลังสะสมรอไว้', 'warn');
        return;
      }
      const tech = CG.TECHS[R.current];
      if (R.progress >= tech.cost) {
        R.progress -= tech.cost;
        R.done[R.current] = true;
        const id = R.current;
        R.current = null;
        CG.log(`🎓 วิจัยสำเร็จ: ${tech.icon} ${tech.name} — ${tech.desc}`, 'era');
        CG.events.emit('techDone', id);
      }
    },
  });
})(window.CG);