/* ตารางห้าเหลี่ยม Cairo Pentagonal Tiling
   ตารางสี่เหลี่ยมที่แต่ละช่องมีเส้นกลาง (แนวนอน/ตั้งสลับกัน) → ห้าเหลี่ยม 1 ชิ้นต่อ 1 ขอบตาราง */
(function (CG) {
  const grid = { tiles: [], byId: {} };
  const vkey = p => Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000);

  grid.build = function (W, H, a = CG.CONFIG.CAIRO_A) {
    const tiles = [], byId = {};
    const isH = (i, j) => (i + j) % 2 === 0;
    function facing(i, j, mid, edgeVertical) {
      const cx = i + 0.5, cy = j + 0.5, h = isH(i, j);
      const ends = h ? [[cx - a, cy], [cx + a, cy]] : [[cx, cy - a], [cx, cy + a]];
      if (edgeVertical === h) {
        const d = e => Math.hypot(e[0] - mid[0], e[1] - mid[1]);
        return [d(ends[0]) < d(ends[1]) ? ends[0] : ends[1]];
      }
      return ends;
    }
    function addTile(id, corners, sqA, sqB, edgeVertical) {
      const mid = [(corners[0][0] + corners[1][0]) / 2, (corners[0][1] + corners[1][1]) / 2];
      const pts = [...corners, ...facing(sqA[0], sqA[1], mid, edgeVertical), ...facing(sqB[0], sqB[1], mid, edgeVertical)];
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
      const t = { id, poly: pts, cx, cy, neighbors: [], edges: [] };
      tiles.push(t); byId[id] = t;
    }
    for (let j = 0; j < H; j++) for (let i = 1; i < W; i++) addTile(`v${i}_${j}`, [[i, j], [i, j + 1]], [i - 1, j], [i, j], true);
    for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) addTile(`h${i}_${j}`, [[i, j], [i + 1, j]], [i, j - 1], [i, j], false);

    const edgeMap = {};
    for (const t of tiles) for (let k = 0; k < t.poly.length; k++) {
      const ka = vkey(t.poly[k]), kb = vkey(t.poly[(k + 1) % t.poly.length]);
      const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
      (edgeMap[key] = edgeMap[key] || []).push(t.id);
      t.edges.push({ key, neighbor: null });
    }
    for (const t of tiles) for (const e of t.edges) {
      const other = edgeMap[e.key].find(id => id !== t.id);
      if (other) { e.neighbor = other; t.neighbors.push(other); }
    }
    Object.assign(grid, { tiles, byId, W, H });
  };

  grid.dist = (a, b) => { const A = grid.byId[a], B = grid.byId[b]; return Math.hypot(A.cx - B.cx, A.cy - B.cy); };
  grid.within = function (id, r) { // พื้นที่ทั้งหมดในรัศมี r ก้าว
    const seen = new Set([id]); let frontier = [id];
    for (let k = 0; k < r; k++) {
      const next = [];
      for (const f of frontier) for (const n of grid.byId[f].neighbors) if (!seen.has(n)) { seen.add(n); next.push(n); }
      frontier = next;
    }
    return [...seen];
  };
  grid.nearest = (x, y) => grid.tiles.reduce((best, t) =>
    Math.hypot(t.cx - x, t.cy - y) < Math.hypot(best.cx - x, best.cy - y) ? t : best);

  CG.grid = grid;
})(window.CG);