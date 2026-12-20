/**
 * GIANTESS ECOLOGY — Unified Persistent Core Loop, Colony Economy & Negotiation Model
 * Shared across Title Screen (GUI 1), Starport Command Hub (GUI 2), Interstellar Negotiation,
 * and 3D Extraction Sortie via localStorage key `giantess_ecology_save_v1`.
 */

export const SAVE_KEY = 'giantess_ecology_save_v1';

// Three-Sector Campaign Map Registry (with anatomical star-chart pin coordinates % on Alicia's body!)
export const SECTORS = [
  {
    id: 'sector_01',
    code: 'SECTOR 01',
    name: '荒蕪之谷',
    location: '',
    unlocked: true,
    statusLabel: '開放',
    pinX: 76.2,
    pinY: 77.5,
    pinLeft: false,
    pinTag: '01 荒蕪之谷',
    mapImage: 'assets/ui/map_toe_crevice.webp',
    mapAlt: 'SECTOR 01 荒蕪之谷',
    envDesc: '',
    threats: '腳汗腐蝕 · 外星艦隊',
    resources: '皮屑 · 金屬 · 腳汗 · 黑晶',
    opsTip: '',
    launchLabel: '確認出擊 · 荒蕪之谷',
    theme: 'valley',
    subzones: [
      { id: 'toe_plain_01', code: '01-A', name: '趾縫平原 01', nameEn: 'Toe-Crevice Plain 01', nameJa: '趾間平原 01', unlocked: true },
      { id: 'toe_deep_02',  code: '01-B', name: '未探明區域 02', nameEn: 'Uncharted Zone 02', nameJa: '未踏エリア 02', unlocked: false },
    ],
  },
  {
    id: 'sector_02',
    code: 'SECTOR 02',
    name: '黑暗森林',
    location: '',
    unlocked: true,
    statusLabel: '開放',
    pinX: 36.2,
    pinY: 71.0,
    pinLeft: false,
    pinTag: '02 黑暗森林',
    mapImage: 'assets/ui/map_dark_forest.webp',
    mapAlt: 'SECTOR 02 黑暗森林',
    envDesc: '',
    threats: '高濃費洛蒙 · 外星艦隊',
    resources: '油脂 · 金屬 · 凝液 · 費洛蒙',
    opsTip: '',
    launchLabel: '確認出擊 · 黑暗森林',
    theme: 'forest',
    subzones: [
      { id: 'forest_mid_01',  code: '02-A', name: '恥毛中段 01', nameEn: 'Mid-Canopy Strand 01', nameJa: '恥毛中段 01', unlocked: true },
      { id: 'forest_deep_02', code: '02-B', name: '未探明區域 02', nameEn: 'Uncharted Zone 02', nameJa: '未踏エリア 02', unlocked: false },
    ],
  },
  {
    id: 'sector_03',
    code: 'SECTOR 03',
    name: '終焉之所',
    location: '',
    unlocked: false,
    statusLabel: '未開放',
    pinX: 34.4,
    pinY: 31.2,
    pinLeft: false,
    pinTag: '03 終焉之所',
    mapImage: null,
    mapAlt: 'SECTOR 03 終焉之所',
    envDesc: '',
    threats: '----',
    resources: '----',
    lockNotice: '尚未開放',
    launchLabel: '尚未開放',
    theme: 'abyss',
    subzones: [],
  },
];

// T0 / T1 / T2 / T3 Layered Economy Registry (Official Verbatim Codex Profiles from giantess_ecology.txt)
export const RESOURCE_META = {
  credits: {
    id: 'credits',
    name: '信用點',
    short: '信用點',
    icon: '◇',
    image: 'assets/items/item_credits.webp',
    tier: 0,
    tierLabel: 'T0',
    color: '#eab354',
    value: 1,
    source: '出擊結算 / 安定區 / 市場',
    usage: '安定區星港通用結算代幣',
    bioFeature: '安定區星港通用的星際結算代幣。在天文級巨神龐大到令人窒息的身軀陰影下，這枚六角晶片維繫著整個巨表拓荒文明的運轉與出擊命脈。',
  },
  inhibitors: {
    id: 'inhibitors',
    name: '神經抑制劑',
    short: '抑制劑',
    icon: '⬡',
    image: 'assets/items/item_inhibitors.webp',
    tier: 0,
    tierLabel: '籌碼',
    color: '#5eead4',
    value: 65,
    source: '抑制劑合成 / 設施配給',
    usage: '出擊前押注延長清醒滯留視窗',
    bioFeature: '用以壓制巨神資訊素干擾的複合藥劑。出擊前裝載於艦內，能強行替組員多爭取數十秒的清醒視窗——唯有握緊它，方能在神明腳下多活片刻。',
  },
  keratin: {
    id: 'keratin',
    name: '表皮皮屑',
    short: '皮屑',
    icon: '▪',
    image: 'assets/items/item_keratin.webp',
    tier: 1,
    tierLabel: 'T1',
    color: '#d89b58',
    value: 12,
    source: 'SECTOR 01 荒蕪之谷',
    usage: '艦體修復 / 設施升級 / 模組重造',
    bioFeature: '自愛莉西亞荒蕪之谷採集到的基礎素材。雖僅是巨神自然脫落的微末角質，內部卻燒結著高能礦脈，是支撐艦體修復與模組重造的關鍵基石。',
  },
  sebum: {
    id: 'sebum',
    name: '毛上油脂',
    short: '油脂',
    icon: '◈',
    image: 'assets/items/item_sebum.webp',
    tier: 1,
    tierLabel: 'T1',
    color: '#ecc86a',
    value: 18,
    source: 'SECTOR 02 黑暗森林',
    usage: '設施升級 / 模組強化 / 戰略燃料',
    bioFeature: '自愛莉西亞黑暗森林採集到的基礎素材。屬於巨神體表分泌的濃稠代謝物，蘊含著驚人的燃燒效率與黏性，具有極高的燃料與戰略價值。',
  },
  scrap: {
    id: 'scrap',
    name: '星艦金屬',
    short: '金屬',
    icon: '▫',
    image: 'assets/items/item_scrap.webp',
    tier: 1,
    tierLabel: 'T1',
    color: '#cbd5e1',
    value: 16,
    source: '全空域外星掠奪艦隊與殘骸',
    usage: '回爐修復 / 建設 / 模組重造',
    bioFeature: '擊退外星掠奪艦隊後回收的高強度裝甲殘片。歷經星海輻射與高壓引力淬鍊的軍工合金，經星港回爐後，便能化作守護艦體的堅實盾牌。',
  },
  sweat: {
    id: 'sweat',
    name: '腳汗精粹',
    short: '腳汗',
    icon: '◦',
    image: 'assets/items/item_sweat.webp',
    tier: 2,
    tierLabel: 'T2',
    color: '#67d4c8',
    value: 32,
    source: 'SECTOR 01 荒蕪之谷潮汐帶',
    usage: '提煉神經抑制劑 / 高價化工外銷',
    bioFeature: '冒險深入荒蕪之谷潮汐帶擷取的高純度液體素材。散發著微弱熱度與強烈腐蝕性，是提煉神經抑制劑不可或缺的珍貴化工原料。',
  },
  condensate: {
    id: 'condensate',
    name: '暗能凝結液',
    short: '凝液',
    icon: '◉',
    image: 'assets/items/item_condensate.webp',
    tier: 2,
    tierLabel: 'T2',
    color: '#7dd3fc',
    value: 65,
    source: 'SECTOR 02 黑暗森林低溫濃霧',
    usage: '提煉神經抑制劑 / 高階研發與變現',
    bioFeature: '於黑暗森林低溫濃霧中凝結而成的詭異液球。據說源自宇宙中曾極為強大的存在——在遭愛莉西亞的重力捕獲後，於演化的盡頭最終坍縮凝固而成。如果沒有空間傳送的技術，我們是否也會落得這般下場？',
  },
  darkCore: {
    id: 'darkCore',
    name: '黑色結晶',
    short: '黑晶',
    icon: '◆',
    image: 'assets/items/item_darkCore.webp',
    tier: 3,
    tierLabel: 'T3',
    color: '#c084fc',
    value: 95,
    source: 'SECTOR 01 趾縫最深處',
    usage: '高階設施 / 高階藍圖研發',
    bioFeature: '嵌在愛莉西亞趾縫最深處的漆黑異質結晶。推測曾是某個高度發達文明的科技結晶，最終被愛莉西亞用腳趾輕易摧毀，並在長久浸泡於分泌物後轉化成形。無論多麼傲慢的文明，最終都只能化作這樣的存在嗎？',
  },
  pheromone: {
    id: 'pheromone',
    name: '高濃費洛蒙',
    short: '費洛蒙',
    icon: '✦',
    image: 'assets/items/item_pheromone.webp',
    tier: 3,
    tierLabel: 'T3',
    color: '#f472b6',
    value: 110,
    source: 'SECTOR 02 黑暗森林毛根深處',
    usage: '高階設施 / 通往巨神高階領域',
    bioFeature: '自黑暗森林毛根深處高壓封存的極稀少素材。對常人而言既是致命劇毒亦是無法抗拒的迷幻魅惑，唯有將其妥善駕馭者，方能叩開通往巨神高階領域的門扉。',
  },
};

