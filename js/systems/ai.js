/* เมือง AI: เติบโต ขยายดินแดน อัปเกรดอาคาร */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game;
  CG.registerSystem({
    name: 'ai',
    onDay(s) {
      for (const c of s.cities) {
        if (!c.alive) continue;
        c.power += 0.015 + c.tiles.length * 0.001;
        c.wealth += c.tiles.length * 0.06;
        c.pop = c.tiles.length * 8;
        if (s.day < c.nextExpand) continue;
        c.nextExpand = s.day + U.randInt(cfg.AI_EXPAND_DAYS[0], cfg.AI_EXPAND_DAYS[1]);
        if (c.tiles.length >= cfg.AI_MAX_TILES) {
          const t = s.tiles[U.pick(c.tiles)];
          if (t.building && t.level < 3) { t.level++; c.power += 1; }
          continue;
        }
        const cand = new Set();
        for (const id of c.tiles) for (const n of CG.grid.byId[id].neighbors) {
          const t = s.tiles[n];
          if (!t.owner && !t.ruin && CG.TERRAIN[t.terrain].buildable) cand.add(n);
        }
        if (!cand.size) continue;
        const list = [...cand].sort((a, b) => CG.grid.dist(a, c.castleId) - CG.grid.dist(b, c.castleId));
        const id = list[Math.floor(Math.random() * Math.min(4, list.length))];
        G().claim(s, c.id, id);
        Object.assign(s.tiles[id], { building: CG.world.aiPickBuilding(s, id), level: 1 });
        c.power += 1.5;
      }
    },
  });
})(window.CG);