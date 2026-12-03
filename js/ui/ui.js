/* UI แบบ DOM — ทุกปุ่มใช้ data-action แล้วส่งไป CG.actions */
(function (CG) {
  const $ = id => document.getElementById(id);
  const U = CG.util, cfg = CG.CONFIG, G = () => CG.game;
  const setHTML = (el, html) => { if (el._html !== html) { el.innerHTML = html; el._html = html; } };
  const sign = n => (n >= 0 ? '+' : '') + Math.round(n);
  const dis = cond => (cond ? 'disabled' : '');
  const bar = (v, color) => `<div class="bar"><div style="width:${U.clamp(v, 0, 100)}%;background:${color}"></div></div>`;
  const costHTML = (cost, s) => Object.entries(cost).filter(([, v]) => v > 0)
    .map(([r, v]) => `<span class="${s && (s.res[r] || 0) < v ? 'lack' : ''}">${CG.RES_ALL[r].icon}${U.fmt(v)}</span>`).join(' ');
  const EVENT_NAMES = { fire: 'ไฟไหม้', flood: 'น้ำท่วม', drought: 'ภัยแล้ง', plague: 'โรคระบาด' };

  function statsHTML(s, type, lv, eff, ratio = 1) {
    const b = CG.BUILDINGS[type], o = [];
    for (const r in b.produce || {}) o.push(`${CG.RES_ALL[r].icon}+${Math.round(b.produce[r] * lv * eff * ratio)}/ด.`);
    if (b.housing) o.push(`🏠+${b.housing * lv}`);
    if (b.happiness) o.push(`😊+${b.happiness * lv}`);
    if (b.defense) o.push(`🛡️+${b.defense * lv}`);
    if (b.soldierCap) o.push(`🪖+${b.soldierCap * lv}`);
    if (b.tradeBonus) o.push(`⚖️+${Math.round(b.tradeBonus * lv * 100)}%`);
    if (b.upkeep) o.push(`💸-${b.upkeep * lv}/ด.`);
    const w = CG.labor.need(s, type, lv, s.stats.bonus);
    o.push(w ? `👷${w} คน` : '👷ไม่ใช้คน');
    return `<div class="stats">${o.join(' · ')}</div>`;
  }

  const ui = {
    selectedId: null, hoverId: null, tab: 'city', dirty: true, _last: 0,

    init() {
      // ใช้ pointerdown เพื่อให้กดติดแน่นอน แม้แผงจะอัปเดตตัวเลขอยู่ตลอด
      document.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const el = e.target.closest('[data-action]');
        if (el && !el.disabled) { e.preventDefault(); this.handle(el.dataset.action, el.dataset); }
      });
      CG.events.on('log', l => this.addLog(l));
      CG.events.on('changed', () => (this.dirty = true));
      CG.events.on('eraChanged', ({ next }) => this.toast(`${CG.ERAS[next].icon} ${CG.ERAS[next].enterMsg}`));
      CG.events.on('techDone', id => this.toast(`🎓 ${CG.TECHS[id].icon} ${CG.TECHS[id].name}`));
      CG.events.on('castlePlaced', () => { this.selectedId = null; this.toast('🏰 อาณาจักรถือกำเนิด!'); });
      CG.events.on('cityConquered', c => this.toast(`🏰 ยึด${c.name}สำเร็จ!`));
      CG.events.on('victory', () => this.toast('👑 รวมแผ่นดินสำเร็จ!'));
      CG.events.on('newGame', () => { this.selectedId = null; $('log').innerHTML = ''; });
    },

    update(now) {
      if (this.dirty && now - this._last > 150) { this._last = now; this.dirty = false; this.refresh(); }
    },

    handle(action, d) {
      const A = CG.actions, id = this.selectedId, s = G().state;
      switch (action) {
        case 'tab': this.tab = d.tab; break;
        case 'place': A.placeCastle(id); break;
        case 'buy': A.buyTile(id, d.type || null); break;
        case 'build': A.build(id, d.type); break;
        case 'upgrade': A.upgrade(id); break;
        case 'cancel': A.cancel(id); break;
        case 'demolish': if (confirm('รื้อถอนสิ่งก่อสร้างนี้?')) A.demolish(id); break;
        case 'pause': A.toggleWork(id); break;
        case 'prio': A.setPriority(d.key, +d.d); break;
        case 'dig': A.dig(id); break;
        case 'scout': A.scout(id); break;
        case 'research': A.setResearch(d.id); break;
        case 'trade': A.trade(d.city, d.res, d.mode, +d.qty); break;
        case 'gift': A.gift(d.city); break;
        case 'train': A.train(+d.n); break;
        case 'dismiss': A.dismiss(+d.n); break;
        case 'campaign': {
          const c = G().city(s, d.city), ch = Math.round(CG.military.winChance(s, c, d.mode, s.soldiers) * 100);
          if (confirm(`${d.mode === 'conquer' ? 'ยึด' : 'ปล้น'}${c.name}?\nส่งทหาร ${s.soldiers} นาย · โอกาสชนะ ${ch}%\nระหว่างออกศึก เมืองจะไม่มีทหารป้องกัน`))
            A.campaign(d.city, d.mode);
          break;
        }
        case 'goto': CG.renderer.centerOn(d.tile); this.selectedId = d.tile; break;
        case 'speed': if (s.phase === 'play') G().setSpeed(+d.speed); break;
        case 'save': G().save(); break;
        case 'load': if (G().load()) { this.selectedId = null; CG.renderer.centerOnStart(); } break;
        case 'new':
          if (confirm('เริ่มเกมใหม่? ความคืบหน้าที่ยังไม่บันทึกจะหายไป')) { G().newGame(); CG.renderer.centerOnStart(); }
          break;
        case 'close': this.selectedId = null; break;
        case 'help': $('help').classList.toggle('hidden'); return;
      }
      this.refresh();
    },

    selectTile(id) { this.selectedId = id; this.renderTile(); },

    refresh() {
      const s = G().state;
      if (!s || !s.stats) return;
      this.renderTop(); this.renderSide(); this.renderTile(); this.renderBanner();
    },

    // ---------------- แถบบน ----------------
    renderTop() {
      const s = G().state, st = s.stats, era = CG.ERAS[s.era], sp = G().speed, d = G().date(s), se = G().season(s);
      let h = `<div class="brand title-pixel">PENTA CITY</div>`;
      for (const r in CG.RESOURCES) {
        const n = st.net[r];
        h += `<div class="res" title="${CG.RESOURCES[r].name} (สุทธิต่อเดือน)">${CG.RESOURCES[r].icon} ${U.fmt(s.res[r])}
              <span class="net ${n >= 0 ? 'pos' : 'neg'}">${sign(n)}</span></div>`;
      }
      h += `<div class="res" title="วิทยาการสะสม">📜 ${U.fmt(s.research.progress)} <span class="net pos">+${Math.round(st.prod.science)}</span></div>
        <div class="res" title="ประชากร / ที่อยู่">👥 ${Math.floor(s.pop)}/${st.housing}</div>
        <div class="res" title="คนว่างงาน / ขาดแรงงาน"><span class="${st.idleRatio > cfg.IDLE_UNHAPPY_RATIO ? 'neg' : ''}">💤 ${st.labor.idle}</span>
          ${st.labor.shortage ? `<span class="neg">👷-${st.labor.shortage}</span>` : ''}</div>
        <div class="res" title="ความสุข">😊 ${Math.round(s.happiness)}</div>
        <div class="res" title="พลังป้องกัน">⚔️ ${Math.round(st.power)}</div>
        <div class="res era-${s.era}">${era.icon} ${era.name}</div>
        <div class="res">📅 ปี ${d.year} · ${CG.MONTHS[d.month]} ${se.icon}</div><div class="spacer"></div>`;
      [[0, '⏸'], [1, '▶'], [2, '⏩'], [4, '⏭']].forEach(([v, l]) =>
        (h += `<button data-action="speed" data-speed="${v}" class="${sp === v ? 'active' : ''}" ${dis(s.phase !== 'play')}>${l}</button>`));
      h += `<button data-action="save" title="บันทึก">💾</button><button data-action="load" title="โหลด">📂</button>
            <button data-action="new" title="เกมใหม่">🆕</button><button data-action="help" title="วิธีเล่น">❓</button>`;
      setHTML($('topbar'), h);
    },

    // ---------------- แผงซ้าย ----------------
    renderSide() {
      document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === this.tab));
      const s = G().state;
      const fn = { city: this.cityHTML, labor: this.laborHTML, research: this.researchHTML, trade: this.tradeHTML, military: this.militaryHTML }[this.tab];
      setHTML($('sideContent'), fn.call(this, s));
    },

    cityHTML(s) {
      if (s.phase !== 'play') return `<h3>👑 เลือกที่ตั้งอาณาจักร</h3>
        <p class="small">คลิกพื้นที่ที่สว่างบนแผนที่ แล้วกด "วางปราสาทที่นี่"</p>
        <p class="small muted">เคล็ดลับ: เลือกที่ใกล้ป่า (ไม้) เนินเขา (หิน) และแหล่งน้ำ (นาข้าวได้โบนัส)</p>`;
      const st = s.stats, era = CG.ERAS[s.era], E = cfg.ERA, se = G().season(s);
      const color = s.era === 'golden' ? '#ffcd75' : s.era === 'dark' ? '#b13e53' : '#73eff7';
      let h = `<h3>${era.icon} ${era.name}</h3><div class="small muted">${era.desc}</div>
        <div class="row" style="margin-top:6px"><span>ความรุ่งเรือง</span><b>${Math.round(s.prosperity)}/100</b></div>${bar(s.prosperity, color)}
        <div class="small muted">แนวโน้ม → ${Math.round(CG.era.target(s, st))} · ยุคทอง ≥${E.GOLDEN_ENTER} · ยุคมืด ≤${E.DARK_ENTER}</div>
        <h3>🧭 ปัจจัยความรุ่งเรือง</h3><table class="mini">`;
      for (const f of CG.era.breakdown(s, st))
        h += `<tr><td>${f.pts >= f.max * 0.66 ? '✅' : f.pts > 0 ? '🟡' : '❌'} ${f.label}</td><td>${Math.round(f.pts)}/${f.max}</td></tr>`;
      h += `</table><h3>📊 ต่อเดือน</h3><table class="mini"><tr><th></th><th>ผลิต</th><th>ใช้</th><th>สุทธิ</th></tr>`;
      for (const r in CG.RES_ALL)
        h += `<tr><td>${CG.RES_ALL[r].icon} ${CG.RES_ALL[r].name}</td><td>${Math.round(st.prod[r])}</td>
              <td>${Math.round(st.cons[r])}</td><td class="${st.net[r] >= 0 ? 'pos' : 'neg'}">${sign(st.net[r])}</td></tr>`;
      const sm = Object.entries(se.mods).map(([k, v]) => `${CG.RES_ALL[k].icon} ${v > 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`).join(' ');
      const risk = Object.keys(se.events || {}).map(k => EVENT_NAMES[k] || k).join(', ');
      h += `</table><h3>${se.icon} ${se.name}</h3><div class="small">${sm || 'ไม่มีผลต่อผลผลิต'}${risk ? ` · <span class="neg">เสี่ยง${risk}</span>` : ''}</div>`;
      h += `<h3>✨ สถานะพิเศษ</h3>`;
      h += s.effects.length ? s.effects.map(e => `<div>${e.icon} ${e.name} <span class="muted">(${e.days} วัน)</span></div>`).join('') : '<div class="muted small">ไม่มี</div>';
      h += `<h3>🏺 โบราณสถานที่ขุดค้นแล้ว</h3>`;
      h += st.ruins.length ? st.ruins.map(id => { const r = CG.RUINS[s.tiles[id].ruin]; return `<div>${r.icon} ${r.name} <span class="small muted">${r.desc}</span></div>`; }).join('')
        : '<div class="muted small">ยังไม่มี — สำรวจหาโบราณสถานในหมอก</div>';
      h += `<h3>🏘️ สิ่งก่อสร้าง</h3>`;
      const counts = Object.entries(st.counts);
      h += counts.length ? counts.map(([k, n]) => `<div>${CG.BUILDINGS[k].icon} ${CG.BUILDINGS[k].name} × ${n}</div>`).join('') : '<div class="muted">ยังไม่มี</div>';
      return h;
    },

    laborHTML(s) {
      if (s.phase !== 'play') return '<p class="muted">วางปราสาทก่อน</p>';
      const st = s.stats, L = st.labor, pct = L.total ? Math.round(L.employed / L.total * 100) : 0;
      let h = `<h3>👷 แรงงาน</h3>
        <div class="row"><span>ประชากรทั้งหมด</span><b>${L.total}</b></div>
        <div class="row"><span>มีงานทำ</span><b>${L.employed}</b></div>
        <div class="row"><span>ว่างงาน 💤</span><b class="${st.idleRatio > cfg.IDLE_UNHAPPY_RATIO ? 'neg' : ''}">${L.idle}</b></div>
        <div class="row"><span>ตำแหน่งงานที่ต้องการ</span><b>${L.need}</b></div>
        <div class="row"><span>ขาดแรงงาน</span><b class="${L.shortage ? 'neg' : 'pos'}">${L.shortage}</b></div>
        <div class="row"><span>ทหาร (ไม่นับเป็นแรงงาน)</span><b>${s.soldiers + (s.campaign ? s.campaign.soldiers : 0)}</b></div>
        ${bar(pct, '#38b764')}<div class="small muted">การจ้างงาน ${pct}% · ภาษี/เดือน: คนทำงาน ${cfg.WORKER_TAX} · คนว่างงาน ${cfg.IDLE_TAX}</div>`;
      if (st.idleRatio > cfg.IDLE_UNHAPPY_RATIO)
        h += `<div class="card">😟 คนว่างงานเกิน ${Math.round(cfg.IDLE_UNHAPPY_RATIO * 100)}% ประชาชนไม่พอใจ — สร้างอาคารเพิ่ม หรือเกณฑ์เป็นทหาร</div>`;
      if (L.shortage)
        h += `<div class="card">⚠️ ขาดคน ${L.shortage} คน — สร้างบ้านเพิ่ม หรือหยุดอาคารที่ไม่จำเป็น / ลดความสำคัญ</div>`;
      h += `<h3>📋 ความสำคัญของงาน</h3><div class="small muted">งานความสำคัญสูงได้คนก่อน</div>
        <table class="mini"><tr><th>งาน</th><th>คน</th><th>ความสำคัญ</th></tr>`;
      const keys = Object.keys(L.byKey).sort((a, b) => CG.labor.priority(s, b) - CG.labor.priority(s, a));
      for (const k of keys) {
        const v = L.byKey[k], p = CG.labor.priority(s, k);
        const name = k === 'build' ? `🔨 งานก่อสร้าง ×${v.count}` : `${CG.BUILDINGS[k].icon} ${CG.BUILDINGS[k].name} ×${v.count}`;
        h += `<tr><td>${name}</td><td class="${v.staff < v.need ? 'neg' : ''}">${v.staff}/${v.need}</td>
          <td><span class="prio"><button data-action="prio" data-key="${k}" data-d="-1" ${dis(p <= 0)}>−</button>${CG.PRIORITY_LABELS[p]}<button data-action="prio" data-key="${k}" data-d="1" ${dis(p >= 2)}>+</button></span></td></tr>`;
      }
      if (!keys.length) h += `<tr><td colspan="3" class="muted">ยังไม่มีงาน — สร้างนาข้าวหรือโรงตัดไม้</td></tr>`;
      h += '</table>';
      const paused = st.mine.filter(id => s.tiles[id].paused && s.tiles[id].building);
      if (paused.length) {
        h += `<h3>⏸ อาคารที่หยุดไว้</h3>`;
        h += paused.map(id => `<div><span class="link" data-action="goto" data-tile="${id}">${CG.BUILDINGS[s.tiles[id].building].icon} ${CG.BUILDINGS[s.tiles[id].building].name}</span></div>`).join('');
      }
      return h + `<div class="small muted" style="margin-top:8px">💡 คลิกอาคารบนแผนที่เพื่อหยุด/เปิด · วิจัย 🔧 เครื่องมือช่าง เพื่อลดคนงานที่ต้องใช้</div>`;
    },

    researchHTML(s) {
      const R = s.research, st = s.stats;
      let h = `<h3>🔬 การวิจัย</h3><div class="row"><span>วิทยาการสะสม</span><b>📜 ${U.fmt(R.progress)}</b></div>
        <div class="small muted">ผลิต +${Math.round(st.prod.science)}/เดือน — สร้างสำนักปราชญ์เพื่อเร่ง</div>`;
      if (R.current) {
        const t = CG.TECHS[R.current], left = Math.max(0, t.cost - R.progress);
        const months = st.prod.science > 0 ? Math.ceil(left / st.prod.science) : '∞';
        h += `<div class="card active"><b>${t.icon} ${t.name}</b>${bar(R.progress / t.cost * 100, '#73eff7')}
          <div class="small">${U.fmt(Math.min(R.progress, t.cost))}/${t.cost} · อีกประมาณ ${months} เดือน</div></div>`;
      } else h += `<div class="card">⚠️ ยังไม่ได้เลือกงานวิจัย — เลือกด้านล่าง</div>`;

      const rank = id => (R.current === id ? 0 : R.done[id] ? 3 : G().techAvailable(s, id) ? 1 : 2);
      const ids = Object.keys(CG.TECHS).sort((a, b) => rank(a) - rank(b) || CG.TECHS[a].cost - CG.TECHS[b].cost);
      for (const id of ids) {
        const t = CG.TECHS[id], done = R.done[id], avail = G().techAvailable(s, id), cur = R.current === id;
        const unlocks = Object.values(CG.BUILDINGS).filter(b => b.tech === id).map(b => `${b.icon}${b.name}`).join(', ');
        const cls = done ? 'done' : cur ? 'active' : avail ? '' : 'locked';
        h += `<div class="card ${cls}"><div class="row"><b>${t.icon} ${t.name}</b><span class="small">📜${t.cost}</span></div>
          <div class="small">${t.desc}</div>
          ${unlocks ? `<div class="small pos">ปลดล็อก: ${unlocks}</div>` : ''}
          ${!done && !avail ? `<div class="small muted">ต้องการ: ${t.req.map(r => CG.TECHS[r].name).join(', ')}</div>` : ''}
          ${done ? '<div class="small pos">✅ วิจัยแล้ว</div>' : avail && !cur ? `<button class="wide" data-action="research" data-id="${id}">เริ่มวิจัย</button>` : ''}</div>`;
      }
      return h;
    },

    tradeHTML(s) {
      const st = s.stats, lot = cfg.TRADE_LOT, known = s.cities.filter(c => c.alive && c.discovered);
      let h = `<h3>⚖️ ตลาดการค้า</h3>`;
      if (!st.canTrade) h += `<div class="card">🔒 ต้องมี <b>ตลาด</b> หรือ <b>ท่าเรือ</b> ที่มีคนงาน (วิจัย 🪙 เงินตรา)</div>`;
      h += `<div class="small muted">โบนัสการค้า +${Math.round(st.tradeBonus * 100)}% · ครั้งละ ${lot} หน่วย</div>`;
      if (!known.length) h += `<div class="card muted">ยังไม่พบเมืองอื่น — ขยายดินแดนหรือส่งนักสำรวจ (คลิกพื้นที่หมอก)</div>`;
      for (const c of known) {
        const blocked = !st.canTrade || c.relation < cfg.TRADE_MIN_RELATION;
        h += `<div class="card"><div class="row"><b style="color:${c.color}">🏯 ${c.name}</b><span class="small">ขายถูก: ${CG.RESOURCES[c.specialty].icon}</span></div>
          <div class="small">ความสัมพันธ์ ${Math.round(c.relation)}${c.relation < cfg.HOSTILE_RELATION ? ' · <span class="neg">เป็นศัตรู</span>' : ''}
            · <span class="link" data-action="goto" data-tile="${c.castleId}">ดูบนแผนที่</span></div>
          ${bar(c.relation, c.relation < cfg.HOSTILE_RELATION ? '#b13e53' : '#38b764')}<table class="mini">`;
        for (const r in cfg.PRICES) {
          const sell = Math.round(CG.trade.price(s, c, r, 'sell') * lot), buy = Math.round(CG.trade.price(s, c, r, 'buy') * lot);
          h += `<tr><td>${CG.RESOURCES[r].icon}</td>
            <td><button data-action="trade" data-city="${c.id}" data-res="${r}" data-mode="sell" data-qty="${lot}" ${dis(blocked || s.res[r] < lot)}>ขาย +💰${sell}</button></td>
            <td><button data-action="trade" data-city="${c.id}" data-res="${r}" data-mode="buy" data-qty="${lot}" ${dis(blocked || s.res.gold < buy)}>ซื้อ -💰${buy}</button></td></tr>`;
        }
        h += `</table><button class="wide" data-action="gift" data-city="${c.id}" ${dis(s.res.gold < cfg.GIFT_GOLD)}>💝 ส่งบรรณาการ 💰${cfg.GIFT_GOLD} (+10 ความสัมพันธ์)</button></div>`;
      }
      const unknown = s.cities.filter(c => c.alive && !c.discovered).length;
      if (unknown) h += `<div class="small muted">ยังมีเมืองที่ไม่รู้จักอีก ${unknown} เมือง</div>`;
      return h;
    },

    militaryHTML(s) {
      const st = s.stats, sc = cfg.SOLDIER_COST, away = s.campaign ? s.campaign.soldiers : 0;
      const room = st.soldierCap - s.soldiers - away, idle = st.labor.idle, siege = G().hasFlag(s, 'siege');
      let h = `<h3>🪖 กองทัพ</h3>
        <div class="row"><span>ทหารในเมือง</span><b>${s.soldiers}</b></div>
        ${away ? `<div class="row"><span>กำลังออกศึก</span><b>${away}</b></div>` : ''}
        <div class="row"><span>ทหารสูงสุด</span><b>${st.soldierCap}</b></div>
        <div class="row"><span>คนว่างงานที่เกณฑ์ได้</span><b class="${idle ? '' : 'neg'}">${idle}</b></div>
        <div class="row"><span>พลังป้องกันรวม</span><b>${Math.round(st.power)}</b></div>
        <div class="small muted">ทหาร ${Math.round(s.soldiers * st.soldierPower)} + ป้อมค่าย ${Math.round(st.defense)} · ภัยคุกคามคาดการณ์ ~${Math.round(G().expectedThreat(s))}</div>
        <div class="row" style="margin-top:6px">
          <button data-action="train" data-n="1" ${dis(idle < 1 || room < 1)}>เกณฑ์ 1 (💰${sc.gold} 🌾${sc.food})</button>
          <button data-action="train" data-n="5" ${dis(idle < 1 || room < 1)}>เกณฑ์ 5</button>
          <button data-action="dismiss" data-n="1" ${dis(s.soldiers < 1)}>ปลด 1</button></div>
        <div class="small muted">ทหารเกณฑ์จากคนว่างงานเท่านั้น — ถ้าไม่มีคนว่าง ให้หยุดอาคารบางแห่งในแท็บแรงงาน</div>`;
      if (s.threat) h += `<div class="card" style="margin-top:8px">⚠️ <b>${s.threat.from}</b> จะบุกในอีก ${s.threat.daysLeft} วัน<br>กำลังศัตรู ~${s.threat.power} vs เรา ${Math.round(st.power)}</div>`;
      if (s.campaign) {
        const c = G().city(s, s.campaign.cityId);
        h += `<div class="card active" style="margin-top:8px">🚩 กองทัพ ${s.campaign.soldiers} นายกำลังไป${s.campaign.mode === 'conquer' ? 'ยึด' : 'ปล้น'}${c ? c.name : ''} — ถึงในอีก ${s.campaign.left} วัน</div>`;
      }
      h += `<h3>🗺️ เมืองที่รู้จัก</h3>`;
      const known = s.cities.filter(c => c.alive && c.discovered);
      if (!known.length) h += `<div class="muted small">ยังไม่พบเมืองอื่น</div>`;
      for (const c of known) {
        const raid = Math.round(CG.military.winChance(s, c, 'raid', s.soldiers) * 100);
        const conq = Math.round(CG.military.winChance(s, c, 'conquer', s.soldiers) * 100);
        const busy = !!s.campaign || s.soldiers < 1;
        h += `<div class="card"><div class="row"><b style="color:${c.color}">🏯 ${c.name}</b><span>⚔️ ${Math.round(c.power)}</span></div>
          <div class="small muted">ทรัพย์สิน ~${U.fmt(c.wealth)} · ดินแดน ${c.tiles.length} · เดินทัพ ${CG.military.marchDays(s, c)} วัน
            · <span class="link" data-action="goto" data-tile="${c.castleId}">ดูบนแผนที่</span></div>
          <button class="wide danger" data-action="campaign" data-city="${c.id}" data-mode="raid" ${dis(busy)}>💰 ยกทัพปล้น (โอกาสชนะ ${raid}%)</button>
          <button class="wide danger" data-action="campaign" data-city="${c.id}" data-mode="conquer" ${dis(busy || !siege)}>🏰 ยึดเมือง ${siege ? `(โอกาสชนะ ${conq}%)` : '🔒 ต้องวิจัยการปิดล้อม'}</button></div>`;
      }
      const fallen = s.cities.filter(c => !c.alive);
      if (fallen.length) h += `<div class="small pos">🏳️ ยึดแล้ว: ${fallen.map(c => c.name).join(', ')}</div>`;
      return h + `<div class="small muted">ปล้น: ได้ทอง 35% · ยึด: ได้ดินแดน อาคาร และประชากรทั้งหมด — เมืองอื่นจะไม่พอใจ</div>`;
    },

    // ---------------- แผงพื้นที่ที่เลือก ----------------
    builderNote(s) {
      const st = s.stats;
      return G().hasBuilder(s)
        ? `<div class="small muted">🔨 ช่างก่อสร้างว่าง ${st.builders - st.busy}/${st.builders} ทีม</div>`
        : `<div class="small neg">⚠️ ช่างก่อสร้างไม่ว่าง (${st.busy}/${st.builders}) — รองานเดิมเสร็จก่อน</div>`;
    },

    buildOptions(s, id, action, extra) {
      const g = G();
      return Object.entries(CG.BUILDINGS).filter(([, b]) => !b.special)
        .sort((a, b) => g.unlocked(s, b[0]) - g.unlocked(s, a[0]))
        .map(([type, b]) => {
          const unlocked = g.unlocked(s, type), req = g.meetsRequirement(s, id, type), uniq = g.uniqueBlocked(s, type);
          const cost = g.addCost(extra, g.buildingCost(type, 1)), eff = g.efficiency(s, id, type);
          const ok = unlocked && req && !uniq && g.hasBuilder(s) && g.canAfford(s, cost);
          let note;
          if (!unlocked) note = `🔒 ต้องวิจัย ${CG.TECHS[b.tech].icon} ${CG.TECHS[b.tech].name}`;
          else if (!req) note = `⛔ ต้องอยู่ติด${CG.TERRAIN[b.requiresAdjacent].name}`;
          else if (uniq) note = '⛔ สร้างได้แห่งเดียว';
          else note = `${costHTML(cost, s)} · ⏳${g.buildDays(s, type, 1)} วัน`;
          const effTag = b.produce && unlocked ? ` <span class="eff ${eff > 1 ? 'pos' : eff < 1 ? 'neg' : ''}">ประสิทธิภาพ ${Math.round(eff * 100)}%</span>` : '';
          return `<button class="bopt" data-action="${action}" data-type="${type}" ${dis(!ok)}>
            <span class="bicon">${b.icon}</span><span><b>${b.name}</b>${effTag}${unlocked ? statsHTML(s, type, 1, eff) : ''}<small>${note}</small></span></button>`;
        }).join('');
    },

    renderTile() {
      const el = $('tilePanel'), id = this.selectedId, s = G().state;
      if (!id || !s || !s.stats) { el.classList.add('hidden'); return; }
      el.classList.remove('hidden');
      setHTML(el, this.tileHTML(s, id));
    },

    tileHTML(s, id) {
      const g = G(), st = s.stats, ts = s.tiles[id], terr = CG.TERRAIN[ts.terrain];
      const head = title => `<div class="panel-head"><h3>${title}</h3><button data-action="close">✕</button></div>`;

      // ช่วงเลือกที่ตั้งปราสาท
      if (s.phase === 'place') {
        const err = CG.world.placeError(s, id);
        return head(`${terr.icon} ${terr.name}`) + (err ? `<p class="neg">⛔ ${err}</p>`
          : `<p class="small">ปราสาทจะครอบครองพื้นที่รอบๆ ทันที</p><button class="wide gold" data-action="place">👑 วางปราสาทที่นี่</button>`);
      }
      // พื้นที่หมอก
      if (!ts.seen) {
        const info = g.scoutInfo(s, id), full = s.scouts.length >= cfg.MAX_SCOUTS;
        return head('☁️ ดินแดนที่ยังไม่สำรวจ') + `<p class="small muted">ส่งนักสำรวจไปเปิดเผยพื้นที่รัศมี ${cfg.SCOUT_RADIUS} — อาจพบเมืองอื่นหรือโบราณสถาน</p>
          <button class="wide" data-action="scout" ${dis(full || s.res.gold < info.gold)}>🧭 ส่งนักสำรวจ — 💰${info.gold} · ⏳${info.days} วัน</button>
          <div class="small muted">นักสำรวจที่ออกเดินทาง ${s.scouts.length}/${cfg.MAX_SCOUTS}</div>`;
      }

      let h = head(`${terr.icon} ${terr.name}`);
      // ดินแดนเมืองอื่น
      if (ts.owner && ts.owner !== 'P') {
        const c = g.city(s, ts.owner);
        return h + `<div class="card"><b style="color:${c.color}">🏯 ${c.name}</b>
          <div class="small">ความสัมพันธ์ ${Math.round(c.relation)} · กำลังทหาร ~${Math.round(c.power)} · ดินแดน ${c.tiles.length}</div>
          ${ts.building ? `<div class="small muted">${CG.BUILDINGS[ts.building].icon} ${CG.BUILDINGS[ts.building].name} ระดับ ${ts.level}</div>` : ''}</div>
          <button class="wide" data-action="tab" data-tab="trade">⚖️ ไปที่การค้า</button>
          <button class="wide" data-action="tab" data-tab="military">⚔️ ไปที่การทหาร</button>`;
      }

      const ruin = ts.ruin && CG.RUINS[ts.ruin];
      const ruinCard = ruin ? `<div class="card ${ts.ruinActive ? 'done' : ''}"><b>${ruin.icon} ${ruin.name}</b>
        <div class="small">${ruin.desc}</div>${ts.ruinActive ? '<div class="small pos">✅ บัพทำงานอยู่</div>' : ''}</div>` : '';

      // ยังไม่มีเจ้าของ
      if (!ts.owner) {
        h += ruinCard;
        if (!terr.buildable) return h + `<p class="muted small">พัฒนาไม่ได้ ${terr.water ? '(แต่ช่วยให้นาข้าว/ท่าเรือที่อยู่ติดได้โบนัส)' : '(เหมืองที่อยู่ติดได้โบนัส)'}</p>`;
        if (!g.isBuyable(s, id)) return h + `<p class="muted small">ต้องขยายดินแดนให้มาติดพื้นที่นี้ก่อน</p>`;
        const tc = g.tileCost(s);
        if (ruin) return h + `<button class="wide gold" data-action="buy" data-type="" ${dis(s.res.gold < tc)}>🏺 อ้างสิทธิ์โบราณสถาน — 💰${tc}</button>`;
        return h + `<p>ค่าเปิดพื้นที่: 💰${tc}</p>${this.builderNote(s)}<p class="small muted">เลือกสิ่งที่จะสร้าง (ราคารวมค่าที่ดินแล้ว):</p>`
          + this.buildOptions(s, id, 'buy', { gold: tc })
          + `<button class="wide" data-action="buy" data-type="" ${dis(s.res.gold < tc)}>🚩 ซื้อที่ดินเปล่า — 💰${tc}</button>`;
      }

      // ของเรา: กำลังก่อสร้าง / ขุดค้น
      if (ts.build) {
        const w = ts.build, crew = st.labor.crew[id], p = Math.round((1 - w.left / w.days) * 100);
        const what = w.kind === 'dig' ? `⛏️ ขุดค้น${CG.RUINS[w.type].name}`
          : w.kind === 'upgrade' ? `⬆️ อัปเกรด${CG.BUILDINGS[w.type].name}` : `🔨 สร้าง${CG.BUILDINGS[w.type].name}`;
        const eta = crew && crew.ratio > 0 ? `อีก ~${Math.ceil(w.left / crew.ratio)} วัน` : '<span class="neg">หยุดชะงัก (ไม่มีช่าง)</span>';
        return h + ruinCard + `<div class="card active"><b>${what}</b>${bar(p, '#ffcd75')}
          <div class="small">${p}% · ${eta}</div>
          <div class="small">👷 ช่าง ${crew ? crew.staff : 0}/${cfg.CONSTRUCTION_CREW} คน</div></div>
          <button class="wide danger" data-action="cancel">✖ ยกเลิก (คืนทรัพยากร 50%)</button>`;
      }

      // โบราณสถานของเรา
      if (ruin) {
        h += ruinCard;
        if (!ts.ruinActive) {
          const d = g.digInfo(s, ts.ruin);
          h += this.builderNote(s) + `<button class="wide gold" data-action="dig" ${dis(s.res.gold < d.gold || !g.hasBuilder(s))}>⛏️ ขุดค้น — 💰${d.gold} · ⏳${d.days} วัน</button>`;
        }
        return h;
      }

      // พื้นที่ว่างของเรา
      if (!ts.building)
        return h + `<p class="small muted">พื้นที่ว่างในอาณาจักร — เลือกสิ่งที่จะสร้าง:</p>${this.builderNote(s)}` + this.buildOptions(s, id, 'build', {});

      // มีอาคารแล้ว
      const b = CG.BUILDINGS[ts.building], eff = g.efficiency(s, id, ts.building), max = b.maxLevel || cfg.MAX_LEVEL;
      const w = st.labor.work[id], ratio = w ? w.ratio : 1;
      h += `<div class="card"><b>${b.icon} ${b.name}</b> — ระดับ ${ts.level}/${max}
        <div class="small muted">${b.desc}</div>${statsHTML(s, ts.building, ts.level, eff, ratio)}
        ${b.produce ? `<div class="small">ประสิทธิภาพพื้นที่ ${Math.round(eff * 100)}%</div>` : ''}
        ${w ? `<div class="small ${w.paused ? 'muted' : w.ratio < 1 ? 'neg' : 'pos'}">👷 คนงาน ${w.staff}/${w.need}${w.paused ? ' (หยุดอยู่)' : ` · ทำงาน ${Math.round(w.ratio * 100)}%`}</div>` : ''}</div>`;
      if (ts.level < max) {
        const cost = g.buildingCost(ts.building, ts.level + 1);
        h += `<button class="wide" data-action="upgrade" ${dis(!g.canAfford(s, cost) || !g.hasBuilder(s))}>
          ⬆️ อัปเกรดเป็นระดับ ${ts.level + 1} — ${costHTML(cost, s)} · ⏳${g.buildDays(s, ts.building, ts.level + 1)} วัน</button>`;
      }
      if (b.workers) h += `<button class="wide" data-action="pause">${ts.paused ? '▶ เปิดทำงานอีกครั้ง' : '⏸ หยุดทำงาน (คืนคนงาน)'}</button>`;
      if (!b.special) h += `<button class="wide danger" data-action="demolish">🧨 รื้อถอน</button>`;
      return h;
    },

    // ---------------- แบนเนอร์ / บันทึก / ป๊อปอัป ----------------
    renderBanner() {
      const s = G().state, st = s.stats, el = $('banner'), lines = [];
      let alarm = false;
      if (s.phase === 'place') lines.push('👑 เลือกพื้นที่สว่างบนแผนที่เพื่อวางปราสาท');
      if (s.threat) {
        alarm = true;
        lines.push(`⚔️ <b>${s.threat.from}</b>จะบุกในอีก <b>${s.threat.daysLeft}</b> วัน — ศัตรู ~${s.threat.power} vs เรา ${Math.round(st.power)}`);
      }
      if (s.campaign) {
        const c = G().city(s, s.campaign.cityId);
        lines.push(`🚩 กองทัพ ${s.campaign.soldiers} นายกำลังไป${s.campaign.mode === 'conquer' ? 'ยึด' : 'ปล้น'}${c ? c.name : ''} (อีก ${s.campaign.left} วัน)`);
      }
      if (s.phase === 'play' && G().speed === 0) lines.push('⏸ หยุดเวลาอยู่ — กด Space เพื่อเล่นต่อ');
      el.classList.toggle('hidden', !lines.length);
      el.classList.toggle('alarm', alarm);
      setHTML(el, lines.join('<br>'));
    },

    addLog({ msg, type }) {
      const el = $('log'), div = document.createElement('div'), s = G().state;
      let prefix = '';
      if (s && s.phase === 'play') { const d = G().date(s); prefix = `[ปี${d.year} ${CG.MONTHS[d.month]}] `; }
      div.className = 'log-' + type;
      div.textContent = prefix + msg;
      el.prepend(div);
      while (el.children.length > 80) el.lastChild.remove();
    },

    toast(text) {
      const el = $('toast');
      el.textContent = text; el.classList.remove('hidden');
      clearTimeout(this._t);
      this._t = setTimeout(() => el.classList.add('hidden'), 3000);
    },
  };

  CG.ui = ui;
})(window.CG);