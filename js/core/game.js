/* สถานะเกม + กติกากลาง + เวลา + เซฟ/โหลด */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG;
  const T = terr => CG.TERRAIN[terr];
  const matchTerr = (terr, key) => (key === 'water' ? !!T(terr).water : terr === key);

  const game = {
    state: null, speed: 0, lastSpeed: 1, accum: 0,
    buyable: new Set(), placeable: new Set(), _mapDirty: false, matchTerr,

    newGame(seed = Math.floor(Math.random() * 1e9)) {
      const s = {
        version: cfg.SAVE_VERSION, seed, day: 0, phase: 'place', mapW: cfg.MAP_W, mapH: cfg.MAP_H,
        res: { ...cfg.START_RES }, pop: cfg.START_POP, happiness: 55, soldiers: cfg.START_SOLDIERS,
        prosperity: 50, era: 'normal', castleId: null, tiles: {}, cities: [], effects: [],
        research: { current: null, progress: 0, done: {} }, laborPriority: { ...cfg.DEFAULT_PRIORITY },
        threat: null, nextRaidDay: 0, campaign: null, scouts: [], rain: false, victory: false, stats: null,
      };
      this.state = s;
      CG.world.generate(s);
      this.setSpeed(0);
      this.refresh(true);
      CG.events.emit('newGame', s);
      CG.log('👑 เลือกตำแหน่งวางปราสาทของคุณบนแผนที่ (พื้นที่สว่าง = วางได้)', 'warn');
    },

    placeCastle(id) {
      const s = this.state;
      if (!id || s.phase !== 'place' || CG.world.placeError(s, id)) return false;
      s.castleId = id; s.phase = 'play';
      const t = s.tiles[id];
      t.ruin = null;
      this.claim(s, 'P', id);
      Object.assign(t, { building: 'castle', level: 1, fx: { type: 'build', days: 5 } });
      for (const n of CG.grid.byId[id].neighbors) {
        const nt = s.tiles[n];
        if (CG.world.isLand(nt.terrain) && !nt.owner && !nt.ruin) this.claim(s, 'P', n);
      }
      this.reveal(s, id, cfg.REVEAL_CASTLE);
      s.nextRaidDay = cfg.FIRST_RAID_DAY;
      this.setSpeed(1);
      this.refresh(true);
      CG.events.emit('castlePlaced', id);
      CG.log('🏰 สร้างปราสาทแล้ว! อาณาจักรของคุณเริ่มต้นขึ้น', 'good');
      CG.log('💡 ประชาชนยังว่างงาน — สร้างนาข้าวและโรงตัดไม้ให้มีงานทำ', 'warn');
      return true;
    },

    // ---------- ดินแดน / การสำรวจ ----------
    city: (s, id) => s.cities.find(c => c.id === id),
    claim(s, owner, id) {
      const t = s.tiles[id];
      if (t.owner && t.owner !== 'P') { const old = this.city(s, t.owner); if (old) old.tiles = old.tiles.filter(x => x !== id); }
      t.owner = owner;
      if (owner === 'P') { this._mapDirty = true; this.reveal(s, id, cfg.REVEAL_TILE); }
      else {
        const c = this.city(s, owner);
        c.tiles.push(id);
        if (t.seen) { this._mapDirty = true; this.discover(s, c); }
      }
    },
    reveal(s, id, r) {
      let n = 0;
      for (const x of CG.grid.within(id, r)) {
        const t = s.tiles[x];
        if (t.seen) continue;
        t.seen = true; n++;
        if (t.ruin && s.phase === 'play') CG.log(`🔍 พบโบราณสถาน: ${CG.RUINS[t.ruin].icon} ${CG.RUINS[t.ruin].name}!`, 'era');
        if (t.owner && t.owner !== 'P') this.discover(s, this.city(s, t.owner));
      }
      if (n) this._mapDirty = true;
      return n;
    },
    discover(s, c) {
      if (!c || c.discovered) return;
      c.discovered = true;
      CG.log(`🏯 ติดต่อกับ${c.name}ได้แล้ว! ค้าขายหรือทำสงครามได้`, 'era');
    },
    nearWater(s, id) { return CG.grid.byId[id].neighbors.some(n => T(s.tiles[n].terrain).water); },

    // ---------- ปฏิทิน ----------
    date(s) {
      const m = cfg.DAYS_PER_MONTH, y = m * cfg.MONTHS_PER_YEAR;
      return { year: Math.floor(s.day / y) + 1, month: Math.floor(s.day / m) % cfg.MONTHS_PER_YEAR, dom: (s.day % m) + 1 };
    },
    season(s) { const mo = this.date(s).month; return CG.SEASONS.find(x => x.months.includes(mo)); },

    // ---------- คำนวณผลรวมทั้งอาณาจักร ----------
    computeStats(s) {
      const m = { gold: 1, food: 1, wood: 1, stone: 1, science: 1, happiness: 0, disaster: 1 }, bo = {};
      const add = src => {
        if (!src) return;
        for (const k in src.mods || {}) k === 'happiness' ? (m[k] += src.mods[k]) : (m[k] *= src.mods[k]);
        for (const k in src.bonus || {}) bo[k] = (bo[k] || 0) + src.bonus[k];
      };
      add(CG.ERAS[s.era]); add(this.season(s)); s.effects.forEach(add);
      for (const id in s.research.done) add(CG.TECHS[id]);

      const mine = [], ruins = [];
      for (const id in s.tiles) {
        const t = s.tiles[id];
        if (t.owner !== 'P') continue;
        mine.push(id);
        if (t.ruin && t.ruinActive) { add(CG.RUINS[t.ruin]); ruins.push(id); }
      }

      const labor = CG.labor.allocate(s, mine, bo); // จัดคนงานเข้าอาคาร
      const prod = { gold: 0, food: 0, wood: 0, stone: 0, science: 0 }, cons = { gold: 0, food: 0, wood: 0, stone: 0, science: 0 };
      const counts = {};
      let housing = 0, happy = 0, defense = bo.defense || 0, trade = bo.tradeBonus || 0, soldierCap = bo.soldierCap || 0,
          plague = bo.plagueResist || 0, busy = 0, tradeOpen = false;

      for (const id of mine) {
        const t = s.tiles[id];
        if (t.build) busy++;
        if (!t.building) continue;
        const b = CG.BUILDINGS[t.building], lv = t.level, eff = this.efficiency(s, id, t.building);
        const r = labor.ratio(id); // สัดส่วนคนงาน 0..1
        counts[t.building] = (counts[t.building] || 0) + 1;
        for (const k in b.produce || {}) prod[k] += b.produce[k] * lv * eff * m[k] * r;
        housing += (b.housing || 0) * lv;
        happy += (b.happiness || 0) * lv * r; defense += (b.defense || 0) * lv * r;
        trade += (b.tradeBonus || 0) * lv * r; soldierCap += (b.soldierCap || 0) * lv * r;
        plague += (b.plagueResist || 0) * lv * r;
        if (!t.paused) cons.gold += (b.upkeep || 0) * lv;
        if (b.tradeBonus && r > 0) tradeOpen = true;
      }

      const army = s.soldiers + (s.campaign ? s.campaign.soldiers : 0);
      prod.gold += (labor.employed * cfg.WORKER_TAX + labor.idle * cfg.IDLE_TAX) * m.gold;
      cons.food += s.pop * cfg.FOOD_PER_POP + army * cfg.SOLDIER_UPKEEP.food;
      cons.gold += army * cfg.SOLDIER_UPKEEP.gold;
      const net = {};
      for (const k in prod) net[k] = prod[k] - cons[k];
      housing = Math.max(5, housing);

      const idleRatio = labor.total ? labor.idle / labor.total : 0;
      let ht = 50 + happy + m.happiness;
      if (s.pop > housing) ht -= (s.pop - housing) / housing * 40;
      if (idleRatio > cfg.IDLE_UNHAPPY_RATIO) ht -= (idleRatio - cfg.IDLE_UNHAPPY_RATIO) * cfg.IDLE_UNHAPPY;
      if (s.res.food <= 0 && net.food < 0) ht -= 25;
      if (s.res.gold < 0) ht -= 15;
      if (s.threat) ht -= 5;

      const soldierPower = cfg.SOLDIER_POWER * (1 + (bo.soldierPower || 0));
      return {
        prod, cons, net, housing, counts, mods: m, bonus: bo, labor, idleRatio, defense, soldierPower,
        soldierCap: Math.floor(soldierCap), power: s.soldiers * soldierPower + defense,
        happinessTarget: U.clamp(ht, 0, 100), tradeBonus: Math.min(cfg.MAX_TRADE_BONUS, trade), canTrade: tradeOpen,
        plagueResist: Math.min(0.85, plague), builders: cfg.BASE_BUILDERS + (bo.builders || 0), busy, mine, ruins,
      };
    },

    // ---------- กติกาย่อย ----------
    efficiency(s, id, type) {
      const b = CG.BUILDINGS[type], g = CG.grid.byId[id];
      let e = b.terrainBonus?.[s.tiles[id].terrain] ?? 1;
      for (const [key, bonus] of Object.entries(b.adjacentBonus || {}))
        e += Math.min(3, g.neighbors.filter(n => matchTerr(s.tiles[n].terrain, key)).length) * bonus;
      for (const [bt, bonus] of Object.entries(b.adjacentBuildingBonus || {}))
        e += Math.min(3, g.neighbors.filter(n => s.tiles[n].owner === 'P' && s.tiles[n].building === bt).length) * bonus;
      return e;
    },
    meetsRequirement(s, id, type) {
      const req = CG.BUILDINGS[type].requiresAdjacent;
      return !req || CG.grid.byId[id].neighbors.some(n => matchTerr(s.tiles[n].terrain, req));
    },
    unlocked(s, type) { const b = CG.BUILDINGS[type]; return !b.tech || !!s.research.done[b.tech]; },
    uniqueBlocked(s, type) {
      if (!CG.BUILDINGS[type].unique) return false;
      return s.stats.mine.some(id => s.tiles[id].building === type || (s.tiles[id].build && s.tiles[id].build.type === type));
    },
    hasBuilder(s) { return s.stats.busy < s.stats.builders; },
    hasFlag(s, f) { return Object.keys(s.research.done).some(id => CG.TECHS[id].flag === f); },
    techAvailable(s, id) { const R = s.research; return !R.done[id] && CG.TECHS[id].req.every(r => R.done[r]); },
    isBuyable(s, id) {
      const t = s.tiles[id];
      if (s.phase !== 'play' || t.owner || !t.seen || !CG.world.isLand(t.terrain)) return false;
      return CG.grid.byId[id].neighbors.some(n => s.tiles[n].owner === 'P');
    },
    tileCost(s) { return Math.round(cfg.BASE_TILE_COST * Math.pow(cfg.TILE_COST_GROWTH, Math.max(0, s.stats.mine.length - 7))); },
    buildingCost(type, level) {
      const b = CG.BUILDINGS[type], f = level === 1 ? 1 : level * cfg.UPGRADE_COST_MULT, out = {};
      for (const r in b.cost) out[r] = Math.round(b.cost[r] * f);
      return out;
    },
    buildDays(s, type, level) {
      const mult = Math.max(0.3, 1 + (s.stats.bonus.buildTime || 0));
      return Math.max(2, Math.round(CG.BUILDINGS[type].days * level * mult));
    },
    digInfo(s, ruin) {
      const r = CG.RUINS[ruin], d = 1 - (s.stats.bonus.digDiscount || 0);
      return { gold: Math.round(r.dig.gold * d), days: Math.max(5, Math.round(r.dig.days * d)) };
    },
    scoutInfo(s, id) {
      const dist = CG.grid.dist(s.castleId, id);
      return { gold: cfg.SCOUT_COST + Math.round(dist * 3),
               days: Math.max(5, Math.round(dist * 1.5 / (1 + (s.stats.bonus.scoutSpeed || 0)))) };
    },
    addCost(a, b) { const o = { ...a }; for (const r in b) o[r] = (o[r] || 0) + b[r]; return o; },
    canAfford: (s, cost) => Object.entries(cost).every(([r, v]) => (s.res[r] || 0) >= v),
    pay(s, cost) { for (const r in cost) s.res[r] -= cost[r]; },
    startWork(s, id, kind, type, days, cost) {
      s.tiles[id].build = { kind, type, days, left: days, cost };
      s.tiles[id].fx = { type: 'build', days: 2 };
    },
    expectedThreat: s => cfg.RAID_BASE + s.day * cfg.RAID_GROWTH,
    damageBuilding(s, id, fx = 'smoke') {
      const t = s.tiles[id];
      if (t.build && t.build.kind === 'new') { t.build = null; t.fx = { type: fx, days: 4 }; return true; }
      if (!t.building || t.building === 'castle') return false;
      t.build = null; t.level--;
      if (t.level <= 0) { t.building = null; t.level = 0; t.paused = false; }
      t.fx = { type: fx, days: 4 };
      return true;
    },
    addEffect(s, eff) {
      const ex = s.effects.find(e => e.id === eff.id);
      if (ex) ex.days = Math.max(ex.days, eff.days); else s.effects.push({ ...eff });
    },

    // ---------- เวลา ----------
    setSpeed(n) { if (n > 0) this.lastSpeed = n; this.speed = n; },
    togglePause() { if (this.state?.phase === 'play') this.setSpeed(this.speed === 0 ? this.lastSpeed : 0); },
    update(dt) {
      const s = this.state;
      if (!s || s.phase !== 'play' || this.speed === 0) return;
      this.accum += dt * this.speed;
      let n = 0;
      while (this.accum >= cfg.DAY_MS && n++ < 12) { this.accum -= cfg.DAY_MS; this.advanceDay(); }
      if (n >= 12) this.accum = 0;
    },
    advanceDay() {
      const s = this.state;
      s.day++;
      for (const sys of CG.systems) {
        try { sys.onDay(s); } catch (e) { console.error(`[system:${sys.name}]`, e); }
      }
      this.refresh();
      CG.events.emit('day', s);
      if (s.day % cfg.AUTOSAVE_DAYS === 0) this.save(true);
    },
    refresh(force) {
      const s = this.state, map = force || this._mapDirty;
      this._mapDirty = false;
      s.stats = this.computeStats(s);
      if (map) {
        this.buyable = new Set(s.phase === 'play' ? Object.keys(s.tiles).filter(id => this.isBuyable(s, id)) : []);
        this.placeable = new Set(s.phase === 'place' ? Object.keys(s.tiles).filter(id => !CG.world.placeError(s, id)) : []);
        CG.events.emit('mapChanged', s);
      }
      CG.events.emit('changed', s);
    },

    // ---------- เซฟ/โหลด ----------
    save(silent) {
      try {
        localStorage.setItem(cfg.SAVE_KEY, JSON.stringify({ ...this.state, stats: null }));
        if (!silent) CG.log('💾 บันทึกเกมแล้ว', 'good');
      } catch (e) { CG.log('บันทึกไม่สำเร็จ', 'bad'); }
    },
    load() {
      const raw = localStorage.getItem(cfg.SAVE_KEY);
      if (!raw) { CG.log('ไม่พบเกมที่บันทึกไว้', 'warn'); return false; }
      try {
        const s = JSON.parse(raw);
        if (s.version !== cfg.SAVE_VERSION || s.mapW !== cfg.MAP_W || s.mapH !== cfg.MAP_H || !s.tiles) {
          CG.log('ไฟล์เซฟไม่ตรงกับเวอร์ชันนี้', 'bad'); return false;
        }
        this.state = s;
        this.setSpeed(s.phase === 'play' ? 1 : 0);
        this.refresh(true);
        CG.events.emit('loaded', s);
        CG.log('📂 โหลดเกมแล้ว', 'good');
        return true;
      } catch (e) { console.error(e); CG.log('ไฟล์เซฟเสียหาย', 'bad'); return false; }
    },
  };

  CG.game = game;
})(window.CG);