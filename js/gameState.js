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
    mapImage: 'assets/ui/map_toe_crevice.jpg',
    mapAlt: 'SECTOR 01 荒蕪之谷',
    envDesc: '',
    threats: '腳汗腐蝕 · 外星艦隊',
    resources: '皮屑 · 金屬 · 腳汗 · 黑晶',
    opsTip: '',
    launchLabel: '確認出擊 · 荒蕪之谷',
    theme: 'valley',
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
    mapImage: 'assets/ui/map_dark_forest.jpg',
    mapAlt: 'SECTOR 02 黑暗森林',
    envDesc: '',
    threats: '高濃費洛蒙 · 外星艦隊',
    resources: '油脂 · 金屬 · 凝液 · 費洛蒙',
    opsTip: '',
    launchLabel: '確認出擊 · 黑暗森林',
    theme: 'forest',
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
  },
];

// T0 / T1 / T2 / T3 Layered Economy Registry (Official Verbatim Codex Profiles from giantess_ecology.txt)
export const RESOURCE_META = {
  credits: {
    id: 'credits',
    name: '信用點',
    short: '信用點',
    icon: '◇',
    image: 'assets/items/item_credits.png',
    tier: 0,
    tierLabel: 'T0',
    color: '#eab354',
    value: 1,
    source: '出擊結算 / 安定區 / 市場',
    usage: '安定區星港通用結算代幣',
    bioFeature: '安定區星港通用的星際結算代幣。在巨神龐大到令人窒息的身軀陰影下，這枚微小的六角晶片維繫著整個微觀文明的運轉與出擊命脈。',
  },
  inhibitors: {
    id: 'inhibitors',
    name: '神經抑制劑',
    short: '抑制劑',
    icon: '⬡',
    image: 'assets/items/item_inhibitors.png',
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
    image: 'assets/items/item_keratin.png',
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
    image: 'assets/items/item_sebum.png',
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
    image: 'assets/items/item_scrap.png',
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
    image: 'assets/items/item_sweat.png',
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
    image: 'assets/items/item_condensate.png',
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
    image: 'assets/items/item_darkCore.png',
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
    image: 'assets/items/item_pheromone.png',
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
    image: 'assets/items/item_dualVectorFoil.png',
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
  portrait: 'assets/characters/codex_alicia.png',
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
  portrait: 'assets/characters/codex_roche.png',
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
    portrait: 'assets/characters/npc_commander.jpg',
  },
  scientist: {
    id: 'scientist',
    name: '技術官',
    role: '戰艦整備',
    portrait: 'assets/characters/npc_scientist.jpg',
  },
  diplomat: {
    id: 'diplomat',
    name: '通訊官',
    role: '星際通訊',
    portrait: 'assets/characters/npc_diplomat.jpg',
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
      '失敗最多遺失 2 模組 / 扣 30◇',
      '失敗最多遺失 1 模組 / 扣 15◇',
      '失敗 0 模組遺失 / 免救援費',
      '0 模組遺失 · 保險箱 +2 格',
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
    tag: '撤離加速',
    desc: '',
    maxLevel: 3,
    devPerLv: 22,
    tierLabels: [
      '撤離 5.6s',
      '撤離 4.4s · 震動 -35%',
      '撤離 3.2s · 震動 -65%',
      '撤離 2.2s · 震動 -85%',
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
    version: 3,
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

let _diskSaveSupported = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') ? null : false;
let _lastSavedJson = '';

function mergeSaveWithDefaults(parsed) {
  const def = createDefaultState();
  const merged = {
    ...def,
    ...parsed,
    resources: { ...def.resources, ...(parsed.resources || {}) },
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
  if (_diskSaveSupported === false) {
    return loadGameState();
  }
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
  saveGameState(fresh);
  return fresh;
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
  const labLv = state.facilities?.inhibitorLab || 0;
  const credCost = labLv >= 1 ? 15 : 20;
  return [
    { id: 'from_sweat', label: '由 T2 腳汗合成 +1 抑制劑', cost: { credits: credCost, sweat: 3 } },
    { id: 'from_cond',  label: '由 T2 凝液合成 +1 抑制劑', cost: { credits: credCost, condensate: 2 } },
  ];
}

export function getColonyPassiveYield(state) {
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

export function getComputedShipStats(state, wagerOverride = null) {
  const u = state.shipUpgrades;
  const dmg = state.moduleDamaged || {};
  const t = state.techs;
  const f = state.facilities || {};

  // Damaged physical modules fall back to Lv.1 until cheaply rebuilt using T1 materials!
  const effLv = (key) => (dmg[key] ? 1 : Math.min(SHIP_UPGRADES[key].maxLevel, Math.max(1, u[key] || 1))) - 1;
  const hullIdx = effLv('hull');
  const shdIdx  = effLv('shield');
  const crgIdx  = effLv('cargo');
  const wpnIdx  = effLv('weapon');

  const labLv = f.inhibitorLab || 0;
  const secPerInhibitor = [25, 32, 40, 48][Math.min(3, labLv)];
  const maxUsableWager = Math.min(5, state.resources?.inhibitors || 0);
  const wager = wagerOverride !== null
    ? Math.max(0, Math.min(maxUsableWager, wagerOverride))
    : Math.max(0, Math.min(maxUsableWager, state.wagerInhibitors || 0));

  const favLv = Math.max(1, state.alicia?.level || 1);
  const baseTimeSec = 65 + (favLv - 1) * 10;
  const towerLv = f.extractorTower || 0;
  const insLv = f.insurance || 0;
  const archiveLv = f.diplomacyArchive || 0;

  return {
    maxHull: SHIP_UPGRADES.hull.values[hullIdx],
    maxShield: SHIP_UPGRADES.shield.values[shdIdx],
    baseTimeSec,
    secPerInhibitor,
    wageredInhibitors: wager,
    maxTimeSec: baseTimeSec + wager * secPerInhibitor,
    cargoCap: SHIP_UPGRADES.cargo.values[crgIdx],
    safeBoxCap: SHIP_UPGRADES.cargo.safeBoxValues[crgIdx] + (insLv >= 3 ? 2 : 0),
    weaponDps: SHIP_UPGRADES.weapon.values[wpnIdx],
    miningMult: SHIP_UPGRADES.weapon.miningMult[wpnIdx],
    sweatShieldLv: t.sweatShield || 0,
    darkBreakerLv: t.darkBreaker || 0,
    pheromoneFilterLv: t.pheromoneFilter || 0,
    condensateExtractorLv: t.condensateExtractor || 0,
    extractHoldSec: [5.6, 4.4, 3.2, 2.2][Math.min(3, towerLv)],
    awarenessMult: [1.0, 0.90, 0.80, 0.68][Math.min(3, towerLv)] * Math.max(0.75, 1 - (favLv - 1) * 0.05),
    tremorMult: [1.0, 0.65, 0.35, 0.15][Math.min(3, towerLv)],
    insuranceLv: insLv,
    archiveLv,
    trustMaxHp: [80, 100, 125, 155][Math.min(3, archiveLv)],
    favorabilityLv: favLv,
  };
}
