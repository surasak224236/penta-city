/* คำสั่งของผู้เล่นทั้งหมด — UI เรียกผ่านที่นี่ที่เดียว */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game, S = () => CG.game.state;
  const fail = msg => { CG.log('❌ ' + msg, 'bad'); return false; };

  function checkBuild(s, id, type) {
    const g = G(), b = CG.BUILDINGS[type];
    if (!b || b.special) return 'สร้างสิ่งนี้ไม่ได้';
    if (!g.unlocked(s, type)) return `ต้องวิจัย "${CG.TECHS[b.tech].name}" ก่อน`;
    if (!g.meetsRequirement(s, id, type)) return `${b.name}ต้องอยู่ติด${CG.TERRAIN[b.requiresAdjacent].name}`;
    if (g.uniqueBlocked(s, type)) return `${b.name}สร้างได้แห่งเดียว`;
    if (!g.hasBuilder(s)) return 'ช่างก่อสร้างไม่ว่าง — รอให้งานเดิมเสร็จก่อน';
    return null;
  }

  CG.actions = {
    placeCastle(id) { return G().placeCastle(id) || fail(CG.world.placeError(S(), id) || 'วางปราสาทตรงนี้ไม่ได้'); },

    buyTile(id, type) {
      const s = S(), g = G();
      if (!id || !g.isBuyable(s, id)) return fail('ซื้อพื้นที่นี้ไม่ได้');
      const t = s.tiles[id];
      if (type) {
        if (t.ruin) return fail('พื้นที่โบราณสถานสร้างอาคารไม่ได้');
        const err = checkBuild(s, id, type);
        if (err) return fail(err);
      }
      const bcost = type ? g.buildingCost(type, 1) : {};
      const cost = g.addCost({ gold: g.tileCost(s) }, bcost);
      if (!g.canAfford(s, cost)) return fail('ทรัพยากรไม่พอ');
      g.pay(s, cost);
      g.claim(s, 'P', id);
      if (type) g.startWork(s, id, 'new', type, g.buildDays(s, type, 1), bcost);
      CG.log(t.ruin ? `🏺 อ้างสิทธิ์${CG.RUINS[t.ruin].name}แล้ว — ขุดค้นได้เลย`
        : type ? `🏗️ เปิดพื้นที่ใหม่ เริ่มสร้าง${CG.BUILDINGS[type].name}` : '🚩 ซื้อที่ดินเปล่า', 'good');
      g.refresh(true); return true;
    },

    build(id, type) {
      const s = S(), g = G(), t = s.tiles[id];
      if (!t || t.owner !== 'P' || t.building || t.build || t.ruin) return fail('สร้างที่นี่ไม่ได้');
      const err = checkBuild(s, id, type);
      if (err) return fail(err);
      const cost = g.buildingCost(type, 1);
      if (!g.canAfford(s, cost)) return fail('ทรัพยากรไม่พอ');
      g.pay(s, cost);
      g.startWork(s, id, 'new', type, g.buildDays(s, type, 1), cost);
      CG.log(`🔨 เริ่มสร้าง${CG.BUILDINGS[type].name} (${t.build.days} วัน)`, 'good');
      g.refresh(); return true;
    },

    upgrade(id) {
      const s = S(), g = G(), t = s.tiles[id];
      if (!t || t.owner !== 'P' || !t.building || t.build) return fail('อัปเกรดไม่ได้');
      const b = CG.BUILDINGS[t.building], max = b.maxLevel || cfg.MAX_LEVEL;
      if (t.level >= max) return fail('ระดับสูงสุดแล้ว');
      if (!g.hasBuilder(s)) return fail('ช่างก่อสร้างไม่ว่าง');
      const cost = g.buildingCost(t.building, t.level + 1);
      if (!g.canAfford(s, cost)) return fail('ทรัพยากรไม่พอ');
      g.pay(s, cost);
      g.startWork(s, id, 'upgrade', t.building, g.buildDays(s, t.building, t.level + 1), cost);
      CG.log(`⬆️ เริ่มอัปเกรด${b.name} (${t.build.days} วัน)`, 'good');
      g.refresh(); return true;
    },

    cancel(id) {
      const s = S(), t = s.tiles[id];
      if (!t?.build) return false;
      for (const r in t.build.cost) s.res[r] += Math.round(t.build.cost[r] * 0.5);
      t.build = null;
      CG.log('✖ ยกเลิกงานก่อสร้าง (คืนทรัพยากร 50%)', 'info');
      G().refresh(); return true;
    },

    demolish(id) {
      const s = S(), t = s.tiles[id];
      if (!t?.building || t.owner !== 'P' || CG.BUILDINGS[t.building].special) return fail('รื้อถอนไม่ได้');
      const refund = Math.round((CG.BUILDINGS[t.building].cost.gold || 0) * 0.25);
      s.res.gold += refund;
      CG.log(`🧨 รื้อถอน${CG.BUILDINGS[t.building].name} (คืนเงิน ${refund})`, 'info');
      Object.assign(t, { building: null, level: 0, build: null, paused: false, fx: { type: 'smoke', days: 3 } });
      G().refresh(); return true;
    },

    // หยุด/เปิดอาคาร — อาคารที่หยุดจะคืนคนงานกลับไปเป็นคนว่างงาน
    toggleWork(id) {
      const s = S(), t = s.tiles[id];
      if (!t || t.owner !== 'P' || !t.building) return false;
      t.paused = !t.paused;
      const name = CG.BUILDINGS[t.building].name;
      CG.log(t.paused ? `⏸ หยุด${name} — คนงานกลับไปว่างงาน` : `▶ เปิด${name}อีกครั้ง`, 'info');
      G().refresh(); return true;
    },

    setPriority(key, delta) {
      const s = S();
      s.laborPriority[key] = U.clamp(CG.labor.priority(s, key) + delta, 0, 2);
      G().refresh(); return true;
    },

    dig(id) {
      const s = S(), g = G(), t = s.tiles[id];
      if (!t || t.owner !== 'P' || !t.ruin || t.ruinActive || t.build) return fail('ขุดค้นไม่ได้');
      if (!g.hasBuilder(s)) return fail('ช่างก่อสร้างไม่ว่าง');
      const d = g.digInfo(s, t.ruin);
      if (s.res.gold < d.gold) return fail('ทองไม่พอ');
      s.res.gold -= d.gold;
      g.startWork(s, id, 'dig', t.ruin, d.days, { gold: d.gold });
      CG.log(`⛏️ เริ่มขุดค้น${CG.RUINS[t.ruin].name} (${d.days} วัน)`, 'good');
      g.refresh(); return true;
    },

    scout(id) {
      const s = S(), g = G(), t = s.tiles[id];
      if (!t || t.seen) return fail('พื้นที่นี้สำรวจแล้ว');
      if (s.scouts.length >= cfg.MAX_SCOUTS) return fail('นักสำรวจออกเดินทางหมดแล้ว');
      const info = g.scoutInfo(s, id);
      if (s.res.gold < info.gold) return fail('ทองไม่พอ');
      s.res.gold -= info.gold;
      s.scouts.push({ target: id, left: info.days, total: info.days });
      CG.log(`🧭 ส่งนักสำรวจออกเดินทาง (${info.days} วัน)`, 'good');
      g.refresh(); return true;
    },

    setResearch(id) {
      const s = S();
      if (!CG.TECHS[id] || !G().techAvailable(s, id)) return fail('ยังวิจัยสิ่งนี้ไม่ได้');
      s.research.current = id;
      CG.log(`🔬 เริ่มวิจัย ${CG.TECHS[id].icon} ${CG.TECHS[id].name}`, 'good');
      G().refresh(); return true;
    },

    trade(cityId, res, mode, qty) {
      const s = S(), c = G().city(s, cityId);
      if (!s.stats.canTrade) return fail('ต้องมีตลาดหรือท่าเรือที่มีคนงาน');
      if (!c?.alive || !c.discovered) return fail('ค้าขายกับเมืองนี้ไม่ได้');
      if (c.relation < cfg.TRADE_MIN_RELATION) return fail(`${c.name}ไม่ยอมค้าขายกับเรา`);
      const total = Math.round(CG.trade.price(s, c, res, mode) * qty);
      if (mode === 'sell') {
        if (s.res[res] < qty) return fail(`${CG.RESOURCES[res].name}ไม่พอ`);
        s.res[res] -= qty; s.res.gold += total; c.prices[res] = Math.max(0.4, c.prices[res] - 0.03);
      } else {
        if (s.res.gold < total) return fail('ทองไม่พอ');
        s.res.gold -= total; s.res[res] += qty; c.prices[res] = Math.min(1.8, c.prices[res] + 0.03);
      }
      c.relation = Math.min(100, c.relation + 0.5);
      G().refresh(); return true;
    },

    gift(cityId) {
      const s = S(), c = G().city(s, cityId), cost = cfg.GIFT_GOLD;
      if (!c?.alive) return false;
      if (s.res.gold < cost) return fail('ทองไม่พอ');
      s.res.gold -= cost; c.wealth += cost; c.relation = Math.min(100, c.relation + 10);
      CG.log(`💝 ส่งบรรณาการให้${c.name} ความสัมพันธ์ดีขึ้น`, 'good');
      G().refresh(); return true;
    },

    // เกณฑ์ทหาร — ใช้ได้เฉพาะคนว่างงาน
    train(n) {
      const s = S(), st = s.stats, away = s.campaign ? s.campaign.soldiers : 0;
      const room = st.soldierCap - s.soldiers - away;
      if (room <= 0) return fail('ค่ายทหารเต็ม — สร้าง/อัปเกรดค่ายทหารหรือปราสาท');
      if (st.labor.idle <= 0) return fail('ไม่มีคนว่างงาน — ทหารต้องเกณฑ์จากคนว่างงานเท่านั้น');
      n = Math.min(n, room, st.labor.idle);
      const cost = { gold: cfg.SOLDIER_COST.gold * n, food: cfg.SOLDIER_COST.food * n };
      if (!G().canAfford(s, cost)) return fail('ทรัพยากรไม่พอ');
      G().pay(s, cost);
      s.pop -= n; s.soldiers += n;
      CG.log(`🪖 เกณฑ์คนว่างงานเป็นทหาร ${n} นาย`, 'good');
      G().refresh(); return true;
    },

    dismiss(n) {
      const s = S(); n = Math.min(n, s.soldiers);
      if (n <= 0) return false;
      s.soldiers -= n; s.pop += n;
      CG.log(`🏡 ปลดประจำการทหาร ${n} นาย (กลับไปเป็นแรงงาน)`, 'info');
      G().refresh(); return true;
    },

    campaign(cityId, mode) {
      const s = S(), c = G().city(s, cityId);
      if (!c || !c.alive || !c.discovered) return fail('ไม่พบเป้าหมาย');
      if (s.campaign) return fail('กองทัพกำลังออกศึกอยู่');
      if (s.soldiers < 1) return fail('ไม่มีทหาร');
      if (mode === 'conquer' && !G().hasFlag(s, 'siege')) return fail('ต้องวิจัย "การปิดล้อม" ก่อน');
      const days = CG.military.marchDays(s, c);
      s.campaign = { cityId, mode, soldiers: s.soldiers, left: days, total: days };
      s.soldiers = 0;
      c.relation = Math.max(0, c.relation - 15);
      CG.log(`🚩 กองทัพ ${s.campaign.soldiers} นายออกเดินทางไป${mode === 'conquer' ? 'ยึด' : 'ปล้น'}${c.name} (${days} วัน)`, 'warn');
      G().refresh(); return true;
    },
  };
})(window.CG);