// Rare Trophy & Special Codex Entries (Verbatim from giantess_ecology.txt)
export const CODEX_EXTRA_ITEMS = [
  {
    id: 'dualVectorFoil',
    name: '二相箔',
    short: '二相箔',
    image: 'assets/items/item_dualVectorFoil.webp',
    tier: 4,
    tierLabel: '稀有戰利品',
    color: '#e0f2fe',
    source: '擊敗降維殘存的二維生物（極低機率）',
    usage: '磁場支架封存 / 禁忌維度研究',
    bioFeature: '擊敗降維殘存的二維生物時，極低機率掉落的禁忌薄片。看似薄如蟬翼卻鎖著令人戰慄的維度餘韻，連最頂尖的學者也無從解析，僅能以磁場支架妥善封存。',
  },
];

export const CODEX_ALICIA_DOSSIER = {
  code: '生態檔案 001',
  name: '愛莉西亞',
  englishName: 'ENTITY // ALICIA-00',
  portrait: 'assets/characters/codex_alicia.webp',
  meta: [
    { label: '分類／種族', value: '未知（非碳基人類，屬宇宙級獨立生命體）' },
    { label: '觀測尺寸', value: '無法精確測量（現有星際測距儀器難以界定其完整尺度，但不少科學家估算約為 1 天文單位左右／約 1.5 億公里）' },
    { label: '當前人類棲地', value: '愛莉西亞胸部安定區（前人歷經多次交涉後獲准遷入）' },
  ],
  sections: [
    {
      title: '形態與生物學特徵',
      body: '世人常形容巨大娘宛如放大無數倍的人類女性，但從宇宙生物學來看，她更接近一片「活著的星域」——與人類相似的外貌純粹是趨同演化的結果。目前觀測範圍內，此類存在沒有任何已知天敵；她龐大的身軀既是宇宙中最富饒的資源庫與居所，也是最致命的禁區。',
    },
    {
      title: '能源與進食習性',
      body: '星雲與星系皆在她的食譜之中，但根據長期觀測，吞食天體似乎僅是為了滿足嘴饞。真正驅動這具龐大身軀的能量來源至今成謎，綜合數次交流報告推測，她汲取的極可能是「其他已死亡宇宙」的殘餘能量。此外，人類賴以維生的空間傳送技術，亦是從她體內的分泌物研究中逆向解析而來。',
    },
    {
      title: '交流、記憶與共存代價',
      body: '「愛莉西亞」僅是她與人類對話時所使用的稱謂，我們無從得知她在面對其他宇宙文明時是否沿用此名。人類之所以獲准在她的胸部建立安定區，代價是必須頻繁與她保持對話——她似乎頗為享受交流，哪怕再渺小脆弱的文明，只要善於言辭，在她眼中便具備打發時間的價值。\n\n她深知單一人類短命易逝，卻毫不在意管理官的世代更替；在她看來，只要對話紀錄、喜好與禁忌能被人類文明一代代繼承下去，整個人類文明本身便是同一個持續活著的個體。',
    },
  ],
};

export const CODEX_ROCHE_DOSSIER = {
  code: '生態檔案 002',
  name: '洛希（Roche）',
  englishName: 'ENTITY // ROCHE-02 · NOCTUMBRA',
  portrait: 'assets/characters/codex_roche.webp',
  meta: [
    { label: '分類／種族', value: '夜魘（Noctumbra）' },
    { label: '觀測體型', value: '1.8米至1000公里 不固定' },
    { label: '當前關係', value: '契約結盟／基建協助者（高度潛在掠食威脅）' },
  ],
  sections: [
    {
      title: '本質與形態特徵',
      body: '洛希並非人類，亦非與愛莉西亞同源的宇宙母神，而是一種本質為「黑暗」的宇宙群體掠食生物——夜魘（Noctumbra）主動凝聚而成的巨型個體。其身軀周圍始終纏繞著睜有多色異瞳的活體暗影霧氣；據極少數事故紀錄指出，即便她偶爾套上人類制式防護服作為溝通外殼，切開外層後內部也僅是一片翻湧的漆黑，不存在任何碳基血肉。',
    },
    {
      title: '生態擬態動機',
      body: '洛希選擇維持類人外貌並採用人類的思考方式，並非出於對人類的喜愛或認同，純粹是冷酷務實的「生態擬態」。她敏銳地察覺到愛莉西亞偏愛對話、且認為人類這個物種頗具趣味，為了長久棲息在愛莉西亞體表這片宇宙最富饒的資源寶地，遂主動模仿愛莉西亞的輪廓與人類的思維邏輯，將自己偽裝成能與各方交談的個體。',
    },
    {
      title: '居留契約與前線警語',
      body: '洛希從不掩飾自己將人類視為食物的掠食本能，但在愛莉西亞的默許與居留條款下，她必須遵守「不傷害人類」的前提，因此目前與星港處於微妙的結盟狀態，甚至會帶著貓科動物般的慵懶興致，協助管理官規劃安定區基建。\n\n前線人員須牢記：她的友善僅建立於契約之上。若在基建作業期間察覺異樣、遠方冷霧山脊後浮現隱沒於黑暗中的赤瞳與蔓生黑霧，請務必維持核心力場照明。',
    },
  ],
};

export const CODEX_FORBIDDEN_ZONES = [
  {
    code: '禁區檔案 002',
    name: '死區「艾斯霍莉亞（As holia）」',
    dangerLevel: '絕密／完全禁止進入',
    image: 'assets/ui/deathzone.webp',
    paragraphs: [
      '據傳愛莉西亞體表深處存在著一處名為「艾斯霍莉亞（As holia）」的神秘死區。該區域蘊含著令人難以抗拒的龐大高能物質，同時也是極度致命的環境禁區。',
      '昔日曾有一個極為強大且自負的星際文明，認定憑藉自身科技足以在愛莉西亞身上任何角落立足，遂主動請求遷入該處建城。愛莉西亞並未多加理會，只是隨意地答應了他們的要求。然而那個文明剛完成遷徙不久，便在毫無徵兆的情況下徹底覆滅——據說愛莉西亞甚至沒有做出任何明確的攻擊動作，僅僅是她自身日常的生理活動與分泌物，便將那整個傲慢的文明從宇宙中徹底抹除。',
    ],
  },
];

export const CREW_OFFICERS = {
  commander: {
    id: 'commander',
    name: '指揮官',
    role: '星港中樞',
    portrait: 'assets/characters/npc_commander.webp',
  },
  scientist: {
    id: 'scientist',
    name: '技術官',
    role: '戰艦整備',
    portrait: 'assets/characters/npc_scientist.webp',
  },
  diplomat: {
    id: 'diplomat',
    name: '通訊官',
    role: '星際通訊',
    portrait: 'assets/characters/npc_diplomat.webp',
  },
};

