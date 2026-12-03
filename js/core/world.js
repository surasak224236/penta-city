/* สร้างโลก: ภูมิประเทศ เมือง AI โบราณสถาน และกติกาการวางปราสาท */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG;
  const isLand = terr => CG.TERRAIN[terr].buildable;

  function hash(x, y, seed) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }
  function noise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = t => t * t * (3 - 2 * t);
    const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
    const u = sm(xf), v = sm(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  CG.world = {
    isLand,

    terrainAt(x, y, seed) {
      const { MAP_W: W, MAP_H: H } = cfg;
      let e = noise(x / 5, y / 5, seed) * 0.6 + noise(x / 2.3, y / 2.3, seed + 7) * 0.3 + noise(x / 1.1, y / 1.1, seed + 19) * 0.1;
      const d = Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2));
      e -= Math.max(0, d - 0.5) * 1.1; // ทำให้เป็นเกาะ
      const m = noise(x / 3.5 + 50, y / 3.5 + 50, seed + 13);
      let terrain;
      if (e < 0.2) terrain = 'deep';
      else if (e < 0.29) terrain = 'water';
      else if (e < 0.34) terrain = 'sand';
      else if (e > 0.78) terrain = 'mountain';
      else if (e > 0.66) terrain = 'hills';
      else terrain = m > 0.55 ? 'forest' : 'grass';
      const r = CG.TERRAIN[terrain].h, f = noise(x * 1.7, y * 1.7, seed + 99);
      return { terrain, h: Math.round(r[0] + (r[1] - r[0]) * f) };
    },

    generate(s) {
      for (const t of CG.grid.tiles) {
        const g = this.terrainAt(t.cx, t.cy, s.seed);
        s.tiles[t.id] = { terrain: g.terrain, h: g.h, owner: null, building: null, level: 0, build: null,
                          ruin: null, ruinActive: false, seen: false, paused: false, fx: null };
      }
      this.placeCities(s);
      this.placeRuins(s);
    },

    placeCities(s) {
      const { MAP_W: W, MAP_H: H } = cfg, G = CG.grid;
      const cand = G.tiles.filter(t => isLand(s.tiles[t.id].terrain) && t.cx > 3 && t.cx < W - 3 && t.cy > 3 && t.cy < H - 3
        && t.neighbors.filter(n => isLand(s.tiles[n].terrain)).length >= 4);
      const castles = [];
      for (let k = 0; k < 3000 && castles.length < cfg.AI_CITY_COUNT && cand.length; k++) {
        const t = U.pick(cand);
        if (castles.every(o => Math.hypot(o.cx - t.cx, o.cy - t.cy) >= cfg.AI_MIN_DIST)) castles.push(t);
      }
      castles.forEach((g, i) => {
        const tpl = CG.CITY_TEMPLATES[i % CG.CITY_TEMPLATES.length];
        const c = { id: 'c' + i, ...tpl, castleId: g.id, tiles: [], power: U.randInt(18, 30), wealth: U.randInt(250, 450),
                    relation: U.randInt(40, 65), prices: {}, alive: true, discovered: false, pop: 30, nextExpand: U.randInt(20, 60) };
        for (const r in cfg.PRICES) c.prices[r] = r === c.specialty ? 0.7 : 1 + (Math.random() - 0.5) * 0.2;
        s.cities.push(c);
        CG.game.claim(s, c.id, g.id);
        Object.assign(s.tiles[g.id], { building: 'castle', level: 1 });
        g.neighbors.forEach((n, k) => {
          if (!isLand(s.tiles[n].terrain) || s.tiles[n].owner) return;
          CG.game.claim(s, c.id, n);
          if (k < 3) Object.assign(s.tiles[n], { building: this.aiPickBuilding(s, n), level: 1 });
        });
      });
    },

    aiPickBuilding(s, id) {
      const terr = s.tiles[id].terrain;
      if (terr === 'forest') return Math.random() < 0.7 ? 'lumber' : 'house';
      if (terr === 'hills') return Math.random() < 0.7 ? 'mine' : 'house';
      if (CG.game.nearWater(s, id) && Math.random() < 0.3) return 'port';
      return U.pick(['house', 'house', 'farm', 'farm', 'market', 'temple', 'barracks', 'library']);
    },

    placeRuins(s) {
      const types = U.shuffle(Object.keys(CG.RUINS)), G = CG.grid, placed = [];
      const castles = s.cities.map(c => G.byId[c.castleId]);
      const cand = U.shuffle(G.tiles.filter(t => isLand(s.tiles[t.id].terrain) && !s.tiles[t.id].owner));
      for (const t of cand) {
        if (placed.length >= cfg.RUIN_COUNT) break;
        if (castles.some(c => Math.hypot(c.cx - t.cx, c.cy - t.cy) < 4)) continue;
        if (placed.some(p => Math.hypot(p.cx - t.cx, p.cy - t.cy) < 5)) continue;
        s.tiles[t.id].ruin = types[placed.length % types.length];
        placed.push(t);
      }
    },

    // คืนข้อความเหตุผล ถ้าวางปราสาทไม่ได้ (null = วางได้)
    placeError(s, id) {
      const t = s.tiles[id], g = CG.grid.byId[id];
      if (!isLand(t.terrain)) return 'ต้องวางบนพื้นดิน';
      if (t.owner) return 'พื้นที่นี้มีเจ้าของแล้ว';
      if (g.cx < 3 || g.cy < 3 || g.cx > cfg.MAP_W - 3 || g.cy > cfg.MAP_H - 3) return 'ใกล้ขอบแผนที่เกินไป';
      if (g.neighbors.filter(n => isLand(s.tiles[n].terrain)).length < 3) return 'พื้นดินรอบๆ น้อยเกินไป';
      if (s.cities.some(c => CG.grid.dist(c.castleId, id) < cfg.PLAYER_MIN_DIST)) return 'ใกล้เมืองอื่นเกินไป';
      return null;
    },
  };
})(window.CG);