/* ภาพพิกเซลวาดด้วยโค้ดทั้งหมด
   เพิ่มอาคารใหม่: CG.sprites.register('ชื่อ', (c, x, y, level, time, rnd, color) => { ... }) */
(function (CG) {
  const U = CG.util;
  const P = {
    wall: '#eec39a', wallD: '#c69467', wallL: '#f8e0bf', roof: '#b4202a', roofD: '#73172d', roofB: '#3b5dc9', roofBD: '#29366f',
    door: '#45283c', window: '#9bd4ff', wood: '#8f563b', woodD: '#663931', woodL: '#b97a57',
    trunk: '#5a3a2a', leaf: '#71c43a', leafD: '#3d8a3a', leafDD: '#24603a',
    stone: '#9badb7', stoneD: '#6a7682', stoneL: '#cbdbe6', rock: '#8a7b6b', rockD: '#5a4e44', rockL: '#ad9e8a',
    moss: '#6b8f3a', gold: '#fbf236', goldD: '#d9a066', white: '#ffffff', snow: '#eef6ff',
    cloth: '#d95763', cloth2: '#5b6ee1', cloth3: '#99e550', crop: '#e8d35a', cropD: '#a7c94a', soil: '#7a4a32', soilD: '#5e3826',
    dark: '#222034', waterL: '#a8dcff', fireY: '#fbf236', fireO: '#df7126', smoke: '#8a8590', flower: '#e07bc2',
    skin: '#e8b796', shirt: '#5b6ee1',
  };

  const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function poly(c, pts, col) {
    c.fillStyle = col; c.beginPath();
    c.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (let i = 1; i < pts.length; i++) c.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    c.closePath(); c.fill();
  }
  // กล่อง isometric: ฐานข้าวหลามตัด กว้างครึ่ง hw สูง h
  function box(c, x, y, hw, h, top, left, right) {
    const hh = hw / 2;
    poly(c, [[x - hw, y], [x, y + hh], [x, y + hh - h], [x - hw, y - h]], left);
    poly(c, [[x, y + hh], [x + hw, y], [x + hw, y - h], [x, y + hh - h]], right);
    poly(c, [[x - hw, y - h], [x, y + hh - h], [x + hw, y - h], [x, y - hh - h]], top);
  }
  // หลังคาทรงพีระมิด วางบนกล่องสูง h
  function roof(c, x, y, hw, h, rh, left, right) {
    const hh = hw / 2, ay = y - h - rh;
    poly(c, [[x - hw, y - h], [x, y - hh - h], [x + hw, y - h], [x, ay]], right);
    poly(c, [[x - hw, y - h], [x, y + hh - h], [x, ay]], left);
    poly(c, [[x, y + hh - h], [x + hw, y - h], [x, ay]], right);
  }
  function shadow(c, x, y, hw) {
    const hh = hw / 2;
    poly(c, [[x - hw - 2, y + 1], [x - 1, y + hh + 2], [x + hw, y + 1], [x - 1, y - hh + 1]], 'rgba(0,0,0,0.25)');
  }
  function tree(c, x, y, s, t) {
    const sway = Math.round(Math.sin(t * 1.6 + x * 0.7) * 0.6);
    px(c, x, y - 2, 1, 3, P.trunk);
    poly(c, [[x - 3.5 * s, y - 1], [x + 3.5 * s + 1, y - 1], [x + 0.5 + sway, y - 1 - 6 * s]], P.leafDD);
    poly(c, [[x - 2.8 * s, y - 3.5 * s], [x + 2.8 * s + 1, y - 3.5 * s], [x + 0.5 + sway, y - 8.5 * s]], P.leafD);
    poly(c, [[x - 1.8 * s, y - 6 * s], [x + 1.8 * s + 1, y - 6 * s], [x + 0.5 + sway, y - 10 * s]], P.leaf);
    px(c, x - 1 + sway, y - 7 * s, 1, 1, '#a6e05a');
  }
  function flag(c, x, y, col, t, hgt = 8) {
    px(c, x, y - hgt, 1, hgt, P.trunk);
    const w = Math.sin(t * 6 + x) > 0 ? 1 : 0;
    poly(c, [[x + 1, y - hgt], [x + 6, y - hgt + 1 + w], [x + 1, y - hgt + 3]], col);
  }
  function person(c, x, y, shirt, t, k = 0) {
    const bob = Math.floor(t * 6 + k) % 2;
    px(c, x, y - 3 - bob, 1, 1, P.skin);
    px(c, x, y - 2 - bob, 1, 1, shirt);
    px(c, x, y - 1, 1, 1, P.dark);
  }
  function smoke(c, x, y, t) {
    const a = c.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.5 + i / 3) % 1;
      c.globalAlpha = a * (1 - ph) * 0.8;
      px(c, x + Math.sin(t + i) * 1.5 + ph * 3, y - ph * 10, ph > 0.5 ? 2 : 1, ph > 0.5 ? 2 : 1, P.smoke);
    }
    c.globalAlpha = a;
  }
  const bySpot = (a, b) => a[1] - b[1];

  const DRAW = {
    castle(c, x, y, lv, t, r, col) {
      const h = 7 + lv * 2;
      box(c, x, y + 1, 10, 3, P.stoneL, P.stone, P.stoneD);
      for (let i = -9; i <= 9; i += 3) px(c, x + i, y - 3 + (10 - Math.abs(i)) * 0.5, 1, 1, P.stoneL);
      [[-8, 0], [8, 0]].forEach(([dx, dy]) => {
        box(c, x + dx, y + dy, 2, h - 1, P.stoneL, P.stone, P.stoneD);
        roof(c, x + dx, y + dy, 2.5, h - 1, 4, P.roof, P.roofD);
      });
      box(c, x, y - 1, 5, h, P.stoneL, P.stone, P.stoneD);
      px(c, x - 3, y - h + 2, 1, 2, P.dark); px(c, x + 2, y - h + 3, 1, 2, P.dark);
      roof(c, x, y - 1, 5.5, h, 5 + lv, P.roof, P.roofD);
      px(c, x - 1, y + 3, 3, 3, P.dark); px(c, x, y + 2, 1, 1, P.dark);
      flag(c, x, y - 1 - h - 5 - lv, col, t, 7);
    },
    house(c, x, y, lv, t) {
      [[0, 2], [-5, -1], [5, -1]].slice(0, lv).sort(bySpot).forEach(([dx, dy]) => {
        const hx = x + dx, hy = y + dy, h = lv >= 3 && dx === 0 ? 7 : 4;
        box(c, hx, hy, 4, h, P.wall, P.wallD, P.wallL);
        roof(c, hx, hy, 4.5, h, 4, P.roof, P.roofD);
        px(c, hx + 1, hy, 1, 2, P.door);
        px(c, hx - 3, hy - h + 2, 1, 1, P.window);
        px(c, hx + 2, hy - h - 2, 1, 2, P.stoneD);
        smoke(c, hx + 2, hy - h - 3, t + dx);
      });
    },
    farm(c, x, y, lv, t) {
      poly(c, [[x - 9, y], [x, y + 4.5], [x + 9, y], [x, y - 4.5]], P.soil);
      for (let u = 0.15; u < 0.9; u += 0.22) for (let v = 0.12; v < 0.92; v += 0.16) {
        const cx = x - 9 + 9 * u + 9 * v, cy = y - 4.5 * u + 4.5 * v;
        const sway = Math.sin(t * 2.5 + u * 9 + v * 5) > 0.75 ? -1 : 0;
        px(c, cx, cy - 2 + sway, 1, 2, Math.round(u * 10) % 2 ? P.crop : P.cropD);
      }
      if (lv >= 2) { box(c, x + 6, y - 3, 3, 4, P.woodL, P.wood, P.woodD); roof(c, x + 6, y - 3, 3.5, 4, 3, P.roof, P.roofD); }
      if (lv >= 3) { box(c, x - 6, y - 2, 2, 8, P.stoneL, P.stone, P.stoneL); px(c, x - 7, y - 11, 3, 1, P.stoneD); }
    },
    lumber(c, x, y, lv, t) {
      [[-4, -2], [3, -3], [-1, 1], [5, 1], [-6, 1]].slice(0, 2 + lv).sort(bySpot).forEach(([dx, dy]) => tree(c, x + dx, y + dy, 1, t));
      box(c, x + 2, y + 3, 3, 2, P.woodL, P.wood, P.woodD);
      px(c, x + 5, y + 3, 1, 1, P.woodL); px(c, x - 1, y + 4, 3, 1, P.woodD);
    },
    mine(c, x, y, lv, t) {
      roof(c, x - 1, y, 7, 0, 7, P.rockL, P.rockD);
      px(c, x - 2, y - 3, 3, 3, P.dark); px(c, x - 3, y - 4, 5, 1, P.wood);
      if (lv >= 2) { px(c, x + 3, y + 1, 4, 2, P.woodD); px(c, x + 3, y, 4, 1, P.stone); }
      if (lv >= 3) roof(c, x + 4, y - 3, 4, 0, 5, P.rockL, P.rockD);
      if (Math.sin(t * 5) > 0) px(c, x - 5, y - 2, 1, 1, P.gold);
    },
    library(c, x, y, lv) {
      const h = 4 + lv;
      box(c, x, y, 7, 2, P.stoneL, P.stone, P.stoneD);
      box(c, x, y - 2, 5.5, h, P.white, P.wallD, P.wallL);
      for (let i = 0; i < 2; i++) px(c, x - 4 + i * 2, y - 2 - h + 3 + i, 1, 2, P.window);
      px(c, x + 2, y - 1, 1, 2, P.door);
      roof(c, x, y - 2, 6, h, 4, P.roofB, P.roofBD);
    },
    market(c, x, y, lv) {
      [[0, 1], [-5, -1], [5, -1]].slice(0, lv).sort(bySpot).forEach(([dx, dy], i) => {
        const sx = x + dx, sy = y + dy;
        box(c, sx, sy, 4, 3, P.woodL, P.wood, P.woodD);
        roof(c, sx, sy, 5, 4, 2, [P.cloth, P.cloth2, P.cloth3][i % 3], P.white);
        px(c, sx - 2, sy - 1, 1, 1, P.crop); px(c, sx + 1, sy, 1, 1, P.gold);
      });
    },
    barracks(c, x, y, lv, t, r, col) {
      const h = 4 + lv;
      box(c, x, y, 7, h, P.stoneL, P.stone, P.stoneD);
      [[0, -h - 3.5], [-6, -h], [6, -h], [0, -h + 3]].forEach(([dx, dy]) => box(c, x + dx, y + dy, 1.5, 2, P.stoneL, P.stone, P.stoneD));
      px(c, x + 2, y - 1, 2, 3, P.dark);
      flag(c, x, y - h - 4, col, t, 9);
      if (lv >= 3) box(c, x - 6, y - 1, 2, h + 5, P.stoneL, P.stone, P.stoneD);
    },
    tower(c, x, y, lv, t) {
      const h = 12 + lv * 3;
      box(c, x, y, 3, h, P.stoneL, P.stone, P.stoneD);
      px(c, x - 2, y - h + 5, 1, 2, P.dark); px(c, x + 1, y - h + 8, 1, 2, P.dark);
      box(c, x, y - h, 4, 2, P.woodL, P.wood, P.woodD);
      roof(c, x, y, 4, h + 2, 5, P.roof, P.roofD);
      if (Math.sin(t * 3) > 0) px(c, x, y - h - 1, 1, 1, P.gold);
    },
    windmill(c, x, y, lv, t) {
      box(c, x, y, 3.5, 9, P.wallL, P.wall, P.wallD);
      roof(c, x, y, 3.5, 9, 3, P.wood, P.woodD);
      px(c, x - 1, y, 2, 2, P.door);
      const hx = x, hy = y - 6, sp = 1 + lv * 0.4;
      for (let k = 0; k < 4; k++) {
        const a = t * sp + k * Math.PI / 2;
        c.fillStyle = P.woodD; U.pixLine(c, hx, hy, hx + Math.cos(a) * 7, hy + Math.sin(a) * 7);
        c.fillStyle = P.white; U.pixLine(c, hx + Math.cos(a + 0.25) * 3, hy + Math.sin(a + 0.25) * 3, hx + Math.cos(a + 0.2) * 7, hy + Math.sin(a + 0.2) * 7);
      }
      px(c, hx, hy, 1, 1, P.dark);
    },
    temple(c, x, y, lv) {
      box(c, x, y, 7, 2, P.stoneL, P.stone, P.stoneL);
      box(c, x, y - 2, 5, 4, P.white, P.wallD, P.wallL);
      let top = y - 6;
      for (let i = 0; i < lv; i++) {
        const hw = 6 - i * 1.6;
        roof(c, x, top, hw, 0, 3, P.roof, P.roofD);
        px(c, x - hw, top, 1, 1, P.gold); px(c, x + hw, top, 1, 1, P.gold);
        top -= 2.5;
      }
      poly(c, [[x - 1.5, top], [x + 1.5, top], [x, top - 5 - lv * 2]], P.gold);
      px(c, x, y - 3, 2, 3, P.goldD);
    },
    port(c, x, y, lv, t) {
      box(c, x, y, 6, 1, P.woodL, P.wood, P.woodD);
      px(c, x - 5, y, 1, 3, P.woodD); px(c, x + 5, y, 1, 3, P.woodD);
      const bob = Math.round(Math.sin(t * 2)), bx = x + 5, by = y + 4 + bob;
      poly(c, [[bx - 5, by - 2], [bx + 5, by - 2], [bx + 3, by], [bx - 3, by]], P.woodD);
      px(c, bx, by - 10, 1, 8, P.trunk);
      poly(c, [[bx + 1, by - 10], [bx + 1, by - 3], [bx + 5, by - 3]], P.white);
      if (lv >= 2) { box(c, x - 2, y - 1, 1.5, 2, P.woodL, P.wood, P.woodD); box(c, x + 1, y - 2, 1.5, 2, P.woodL, P.wood, P.woodD); }
      if (lv >= 3) { box(c, x - 5, y - 2, 2, 10, P.white, P.wallD, P.white); px(c, x - 6, y - 14, 3, 2, Math.sin(t * 3) > 0 ? P.gold : P.goldD); }
    },
    monument(c, x, y, lv, t) {
      box(c, x, y, 10, 2, P.stoneL, P.stone, P.stoneD);
      box(c, x, y - 2, 8, 2, P.white, P.wallD, P.wallL);
      box(c, x, y - 4, 6, 2, P.white, P.wallD, P.wallL);
      poly(c, [[x - 5, y - 6], [x, y - 3], [x + 5, y - 6], [x + 4, y - 10], [x + 2, y - 12], [x - 2, y - 12], [x - 4, y - 10]], P.white);
      poly(c, [[x, y - 3], [x + 5, y - 6], [x + 4, y - 10], [x + 2, y - 12], [x, y - 12]], '#d8d0c4');
      poly(c, [[x - 1.5, y - 12], [x + 2, y - 12], [x + 0.5, y - 27]], P.gold);
      poly(c, [[x + 0.5, y - 12], [x + 2, y - 12], [x + 0.5, y - 27]], P.goldD);
      if (Math.sin(t * 3) > 0.5) px(c, x, y - 28, 1, 1, P.white);
    },
  };

  const RUIN = {
    prang(c, x, y) {
      box(c, x, y, 6, 2, P.rockL, P.rock, P.rockD);
      box(c, x, y - 2, 4.5, 4, P.rockL, P.rock, P.rockD);
      box(c, x, y - 6, 3, 3, P.rockL, P.rock, P.rockD);
      poly(c, [[x - 2.5, y - 9], [x + 2.5, y - 9], [x, y - 17]], P.rockL);
      px(c, x - 4, y - 3, 1, 1, P.moss); px(c, x + 2, y - 5, 1, 1, P.moss); px(c, x - 1, y - 11, 1, 1, P.moss);
    },
    pillars(c, x, y) {
      box(c, x, y, 7, 1, P.stoneL, P.stone, P.stoneD);
      [[-4, -1, 9], [0, -3, 5], [4, 0, 11]].sort(bySpot).forEach(([dx, dy, h]) => box(c, x + dx, y + dy, 1.2, h, P.stoneL, P.stone, P.stoneD));
      px(c, x + 1, y + 2, 3, 1, P.stone); px(c, x - 2, y - 1, 1, 1, P.moss);
    },
    monolith(c, x, y, t) {
      box(c, x, y, 4, 1, P.rockL, P.rock, P.rockD);
      box(c, x, y - 1, 2, 12, '#7f7a8f', '#5d5a6b', '#4a4757');
      if (Math.sin(t * 2) > 0) { px(c, x - 1, y - 8, 1, 1, P.gold); px(c, x - 1, y - 5, 1, 1, P.gold); }
    },
    pyramid(c, x, y) {
      roof(c, x, y, 9, 0, 10, '#d8b66a', '#a8844a');
      c.fillStyle = '#c29e58';
      for (let i = 2; i < 9; i += 3) U.pixLine(c, x - 9 + i, y - i * 1.1, x, y + 4.5 - i * 1.1);
      px(c, x - 1, y - 1, 2, 2, P.dark);
    },
    fort(c, x, y) {
      box(c, x - 4, y, 2, 6, P.stoneL, P.stone, P.stoneD);
      box(c, x + 4, y - 1, 2, 3, P.stoneL, P.stone, P.stoneD);
      box(c, x, y + 2, 5, 2, P.stoneL, P.stone, P.stoneD);
      px(c, x + 6, y + 3, 2, 1, P.stone); px(c, x - 7, y + 2, 1, 1, P.stoneD); px(c, x - 4, y - 6, 1, 1, P.moss);
    },
    spring(c, x, y, t) {
      box(c, x, y, 6, 1, P.stoneL, P.stone, P.stoneD);
      poly(c, [[x - 4, y - 1], [x, y + 1], [x + 4, y - 1], [x, y - 3]], '#5fb8f0');
      const k = Math.floor(t * 3) % 3;
      px(c, x - 1 + k, y - 2, 1, 1, P.waterL);
      box(c, x, y - 1, 1, 5, P.stoneL, P.stone, P.stoneD);
    },
  };

  CG.sprites = {
    P, px, poly, box, roof, tree, flag, person, shadow,
    register(type, fn) { DRAW[type] = fn; },
    registerRuin(look, fn) { RUIN[look] = fn; },

    building(c, type, x, y, lv, t, r, col) {
      const fn = DRAW[type] || ((c2, x2, y2) => box(c2, x2, y2, 4, 5, P.white, P.stone, P.stoneL));
      fn(c, x, y, lv, t, r, col || CG.PLAYER_COLOR);
    },
    ruin(c, look, x, y, t, active) {
      shadow(c, x, y, 7);
      (RUIN[look] || RUIN.pillars)(c, x, y, t);
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.4 + i / 5) % 1;
        if (active) px(c, x - 6 + i * 3, y - 6 - ph * 14, 1, 1, i % 2 ? P.gold : P.white);
        else if (Math.sin(t * 2 + i * 2) > 0.6) px(c, x - 5 + i * 3, y - 10 - i * 2, 1, 1, '#c890ff');
      }
    },
    decor(c, terrain, x, y, t, r, owned) {
      const T = CG.TERRAIN[terrain];
      if (terrain === 'forest') {
        tree(c, x - 4, y - 1, 1, t); tree(c, x + 4, y, 0.85, t);
        if (r > 0.4) tree(c, x, y - 4, 0.9, t);
        if (r > 0.7) tree(c, x + 1, y + 3, 0.75, t);
      } else if (terrain === 'hills') {
        roof(c, x - 2, y, 5, 0, 5, P.rockL, P.rock);
        if (r > 0.5) roof(c, x + 4, y + 1, 3, 0, 3, P.rockL, P.rock);
        px(c, x - 5, y + 2, 1, 1, P.leaf);
      } else if (terrain === 'mountain') {
        poly(c, [[x - 9, y + 2], [x - 1, y - 15], [x, y + 5]], '#9a96a8');
        poly(c, [[x, y + 5], [x - 1, y - 15], [x + 8, y + 1]], '#6c687a');
        poly(c, [[x - 4, y - 7], [x - 1, y - 15], [x + 3, y - 8], [x + 1, y - 7], [x - 1, y - 9], [x - 3, y - 6]], P.snow);
        if (r > 0.5) { poly(c, [[x + 2, y + 3], [x + 6, y - 6], [x + 10, y + 2]], '#7d7a8c'); px(c, x + 6, y - 6, 1, 2, P.snow); }
      } else if (T.water) {
        const k = Math.floor(t * 1.5 + r * 10) % 6;
        if (k < 3) px(c, x - 3 + k, y - 1, 2, 1, P.waterL);
        if (terrain === 'water' && Math.floor(t + r * 7) % 4 === 0) px(c, x + 3, y + 1, 1, 1, P.waterL);
      } else if (terrain === 'grass') {
        if (r > 0.6) { px(c, x - 2, y, 1, 1, P.flower); px(c, x + 3, y + 1, 1, 1, P.white); }
        if (r < 0.3) { px(c, x - 3, y + 1, 1, 1, P.leafD); px(c, x + 2, y - 1, 1, 1, P.leafD); }
      } else if (terrain === 'sand' && r > 0.6) px(c, x + 2, y + 1, 1, 1, P.white);
      if (owned) flag(c, x, y, CG.PLAYER_COLOR, t, 6);
    },
    scaffold(c, x, y, prog, t, working) {
      poly(c, [[x - 7, y], [x, y + 3.5], [x + 7, y], [x, y - 3.5]], P.soilD);
      box(c, x, y, 5, 1 + Math.round(prog * 7), P.wallL, P.wallD, P.wall);
      [[-6, 0], [6, 0], [0, 3], [0, -3]].forEach(([dx, dy]) => px(c, x + dx, y + dy - 10, 1, 10, P.wood));
      px(c, x - 6, y - 7, 13, 1, P.woodL);
      box(c, x + 7, y + 2, 1.5, 2, P.woodL, P.wood, P.woodD);
      if (working) {
        person(c, x - 3, y + 4, P.cloth, t, 0); person(c, x + 3, y + 3, P.shirt, t, 1);
        if (Math.sin(t * 10) > 0.5) px(c, x - 2, y - 1, 1, 1, P.gold);
      }
    },
    progress(c, x, y, p) {
      px(c, x - 7, y, 14, 3, P.dark);
      px(c, x - 6, y + 1, Math.max(1, Math.round(12 * U.clamp(p, 0, 1))), 1, P.gold);
    },
    alert(c, x, y, col, t) {
      if (Math.sin(t * 5) < -0.3) return;
      px(c, x - 1, y - 1, 3, 7, P.dark);
      px(c, x, y, 1, 3, col); px(c, x, y + 4, 1, 1, col);
    },
    villagers(c, x, y, n, t, r) {
      for (let k = 0; k < n; k++) {
        const a = t * 0.6 * (k % 2 ? 1 : -1) + k * 2.4 + r * 6.28;
        person(c, x + Math.cos(a) * 8, y + 3 + Math.sin(a) * 3, k % 2 ? P.shirt : P.cloth, t, k);
      }
    },
    army(c, x, y, n, col, t) {
      const k = Math.min(6, Math.max(1, Math.ceil(n / 3)));
      for (let i = 0; i < k; i++) {
        const ox = (i % 3) * 3 - 3, oy = Math.floor(i / 3) * 2, bob = Math.floor(t * 8 + i) % 2;
        px(c, x + ox, y + oy - 4 - bob, 1, 1, P.skin);
        px(c, x + ox, y + oy - 3 - bob, 1, 2, col);
        px(c, x + ox + 1, y + oy - 6 - bob, 1, 4, P.stoneL);
      }
      flag(c, x - 5, y + 1, col, t, 9);
    },
    fx(c, type, x, y, t) {
      switch (type) {
        case 'fire':
          for (let i = 0; i < 10; i++) {
            const ph = (t * 1.5 + i * 0.11) % 1, big = ph < 0.3;
            px(c, x + Math.round(Math.sin(i * 2.3 + t * 5) * 4), y - 2 - Math.round(ph * 14), big ? 2 : 1, big ? 2 : 1,
              big ? P.fireY : ph < 0.6 ? P.fireO : P.smoke);
          } break;
        case 'smoke':
          for (let i = 0; i < 5; i++) {
            const ph = (t * 0.6 + i * 0.2) % 1;
            px(c, x + Math.round(Math.sin(i + t) * 3), y - 4 - ph * 14, 2, 2, P.smoke);
          } break;
        case 'flood':
          for (let i = 0; i < 6; i++) px(c, x - 6 + i * 2 + Math.round(Math.sin(t * 3 + i)), y + (i % 2 ? 1 : -1), 2, 1, P.waterL);
          break;
        case 'quake':
          for (let i = 0; i < 6; i++) px(c, x + Math.round(Math.sin(t * 9 + i * 2) * 6), y - Math.round(((t * 2 + i * 0.3) % 1) * 5), 1, 1, P.rock);
          break;
        case 'battle':
          for (let i = 0; i < 6; i++) if (Math.random() < 0.5) px(c, x + Math.random() * 12 - 6, y - 2 - Math.random() * 8, 1, 1, i % 2 ? P.white : P.fireO);
          break;
        case 'build':
          for (let i = 0; i < 4; i++) if (Math.sin(t * 8 + i * 1.7) > 0.4) px(c, x - 6 + i * 4, y - 10 + (i % 2) * 3, 1, 1, P.gold);
          break;
      }
    },
  };
})(window.CG);