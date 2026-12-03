/* ค่าตั้งต้นของเกม — ปรับสมดุลได้ที่ไฟล์นี้ */
(function (CG) {
  CG.CONFIG = {
    SAVE_KEY: 'pentacity_save_v3', SAVE_VERSION: 3, AUTOSAVE_DAYS: 90,
    // แผนที่ & ภาพ
    MAP_W: 40, MAP_H: 40, CAIRO_A: 0.3, TILE_PX: 16, PIXEL_SCALE: 3, MIN_SCALE: 1, MAX_SCALE: 6,
    // เวลา: 1 วัน = DAY_MS มิลลิวินาที (ความเร็ว x1)
    DAY_MS: 250, DAYS_PER_MONTH: 30, MONTHS_PER_YEAR: 12,
    // เริ่มเกม
    START_RES: { gold: 300, food: 200, wood: 120, stone: 40 }, START_POP: 25, START_SOLDIERS: 4,
    // ที่ดิน & ก่อสร้าง
    BASE_TILE_COST: 50, TILE_COST_GROWTH: 1.05, UPGRADE_COST_MULT: 1.2, MAX_LEVEL: 3, BASE_BUILDERS: 2,
    // แรงงาน
    CONSTRUCTION_CREW: 4,          // คนงานต่อ 1 งานก่อสร้าง
    WORKER_TAX: 1.2, IDLE_TAX: 0.3, // ภาษีต่อเดือน: คนทำงาน / คนว่างงาน
    IDLE_UNHAPPY_RATIO: 0.3, IDLE_UNHAPPY: 20, // ว่างงานเกิน 30% → ความสุขลด
    DEFAULT_PRIORITY: { build: 1, farm: 2, windmill: 2 }, // 0=ต่ำ 1=ปกติ 2=สูง
    // ประชากร (ต่อเดือน)
    FOOD_PER_POP: 1.2, GROWTH_RATE: 0.012, GROWTH_MIN_HAPPINESS: 35,
    // ทหาร
    SOLDIER_COST: { gold: 20, food: 10 }, SOLDIER_UPKEEP: { gold: 2, food: 1.5 }, SOLDIER_POWER: 3,
    FIRST_RAID_DAY: 420, RAID_INTERVAL: [240, 420], RAID_WARNING_DAYS: 30, RAID_BASE: 10, RAID_GROWTH: 0.025,
    // การค้า & การทูต
    PRICES: { food: 2, wood: 3, stone: 4 }, MAX_TRADE_BONUS: 0.35, TRADE_LOT: 20,
    HOSTILE_RELATION: 25, TRADE_MIN_RELATION: 10, GIFT_GOLD: 80,
    // เหตุการณ์
    DISASTER_CHANCE: 0.004, GOOD_EVENT_CHANCE: 0.003, DISASTER_GRACE_DAYS: 200,
    // เมือง AI & การสำรวจ
    AI_CITY_COUNT: 5, AI_MIN_DIST: 9, PLAYER_MIN_DIST: 6, AI_MAX_TILES: 35, AI_EXPAND_DAYS: [25, 60],
    RUIN_COUNT: 10, REVEAL_TILE: 2, REVEAL_CASTLE: 4, SCOUT_COST: 30, SCOUT_RADIUS: 3, MAX_SCOUTS: 2,
    // ยุค
    ERA: { GOLDEN_ENTER: 80, GOLDEN_EXIT: 65, DARK_ENTER: 25, DARK_EXIT: 40 },
  };

  CG.PLAYER_COLOR = '#ffd34d';
  CG.MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  CG.PRIORITY_LABELS = ['ต่ำ', 'ปกติ', 'สูง'];

  CG.RESOURCES = {
    gold: { name: 'ทอง', icon: '💰' }, food: { name: 'อาหาร', icon: '🌾' },
    wood: { name: 'ไม้', icon: '🪵' }, stone: { name: 'หิน', icon: '🪨' },
  };
  CG.RES_ALL = { ...CG.RESOURCES, science: { name: 'วิทยาการ', icon: '📜' } };

  // h = ช่วงความสูงของพื้น (พิกเซล) สำหรับมุมมอง 2.5D
  CG.TERRAIN = {
    grass:    { name: 'ทุ่งหญ้า', icon: '🌿', color: '#5fae3a', side: '#3f6b2a', h: [2, 4], buildable: true },
    forest:   { name: 'ป่าไม้', icon: '🌲', color: '#3e8948', side: '#2a5c36', h: [2, 4], buildable: true },
    sand:     { name: 'ชายหาด', icon: '🏖️', color: '#e8c170', side: '#b8915a', h: [1, 1], buildable: true },
    hills:    { name: 'เนินเขา', icon: '⛰️', color: '#9c8a64', side: '#6b5a44', h: [6, 8], buildable: true },
    mountain: { name: 'ภูเขาสูง', icon: '🏔️', color: '#8b8d9a', side: '#5a5866', h: [11, 14], buildable: false },
    water:    { name: 'แหล่งน้ำ', icon: '🌊', color: '#3d8fd6', side: '#2a5f9e', h: [0, 0], buildable: false, water: true },
    deep:     { name: 'ทะเลลึก', icon: '🌊', color: '#2b6cb0', side: '#1e4b80', h: [0, 0], buildable: false, water: true },
  };

  // ฤดูกาลไทย — events: ตัวคูณโอกาสเกิดเหตุการณ์
  CG.SEASONS = [
    { id: 'cool',  name: 'ฤดูหนาว', icon: '❄️', months: [10, 11, 0, 1], tint: 'rgba(150,190,255,0.08)', mods: {}, events: { plague: 2 } },
    { id: 'hot',   name: 'ฤดูร้อน', icon: '☀️', months: [2, 3, 4], tint: 'rgba(255,170,60,0.08)', mods: { food: 0.9 }, events: { drought: 3, fire: 2 } },
    { id: 'rainy', name: 'ฤดูฝน', icon: '🌧️', months: [5, 6, 7, 8, 9], tint: 'rgba(40,90,120,0.10)', mods: { food: 1.15 }, events: { flood: 3 } },
  ];

  CG.ERAS = {
    normal: { name: 'ยุคปกติ', icon: '🏛️', desc: 'อาณาจักรดำเนินไปตามปกติ', enterMsg: 'อาณาจักรกลับสู่ยุคปกติ', mods: {} },
    golden: { name: 'ยุคทอง', icon: '🌟', desc: 'ผลผลิต +30% · ความสุข +10 · ภัยพิบัติลดครึ่ง', enterMsg: 'เข้าสู่ยุคทอง! อาณาจักรรุ่งเรืองถึงขีดสุด',
              mods: { gold: 1.3, food: 1.3, wood: 1.3, stone: 1.3, science: 1.3, happiness: 10, disaster: 0.5 } },
    dark:   { name: 'ยุคมืด', icon: '🌑', desc: 'ผลผลิต -30% · ความสุข -10 · ภัยพิบัติ x2', enterMsg: 'อาณาจักรตกสู่ยุคมืด... ต้องรีบฟื้นฟู!',
              mods: { gold: 0.7, food: 0.7, wood: 0.7, stone: 0.7, science: 0.7, happiness: -10, disaster: 2 } },
  };

  CG.CITY_TEMPLATES = [
    { name: 'นครสุวรรณ', color: '#e04b4b', specialty: 'food' },
    { name: 'เวียงพนาไพร', color: '#3fbf6a', specialty: 'wood' },
    { name: 'ศิลาปุระ', color: '#9b6bd6', specialty: 'stone' },
    { name: 'เมืองท่าวารี', color: '#3aa6d9', specialty: 'food' },
    { name: 'กาญจนบุรินทร์', color: '#e08a2e', specialty: 'stone' },
  ];
})(window.CG);