export const SHIP_UPGRADES = {
  hull: {
    id: 'hull',
    name: '船體裝甲',
    icon: '01',
    desc: '',
    maxLevel: 5,
    values: [100, 145, 200, 265, 340],
    unit: 'HP',
    costs: [
      null,
      { credits: 65, keratin: 8, scrap: 4 },
      { credits: 140, keratin: 16, scrap: 10 },
      { credits: 260, sebum: 12, scrap: 18, sweat: 6 },
      { credits: 440, scrap: 28, darkCore: 4, condensate: 6 },
    ],
  },
  shield: {
    id: 'shield',
    name: '能量護盾',
    icon: '02',
    desc: '',
    maxLevel: 5,
    values: [45, 80, 120, 170, 230],
    unit: 'SHD',
    costs: [
      null,
      { credits: 60, keratin: 6, scrap: 5 },
      { credits: 135, keratin: 12, scrap: 10, sweat: 4 },
      { credits: 250, sebum: 10, scrap: 18, sweat: 10 },
      { credits: 420, scrap: 26, darkCore: 5, pheromone: 3 },
    ],
  },
  cargo: {
    id: 'cargo',
    name: '壓縮貨艙',
    icon: '03',
    desc: '',
    maxLevel: 5,
    values: [14, 22, 32, 44, 58],
    safeBoxValues: [2, 3, 4, 5, 6],
    unit: '格',
    costs: [
      null,
      { credits: 60, keratin: 10, scrap: 4 },
      { credits: 135, keratin: 18, scrap: 10 },
      { credits: 245, sebum: 12, scrap: 16, sweat: 8 },
      { credits: 410, scrap: 24, darkCore: 4, condensate: 6 },
    ],
  },
  weapon: {
    id: 'weapon',
    name: '主砲與採礦雷射',
    icon: '04',
    desc: '',
    maxLevel: 5,
    values: [18, 28, 42, 60, 82],
    miningMult: [1.0, 1.28, 1.60, 2.0, 2.5],
    unit: 'DPS',
    costs: [
      null,
      { credits: 70, keratin: 6, scrap: 8 },
      { credits: 155, keratin: 14, scrap: 14 },
      { credits: 275, sebum: 12, scrap: 22, sweat: 8 },
      { credits: 460, scrap: 32, darkCore: 5, condensate: 8 },
    ],
  },
};

// Permanent Body-Ecology Blueprints (NEVER lost on sortie failure!)
export const ECOLOGY_TECHS = {
  sweatShield: {
    id: 'sweatShield',
    name: '抗腳汗腐蝕護盾',
    icon: 'E1',
    maxLevel: 2,
    tierLabels: [
      'Lv.0 未安裝（腳汗池強酸 -14 HP/秒，無法採集 T2 腳汗）',
      'Lv.1 抗酸塗層（降為 -3 HP/秒，解鎖 T2 腳汗採集）',
      'Lv.2 完全免疫（0 腐蝕傷害，腳汗採集速度 +50%）',
    ],
    costs: [
      null,
      { credits: 75, keratin: 12, scrap: 6 },
      { credits: 210, sweat: 12, scrap: 16 },
    ],
  },
  darkBreaker: {
    id: 'darkBreaker',
    name: '黑色形體裂解光束',
    icon: 'E2',
    maxLevel: 2,
    tierLabels: [
      'Lv.0 未安裝（無法破拆趾間裂谷中的 T3 黑色結晶）',
      'Lv.1 高能切裂（解鎖破拆黑色形體，取得 T3 黑色結晶）',
      'Lv.2 量子崩解（極速破拆，產量 +1 黑色結晶）',
    ],
    costs: [
      null,
      { credits: 150, sweat: 10, scrap: 14 },
      { credits: 330, darkCore: 5, scrap: 24 },
    ],
  },
  pheromoneFilter: {
    id: 'pheromoneFilter',
    name: '費洛蒙中和濾網',
    icon: 'E3',
    maxLevel: 2,
    tierLabels: [
      'Lv.0 未安裝（黑暗森林降速 -15%，費洛蒙隨時間降防最高 38%）',
      'Lv.1 分子吸附（降速減為 -6%，降防上限降至 16%，可回收微量費洛蒙）',
      'Lv.2 完全淨化（免疫高濕降速與費洛蒙腐蝕，護盾充能 +25%）',
    ],
    costs: [
      null,
      { credits: 140, sebum: 10, scrap: 10 },
      { credits: 310, sebum: 18, condensate: 4, scrap: 20 },
    ],
  },
  condensateExtractor: {
    id: 'condensateExtractor',
    name: '暗能凝結抽取器',
    icon: 'E4',
    maxLevel: 2,
    tierLabels: [
      'Lv.0 未安裝（無法抽取巨毛鱗片上的 T2 暗能凝結液）',
      'Lv.1 相位虹吸（解鎖抽取凝液，並伴隨產出 T3 高濃費洛蒙）',
      'Lv.2 量子凝萃（極速抽取，每次額外產量 +1 凝液）',
    ],
    costs: [
      null,
      { credits: 175, sebum: 12, scrap: 14 },
      { credits: 360, condensate: 6, pheromone: 3, scrap: 24 },
    ],
  },
};

