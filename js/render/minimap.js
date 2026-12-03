/* แผนที่ย่อ — คลิก/ลากเพื่อย้ายกล้อง */
(function (CG) {
  CG.minimap = {
    init(canvas) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.dirty = true;
      this.cache = document.createElement('canvas');
      this.cache.width = canvas.width; this.cache.height = canvas.height;
      ['mapChanged', 'newGame', 'loaded'].forEach(e => CG.events.on(e, () => (this.dirty = true)));

      let drag = false;
      const jump = e => {
        const r = canvas.getBoundingClientRect(), R = CG.renderer, L = R.L;
        const mx = (e.clientX - r.left) * canvas.width / r.width, my = (e.clientY - r.top) * canvas.height / r.height;
        const wx = (mx - this.ox) / this.k + L.x, wy = (my - this.oy) / this.k + L.y;
        R.cam.x = R.buf.width / 2 - wx; R.cam.y = R.buf.height / 2 - wy;
      };
      canvas.addEventListener('pointerdown', e => { drag = true; canvas.setPointerCapture(e.pointerId); jump(e); });
      canvas.addEventListener('pointermove', e => { if (drag) jump(e); });
      canvas.addEventListener('pointerup', () => (drag = false));
    },

    rebuild(s) {
      const c = this.cache.getContext('2d'), W = this.cache.width, H = this.cache.height, L = CG.renderer.L;
      this.k = Math.min(W / L.w, H / L.h);
      this.ox = (W - L.w * this.k) / 2; this.oy = (H - L.h * this.k) / 2;
      const map = p => [(p[0] - L.x) * this.k + this.ox, (p[1] - L.y) * this.k + this.oy];
      c.fillStyle = '#0b0d17'; c.fillRect(0, 0, W, H);
      for (const t of CG.grid.tiles) {
        const ts = s.tiles[t.id], vis = s.phase === 'place' || ts.seen;
        let col;
        if (!vis) col = '#22264a';
        else if (ts.owner === 'P') col = CG.PLAYER_COLOR;
        else if (ts.owner) col = CG.game.city(s, ts.owner).color;
        else col = CG.TERRAIN[ts.terrain].color;
        c.fillStyle = col; c.beginPath();
        t.spoly.forEach((p, i) => { const [x, y] = map(p); i ? c.lineTo(x, y) : c.moveTo(x, y); });
        c.closePath(); c.fill();
      }
      for (const t of CG.grid.tiles) {
        const ts = s.tiles[t.id];
        if (!(s.phase === 'place' || ts.seen)) continue;
        const [x, y] = map(t.sc);
        if (ts.building === 'castle') { c.fillStyle = '#ffffff'; c.fillRect(x - 1.5, y - 1.5, 3, 3); }
        else if (ts.ruin && ts.seen) { c.fillStyle = '#c890ff'; c.fillRect(x - 1, y - 1, 2, 2); }
      }
      this.dirty = false;
    },

    render() {
      const s = CG.game.state;
      if (!s) return;
      if (this.dirty) this.rebuild(s);
      const ctx = this.ctx, R = CG.renderer, L = R.L, k = this.k;
      ctx.drawImage(this.cache, 0, 0);
      const x = (-R.cam.x - L.x) * k + this.ox, y = (-R.cam.y - L.y) * k + this.oy;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(R.buf.width * k), Math.round(R.buf.height * k));
    },
  };
})(window.CG);