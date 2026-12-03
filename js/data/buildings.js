/* สิ่งก่อสร้าง — เพิ่มชนิดใหม่: เพิ่มที่นี่ + วาดภาพด้วย CG.sprites.register()
   workers: คนงานต่อระดับ (0 = ไม่ต้องใช้คน) | produce: ผลิตต่อเดือนต่อระดับ | days: เวลาสร้าง (วัน)
   tech: ต้องวิจัยก่อน | terrainBonus / adjacentBonus / adjacentBuildingBonus: ปรับประสิทธิภาพ */
(function (CG) {
  CG.BUILDINGS = {
    castle:   { name: 'ปราสาท', icon: '🏰', desc: 'ศูนย์กลางอาณาจักร มีข้าราชบริพารดูแลเอง (ไม่ใช้คนงาน)', special: true,
                cost: { gold: 200, stone: 80, wood: 80 }, days: 60, workers: 0, produce: { gold: 30, science: 10 },
                housing: 30, defense: 15, soldierCap: 8, happiness: 3, reveal: 4 },
    house:    { name: 'บ้านเรือน', icon: '🏠', desc: 'ที่อยู่อาศัย ทำให้ประชากรเพิ่มขึ้น', cost: { gold: 40, wood: 20 }, days: 15,
                workers: 0, housing: 20 },
    farm:     { name: 'นาข้าว', icon: '🌾', desc: 'ผลิตอาหาร ดีบนทุ่งหญ้า ได้โบนัสเมื่อติดน้ำ/กังหันลม', cost: { gold: 30, wood: 10 }, days: 10,
                workers: 5, produce: { food: 30 }, terrainBonus: { grass: 1.2, forest: 0.7, sand: 0.6, hills: 0.7 },
                adjacentBonus: { water: 0.15 }, adjacentBuildingBonus: { windmill: 0.25 } },
    lumber:   { name: 'โรงตัดไม้', icon: '🪓', desc: 'ผลิตไม้ ดีที่สุดในป่า', cost: { gold: 30 }, days: 12,
                workers: 4, produce: { wood: 20 }, terrainBonus: { forest: 2, grass: 0.6, sand: 0.3, hills: 0.8 } },
    mine:     { name: 'เหมืองหิน', icon: '⛏️', desc: 'ผลิตหินและทอง ดีที่สุดบนเนินเขา/ติดภูเขา', cost: { gold: 50, wood: 30 }, days: 25,
                workers: 6, produce: { stone: 15, gold: 5 }, terrainBonus: { hills: 2, grass: 0.5, forest: 0.5, sand: 0.3 },
                adjacentBonus: { mountain: 0.3 }, upkeep: 3, tech: 'masonry' },
    library:  { name: 'สำนักปราชญ์', icon: '📜', desc: 'ผลิตวิทยาการสำหรับการวิจัย', cost: { gold: 60, wood: 30 }, days: 30,
                workers: 4, produce: { science: 25 }, upkeep: 4, tech: 'writing' },
    market:   { name: 'ตลาด', icon: '🏪', desc: 'สร้างรายได้ ปลดล็อกการค้า เพิ่มความสุข', cost: { gold: 80, wood: 40 }, days: 30,
                workers: 4, produce: { gold: 30 }, happiness: 2, tradeBonus: 0.05, tech: 'currency' },
    barracks: { name: 'ค่ายทหาร', icon: '⚔️', desc: 'ครูฝึกเพิ่มพลังป้องกันและจำนวนทหารสูงสุด', cost: { gold: 80, stone: 40 }, days: 30,
                workers: 3, defense: 10, soldierCap: 10, upkeep: 5, tech: 'bronze' },
    tower:    { name: 'หอสังเกตการณ์', icon: '🗼', desc: 'เปิดเผยพื้นที่รอบๆ รัศมีไกล และช่วยป้องกัน', cost: { gold: 50, wood: 20, stone: 20 }, days: 20,
                workers: 2, defense: 6, reveal: 4, tech: 'masonry' },
    windmill: { name: 'กังหันลม', icon: '🌀', desc: 'ผลิตอาหาร และเพิ่มผลผลิตนาข้าวที่อยู่ติดกัน', cost: { gold: 60, wood: 40 }, days: 25,
                workers: 2, produce: { food: 15 }, tech: 'irrigation' },
    temple:   { name: 'วัด', icon: '🛕', desc: 'เพิ่มความสุขมาก ลดความรุนแรงของโรคระบาด', cost: { gold: 120, stone: 60 }, days: 45,
                workers: 3, happiness: 6, plagueResist: 0.15, upkeep: 4, tech: 'philosophy' },
    port:     { name: 'ท่าเรือ', icon: '⚓', desc: 'ต้องติดน้ำ ได้ทองและอาหาร ปลดล็อกการค้า', cost: { gold: 90, wood: 60 }, days: 40,
                workers: 6, produce: { gold: 20, food: 15 }, tradeBonus: 0.08, requiresAdjacent: 'water', tech: 'sailing' },
    monument: { name: 'มหาเจดีย์', icon: '🏯', desc: 'สิ่งมหัศจรรย์ (สร้างได้แห่งเดียว) ความสุขมหาศาล', cost: { gold: 600, stone: 300, wood: 150 }, days: 150,
                workers: 10, happiness: 15, produce: { science: 20, gold: 20 }, unique: true, maxLevel: 1, tech: 'architecture' },
  };
})(window.CG);