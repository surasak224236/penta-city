/* การทหาร: ศัตรูบุก, ยกทัพปล้น/ยึดเมือง */
(function (CG) {
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game;

  CG.military = {
    marchDays: (s, c) => Math.max(5, Math.round(CG.grid.dist(s.castleId, c.castleId) * 1.5)),
    winChance(s, c, mode, soldiers) {
      const atk = soldiers * s.stats.soldierPower, def = c.power * (mode === 'conquer' ? 1.6 : 1);
      return atk / Math.max(1, atk + def);
    },
  };

  function annex(s, c) {
    const loot = Math.round(c.wealth * 0.5), pop = c.pop;
    for (const id of [...c.tiles]) { const t = s.tiles[id]; t.owner = 'P'; t.seen = true; t.build = null; t.paused = false; }
    c.tiles = []; c.alive = false;
    s.pop += pop * 0.6; s.res.gold += loot;
    G().reveal(s, c.castleId, 3);
    G()._mapDirty = true;
    CG.log(`🏰 ยึด${c.name}สำเร็จ! ได้ดินแดน ประชากร ${Math.round(pop * 0.6)} คน และทอง ${loot}`, 'era');
    CG.events.emit('cityConquered', c);
    if (s.cities.every(x => !x.alive) && !s.victory) {
      s.victory = true;
      CG.log('👑 คุณรวมแผ่นดินเป็นหนึ่งเดียวแล้ว! (เล่นต่อได้)', 'era');
      CG.events.emit('victory');
    }
  }

  function resolveCampaign(s) {
    const cp = s.campaign; s.campaign = null;
    const c = G().city(s, cp.cityId);
    if (!c || !c.alive) { s.soldiers += cp.soldiers; return; }
    const win = Math.random() < CG.military.winChance(s, c, cp.mode, cp.soldiers);
    s.tiles[c.castleId].fx = { type: 'battle', days: 5 };
    let lost;
    if (win && cp.mode === 'conquer') {
      lost = Math.ceil(cp.soldiers * 0.25);
      annex(s, c);
      s.cities.forEach(o => { if (o.alive) o.relation = Math.max(0, o.relation - 15); });
    } else if (win) {
      const loot = Math.round(c.wealth * 0.35);
      lost = Math.ceil(cp.soldiers * 0.15);
      c.wealth -= loot; s.res.gold += loot; c.power *= 0.7; c.relation = Math.max(0, c.relation - 40);
      s.cities.forEach(o => { if (o !== c && o.alive) o.relation = Math.max(0, o.relation - 5); });
      CG.log(`⚔️ ปล้น${c.name}สำเร็จ! ได้ ${loot} ทอง (เสียทหาร ${lost})`, 'good');
    } else {
      lost = Math.ceil(cp.soldiers * (cp.mode === 'conquer' ? 0.7 : 0.5));
      c.relation = Math.max(0, c.relation - 25);
      s.happiness = Math.max(0, s.happiness - 10);
      CG.log(`💀 บุก${c.name}ล้มเหลว เสียทหาร ${lost} นาย`, 'bad');
    }
    s.soldiers += Math.max(0, cp.soldiers - lost);
    CG.events.emit('battle', { win });
  }

  function resolveRaid(s) {
    const t = s.threat; s.threat = null;
    const st = G().computeStats(s);
    const my = st.power * U.range(0.8, 1.2), en = t.power * U.range(0.8, 1.2);
    const border = st.mine.filter(id => CG.grid.byId[id].neighbors.some(n => s.tiles[n].owner !== 'P'));
    for (let i = 0; i < 3 && border.length; i++) s.tiles[U.pick(border)].fx = { type: 'battle', days: 4 };
    const c = t.cityId && G().city(s, t.cityId);
    if (my >= en) {
      const loot = Math.round(t.power * 2);
      const lost = Math.min(s.soldiers, Math.round(s.soldiers * 0.3 * en / Math.max(1, my)));
      s.res.gold += loot; s.soldiers -= lost; s.happiness = Math.min(100, s.happiness + 5);
      if (c) c.power *= 0.85;
      CG.log(`🛡️ ชนะ! ขับไล่${t.from}ได้ ยึดทรัพย์ ${loot} ทอง (เสียทหาร ${lost})`, 'good');
    } else {
      const lostGold = Math.round(Math.max(0, s.res.gold) * 0.25), lost = Math.ceil(s.soldiers * 0.5);
      s.res.gold -= lostGold; s.res.food *= 0.7; s.soldiers -= lost; s.pop = Math.max(1, s.pop * 0.92);
      const built = st.mine.filter(id => s.tiles[id].building && s.tiles[id].building !== 'castle');
      let dmg = 0;
      for (let i = 0; i < 2 && built.length; i++)
        if (G().damageBuilding(s, built.splice(Math.floor(Math.random() * built.length), 1)[0], 'fire')) dmg++;
      s.happiness = Math.max(0, s.happiness - 15);
      CG.log(`💀 พ่ายแพ้ต่อ${t.from}! เสียทอง ${lostGold}, ทหาร ${lost}, อาคารเสียหาย ${dmg} แห่ง`, 'bad');
    }
    CG.events.emit('raidResolved', { win: my >= en });
  }

  function edgeTile() {
    const W = cfg.MAP_W, H = cfg.MAP_H;
    return U.pick(CG.grid.tiles.filter(t => t.cx < 2 || t.cy < 2 || t.cx > W - 2 || t.cy > H - 2)).id;
  }

  CG.registerSystem({
    name: 'military',
    onDay(s) {
      if (s.campaign && --s.campaign.left <= 0) resolveCampaign(s);
      if (s.threat) { if (--s.threat.daysLeft <= 0) resolveRaid(s); return; }
      if (s.day < s.nextRaidDay) return;
      const hostile = s.cities.filter(c => c.alive && c.relation < cfg.HOSTILE_RELATION);
      let from, power, cityId = null, originId;
      if (hostile.length && Math.random() < 0.7) {
        const c = U.pick(hostile);
        from = c.name; power = c.power * 0.7; cityId = c.id; originId = c.castleId;
        G().discover(s, c);
      } else {
        from = 'กองโจรป่าเถื่อน'; power = G().expectedThreat(s) * U.range(0.7, 1.3); originId = edgeTile();
      }
      s.threat = { from, power: Math.round(power), daysLeft: cfg.RAID_WARNING_DAYS, total: cfg.RAID_WARNING_DAYS, cityId, originId };
      s.nextRaidDay = s.day + U.randInt(cfg.RAID_INTERVAL[0], cfg.RAID_INTERVAL[1]);
      CG.log(`⚠️ ${from}กำลังยกทัพมา! (กำลังราว ${Math.round(power)}) ถึงใน ${cfg.RAID_WARNING_DAYS} วัน`, 'warn');
      CG.events.emit('raidIncoming', s.threat);
    },
  });
})(window.CG);