/* โบราณสถาน — look: รูปแบบภาพ | dig: ค่าขุดค้น | reward: ได้ครั้งเดียว | revealRadius: เปิดแผนที่
   mods / bonus ใช้รูปแบบเดียวกับเทคโนโลยี */
(function (CG) {
  CG.RUINS = {
    prang:       { name: 'ปราสาทหินพันปี', icon: '🗿', look: 'prang', desc: 'หิน +30% · ทอง +10%', dig: { gold: 150, days: 45 }, mods: { stone: 1.3, gold: 1.1 } },
    granary:     { name: 'ยุ้งฉางบรรพกาล', icon: '🏺', look: 'pillars', desc: 'อาหาร +25%', dig: { gold: 100, days: 30 }, mods: { food: 1.25 } },
    stele:       { name: 'ศิลาจารึกโบราณ', icon: '🪨', look: 'monolith', desc: 'วิทยาการ +35%', dig: { gold: 120, days: 40 }, mods: { science: 1.35 } },
    tomb:        { name: 'สุสานกษัตริย์', icon: '👑', look: 'pyramid', desc: 'พบสมบัติ 600 ทอง · ทอง +10% ถาวร', dig: { gold: 150, days: 50 }, reward: { gold: 600 }, mods: { gold: 1.1 } },
    shrine:      { name: 'เทวาลัยศักดิ์สิทธิ์', icon: '⛩️', look: 'pillars', desc: 'ความสุข +8 · ภัยพิบัติ -25%', dig: { gold: 120, days: 35 }, mods: { happiness: 8, disaster: 0.75 } },
    fort:        { name: 'ป้อมปราการโบราณ', icon: '🏯', look: 'fort', desc: 'พลังป้องกัน +30 · ทหารสูงสุด +5', dig: { gold: 130, days: 40 }, bonus: { defense: 30, soldierCap: 5 } },
    spring:      { name: 'น้ำพุแห่งชีวิต', icon: '⛲', look: 'spring', desc: 'ต้านโรคระบาด +40% · ประชากรเพิ่มเร็วขึ้น 50%', dig: { gold: 100, days: 30 }, bonus: { plagueResist: 0.4, growth: 0.5 } },
    observatory: { name: 'หอดูดาวโบราณ', icon: '🔭', look: 'monolith', desc: 'เปิดเผยแผนที่รัศมีกว้าง · วิทยาการ +15%', dig: { gold: 120, days: 40 }, mods: { science: 1.15 }, revealRadius: 9 },
    forge:       { name: 'โรงหลอมของยักษ์', icon: '⚒️', look: 'fort', desc: 'พลังทหาร +25% · ไม้ +20%', dig: { gold: 140, days: 45 }, mods: { wood: 1.2 }, bonus: { soldierPower: 0.25 } },
    workshop:    { name: 'โรงช่างโบราณ', icon: '🛠️', look: 'pillars', desc: 'อาคารใช้คนงานน้อยลง 15% · ช่างก่อสร้าง +1', dig: { gold: 120, days: 40 }, bonus: { workerSaving: 0.15, builders: 1 } },
  };
})(window.CG);