export const SHIP_MODULES = {
  salvo: {
    id: 'salvo',
    code: 'M1',
    name: '全彈齊射電容',
    nameEn: 'Salvo Capacitor',
    nameJa: '全弾斉射キャパシタ',
    desc: '提升導彈齊射火力並縮短冷卻時間',
    descEn: 'Boosts homing salvo damage & cuts cooldown',
    descJa: 'ミサイル斉射の火力を高めクールダウンを短縮',
    maxLevel: 3,
    dpsValues: [18, 30, 48, 72],
    cdValues: [2.5, 2.2, 1.9, 1.6],
    tierSummary: ['基礎 18 DPS · 2.5s', '30 DPS · 2.2s CD', '48 DPS · 1.9s CD', '72 DPS · 1.6s CD'],
    tierSummaryEn: ['Base 18 DPS · 2.5s', '30 DPS · 2.2s CD', '48 DPS · 1.9s CD', '72 DPS · 1.6s CD'],
    tierSummaryJa: ['基本 18 DPS · 2.5s', '30 DPS · 2.2s CD', '48 DPS · 1.9s CD', '72 DPS · 1.6s CD'],
    costs: [
      null,
      { credits: 55, keratin: 6, scrap: 6 },
      { credits: 130, sebum: 8, scrap: 12, sweat: 2 },
      { credits: 250, scrap: 20, darkCore: 2, condensate: 2 },
    ],
  },
  armor: {
    id: 'armor',
    code: 'M2',
    name: '複合裝甲與偏導護盾',
    nameEn: 'Composite Armor & Shield',
    nameJa: '複合装甲＆偏向シールド',
    desc: '強化艦體耐久與能量護盾上限',
    descEn: 'Increases hull integrity & deflector shields',
    descJa: '艦体耐久力とエネルギーシールド上限を強化',
    maxLevel: 3,
    hullValues: [100, 155, 225, 320],
    shieldValues: [45, 85, 135, 205],
    tierSummary: ['基礎 100 HP / 45 SHD', '155 HP / 85 SHD', '225 HP / 135 SHD', '320 HP / 205 SHD'],
    tierSummaryEn: ['Base 100 HP / 45 SHD', '155 HP / 85 SHD', '225 HP / 135 SHD', '320 HP / 205 SHD'],
    tierSummaryJa: ['基本 100 HP / 45 SHD', '155 HP / 85 SHD', '225 HP / 135 SHD', '320 HP / 205 SHD'],
    costs: [
      null,
      { credits: 50, keratin: 8, scrap: 5 },
      { credits: 125, keratin: 14, scrap: 12, sweat: 2 },
      { credits: 240, sebum: 12, scrap: 18, darkCore: 2 },
    ],
  },
  mining: {
    id: 'mining',
    code: 'M3',
    name: '高壓採礦聚焦陣列',
    nameEn: 'Mining Focus Array',
    nameJa: '高圧採掘収束アレイ',
    desc: '提升採礦速度，解鎖暗晶破甲與凝液抽取',
    descEn: 'Faster mining, Dark Crystal & Condensate extraction',
    descJa: '採掘速度を向上し、暗質破砕と凝縮液抽出を開放',
    maxLevel: 3,
    multValues: [1.0, 1.35, 1.75, 2.25],
    tierSummary: ['基礎 1.0x', '1.35x · 破甲/凝萃 Lv.1', '1.75x · 破甲/凝萃 Lv.2', '2.25x · 滿階破甲/凝萃'],
    tierSummaryEn: ['Base 1.0x', '1.35x · Breaker/Siphon Lv.1', '1.75x · Breaker/Siphon Lv.2', '2.25x · Max Breaker/Siphon'],
    tierSummaryJa: ['基本 1.0x', '1.35x · 破砕/抽出 Lv.1', '1.75x · 破砕/抽出 Lv.2', '2.25x · 最大破砕/抽出'],
    costs: [
      null,
      { credits: 55, keratin: 6, scrap: 6 },
      { credits: 135, sebum: 6, scrap: 12, sweat: 3 },
      { credits: 255, scrap: 18, condensate: 3, darkCore: 2 },
    ],
  },
  dash: {
    id: 'dash',
    code: 'M4',
    name: '脈衝閃避推進核心',
    nameEn: 'Micro-Dash Thruster Core',
    nameJa: '微視回避推進コア',
    desc: '強化閃避冷卻與巡航推進速度',
    descEn: 'Shorter Dash CD & higher cruise speed',
    descJa: '回避クールダウン短縮と巡航速度の向上',
    maxLevel: 3,
    cdValues: [3.2, 2.6, 2.0, 1.5],
    speedValues: [1.0, 1.10, 1.22, 1.35],
    tierSummary: ['基礎 3.2s CD · 1.0x', '2.6s CD · +10% 航速', '2.0s CD · +22% 航速', '1.5s CD · +35% 航速'],
    tierSummaryEn: ['Base 3.2s CD · 1.0x', '2.6s CD · +10% Speed', '2.0s CD · +22% Speed', '1.5s CD · +35% Speed'],
    tierSummaryJa: ['基本 3.2s CD · 1.0x', '2.6s CD · 航速 +10%', '2.0s CD · 航速 +22%', '1.5s CD · 航速 +35%'],
    costs: [
      null,
      { credits: 50, keratin: 5, scrap: 6 },
      { credits: 120, sebum: 8, scrap: 11, sweat: 2 },
      { credits: 230, scrap: 18, condensate: 2, pheromone: 2 },
    ],
  },
  inhibitor: {
    id: 'inhibitor',
    code: 'M5',
    name: '神經抑制劑穩定艙',
    nameEn: 'Inhibitor Stabilizer Pod',
    nameJa: '神経抑制剤安定ポッド',
    desc: '延長單支抑制劑時效，抗酸蝕並濾除費洛蒙',
    descEn: 'Extends inhibitor duration, acid & pheromone resist',
    descJa: '抑制剤の効果時間を延長し、耐酸とフェロモン濾過を付与',
    maxLevel: 3,
    multValues: [1.0, 1.25, 1.50, 1.80],
    tierSummary: ['基礎 1.0x 時效', '+25% 時效 · 抗蝕/濾網 Lv.1', '+50% 時效 · 抗蝕/濾網 Lv.2', '+80% 時效 · 滿階抗蝕'],
    tierSummaryEn: ['Base 1.0x Dur', '+25% Dur · Resist Lv.1', '+50% Dur · Resist Lv.2', '+80% Dur · Max Resist'],
    tierSummaryJa: ['基本 1.0x 持続', '持続 +25% · 耐性 Lv.1', '持続 +50% · 耐性 Lv.2', '持続 +80% · 最大耐性'],
    costs: [
      null,
      { credits: 55, keratin: 6, scrap: 5 },
      { credits: 130, sweat: 4, scrap: 10, sebum: 6 },
      { credits: 245, condensate: 3, pheromone: 2, scrap: 16 },
    ],
  },
  cargo: {
    id: 'cargo',
    code: 'M6',
    name: '倉儲擴建模組',
    nameEn: 'Cargo Expansion Pod',
    nameJa: '貨物拡張モジュール',
    desc: '擴張貨艙容量與量子保險箱格數',
    descEn: 'Expands cargo hold & quantum safebox slots',
    descJa: '貨物倉容量と量子安全金庫のスロット数を拡張',
    maxLevel: 3,
    cargoValues: [14, 24, 38, 56],
    safeBoxValues: [2, 3, 5, 7],
    tierSummary: ['基礎 14 格 / 保險 2', '24 格 / 保險 3', '38 格 / 保險 5', '56 格 / 保險 7'],
    tierSummaryEn: ['Base 14 Cargo / 2 Safe', '24 Cargo / 3 Safe', '38 Cargo / 5 Safe', '56 Cargo / 7 Safe'],
    tierSummaryJa: ['基本 14 枠 / 金庫 2', '24 枠 / 金庫 3', '38 枠 / 金庫 5', '56 枠 / 金庫 7'],
    costs: [
      null,
      { credits: 45, keratin: 8, scrap: 4 },
      { credits: 115, keratin: 14, sebum: 6, scrap: 10 },
      { credits: 225, sebum: 14, scrap: 18, darkCore: 1 },
    ],
  },
};

export const SHIP_MODULE_ORDER = ['salvo', 'armor', 'mining', 'dash', 'inhibitor', 'cargo'];

export const COLONY_FACILITIES = {
  refinery: {
    id: 'refinery',
    code: 'FAC-01',
    name: '基礎精煉產線',
    tag: '保底產出',
    desc: '',
    maxLevel: 4,
    devPerLv: 18,
    tierLabels: [
      '停機',
      '每回合 +45◇ · +4皮屑 · +3金屬',
      '每回合 +80◇ · +7皮屑 · +5金屬',
      '每回合 +125◇ · +11皮屑 · +8金屬',
      '每回合 +180◇ · +15皮屑 · +12金屬',
    ],
    costs: [
      null,
      null,
      { credits: 110, keratin: 14, scrap: 8 },
      { credits: 230, keratin: 22, sebum: 10, scrap: 16 },
      { credits: 390, sebum: 18, scrap: 24, darkCore: 3 },
    ],
  },
  insurance: {
    id: 'insurance',
    code: 'FAC-02',
    name: '模組打撈保險',
    tag: '戰損保險',
    desc: '',
    maxLevel: 3,
    devPerLv: 24,
    tierLabels: [
      '無防禦：失敗隨機損毀 0–2 模組 / 扣 30◇',
      '失敗 50% 保護 (至多損 1) / 扣 15◇',
      '失敗 75% 保護 (至多損 1) / 扣 10◇',
      '真正 0 模組損毀 · 免救援費 · 保險箱 +2 格',
    ],
    costs: [
      null,
      { credits: 120, keratin: 12, scrap: 12 },
      { credits: 260, scrap: 20, darkCore: 3 },
      { credits: 440, scrap: 30, darkCore: 5, pheromone: 3 },
    ],
  },
  extractorTower: {
    id: 'extractorTower',
    code: 'FAC-03',
    name: '切離加速塔',
    tag: '撤離與抗震',
    desc: '',
    maxLevel: 3,
    devPerLv: 22,
    tierLabels: [
      '撤離 5.6s · 震盪傷害 100%',
      '撤離 4.4s · 震盪傷害 -35%',
      '撤離 3.2s · 震盪傷害 -65%',
      '撤離 2.2s · 震盪傷害 -85%',
    ],
    costs: [
      null,
      { credits: 105, keratin: 10, scrap: 10 },
      { credits: 240, sweat: 8, scrap: 18, darkCore: 2 },
      { credits: 410, condensate: 6, darkCore: 4, pheromone: 3 },
    ],
  },
  inhibitorLab: {
    id: 'inhibitorLab',
    code: 'FAC-04',
    name: '抑制劑合成廠',
    tag: '抑制劑增效',
    desc: '',
    maxLevel: 3,
    devPerLv: 25,
    tierLabels: [
      '+25s / 支',
      '+32s / 支 · 合成費 -25%',
      '+40s / 支 · 每 2 場配給 +1',
      '+48s / 支 · 每場配給 +1',
    ],
    costs: [
      null,
      { credits: 130, sweat: 6, scrap: 10 },
      { credits: 270, sweat: 10, condensate: 4, pheromone: 2 },
      { credits: 450, condensate: 8, darkCore: 4, pheromone: 5 },
    ],
  },
  diplomacyArchive: {
    id: 'diplomacyArchive',
    code: 'FAC-05',
    name: '通訊支援中心',
    tag: '談判支援',
    desc: '',
    maxLevel: 3,
    devPerLv: 38,
    tierLabels: [
      '信任上限 80',
      '信任上限 100 · 卡牌槽位 +1',
      '信任上限 125 · 卡牌槽位 +2',
      '信任上限 155 · 減傷 +5',
    ],
    costs: [
      null,
      { credits: 120, keratin: 12, scrap: 8 },
      { credits: 260, sebum: 12, darkCore: 3 },
      { credits: 440, darkCore: 5, pheromone: 4 },
    ],
  },
};

