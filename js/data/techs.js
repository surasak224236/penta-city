/* เทคโนโลยี — mods: ตัวคูณผลผลิต (happiness = บวกเพิ่ม) | bonus: ค่าบวกสะสม | flag: ปลดล็อกความสามารถ
   bonus ที่ใช้ได้: soldierPower, soldierCap, defense, buildTime, builders, digDiscount, scoutSpeed,
                    plagueResist, growth, tradeBonus, workerSaving */
(function (CG) {
  CG.TECHS = {
    agriculture:  { name: 'เกษตรกรรม', icon: '🌱', cost: 60, req: [], desc: 'อาหาร +15%', mods: { food: 1.15 } },
    writing:      { name: 'อักษรศาสตร์', icon: '✍️', cost: 60, req: [], desc: 'เริ่มต้นการบันทึกความรู้' },
    masonry:      { name: 'งานก่อหิน', icon: '🧱', cost: 70, req: [], desc: 'ช่างรู้จักการตัดหิน' },
    tools:        { name: 'เครื่องมือช่าง', icon: '🔧', cost: 120, req: ['masonry'], desc: 'อาคารใช้คนงานน้อยลง 20%', bonus: { workerSaving: 0.2 } },
    currency:     { name: 'เงินตรา', icon: '🪙', cost: 150, req: ['writing'], desc: 'ทอง +10%', mods: { gold: 1.1 } },
    bronze:       { name: 'การหลอมสำริด', icon: '🗡️', cost: 150, req: ['masonry'], desc: 'พลังทหาร +20%', bonus: { soldierPower: 0.2 } },
    irrigation:   { name: 'ชลประทาน', icon: '💧', cost: 180, req: ['agriculture'], desc: 'อาหาร +15%', mods: { food: 1.15 } },
    sailing:      { name: 'การเดินเรือ', icon: '⛵', cost: 200, req: ['currency'], desc: 'นักสำรวจเร็วขึ้น 50%', bonus: { scoutSpeed: 0.5 } },
    philosophy:   { name: 'ปรัชญา', icon: '🦉', cost: 250, req: ['writing'], desc: 'วิทยาการ +25%', mods: { science: 1.25 } },
    engineering:  { name: 'วิศวกรรม', icon: '⚙️', cost: 300, req: ['tools', 'writing'], desc: 'สร้างเร็วขึ้น 30% · ช่างก่อสร้าง +1', bonus: { buildTime: -0.3, builders: 1 } },
    archaeology:  { name: 'โบราณคดี', icon: '🏺', cost: 300, req: ['philosophy'], desc: 'ขุดค้นโบราณสถานเร็วขึ้นและถูกลงครึ่งหนึ่ง', bonus: { digDiscount: 0.5 } },
    tactics:      { name: 'ยุทธวิธี', icon: '🛡️', cost: 350, req: ['bronze'], desc: 'พลังทหาร +30% · ทหารสูงสุด +10', bonus: { soldierPower: 0.3, soldierCap: 10 } },
    medicine:     { name: 'การแพทย์', icon: '⚕️', cost: 350, req: ['philosophy', 'agriculture'], desc: 'ต้านโรคระบาด +30% · ประชากรเพิ่มเร็วขึ้น', bonus: { plagueResist: 0.3, growth: 0.3 } },
    banking:      { name: 'การธนาคาร', icon: '🏦', cost: 450, req: ['currency', 'philosophy'], desc: 'ทอง +25% · โบนัสการค้า +10%', mods: { gold: 1.25 }, bonus: { tradeBonus: 0.1 } },
    siege:        { name: 'การปิดล้อม', icon: '🏹', cost: 500, req: ['tactics', 'engineering'], desc: 'ปลดล็อกคำสั่ง "ยึดเมือง"', flag: 'siege' },
    architecture: { name: 'สถาปัตยกรรม', icon: '📐', cost: 600, req: ['engineering', 'philosophy'], desc: 'สร้างเร็วขึ้นอีก 20% · ช่างก่อสร้าง +1', bonus: { buildTime: -0.2, builders: 1 } },
  };
})(window.CG);