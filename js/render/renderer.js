/* Renderer 2.5D pixel art: วาดลง buffer ความละเอียดต่ำ แล้วขยายแบบ nearest-neighbor
   - เลเยอร์พื้น (terrain, หมอก, เขตแดน) แคชไว้ วาดใหม่เมื่อแผนที่เปลี่ยน
   - อาคาร/คน/เอฟเฟกต์/สภาพอากาศ วาดทุกเฟรม */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG;

  function seedRand(id) {
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return () => { h = (Math.imul(h, 1103515245) + 12345) | 0; return ((h >>> 16) & 0x7fff) / 0x7fff; };
  }

  const R = {
    scale: 3, cam: { x: 0, y: 0 }, time: 0, order: [], dirty: true, L: null,

    init(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.buf = document.createElement('canvas'); this.b = this.buf.getContext('2d');
      this.scale = cfg.PIXEL_SCALE;
      this.prepare(); this.resize();
      addEventListener('resize', () => this.resize());
      ['mapChanged', 'newGame', 'loaded'].forEach(e => CG.events.on(e, () => (this.dirty = true)));
    },
    project(x, y) { const T = cfg.TILE_PX; return [(x - y) * T, (x + y) * T / 2]; },
    vis: (s, ts) => s.phase === 'place' || ts.seen,
    z(s, ts) { return this.vis(s, ts) ? ts.h : 0; },
    ownerColor(s, owner) {
      if (owner === 'P') return CG.PLAYER_COLOR;
      const c = CG.game.city(s, owner);
      return c ? c.color : '#ffffff';
    },

    prepare() {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const t of CG.grid.tiles) {
        t.spoly = t.poly.map(p => this.project(p[0], p[1]));
        t.sc = this.project(t.cx, t.cy);
        const rnd = seedRand(t.id);
        rnd(); t.rnd = rnd();
        t.dots = [];
        for (let i = 0; i < 4; i++) {
          const k = Math.floor(rnd() * t.spoly.length), p = t.spoly[k], q = t.spoly[(k + 1) % t.spoly.length];
          let u = rnd() * 0.7, v = rnd() * 0.7;
          if (u + v > 0.8) { u *= 0.5; v *= 0.5; }
          t.dots.push([t.sc[0] + (p[0] - t.sc[0]) * u + (q[0] - t.sc[0]) * v, t.sc[1] + (p[1] - t.sc[1]) * u + (q[1] - t.sc[1]) * v]);
        }
        for (const [x, y] of t.spoly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      }
      this.order = [...CG.grid.tiles].sort((a, b) => (a.cx + a.cy) - (b.cx + b.cy));
      this.L = { x: Math.floor(minX) - 4, y: Math.floor(minY) - 24, w: Math.ceil(maxX - minX) + 8, h: Math.ceil(maxY - minY) + 40 };
      this.layer = document.createElement('canvas');
      this.layer.width = this.L.w; this.layer.height = this.L.h;
      this.lctx = this.layer.getContext('2d');
    },

    resize() {
      this.canvas.width = innerWidth; this.canvas.height = innerHeight;
      this.buf.width = Math.ceil(innerWidth / this.scale); this.buf.height = Math.ceil(innerHeight / this.scale);
    },
    setScale(ns, mx, my) {
      ns = U.clamp(ns, cfg.MIN_SCALE, cfg.MAX_SCALE);
      if (ns === this.scale) return;
      const wx = mx / this.scale - this.cam.x, wy = my / this.scale - this.cam.y;
      this.scale = ns; this.resize();
      this.cam.x = mx / ns - wx; this.cam.y = my / ns - wy;
    },
    centerOn(id) {
      const t = CG.grid.byId[id], ts = CG.game.state.tiles[id];
      this.cam.x = this.buf.width / 2 - t.sc[0];
      this.cam.y = this.buf.height / 2 - (t.sc[1] - ts.h);
    },
    centerOnStart() {
      const s = CG.game.state;
      this.centerOn(s.castleId || CG.grid.nearest(cfg.MAP_W / 2, cfg.MAP_H / 2).id);
    },

    pick(mx, my) {
      const s = CG.game.state;
      if (!s) return null;
      const bx = mx / this.scale - this.cam.x, by = my / this.scale - this.cam.y;
      for (let i = this.order.length - 1; i >= 0; i--) {
        const t = this.order[i];
        if (U.pointInPoly(bx, by + this.z(s, s.tiles[t.id]), t.spoly)) return t.id;
      }
      return null;
    },

    // ---------- เลเยอร์พื้น ----------
    buildLayer() {
      const s = CG.game.state, c = this.lctx, L = this.L;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, L.w, L.h);
      c.setTransform(1, 0, 0, 1, -L.x, -L.y);
      for (const t of this.order) this.drawTileStatic(c, t, s.tiles[t.id], s);
      if (s.phase === 'play') {
        for (const t of this.order) {
          const ts = s.tiles[t.id];
          if (!ts.owner || !ts.seen) continue;
          c.fillStyle = this.ownerColor(s, ts.owner);
          const z = ts.h, p = t.spoly;
          t.edges.forEach((e, k) => {
            if (e.neighbor && s.tiles[e.neighbor].owner === ts.owner) return;
            const q = p[(k + 1) % p.length];
            U.pixLine(c, p[k][0], p[k][1] - z, q[0], q[1] - z);
          });
        }
      }
      this.dirty = false;
    },

    drawTileStatic(c, t, ts, s) {
      const terr = CG.TERRAIN[ts.terrain], vis = this.vis(s, ts);
      let top, side, z;
      if (!vis) { z = 0; top = t.rnd > 0.5 ? '#2b3050' : '#282c4a'; side = '#171a2c'; }
      else {
        z = ts.h; top = U.shade(terr.color, Math.round((t.rnd - 0.5) * 12) / 100); side = terr.side;
        if (s.phase === 'place' && !CG.game.placeable.has(t.id)) { top = U.shade(top, -0.4); side = U.shade(side, -0.4); }
        else if (s.phase === 'play' && ts.owner && ts.owner !== 'P') top = U.mix(top, this.ownerColor(s, ts.owner), 0.22);
      }
      const pts = t.spoly.map(p => [p[0], p[1] - z]), depth = z + 3, cx = t.sc[0], cy = t.sc[1] - z;

      // ผนังด้านข้าง (เฉพาะด้านที่หันลงหาจอ) → ดูเป็นหน้าผา 2.5D
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k], q = pts[(k + 1) % pts.length];
        let nx = q[1] - p[1], ny = -(q[0] - p[0]);
        if (nx * ((p[0] + q[0]) / 2 - cx) + ny * ((p[1] + q[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        if (ny <= 0) continue;
        c.fillStyle = nx < 0 ? side : U.shade(side, -0.18);
        c.beginPath();
        c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + depth); c.lineTo(p[0], p[1] + depth);
        c.closePath(); c.fill();
      }
      c.fillStyle = top; c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath(); c.fill();

      c.fillStyle = vis ? U.shade(top, 0.12) : '#363c60';
      for (const d of t.dots) c.fillRect(Math.round(d[0]), Math.round(d[1] - z), 1, 1);
      c.fillStyle = U.shade(top, -0.15);
      for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; U.pixLine(c, p[0], p[1], q[0], q[1]); }

      // ฟองคลื่นริมฝั่ง
      if (vis && terr.water) {
        c.fillStyle = '#d8f0ff';
        t.edges.forEach((e, k) => {
          if (!e.neighbor || CG.TERRAIN[s.tiles[e.neighbor].terrain].water) return;
          const p = pts[k], q = pts[(k + 1) % pts.length];
          U.pixLine(c, p[0], p[1], q[0], q[1]);
        });
      }
    },

    strokeTile(t, z) {
      const p = t.spoly;
      for (let k = 0; k < p.length; k++) {
        const q = p[(k + 1) % p.length];
        U.pixLine(this.b, p[k][0], p[k][1] - z, q[0], q[1] - z);
      }
    },

    // ---------- วาดทุกเฟรม ----------
    render(dt) {
      this.time += dt / 1000;
      const s = CG.game.state, b = this.b, W = this.buf.width, H = this.buf.height, time = this.time, S = CG.sprites, G = CG.game;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.fillStyle = '#152036'; b.fillRect(0, 0, W, H);
      if (!s || !s.stats) return this.flush();
      if (this.dirty) this.buildLayer();

      const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
      b.setTransform(1, 0, 0, 1, cx, cy);
      b.drawImage(this.layer, this.L.x, this.L.y);

      const x0 = -cx - 30, x1 = -cx + W + 30, y0 = -cy - 40, y1 = -cy + H + 40;
      const labor = s.stats.labor, pulse = (0.18 + 0.14 * Math.sin(time * 4)).toFixed(2);
      for (const t of this.order) {
        if (t.sc[0] < x0 || t.sc[0] > x1 || t.sc[1] < y0 || t.sc[1] > y1) continue;
        const ts = s.tiles[t.id];
        if (!this.vis(s, ts)) continue;
        const z = ts.h, x = t.sc[0], y = t.sc[1] - z, work = ts.build;

        if (work && work.kind === 'new') {
          const crew = labor.crew[t.id];
          S.scaffold(b, x, y, 1 - work.left / work.days, time, crew && crew.staff > 0);
        } else if (ts.ruin && ts.seen) {
          S.ruin(b, CG.RUINS[ts.ruin].look, x, y, time, ts.ruinActive);
        } else if (ts.building) {
          S.shadow(b, x, y, 8);
          S.building(b, ts.building, x, y, ts.level, time, t.rnd, this.ownerColor(s, ts.owner));
          const w = ts.owner === 'P' && labor.work[t.id];
          if (w) {
            if (w.staff > 0) S.villagers(b, x, y, Math.min(3, Math.ceil(w.staff / 3)), time, t.rnd);
            if (w.paused) S.alert(b, x + 7, y - 18, '#94b0c2', time);
            else if (w.ratio < 1) S.alert(b, x + 7, y - 18, w.staff === 0 ? '#ff4d4d' : '#ffcd75', time);
          }
        } else S.decor(b, ts.terrain, x, y, time, t.rnd, ts.owner === 'P' && s.phase === 'play');

        if (work) {
          S.progress(b, x, y - 22, 1 - work.left / work.days);
          const crew = labor.crew[t.id];
          if (!crew || crew.staff === 0) S.alert(b, x + 9, y - 20, '#ff4d4d', time);
        }
        if (ts.fx) S.fx(b, ts.fx.type, x, y, time);
        if (G.buyable.has(t.id)) { b.fillStyle = `rgba(255,255,255,${pulse})`; this.strokeTile(t, z); }
      }

      const ui = CG.ui;
      if (ui.hoverId) {
        const ht = s.tiles[ui.hoverId];
        if (s.phase === 'place' && G.placeable.has(ui.hoverId)) {
          const t = CG.grid.byId[ui.hoverId];
          b.globalAlpha = 0.65;
          S.building(b, 'castle', t.sc[0], t.sc[1] - ht.h, 1, time, 0, CG.PLAYER_COLOR);
          b.globalAlpha = 1;
        }
        b.fillStyle = '#ffffff'; this.strokeTile(CG.grid.byId[ui.hoverId], this.z(s, ht));
      }
      if (ui.selectedId) { b.fillStyle = '#fbf236'; this.strokeTile(CG.grid.byId[ui.selectedId], this.z(s, s.tiles[ui.selectedId])); }

      this.drawUnits(s, time);
      b.setTransform(1, 0, 0, 1, 0, 0);
      this.drawOverlay(s, W, H);
      this.flush();
      this.drawLabels(s);
    },

    tilePos(s, id) { const t = CG.grid.byId[id]; return [t.sc[0], t.sc[1] - this.z(s, s.tiles[id])]; },
    lerpPos(s, a, b, p) {
      const A = this.tilePos(s, a), B = this.tilePos(s, b);
      p = U.clamp(p, 0, 1);
      return [A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p];
    },

    // นักสำรวจ / กองทัพเรา / ทัพศัตรู เดินบนแผนที่
    drawUnits(s, time) {
      if (s.phase !== 'play' || !s.castleId) return;
      const b = this.b, S = CG.sprites;
      for (const sc of s.scouts) {
        const [x, y] = this.lerpPos(s, s.castleId, sc.target, 1 - sc.left / sc.total);
        S.person(b, x, y, '#73eff7', time);
        S.flag(b, x + 1, y, '#73eff7', time, 5);
      }
      if (s.campaign) {
        const c = CG.game.city(s, s.campaign.cityId);
        if (c) {
          const [x, y] = this.lerpPos(s, s.castleId, c.castleId, 1 - s.campaign.left / s.campaign.total);
          S.army(b, x, y, s.campaign.soldiers, CG.PLAYER_COLOR, time);
        }
      }
      if (s.threat && s.threat.originId) {
        const [x, y] = this.lerpPos(s, s.threat.originId, s.castleId, 1 - s.threat.daysLeft / s.threat.total);
        S.army(b, x, y, s.threat.power / 3, s.threat.cityId ? this.ownerColor(s, s.threat.cityId) : '#5a3a3a', time);
      }
    },

    // เงาเมฆ ฤดูกาล ฝน ยุคทอง/ยุคมืด
    drawOverlay(s, W, H) {
      const b = this.b, t = this.time;
      b.fillStyle = 'rgba(0,0,0,0.07)';
      for (let i = 0; i < 4; i++) {
        const x = ((i * 137 + t * 4) % (W + 120)) - 60, y = (i * 71 + 20) % H;
        b.fillRect(x | 0, y | 0, 40, 10); b.fillRect((x + 8) | 0, (y - 4) | 0, 24, 18);
      }
      if (s.phase === 'play') { b.fillStyle = CG.game.season(s).tint; b.fillRect(0, 0, W, H); }
      if (s.rain) {
        b.fillStyle = 'rgba(30,50,80,0.15)'; b.fillRect(0, 0, W, H);
        b.fillStyle = 'rgba(170,200,255,0.6)';
        for (let i = 0; i < 140; i++) {
          const x = (i * 53.7 + t * 30) % W, y = (i * 97.3 + t * 180) % H;
          b.fillRect(x | 0, y | 0, 1, 3);
        }
      }
      if (s.era === 'dark') {
        b.fillStyle = 'rgba(25,10,45,0.42)'; b.fillRect(0, 0, W, H);
        b.fillStyle = '#5d5d6e';
        for (let i = 0; i < 50; i++)
          b.fillRect(((i * 73.3 + t * (8 + (i % 5) * 3)) % W) | 0, ((i * 41.7 + t * (12 + (i % 4) * 4)) % H) | 0, 1, 1);
      } else if (s.era === 'golden') {
        b.fillStyle = 'rgba(255,190,60,0.10)'; b.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) {
          if (Math.sin(t * 4 + i) < 0.3) continue;
          const x = (Math.sin(i * 928.37) * 0.5 + 0.5) * W;
          const y = (((Math.cos(i * 1206.9) * 0.5 + 0.5) * H - t * 6 * (1 + (i % 3))) % H + H) % H;
          b.fillStyle = i % 2 ? '#fff6b0' : '#ffcd75';
          b.fillRect(x | 0, y | 0, 1, 1);
        }
      }
    },

    flush() {
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.buf, 0, 0, this.buf.width * this.scale, this.buf.height * this.scale);
    },

    // ป้ายชื่อเมือง (วาดบนจอจริงเพื่อให้ตัวอักษรคมชัด)
    drawLabels(s) {
      if (s.phase !== 'play') return;
      const c = this.ctx, k = this.scale, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
      c.font = '600 12px Kanit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const label = (id, text, col) => {
        const [x, y] = this.tilePos(s, id), sx = (x + cx) * k, sy = (y - 30 + cy) * k;
        if (sx < -100 || sy < -20 || sx > this.canvas.width + 100 || sy > this.canvas.height + 20) return;
        const w = c.measureText(text).width + 10;
        c.fillStyle = 'rgba(11,13,23,0.75)'; c.fillRect(sx - w / 2, sy - 9, w, 18);
        c.fillStyle = col; c.fillText(text, sx, sy);
      };
      for (const city of s.cities) if (city.alive && s.tiles[city.castleId].seen) label(city.castleId, city.name, city.color);
      if (s.castleId) label(s.castleId, '👑 อาณาจักรของคุณ', CG.PLAYER_COLOR);
    },
  };

  CG.renderer = R;
})(window.CG);