export const SECTOR_ANOMALIES = {
  hostile_surge: {
    id: 'hostile_surge',
    tone: 'bad',
    name: '敵艦增援潮',
    nameEn: 'Hostile Surge',
    nameJa: '敵艦増援波',
    desc: '敵艦數量 +35%，擊毀信用獎勵 +25%',
    descEn: 'Hostiles +35%, Kill Credits +25%',
    descJa: '敵艦数 +35%、撃破報酬 +25%',
    excludes: ['deep_slumber'],
    enemyMult: 1.35,
    creditMult: 1.25,
  },
  resource_scarcity: {
    id: 'resource_scarcity',
    tone: 'bad',
    name: '資源貧瘠期',
    nameEn: 'Resource Scarcity',
    nameJa: '資源枯渇期',
    desc: '採礦速度 ×0.75',
    descEn: 'Mining Speed ×0.75',
    descJa: '採掘速度 ×0.75',
    excludes: ['rich_vein'],
    miningMult: 0.75,
  },
  rich_vein: {
    id: 'rich_vein',
    tone: 'good',
    name: '豐饒脈動期',
    nameEn: 'Rich Vein Surge',
    nameJa: '豊穣鉱脈期',
    desc: '採礦速度 +35%，額外產量機率提升',
    descEn: 'Mining Speed +35%, Bonus Yield Chance',
    descJa: '採掘速度 +35%、追加採掘確率上昇',
    excludes: ['resource_scarcity'],
    miningMult: 1.35,
    bonusLootChance: 0.35,
  },
  tremor_surge: {
    id: 'tremor_surge',
    tone: 'bad',
    name: '震盪頻發',
    nameEn: 'Frequent Tremors',
    nameJa: '頻発振動',
    desc: '環境不穩定度累積 +40%，震盪觸發率 ×1.6',
    descEn: 'Instability Gain +40%, Quake Rate ×1.6',
    descJa: '環境不安定度蓄積 +40%、振動発生率 ×1.6',
    excludes: ['deep_slumber'],
    instabilityMult: 1.40,
    quakeRateMult: 1.60,
  },
  deep_slumber: {
    id: 'deep_slumber',
    tone: 'good',
    name: '深沉熟睡期',
    nameEn: 'Deep Slumber',
    nameJa: '深層熟睡期',
    desc: '環境不穩定度累積 -35%，震盪觸發率 ×0.45',
    descEn: 'Instability Gain -35%, Quake Rate ×0.45',
    descJa: '環境不安定度蓄積 -35%、振動発生率 ×0.45',
    excludes: ['tremor_surge', 'hostile_surge'],
    instabilityMult: 0.65,
    quakeRateMult: 0.45,
  },
  pheromone_fog: {
    id: 'pheromone_fog',
    tone: 'bad',
    name: '高濃費洛蒙霧',
    nameEn: 'Dense Pheromone Fog',
    nameJa: '高濃度フェロモン霧',
    desc: '護盾回復 -40% · 航速 -10% · 信用結算 +15%',
    descEn: 'Shield Regen -40% · Speed -10% · Credits +15%',
    descJa: 'シールド回復 -40% · 航速 -10% · 報酬 +15%',
    excludes: ['low_g_updraft'],
    shieldRegenMult: 0.60,
    speedMult: 0.90,
    creditMult: 1.15,
  },
  low_g_updraft: {
    id: 'low_g_updraft',
    tone: 'good',
    name: '低重力氣流',
    nameEn: 'Low-G Updraft',
    nameJa: '低重力上昇気流',
    desc: '巡航航速 +15%，推進消耗 -25%',
    descEn: 'Cruise Speed +15%, Boost Drain -25%',
    descJa: '巡航速度 +15%、ブースト消費 -25%',
    excludes: ['pheromone_fog'],
    speedMult: 1.15,
    boostDrainMult: 0.75,
  },
  static_interference: {
    id: 'static_interference',
    tone: 'mixed',
    name: '靜電干擾帶',
    nameEn: 'Static Interference',
    nameJa: '静電干渉帯',
    desc: '掃描冷卻 +35%，主砲齊射冷卻 -15%',
    descEn: 'Scan CD +35%, Salvo CD -15%',
    descJa: '索敵 CD +35%、主砲斉射 CD -15%',
    excludes: [],
    scanCdMult: 1.35,
    salvoCdMult: 0.85,
  },
};

export const SECTOR_ANOMALY_IDS = Object.keys(SECTOR_ANOMALIES);

export function rollSectorAnomalies(excludePrev = []) {
  const count = Math.random() < 0.42 ? 2 : 1;
  const pool = [...SECTOR_ANOMALY_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = [];
  for (const id of pool) {
    if (picked.length === 0 && excludePrev.includes(id) && pool.length > 2) continue;
    const def = SECTOR_ANOMALIES[id];
    const conflict = picked.some((p) => {
      const pDef = SECTOR_ANOMALIES[p];
      return def.excludes?.includes(p) || pDef?.excludes?.includes(id);
    });
    if (conflict) continue;
    picked.push(id);
    if (picked.length >= count) break;
  }
  if (picked.length === 0) picked.push(pool[0]);
  return picked;
}

export function getSectorAnomalyStats(state, sectorId = 'sector_01') {
  const ids = Array.isArray(state?.sectorAnomalies?.[sectorId])
    ? state.sectorAnomalies[sectorId].filter((id) => Boolean(SECTOR_ANOMALIES[id])).slice(0, 2)
    : [];
  const res = {
    ids,
    items: ids.map((id) => SECTOR_ANOMALIES[id]),
    enemyMult: 1.0,
    miningMult: 1.0,
    bonusLootChance: 0.0,
    instabilityMult: 1.0,
    quakeRateMult: 1.0,
    shieldRegenMult: 1.0,
    speedMult: 1.0,
    boostDrainMult: 1.0,
    scanCdMult: 1.0,
    salvoCdMult: 1.0,
    creditMult: 1.0,
  };
  for (const item of res.items) {
    if (item.enemyMult) res.enemyMult *= item.enemyMult;
    if (item.miningMult) res.miningMult *= item.miningMult;
    if (item.bonusLootChance) res.bonusLootChance += item.bonusLootChance;
    if (item.instabilityMult) res.instabilityMult *= item.instabilityMult;
    if (item.quakeRateMult) res.quakeRateMult *= item.quakeRateMult;
    if (item.shieldRegenMult) res.shieldRegenMult *= item.shieldRegenMult;
    if (item.speedMult) res.speedMult *= item.speedMult;
    if (item.boostDrainMult) res.boostDrainMult *= item.boostDrainMult;
    if (item.scanCdMult) res.scanCdMult *= item.scanCdMult;
    if (item.salvoCdMult) res.salvoCdMult *= item.salvoCdMult;
    if (item.creditMult) res.creditMult *= item.creditMult;
  }
  return res;
}

// Placeholder Negotiation Skeleton (Ready for future script & card content!)
export const REVIEW_DEMANDS = [
  {
    id: 'placeholder_review',
    title: '待設定',
    desc: '',
    doubtHp: 100,
    aliciaAtk: 15,
  },
];

export const NEGOTIATION_CARDS = [
  {
    id: 'slot_01',
    name: '卡牌槽位 01',
    kind: 'basic',
    tag: '基礎卡',
    doubtDmg: 25,
    trustHeal: 5,
    desc: '（功能測試佔位）',
  },
  {
    id: 'slot_02',
    name: '卡牌槽位 02',
    kind: 'basic',
    tag: '防禦卡',
    doubtDmg: 10,
    trustHeal: 20,
    desc: '（功能測試佔位）',
  },
  {
    id: 'slot_03',
    name: '王牌槽位 03',
    kind: 'trump',
    cost: { darkCore: 1 },
    tag: 'T3 王牌',
    doubtDmg: 55,
    trustHeal: 15,
    desc: '（消耗 T3 測試佔位）',
  },
];

export function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch (_) {
    return false;
  }
}

