/* เมาส์ / สัมผัส / คีย์บอร์ด */
(function (CG) {
  CG.input = {
    init(canvas) {
      const R = CG.renderer;
      let down = null, dragged = false;

      canvas.addEventListener('pointerdown', e => {
        down = { x: e.clientX, y: e.clientY, cx: R.cam.x, cy: R.cam.y }; dragged = false;
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', e => {
        if (down) {
          const dx = e.clientX - down.x, dy = e.clientY - down.y;
          if (Math.abs(dx) + Math.abs(dy) > 6) dragged = true;
          if (dragged) { R.cam.x = down.cx + dx / R.scale; R.cam.y = down.cy + dy / R.scale; return; }
        }
        CG.ui.hoverId = R.pick(e.clientX, e.clientY);
      });
      canvas.addEventListener('pointerup', e => {
        if (down && !dragged) CG.ui.selectTile(R.pick(e.clientX, e.clientY));
        down = null;
      });
      canvas.addEventListener('pointercancel', () => (down = null));
      canvas.addEventListener('pointerleave', () => (CG.ui.hoverId = null));
      canvas.addEventListener('wheel', e => {
        e.preventDefault();
        R.setScale(R.scale + (e.deltaY < 0 ? 1 : -1), e.clientX, e.clientY);
      }, { passive: false });

      addEventListener('keydown', e => {
        const step = 60 / R.scale, G = CG.game, play = G.state && G.state.phase === 'play';
        switch (e.key.toLowerCase()) {
          case 'w': case 'arrowup': R.cam.y += step; break;
          case 's': case 'arrowdown': R.cam.y -= step; break;
          case 'a': case 'arrowleft': R.cam.x += step; break;
          case 'd': case 'arrowright': R.cam.x -= step; break;
          case '+': case '=': R.setScale(R.scale + 1, innerWidth / 2, innerHeight / 2); break;
          case '-': R.setScale(R.scale - 1, innerWidth / 2, innerHeight / 2); break;
          case ' ': e.preventDefault(); G.togglePause(); break;
          case '1': if (play) G.setSpeed(1); break;
          case '2': if (play) G.setSpeed(2); break;
          case '3': if (play) G.setSpeed(4); break;
          case 'escape': CG.ui.selectTile(null); break;
          default: return;
        }
        CG.ui.dirty = true;
      });
    },
  };
})(window.CG);