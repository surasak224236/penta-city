/* จุดเริ่มต้นเกม — ถ้ามีข้อผิดพลาดจะแจ้งบนหน้าจอพร้อมชื่อไฟล์และบรรทัด */
(function (CG) {
  function report(where, e) {
    console.error(e);
    const stack = String((e && e.stack) || '').split('\n').slice(0, 5)
      .map(l => l.replace(/file:\/\/\/.*?penta-city\//i, '')).join('<br>');
    showError('❌ <b>' + where + ':</b> ' + (e && e.message) + '<br><small>' + stack + '</small>');
  }

  function start() {
    try {
      setStatus('⏳ กำลังสร้างแผนที่...');
      CG.grid.build(CG.CONFIG.MAP_W, CG.CONFIG.MAP_H);
      const canvas = document.getElementById('game');
      CG.renderer.init(canvas);
      CG.minimap.init(document.getElementById('minimap'));
      CG.ui.init();
      CG.input.init(canvas);

      const hasSave = localStorage.getItem(CG.CONFIG.SAVE_KEY);
      if (!(hasSave && CG.game.load())) CG.game.newGame();
      CG.renderer.centerOnStart();
      setStatus('✅ เกมพร้อมแล้ว — คลิกพื้นที่สว่างบนแผนที่เพื่อวางปราสาท');
      setTimeout(() => setStatus(''), 8000);
    } catch (e) {
      setStatus('❌ เริ่มเกมไม่สำเร็จ');
      report('เริ่มเกมไม่สำเร็จ', e);
      return;
    }

    let last = performance.now(), crashed = false;
    function frame(now) {
      try {
        const dt = Math.min(100, now - last); last = now;
        CG.game.update(dt);
        CG.renderer.render(dt);
        CG.minimap.render();
        CG.ui.update(now);
      } catch (e) {
        if (!crashed) { crashed = true; report('เกิดข้อผิดพลาดระหว่างเล่น', e); }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})(window.CG);