export function createDefaultState() {
  return {
    version: 4,
    sector: 'sector_01',
    wagerInhibitors: 1,
    resources: {
      credits: 180,
      inhibitors: 3,
      keratin: 12,
      sebum: 0,
      scrap: 10,
      sweat: 0,
      condensate: 0,
      darkCore: 0,
      pheromone: 0,
    },
    // Consumable crafted ship modules inventory: [unused_0, lv1_stock, lv2_stock, lv3_stock]
    // Manufactured strictly via Colony Heavy Armory (星艦軍工) and synced into moduleInventory[modId][tier]
    moduleInventory: {
      salvo:     [0, 0, 0, 0],
      armor:     [0, 0, 0, 0],
      mining:    [0, 0, 0, 0],
      dash:      [0, 0, 0, 0],
      inhibitor: [0, 0, 0, 0],
      cargo:     [0, 0, 0, 0],
    },
    // Currently equipped tier (0 = none, 1..3 = Lv.1..Lv.3) for the upcoming sortie
    equippedModules: {
      salvo: 0,
      armor: 0,
      mining: 0,
      dash: 0,
      inhibitor: 0,
      cargo: 0,
    },
    shipUpgrades: {
      hull: 1,
      shield: 1,
      cargo: 1,
      weapon: 1,
    },
    moduleDamaged: {
      hull: false,
      shield: false,
      cargo: false,
      weapon: false,
    },
    techs: {
      sweatShield: 0,
      darkBreaker: 0,
      pheromoneFilter: 0,
      condensateExtractor: 0,
    },
    facilities: {
      refinery: 1,
      insurance: 0,
      extractorTower: 0,
      inhibitorLab: 0,
      diplomacyArchive: 0,
    },
    negotiation: {
      reviewCountdown: 3,
      reviewInterval: 3,
      roundIndex: 0,
      wins: 0,
    },
    alicia: {
      affection: 0,
      level: 1,
    },
    settings: {
      lang: 'zh-Hant',
      bgmVolume: 0.34,
      sfxVolume: 1.0,
      muted: false,
      aliciaSkin: 'live2d_default',
    },
    sectorAnomalies: {
      sector_01: rollSectorAnomalies(),
      sector_02: rollSectorAnomalies(),
    },
    tutorial: {
      hubSeen: false,
      flightSeen: false,
    },
    stats: {
      sortiesCompleted: 0,
      sortiesFailed: 0,
      enemiesDestroyed: 0,
      monolithsBroken: 0,
      totalSorties: 0,
    },
  };
}

let _diskSaveSupported = null;
let _lastSavedJson = '';

function mergeSaveWithDefaults(parsed) {
  const def = createDefaultState();
  const inv = {};
  const eq = {};
  const hasNewInv = Boolean(parsed.moduleInventory && typeof parsed.moduleInventory === 'object');

  for (const id of SHIP_MODULE_ORDER) {
    const rawArr = parsed.moduleInventory?.[id];
    if (Array.isArray(rawArr)) {
      inv[id] = [
        0,
        Math.max(0, rawArr[1] | 0),
        Math.max(0, rawArr[2] | 0),
        Math.max(0, rawArr[3] | 0),
      ];
    } else {
      inv[id] = [...def.moduleInventory[id]];
    }
    const rawEq = parsed.equippedModules?.[id] ?? def.equippedModules[id];
    const clampedEq = Math.max(0, Math.min(3, rawEq | 0));
    eq[id] = clampedEq > 0 && inv[id][clampedEq] > 0 ? clampedEq : 0;
  }

  // Smooth one-time migration from legacy v3 saves that had upgraded blueprints
  if (!hasNewInv && parsed.shipUpgrades) {
    const mapLegacy = [
      ['salvo', parsed.shipUpgrades.weapon || 1],
      ['armor', Math.max(parsed.shipUpgrades.hull || 1, parsed.shipUpgrades.shield || 1)],
      ['cargo', parsed.shipUpgrades.cargo || 1],
    ];
    for (const [modId, oldLv] of mapLegacy) {
      const migratedTier = Math.min(3, Math.max(0, oldLv - 1));
      if (migratedTier >= 1) {
        inv[modId][migratedTier] = Math.max(inv[modId][migratedTier], 1);
      }
    }
  }

  const merged = {
    ...def,
    ...parsed,
    version: 4,
    resources: { ...def.resources, ...(parsed.resources || {}) },
    moduleInventory: inv,
    equippedModules: eq,
    shipUpgrades: {
      hull: parsed.shipUpgrades?.hull || 1,
      shield: parsed.shipUpgrades?.shield || 1,
      cargo: parsed.shipUpgrades?.cargo || 1,
      weapon: parsed.shipUpgrades?.weapon || 1,
    },
    moduleDamaged: { ...def.moduleDamaged, ...(parsed.moduleDamaged || {}) },
    techs: { ...def.techs, ...(parsed.techs || {}) },
    facilities: { ...def.facilities, ...(parsed.facilities || {}) },
    negotiation: { ...def.negotiation, ...(parsed.negotiation || {}) },
    alicia: { ...def.alicia, ...(parsed.alicia || {}) },
    settings: { ...def.settings, ...(parsed.settings || {}) },
    sectorAnomalies: {
      sector_01: Array.isArray(parsed.sectorAnomalies?.sector_01) && parsed.sectorAnomalies.sector_01.length > 0
        ? parsed.sectorAnomalies.sector_01.filter((id) => Boolean(SECTOR_ANOMALIES[id])).slice(0, 2)
        : rollSectorAnomalies(),
      sector_02: Array.isArray(parsed.sectorAnomalies?.sector_02) && parsed.sectorAnomalies.sector_02.length > 0
        ? parsed.sectorAnomalies.sector_02.filter((id) => Boolean(SECTOR_ANOMALIES[id])).slice(0, 2)
        : rollSectorAnomalies(),
    },
    tutorial: parsed.tutorial
      ? { hubSeen: Boolean(parsed.tutorial.hubSeen), flightSeen: Boolean(parsed.tutorial.flightSeen) }
      : { hubSeen: (parsed.stats?.totalSorties || 0) > 0, flightSeen: (parsed.stats?.totalSorties || 0) > 0 },
    stats: { ...def.stats, ...(parsed.stats || {}) },
  };
  // Ensure refinery is always at least Lv.1 (anti-softlock guarantee)
  if ((merged.facilities.refinery || 0) < 1) merged.facilities.refinery = 1;
  merged.wagerInhibitors = Math.max(0, Math.min(5, merged.wagerInhibitors ?? 1));
  return merged;
}

function pushSaveToDisk(jsonStr) {
  if (_diskSaveSupported === false || !jsonStr) return;
  try {
    fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: jsonStr,
      keepalive: true,
    }).then((res) => {
      if (res.status === 404 || res.status === 405) _diskSaveSupported = false;
      else if (res.ok) _diskSaveSupported = true;
    }).catch(() => {});
  } catch (_) {}
}

/**
 * Syncs persistent save file from native Windows disk (%LocalAppData%\GiantessEcology\save_data.json)
 * served by GiantessLauncher.exe via /api/save. Immune to port shifts & Chromium LevelDB flush interrupts!
 */
