/* Namespace กลาง (CG = City Game) + Event Bus + ฟังก์ชันช่วย */
window.CG = window.CG || {};
(function (CG) {
  const listeners = {};
  CG.events = {
    on(name, fn) { (listeners[name] = listeners[name] || []).push(fn); },
    emit(name, data) { (listeners[name] || []).forEach(fn => fn(data)); },
  };

  // ระบบเกม: { name, onDay(state) } — ถูกเรียกทุกวันตามลำดับที่ลงทะเบียน
  CG.systems = [];
  CG.registerSystem = sys => CG.systems.push(sys);
  CG.log = (msg, type = 'info') => CG.events.emit('log', { msg, type });

  const cache = {};
  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgb2hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

  CG.util = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    range: (a, b) => a + Math.random() * (b - a),
    randInt: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: arr => arr[Math.floor(Math.random() * arr.length)],
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return arr;
    },
    weightedPick(list) {
      const total = list.reduce((s, e) => s + e.weight, 0);
      let r = Math.random() * total;
      for (const e of list) { r -= e.weight; if (r <= 0) return e; }
      return list[list.length - 1];
    },
    fmt: n => Math.floor(n).toLocaleString('th-TH'),
    // ปรับสีให้สว่าง (amt>0) หรือมืด (amt<0)
    shade(hex, amt) {
      const k = hex + '|' + amt;
      if (cache[k]) return cache[k];
      return (cache[k] = rgb2hex(hex2rgb(hex).map(v => (amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
    },
    mix(a, b, t) {
      const k = a + b + t;
      if (cache[k]) return cache[k];
      const A = hex2rgb(a), B = hex2rgb(b);
      return (cache[k] = rgb2hex(A.map((v, i) => v + (B[i] - v) * t)));
    },
    // เส้นแบบพิกเซล (ใช้ fillStyle ปัจจุบัน)
    pixLine(c, x0, y0, x1, y1) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        c.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    pointInPoly(x, y, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    },
  };
})(window.CG);