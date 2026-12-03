/* ยุคสมัย: ความรุ่งเรือง → ยุคทอง / ยุคมืด (มีช่วงกันสลับไปมา) */
(function (CG) {
  CG.era = {
    breakdown(s, st) {
      const goldOk = st.net.gold >= 0 && s.res.gold >= 0;
      const armyOk = st.power >= CG.game.expectedThreat(s);
      const L = st.labor, laborOk = st.idleRatio <= 0.3 && L.shortage <= L.need * 0.2;
      return [
        { label: `ความสุขประชาชน (${Math.round(s.happiness)})`, pts: s.happiness * 0.4, max: 40 },
        { label: 'อาหารพอเพียง', pts: st.net.food >= 0 ? 15 : 0, max: 15 },
        { label: 'การเงินมั่นคง', pts: goldOk ? 15 : 0, max: 15 },
        { label: `ขนาดประชากร (${Math.floor(s.pop)}/300)`, pts: Math.min(15, s.pop / 20), max: 15 },
        { label: 'กองทัพพร้อมรบ', pts: armyOk ? 10 : 0, max: 10 },
        { label: 'การจ้างงานสมดุล', pts: laborOk ? 5 : 0, max: 5 },
      ];
    },
    target(s, st) { return CG.util.clamp(this.breakdown(s, st).reduce((a, b) => a + b.pts, 0), 0, 100); },
  };

  CG.registerSystem({
    name: 'era',
    onDay(s) {
      const E = CG.CONFIG.ERA;
      s.prosperity += (CG.era.target(s, s.stats) - s.prosperity) * 0.01;
      let next = s.era;
      if (s.era === 'normal') {
        if (s.prosperity >= E.GOLDEN_ENTER) next = 'golden';
        else if (s.prosperity <= E.DARK_ENTER) next = 'dark';
      } else if (s.era === 'golden' && s.prosperity < E.GOLDEN_EXIT) next = 'normal';
      else if (s.era === 'dark' && s.prosperity > E.DARK_EXIT) next = 'normal';
      if (next !== s.era) {
        const prev = s.era;
        s.era = next;
        CG.log(`${CG.ERAS[next].icon} ${CG.ERAS[next].enterMsg}`, 'era');
        CG.events.emit('eraChanged', { prev, next });
      }
    },
  });
})(window.CG);