export async function syncSaveFromDisk() {
  try {
    const res = await fetch('/api/save', { cache: 'no-store' });
    if (res.status === 404 || res.status === 405) {
      _diskSaveSupported = false;
      return loadGameState();
    }
    _diskSaveSupported = true;

    let localRaw = null;
    try { localRaw = localStorage.getItem(SAVE_KEY); } catch (_) {}

    if (res.status === 200) {
      const diskText = await res.text();
      if (diskText && diskText.trim().startsWith('{')) {
        const diskObj = JSON.parse(diskText);
        const localObj = localRaw ? JSON.parse(localRaw) : null;
        const diskTs = diskObj._savedAt || 0;
        const localTs = localObj?._savedAt || 0;
        // Prefer whichever save is newer (or disk if timestamps are equal/legacy)
        const chosen = (localObj && localTs > diskTs) ? localObj : diskObj;
        const merged = mergeSaveWithDefaults(chosen);
        const serialized = JSON.stringify(merged);
        _lastSavedJson = serialized;
        try { localStorage.setItem(SAVE_KEY, serialized); } catch (_) {}
        if (localObj && localTs > diskTs) pushSaveToDisk(serialized);
        return merged;
      }
    } else if (res.status === 204 && localRaw) {
      // First boot after updating from Alpha 0.0.2 -> automatically migrate localStorage save onto real disk file!
      const migrated = mergeSaveWithDefaults(JSON.parse(localRaw));
      migrated._savedAt = migrated._savedAt || Date.now();
      const serialized = JSON.stringify(migrated);
      _lastSavedJson = serialized;
      try { localStorage.setItem(SAVE_KEY, serialized); } catch (_) {}
      pushSaveToDisk(serialized);
      return migrated;
    }
  } catch (_) {
    // Offline/static server fallback -> rely on localStorage cleanly
  }
  return loadGameState();
}

export function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultState();
    _lastSavedJson = raw;
    return mergeSaveWithDefaults(JSON.parse(raw));
  } catch (_) {
    return createDefaultState();
  }
}

export function saveGameState(state) {
  try {
    state._savedAt = Date.now();
    const json = JSON.stringify(state);
    _lastSavedJson = json;
    localStorage.setItem(SAVE_KEY, json);
    pushSaveToDisk(json);
  } catch (_) {
    // Ignore storage quota errors
  }
}

// Final flush safety net if player closes the game window rapidly
if (typeof window !== 'undefined') {
  const flushSaveBeacon = () => {
    if (_diskSaveSupported !== false && _lastSavedJson && navigator.sendBeacon) {
      try {
        navigator.sendBeacon('/api/save', new Blob([_lastSavedJson], { type: 'application/json; charset=utf-8' }));
      } catch (_) {}
    }
  };
  window.addEventListener('pagehide', flushSaveBeacon);
  window.addEventListener('beforeunload', flushSaveBeacon);
}

export function resetGameState(preserveLang = null) {
  const prev = loadGameState();
  const fresh = createDefaultState();
  fresh.settings.lang = preserveLang || prev?.settings?.lang || 'zh-Hant';
  try {
    localStorage.removeItem('colony_proto_save_v2');
    localStorage.removeItem('colony_onboarding_done_v2');
  } catch (_) {}
  saveGameState(fresh);
  return fresh;
}

// =========================================================================
// PORTABLE SAVE CODE (EXPORT / IMPORT) — Mobile-friendly Base64url + Deflate
// =========================================================================
const COLONY_SAVE_KEY = 'colony_proto_save_v2';
const COLONY_ONBOARD_KEY = 'colony_onboarding_done_v2';
const ALICIA_SKIN_KEY = 'giantess_ecology_alicia_skin';

function _fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function _bytesToBase64Url(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function _base64UrlToBytes(b64url) {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function _deflateRaw(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(buf);
  } catch (_) {
    return null;
  }
}

async function _inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') return null;
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

export async function exportSaveCode(currentState = null) {
  const main = currentState ? JSON.parse(JSON.stringify(currentState)) : loadGameState();
  let colony = null;
  let onboard = 0;
  let skin = null;
  try {
    const rawColony = localStorage.getItem(COLONY_SAVE_KEY);
    if (rawColony) colony = JSON.parse(rawColony);
  } catch (_) {}
  try {
    onboard = localStorage.getItem(COLONY_ONBOARD_KEY) === '1' ? 1 : 0;
  } catch (_) {}
  try {
    skin = localStorage.getItem(ALICIA_SKIN_KEY) || main?.settings?.aliciaSkin || null;
  } catch (_) {}

  const bundle = { v: 1, main, colony, onboard, skin };
  const json = JSON.stringify(bundle);
  const utf8 = new TextEncoder().encode(json);
  const compressed = await _deflateRaw(utf8);
  const useCompressed = Boolean(compressed && compressed.length < utf8.length);
  const prefix = useCompressed ? 'GE1Z:' : 'GE1:';
  const payload = _bytesToBase64Url(useCompressed ? compressed : utf8);
  const checksum = _fnv1aHex(prefix + payload);
  return `${prefix}${payload}.${checksum}`;
}

export async function importSaveCode(rawInput) {
  const cleaned = String(rawInput || '').replace(/\s+/g, '');
  if (!cleaned) return { ok: false, reason: 'empty' };

  let prefix = '';
  if (cleaned.startsWith('GE1Z:')) prefix = 'GE1Z:';
  else if (cleaned.startsWith('GE1:')) prefix = 'GE1:';
  else return { ok: false, reason: 'invalid_format' };

  const body = cleaned.slice(prefix.length);
  const dotIdx = body.lastIndexOf('.');
  let payload = body;
  if (dotIdx !== -1) {
    payload = body.slice(0, dotIdx);
    const sig = body.slice(dotIdx + 1).toLowerCase();
    const expected = _fnv1aHex(prefix + payload);
    if (sig !== expected) return { ok: false, reason: 'checksum_mismatch' };
  }
  if (!payload) return { ok: false, reason: 'invalid_format' };

  let bundle = null;
  try {
    const rawBytes = _base64UrlToBytes(payload);
    const utf8Bytes = prefix === 'GE1Z:' ? await _inflateRaw(rawBytes) : rawBytes;
    if (!utf8Bytes) return { ok: false, reason: 'unsupported_compression' };
    const jsonText = new TextDecoder().decode(utf8Bytes);
    bundle = JSON.parse(jsonText);
  } catch (_) {
    return { ok: false, reason: 'corrupt_data' };
  }

  if (!bundle || typeof bundle !== 'object' || !bundle.main || typeof bundle.main !== 'object') {
    return { ok: false, reason: 'corrupt_data' };
  }

  const merged = mergeSaveWithDefaults(bundle.main);
  if (bundle.skin && typeof bundle.skin === 'string') {
    merged.settings.aliciaSkin = bundle.skin;
    try { localStorage.setItem(ALICIA_SKIN_KEY, bundle.skin); } catch (_) {}
  }
  try {
    if (bundle.colony && typeof bundle.colony === 'object') {
      localStorage.setItem(COLONY_SAVE_KEY, JSON.stringify(bundle.colony));
    } else {
      localStorage.removeItem(COLONY_SAVE_KEY);
    }
    if (bundle.onboard) {
      localStorage.setItem(COLONY_ONBOARD_KEY, '1');
    } else {
      localStorage.removeItem(COLONY_ONBOARD_KEY);
    }
  } catch (_) {}

  saveGameState(merged);
  return { ok: true, state: merged, hasColony: Boolean(bundle.colony) };
}

export function canAfford(resources, cost) {
  if (!cost) return false;
  for (const [k, v] of Object.entries(cost)) {
    if ((resources[k] || 0) < v) return false;
  }
  return true;
}

export function spendResources(resources, cost) {
  if (!canAfford(resources, cost)) return false;
  for (const [k, v] of Object.entries(cost)) {
    resources[k] = Math.max(0, (resources[k] || 0) - v);
  }
  return true;
}

export function getModuleRebuildCost(id, bpLevel) {
  const tier = Math.max(1, (bpLevel || 1) - 1);
  return {
    credits: 20 + tier * 18,
    keratin: 3 + tier * 3,
    scrap: 2 + tier * 2,
  };
}

export function getInhibitorSynthOptions(state) {
  return [
    { id: 'from_sweat', label: '由 T2 腳汗+皮屑合成 +1 抑制劑', cost: { sweat: 2, keratin: 8 } },
    { id: 'from_cond',  label: '由 T2 凝液+皮屑合成 +1 抑制劑', cost: { condensate: 1, keratin: 8 } },
  ];
}

export function getColonyPassiveYield(state) {
  const cy = state?.colony?.perSortieYield;
  if (cy && ((cy.credits || 0) > 0 || (cy.keratin || 0) > 0 || (cy.alloy || 0) > 0)) {
    return {
      credits: Math.max(0, Math.round(cy.credits || 0)),
      keratin: Math.max(0, Math.round(cy.keratin || 0)),
      scrap: Math.max(0, Math.round(cy.alloy || 0)),
    };
  }
  const lv = Math.max(1, Math.min(4, state.facilities?.refinery || 1));
  const creditsTable = [0, 45, 80, 125, 180];
  const keratinTable = [0, 4, 7, 11, 15];
  const scrapTable   = [0, 3, 5, 8, 12];
  const favMult = 1 + Math.max(0, (state.alicia?.level || 1) - 1) * 0.12;
  return {
    credits: Math.round(creditsTable[lv] * favMult),
    keratin: keratinTable[lv],
    scrap: scrapTable[lv],
  };
}

export function getCivilizationDev(state) {
  if (Number.isFinite(state?.colony?.dev)) {
    return state.colony.dev;
  }
  let dev = 10;
  for (const [id, fac] of Object.entries(COLONY_FACILITIES)) {
    dev += (state.facilities?.[id] || 0) * fac.devPerLv;
  }
  dev += (state.negotiation?.wins || 0) * 25;
  dev += Math.min(60, (state.stats?.sortiesCompleted || 0) * 5);
  return dev;
}

export function getCurrentReviewDemand(state) {
  const idx = (state.negotiation?.roundIndex || 0) % REVIEW_DEMANDS.length;
  return REVIEW_DEMANDS[idx];
}

export function getModuleStock(state, modId, tier) {
  const t = Math.max(1, Math.min(3, tier | 0));
  return Math.max(0, state?.moduleInventory?.[modId]?.[t] | 0);
}

export function craftShipModule(state, modId, tier) {
  const def = SHIP_MODULES[modId];
  const t = Math.max(1, Math.min(3, tier | 0));
  if (!def || !def.costs[t]) return false;
  if (!spendResources(state.resources, def.costs[t])) return false;
  if (!state.moduleInventory) state.moduleInventory = {};
  if (!Array.isArray(state.moduleInventory[modId])) state.moduleInventory[modId] = [0, 0, 0, 0];
  state.moduleInventory[modId][t] = (state.moduleInventory[modId][t] | 0) + 1;
  return true;
}

const INSURANCE_POLICY_TABLE = [
  { lv: 0, lossMin: 0, lossMax: 2, protectionRate: 0.0,  rescueFee: 30 },
  { lv: 1, lossMin: 0, lossMax: 1, protectionRate: 0.50, rescueFee: 15 },
  { lv: 2, lossMin: 0, lossMax: 1, protectionRate: 0.75, rescueFee: 10 },
  { lv: 3, lossMin: 0, lossMax: 0, protectionRate: 1.0,  rescueFee: 0 },
];

export function resolveInsurancePolicy(state) {
  const tier = state?.colony?.insuranceTier;
  const lv = Math.max(0, Math.min(3, Number.isFinite(tier?.lv) ? (tier.lv | 0) : ((state?.facilities?.insurance | 0) || 0)));
  const fallback = INSURANCE_POLICY_TABLE[lv];
  return {
    lv,
    lossMin: Number.isFinite(tier?.lossMin) ? tier.lossMin : fallback.lossMin,
    lossMax: Number.isFinite(tier?.lossMax) ? tier.lossMax : fallback.lossMax,
    protectionRate: Number.isFinite(tier?.protectionRate) ? tier.protectionRate : fallback.protectionRate,
    rescueFee: Number.isFinite(tier?.rescueFee) ? tier.rescueFee : fallback.rescueFee,
  };
}

export function getComputedShipStats(state, wagerOverride = null) {
  const f = state.facilities || {};
  const inv = state.moduleInventory || {};
  const eq = state.equippedModules || {};

  // Active module tier (0..3) — only active if player actually has stock >= 1 for that tier
  const activeLv = (id) => {
    const lv = Math.max(0, Math.min(3, eq[id] | 0));
    if (lv > 0 && ((inv[id]?.[lv] | 0) <= 0)) return 0;
    return lv;
  };

  const salvoLv     = activeLv('salvo');
  const armorLv     = activeLv('armor');
  const miningLv    = activeLv('mining');
  const dashLv      = activeLv('dash');
  const inhibitorLv = activeLv('inhibitor');
  const cargoLv     = activeLv('cargo');

  const labLv = f.inhibitorLab || 0;
  const baseSecPerInhibitor = [25, 32, 40, 48][Math.min(3, labLv)];
  const secPerInhibitor = Math.round(baseSecPerInhibitor * SHIP_MODULES.inhibitor.multValues[inhibitorLv]);

  const maxUsableWager = Math.min(5, state.resources?.inhibitors || 0);
  const wager = wagerOverride !== null
    ? Math.max(0, Math.min(maxUsableWager, wagerOverride))
    : Math.max(0, Math.min(maxUsableWager, state.wagerInhibitors || 0));

  const favLv = Math.max(1, state.alicia?.level || 1);
  const baseTimeSec = 65 + (favLv - 1) * 10;
  const insPolicy = resolveInsurancePolicy(state);
  const insLv = insPolicy.lv;
  const archiveLv = f.diplomacyArchive || 0;
  const towerLv = state?.colony ? archiveLv : (f.extractorTower || 0);

  // Ecology compatibility derived cleanly from Mining & Inhibitor modules
  const miningEcoLv = Math.min(2, miningLv);
  const inhibEcoLv  = Math.min(2, inhibitorLv);

  return {
    moduleLevels: {
      salvo: salvoLv,
      armor: armorLv,
      mining: miningLv,
      dash: dashLv,
      inhibitor: inhibitorLv,
      cargo: cargoLv,
    },
    maxHull: SHIP_MODULES.armor.hullValues[armorLv],
    maxShield: SHIP_MODULES.armor.shieldValues[armorLv],
    baseTimeSec,
    secPerInhibitor,
    wageredInhibitors: wager,
    maxTimeSec: baseTimeSec + wager * secPerInhibitor,
    cargoCap: SHIP_MODULES.cargo.cargoValues[cargoLv],
    safeBoxCap: SHIP_MODULES.cargo.safeBoxValues[cargoLv] + (insLv >= 3 ? 2 : 0),
    weaponDps: SHIP_MODULES.salvo.dpsValues[salvoLv],
    salvoMaxCooldown: SHIP_MODULES.salvo.cdValues[salvoLv],
    miningMult: SHIP_MODULES.mining.multValues[miningLv],
    dashCooldown: SHIP_MODULES.dash.cdValues[dashLv],
    speedBonus: SHIP_MODULES.dash.speedValues[dashLv],
    sweatShieldLv: inhibEcoLv,
    darkBreakerLv: miningEcoLv,
    pheromoneFilterLv: inhibEcoLv,
    condensateExtractorLv: miningEcoLv,
    extractHoldSec: [5.6, 4.4, 3.2, 2.2][Math.min(3, towerLv)],
    awarenessMult: [1.0, 0.90, 0.80, 0.68][Math.min(3, towerLv)] * Math.max(0.75, 1 - (favLv - 1) * 0.05),
    tremorMult: [1.0, 0.65, 0.35, 0.15][Math.min(3, towerLv)],
    insuranceLv: insLv,
    archiveLv,
    trustMaxHp: [80, 100, 125, 155][Math.min(3, archiveLv)],
    favorabilityLv: favLv,
  };
}
