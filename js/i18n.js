/**
 * GIANTESS ECOLOGY — Modular Localization Engine (`zh-Hant` <-> `en`)
 * Early-stage scalable i18n architecture separating UI copy, Codex records,
 * Colony/Ship registries, and 3D world labels from gameplay logic.
 * Adding future languages (e.g. `ja`, `ko`) only requires adding a locale block here.
 */

export const SUPPORTED_LANGS = ['zh-Hant', 'en'];

let currentLang = 'zh-Hant';

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === 'en';
}

export function setLang(lang) {
  currentLang = SUPPORTED_LANGS.includes(lang) ? lang : 'zh-Hant';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = currentLang;
    document.documentElement.dataset.lang = currentLang;
  }
  return currentLang;
}

// =========================================================================
// 1. Flat UI Dictionary (Static & Dynamic Strings)
// =========================================================================
const UI_STRINGS = {
  'zh-Hant': {
    // Title Screen
    'title.kicker': '巨物生態觀測計畫 · DEEP-SPACE EXTRACTION',
    'title.epigraph': '「我們都是陰溝裡的蟲子，但總還是得有人仰望星空。」',
    'title.continue': '繼續觀測紀錄',
    'title.new': '開始新觀測',
    'title.settings': '系統設定',
    'title.saveMeta': '撤離 {sorties} 次 · DEV {dev}',
    'title.noSave': '無紀錄',
    'title.audioOn': '音訊：開啟',
    'title.audioOff': '音訊：靜音',
    'title.langToggle': '語言：繁體中文',

    // Topbar / Shared Navigation
    'hub.subtitle': '星港指揮中樞 · COMMAND HUB',
    'hub.reviewLocked': '🔒 星際通訊：未開放',
    'nav.starchart': '目標星圖',
    'nav.colony': '安定區經營',
    'nav.codex': '生態百科',
    'nav.codexBadge': '檔案庫',
    'nav.comms': '星際通訊',
    'nav.locked': '🔒 未開放',
    'nav.scenic': '自由觀景',
    'nav.settings': '系統設定',
    'nav.backTitle': '返回標題',
    'nav.backHub': '← 返回星圖',
    'nav.backMainTitle': '返回主標題',
    'res.group.t0': '通貨',

    // Hub Star-Chart & Right Dock
    'hub.recordPill': '撤離 {sorties} 次 · 擊毀 {kills} 架',
    'hub.threatPrefix': '威脅：',
    'hub.resourcePrefix': '資源：',
    'hub.lockedTitle': '🔒 航道尚未開放',
    'hub.lockedSub': '後續版本解鎖',
    'hub.intelStatus': '目標狀態',
    'hub.intelThreat': '區域威脅',
    'hub.intelResource': '產出物資',
    'hub.intelInhibitor': '抑制劑庫存',
    'hub.vialUnit': '{n} 支',
    'hub.statHullShield': '裝甲 / 護盾',
    'hub.statCargoSafe': '貨艙 / 保險箱',
    'hub.statWeaponMine': '主砲 / 採礦',
    'hub.statEstTime': '預計滯留',
    'hub.secUnit': '{n} 秒',
    'hub.warnDamaged': '⚠ {n} 項模組損毀（請於出擊整備重造）',
    'hub.ctaSelectPrep': '選定 {name} · 進入出擊整備',
    'hub.ctaLocked': '🔒 尚未開放',
    'hub.ctaSubPrep': 'PROCEED TO LOADOUT',

    // Locked Comms View
    'comms.title': '星際通訊',
    'comms.heroTitle': '🔒 星際通訊與卡牌玩法（尚未開放）',
    'comms.statusLocked': '狀態：鎖定中',
    'comms.trustCap': '信任上限：{n}',
    'comms.affection': '好感：Lv.{n}',
    'comms.btnLocked': '🔒 尚未開放',
    'comms.frameHeader': '🔒 卡牌框架預留（尚未開放）',
    'comms.cardTagLocked': '未開放',
    'comms.cardReserved': '框架預留',
    'comms.slotName': '卡牌槽位 {num}',
    'comms.trumpSlotName': '王牌槽位 {num}',

    // Prep Page
    'prep.title': '出擊整備',
    'prep.sub': 'SORTIE LOADOUT',
    'prep.targetBadge': '鎖定空域：{code} · {name}',
    'prep.drydockTitle': '戰艦整備艙',
    'prep.statExtract': '撤離光束',
    'prep.workbenchTitle': '裝備配置與藍圖',
    'prep.tabModules': '戰艦模組',
    'prep.tabTechs': '生態科技',
    'prep.tabInhibitors': '抑制劑合成',
    'prep.wagerTitle': '攜帶抑制劑籌碼',
    'prep.wagerStock': '庫存 {n} 支',
    'prep.wagerReadout': '基礎 {base}s + <strong>{bonus}s</strong> = <strong>{total} 秒</strong>',
    'prep.btnQuickSynth': '合成抑制劑',
    'prep.wagerRisk': '成功保留 · 失敗扣除',
    'prep.readinessModules': '實體模組狀態',
    'prep.readinessIntact': '全數完好',
    'prep.readinessDamaged': '{n} 項損毀',
    'prep.warnDamaged': '⚠ {n} 項模組損毀，建議先於左側以 T1 重造',
    'prep.ctaLaunch': '確認裝備 · 進入 {name}',
    'prep.ctaLaunchSub': 'LAUNCH SORTIE',
    'prep.bpLevel': '藍圖 Lv.{lv}',
    'prep.modDamagedTag': '模組損毀 · 暫降 Lv.1（{val} {unit}）',
    'prep.btnRebuild': 'T1 重造',
    'prep.btnUpgrade': '升級 Lv.{lv}',
    'prep.btnResearch': '研發 Lv.{lv}',
    'prep.maxed': '已滿級',
    'prep.mastered': '已掌握',
    'prep.nextTier': '下一階：',
    'prep.toastRebuild': '已重造 {name} Lv.{lv}',
    'prep.synthHeader': '抑制劑庫存：{n} 支（+{sec}s / 支）',
    'prep.synthPerVial': '+{sec}s / 支',
    'prep.synthFromSweat': '由 T2 腳汗合成 +1 抑制劑',
    'prep.synthFromCond': '由 T2 凝液合成 +1 抑制劑',
    'prep.btnSynth': '合成 +1',
    'prep.toastSynth': '+1 抑制劑',

    // Colony Page
    'colony.title': '安定區經營',
    'colony.sub': 'SAFE-ZONE COLONY',
    'colony.actualStage': '實際規模',
    'colony.previewSuffix': '{code} (預覽)',
    'colony.kpiScale': '城市規模 / 發展值',
    'colony.kpiYield': '每回合產出',
    'colony.kpiYieldVal': '+{cr}◇ · +{ker}皮屑 · +{scr}金屬',
    'colony.kpiMarket': 'T2 市場變現',
    'colony.sellSweat': '腳汗×1 → +32◇',
    'colony.sellCond': '凝液×1 → +65◇',
    'colony.btnBuild': '興建',
    'colony.toastCredits': '+{n} 信用點',

    // Codex Page
    'codex.title': '生態百科',
    'codex.sub': 'STARPORT CODEX',
    'codex.tabMaterials': '物資與戰利品',
    'codex.tabAlicia': '生態檔案：愛莉西亞',
    'codex.tabRoche': '生態檔案：洛希',
    'codex.tabForbidden': '禁區檔案：絕密',
    'codex.tabScale': '尺寸比較 [TEST]',
    'codex.countPill': '收錄檔案：{n}',
    'codex.catalogTitle': '物資與戰利品目錄',
    'codex.filterAll': '全部',
    'codex.filterRare': '稀有',
    'codex.filterCurrency': '通貨/籌碼',
    'codex.rareBadge': '稀有戰利品',
    'codex.stockOwned': '持有 {n}',
    'codex.specNature': '性質',
    'codex.specRareDrop': '極稀有掉落戰利品',
    'codex.specStock': '持有數量',
    'codex.specTier': '分級',
    'codex.specSource': '取得來源',
    'codex.specUsage': '主要用途',
    'codex.bioHeader': 'BIOLOGICAL PROFILE // 生態與物質檔案',
    'codex.dangerPrefix': '危險等級：',
    'codex.bracketTitle': '【{code}：{name}】',

    // Settings Modal
    'settings.title': '系統設定 · SYSTEM CONFIG',
    'settings.close': '關閉',
    'settings.langLabel': '介面語言 (Language)',
    'settings.bgm': '背景音樂音量 (BGM)',
    'settings.sfx': '音效音量 (SFX)',
    'settings.muteLabel': '全域靜音',
    'settings.resetDesc': '重置所有進度與安定區存檔',
    'settings.resetBtn': '重置存檔',
    'settings.resetConfirm': '確認清除全部進度？',
    'settings.toastReset': '已重置存檔',

    // Launch & Extraction Return Countdowns
    'launch.alertTag': '▲ CAUTION // STARSHIP LAUNCH SEQUENCE ▲',
    'launch.targetLock': 'TARGET LOCK // {code} · {name}',
    'launch.marqueeTop': '▲ WARNING // LAUNCH BAY DEPRESSURIZING // STARSHIP CATAPULT ARMED // GRAVITY WELL ENTRY ▲',
    'launch.marqueeBot': '▲ ALL HANDS BRACE FOR LAUNCH // INHIBITOR INJECTION ACTIVE // CLEAR CATAPULT DECK ▲',
    'launch.chk1': '反應爐點火',
    'launch.chk2': '彈射軌鎖定',
    'launch.chk3': '重力井切入',
    'launch.step3': 'MAIN REACTOR IGNITION',
    'launch.step2': 'CATAPULT RAIL LOCKED',
    'launch.step1': 'GRAVITY WELL ENTRY // ENGAGE',

    'extract.alertTag': '▲ SPATIAL WARP // EXTRACTION SEQUENCE ▲',
    'extract.targetLock': 'SAFE-ZONE RETURN // {code} · {name}',
    'extract.marqueeTop': '▲ SPATIAL WARP LOCKED // SAFE-ZONE BEACON SYNC // RETURNING TO STARPORT ▲',
    'extract.marqueeBot': '▲ CARGO BAY SEALED // GRAVITY WELL BREAKAWAY // SAFE-ZONE DOCKING CLEARANCE ▲',
    'extract.chk1': '空間座標鎖定',
    'extract.chk2': '躍遷通道展開',
    'extract.chk3': '切入安定區港灣',
    'extract.step3': 'LOCKING SAFE-ZONE COORDINATES',
    'extract.step2': 'OPENING SPATIAL WARP CONDUIT',
    'extract.step1': 'ENTERING SAFE-ZONE STARPORT',

    'eject.alertTag': '▲ EMERGENCY EJECT // ESCAPE POD RETURN ▲',
    'eject.targetLock': 'EMERGENCY RETURN // {code} · {name}',
    'eject.marqueeTop': '▲ EMERGENCY EJECT // ESCAPE POD LAUNCH // SAFE-BOX RECOVERY ACTIVE ▲',
    'eject.marqueeBot': '▲ ABORTING UNSTABLE SECTOR // EMERGENCY WARP BEACON // SAFE-ZONE RECOVERY ▲',
    'eject.chk1': '逃生艙彈射',
    'eject.chk2': '保險箱封存',
    'eject.chk3': '緊急迫降安定區',
    'eject.step3': 'ESCAPE POD EJECTION ACTIVE',
    'eject.step2': 'SECURING SAFE-BOX CARGO',
    'eject.step1': 'EMERGENCY SAFE-ZONE RECOVERY',

    // Debrief Modal
    'debrief.badgeWin': '撤離完成',
    'debrief.badgeFail': '緊急脫離',
    'debrief.titleWin': '戰利品已全數運抵安定區星港',
    'debrief.titleFail': '戰艦受損脫離・僅保留保險箱物資',
    'debrief.btnHub': '進入星港整裝',
    'debrief.btnRetry': '再次出擊',
    'debrief.lostModules': '受損實體模組（已保留永久藍圖，回港可用 T1 重建）：{list}。',
    'debrief.rescueFee': '已扣除打撈救援費 {fee} 信用點。',
    'debrief.inhibKept': '全數保住 ({n})',
    'debrief.inhibNone': '未押注',
    'debrief.inhibLost': '損失 -{n} 支',
    'debrief.inhibZeroLoss': '無損失',
    'debrief.inhibFree': ' (+1廠產)',
    'debrief.cellOp': '作戰結算',
    'debrief.cellOpVal': '+{n} 信用',
    'debrief.cellColony': '安定區保底',
    'debrief.cellColonyVal': '+{cr} / +{ker}皮 / +{scr}金',
    'debrief.cellInhib': '抑制劑籌碼',
    'debrief.cellKills': '擊毀敵艦',
    'debrief.cellKillsVal': '{n} 架',

    // 3D HUD & Gameplay
    'hud.sector01Title': '荒蕪之谷 · 趾間裂谷',
    'hud.sector02Title': '黑暗森林 · 毛冠帶',
    'hud.shield': '護盾',
    'hud.hull': '裝甲',
    'hud.boost': '推進',
    'hud.skillScan': '掃描',
    'hud.skillSalvo': '齊射',
    'hud.skillDash': '閃避',
    'hud.ready': '就緒',
    'hud.cargo': '貨艙',
    'hud.safeBox': '保險箱',
    'hud.cargoEmpty': '空艙',
    'hud.scenicMode': '自由觀景',
    'hud.scenicFps': '自由觀景 (FPS)',
    'hud.scenicDrone': '自由觀景 (DRONE)',
    'hud.awareness': '察覺 {n}%',
    'hud.scenicAwareness': '觀景模式',
    'hud.moodEmergency': '強震臨界',
    'hud.moodSuspicious': '微感異樣',
    'hud.moodDoubt': '質疑',
    'hud.moodCalm': '從容',
    'hud.btnHub': '星港',
    'hud.camChase': '追尾',
    'hud.camCockpit': '駕駛艙',
    'hud.btnTune': '調校',
    'hud.audioOn': '音訊',
    'hud.audioOff': '靜音',
    'hud.aliciaName': '愛麗西亞',
    'hud.aliciaPokeTitle': '聆聽愛麗西亞低語',
    'hud.extractKicker': '安定區撤離點',
    'hud.extractHold': '保持在範圍內 {sec} 秒即可躍遷',
    'hud.extractIdle': '安定區撤離點：收穫物資後返抵此處即可躍遷',
    'hud.beaconTag': '撤離點',
    'hud.landmarkKickerHot': '異常熱點 · {label}',
    'hud.landmarkKicker': '殘骸區域',
    'hud.landmarkTagHot': '異常 · {name}',
    'hud.miningLabel': '開採 {label}  {pct}%',
    'hud.hintSortie': '<span><kbd>WASD</kbd> 飛行 · <kbd>Space</kbd>/<kbd>C</kbd> 升降 · <kbd>左鍵</kbd> 轉向 · <kbd>右鍵</kbd> 加速</span><span><kbd>Shift</kbd> 開砲 · <kbd>E</kbd> 採礦 · <kbd>X</kbd>/<kbd>Tab</kbd> 掃描 · <kbd>R</kbd> 齊射 · <kbd>F</kbd> 閃避</span>',
    'hud.hintScenic': '<span><kbd>拖曳</kbd> 視角 · <kbd>WASD</kbd> 移動 · <kbd>Space</kbd>/<kbd>C</kbd> 升降</span><span><kbd>H</kbd> 隱藏介面 · <kbd>Alt+Shift+D</kbd> 調校模式</span>',
    'hud.coordsDf': '距毛表 {dist} km · 高度 Y {y} km',
    'hud.flashOn': '戰術探照燈：開啟 (T)',
    'hud.flashOff': '戰術探照燈：關閉 (T)',
    'hud.debugOn': '調校／除錯模式：已開啟（再按 Alt+Shift+D 隱藏）',
    'hud.debugOff': '調校／除錯模式：已隱藏',

    // Flight Alerts
    'alert.gravTitle': '引力井過載',
    'alert.gravSubS1': '表皮重力場牽引中 · 垂直推力衰減（須透過撤離光束脫離表面）',
    'alert.gravSubS2': '巨毛表皮重力場牽引中 · 切勿遠離毛柱表面（須透過撤離光束脫離）',
    'alert.gravMeter': '引力負荷',
    'alert.edgeTitleS1': '不穩定區域警示',
    'alert.edgeSubS1': '這邊是不穩定區域，請不要再往前了 · 空間亂流正在推回艦體',
    'alert.edgeMeterS1': '亂流推力',
    'alert.edgeTitleS2': '脫離安全區域',
    'alert.edgeSubS2': '進入費洛蒙死區 · 推進力衰減，請立刻返回毛冠安全高度帶',
    'alert.edgeMeterS2': '死區濃度',

    // Sortie Toasts & Failure Reasons
    'toast.wagerNote': ' · 押注 {n} 支抑制劑（{sec} 秒）',
    'toast.sortieStartS1': '本輪異常熱點：{hot}{wager}（按 X 掃描周圍敵艦與礦脈）',
    'toast.sortieStartS2': '已切入黑暗森林毛冠帶{wager} · 異常熱點：{hot}',
    'toast.cargoFull': '貨艙已滿：請返抵南方撤離點躍遷',
    'toast.awareHighS1': '察覺升高：裂谷震動增強、倒數加速',
    'toast.awareHighS2': '察覺升高：毛冠帶氣流震盪增強、倒數加速',
    'toast.emergency': '強震警報：15 秒內立即飛回撤離點！',
    'toast.pheromoneWarn': '高濃費洛蒙滲透：艦體防禦隨時間衰減（研發【費洛蒙中和濾網】可中和）',
    'toast.collision': '艦體擦撞：{label}',
    'toast.scanPulse': '脈衝掃描啟動：周圍敵艦與礦脈已顯影 {sec} 秒',
    'toast.relicFound': '拾獲 {label} ×{amt}（+{cr} 信用）',
    'toast.acidWarn': '腳汗強酸腐蝕中：需於星港研發【抗腳汗腐蝕護盾 Lv.1】',
    'toast.needSweatShield': '需研發【抗腳汗腐蝕護盾 Lv.1】方可抽取腳汗',
    'toast.needDarkBreaker': '需研發【黑色形體裂解光束 Lv.1】方可破拆',
    'toast.needCondExtractor': '需研發【暗能凝結抽取器 Lv.1】方可抽取暗能凝結液',
    'toast.monolithBroken': '黑色形體崩解：釋出 {amt} 顆黑色結晶',
    'toast.condBroken': '暗能凝結囊裂解：釋出 {amt} 單位凝液與 1 份高濃費洛蒙',
    'toast.enemyKillLoot': '擊毀 {name} · +{amt} 星艦金屬',
    'toast.enemyKillFull': '擊毀 {name}（貨艙已滿）',
    'toast.reinforceS1': '外星增援中隊已切入峽谷空域（按 X 掃描方位）',
    'toast.reinforceS2': '柱林伏擊增援中隊已自暗影毛柱切入（按 X 掃描方位）',
    'reason.abort': '你中途放棄不安定區作業並啟動緊急返航，僅帶回保險箱內的物資。',
    'reason.timeoutS1': '行動時間耗盡，愛麗西亞輕微移動腳趾引發劇烈氣流，星艦自動彈射逃生艙返回安定區。',
    'reason.timeoutS2': '行動時間耗盡，毛冠帶高濃費洛蒙氣流翻湧，星艦自動彈射逃生艙撤返安定區。',
    'reason.acid': '星艦在未裝配足夠抗酸護盾的情況下遭高濃度腳汗池腐蝕，逃生艙已緊急脫離。',
    'reason.destroyed': '星艦遭外星非法艦隊擊毀，緊急逃生艙已帶著保險箱物資撤返安定區。',
    'reason.warpWin': '星艦已完成空間躍遷，將開採到的物資與殘骸戰利品全數運抵安定區星港。',

    // Enemy & Node Short Tags
    'enemy.cruiser': '重巡洋艦',
    'enemy.frigateElite': '菁英護衛艦',
    'enemy.frigate': '護衛艦',
    'enemy.swarmerElite': '菁英寄生機',
    'enemy.swarmer': '寄生機',
    'enemy.drone': '海盜砲艇',
    'node.keratin': '角質巨脈',
    'node.sweat': '腳汗滷水湖',
    'node.sweatReq': ' [需抗汗]',
    'node.darkCore': '黑色形體',
    'node.darkCoreReq': ' [需裂解]',
    'node.sebum': '毛上油脂',
    'node.condensate': '暗能凝結液',
    'node.condensateReq': ' [需抽取器]',
    'node.coreCache': '戰術超頻核心',
  },

  en: {
    // Title Screen
    'title.kicker': 'COLOSSAL ECOLOGY PROJECT · DEEP-SPACE EXTRACTION',
    'title.epigraph': '"We are all bugs in the gutter, yet some of us must still gaze up at the stars."',
    'title.continue': 'CONTINUE OBSERVATION',
    'title.new': 'NEW OBSERVATION',
    'title.settings': 'SYSTEM SETTINGS',
    'title.saveMeta': '{sorties} EXTRACTIONS · DEV {dev}',
    'title.noSave': 'NO SAVE DATA',
    'title.audioOn': 'AUDIO: ON',
    'title.audioOff': 'AUDIO: MUTED',
    'title.langToggle': 'LANG: ENGLISH',

    // Topbar / Shared Navigation
    'hub.subtitle': 'STARPORT COMMAND HUB',
    'hub.reviewLocked': '🔒 COMMS: LOCKED',
    'nav.starchart': 'STAR CHART',
    'nav.colony': 'SAFE-ZONE COLONY',
    'nav.codex': 'ECOLOGY CODEX',
    'nav.codexBadge': 'ARCHIVE',
    'nav.comms': 'INTERSTELLAR COMMS',
    'nav.locked': '🔒 LOCKED',
    'nav.scenic': 'FREE VIEW',
    'nav.settings': 'SETTINGS',
    'nav.backTitle': 'TITLE',
    'nav.backHub': '← STAR CHART',
    'nav.backMainTitle': 'TITLE',
    'res.group.t0': 'T0',

    // Hub Star-Chart & Right Dock
    'hub.recordPill': '{sorties} EXTRACTIONS · {kills} KILLS',
    'hub.threatPrefix': 'THREAT: ',
    'hub.resourcePrefix': 'YIELD: ',
    'hub.lockedTitle': '🔒 CORRIDOR LOCKED',
    'hub.lockedSub': 'COMING IN FUTURE UPDATE',
    'hub.intelStatus': 'STATUS',
    'hub.intelThreat': 'HAZARDS',
    'hub.intelResource': 'RESOURCES',
    'hub.intelInhibitor': 'INHIBITOR STOCK',
    'hub.vialUnit': '{n} Vials',
    'hub.statHullShield': 'HULL / SHIELD',
    'hub.statCargoSafe': 'CARGO / SAFE-BOX',
    'hub.statWeaponMine': 'CANNON / MINING',
    'hub.statEstTime': 'EST. WINDOW',
    'hub.secUnit': '{n}s',
    'hub.warnDamaged': '⚠ {n} MODULE(S) DAMAGED — REBUILD IN LOADOUT',
    'hub.ctaSelectPrep': 'SELECT {name} · PREPARE SORTIE',
    'hub.ctaLocked': '🔒 LOCKED',
    'hub.ctaSubPrep': 'PROCEED TO LOADOUT',

    // Locked Comms View
    'comms.title': 'INTERSTELLAR COMMS',
    'comms.heroTitle': '🔒 Interstellar Comms & Card Negotiation (Locked)',
    'comms.statusLocked': 'STATUS: LOCKED',
    'comms.trustCap': 'MAX TRUST: {n}',
    'comms.affection': 'BOND: Lv.{n}',
    'comms.btnLocked': '🔒 LOCKED',
    'comms.frameHeader': '🔒 CARD FRAMEWORK PLACEHOLDER (LOCKED)',
    'comms.cardTagLocked': 'LOCKED',
    'comms.cardReserved': 'RESERVED SLOT',
    'comms.slotName': 'Card Slot {num}',
    'comms.trumpSlotName': 'Trump Slot {num}',

    // Prep Page
    'prep.title': 'SORTIE PREP',
    'prep.sub': 'LOADOUT & WAGER',
    'prep.targetBadge': '{code} · {name}',
    'prep.drydockTitle': 'STARSHIP DRYDOCK',
    'prep.statExtract': 'WARP HOLD',
    'prep.workbenchTitle': 'LOADOUT & BLUEPRINTS',
    'prep.tabModules': 'SHIP MODULES',
    'prep.tabTechs': 'ECOLOGY TECH',
    'prep.tabInhibitors': 'INHIBITOR SYNTH',
    'prep.wagerTitle': 'NEURO-INHIBITOR WAGER',
    'prep.wagerStock': 'STOCK: {n}',
    'prep.wagerReadout': 'BASE {base}s + <strong>{bonus}s</strong> = <strong>{total}s</strong>',
    'prep.btnQuickSynth': 'SYNTHESIZE',
    'prep.wagerRisk': 'KEPT ON EXTRACT · LOST ON FAIL',
    'prep.readinessModules': 'PHYSICAL MODULES',
    'prep.readinessIntact': 'ALL INTACT',
    'prep.readinessDamaged': '{n} DAMAGED',
    'prep.warnDamaged': '⚠ {n} MODULE(S) DAMAGED — REBUILD WITH T1 ON LEFT',
    'prep.ctaLaunch': 'CONFIRM LOADOUT · ENTER {name}',
    'prep.ctaLaunchSub': 'LAUNCH SORTIE',
    'prep.bpLevel': 'BP Lv.{lv}',
    'prep.modDamagedTag': 'DAMAGED · FALLBACK Lv.1 ({val} {unit})',
    'prep.btnRebuild': 'T1 REBUILD',
    'prep.btnUpgrade': 'UPGRADE Lv.{lv}',
    'prep.btnResearch': 'RESEARCH Lv.{lv}',
    'prep.maxed': 'MAXED',
    'prep.mastered': 'MASTERED',
    'prep.nextTier': 'NEXT: ',
    'prep.toastRebuild': 'Rebuilt {name} Lv.{lv}',
    'prep.synthHeader': 'INHIBITOR STOCK: {n} (+{sec}s / vial)',
    'prep.synthPerVial': '+{sec}s / vial',
    'prep.synthFromSweat': 'Synthesize +1 Inhibitor (T2 Brine)',
    'prep.synthFromCond': 'Synthesize +1 Inhibitor (T2 Condensate)',
    'prep.btnSynth': 'SYNTH +1',
    'prep.toastSynth': '+1 Neuro-Inhibitor',

    // Colony Page
    'colony.title': 'SAFE-ZONE COLONY',
    'colony.sub': 'DERMAL METROPOLIS',
    'colony.actualStage': 'ACTUAL',
    'colony.previewSuffix': '{code} (PREVIEW)',
    'colony.kpiScale': 'COLONY TIER / DEV',
    'colony.kpiYield': 'YIELD PER SORTIE',
    'colony.kpiYieldVal': '+{cr}◇ · +{ker} Keratin · +{scr} Alloy',
    'colony.kpiMarket': 'T2 LIQUIDATION',
    'colony.sellSweat': 'Brine ×1 → +32◇',
    'colony.sellCond': 'Cond ×1 → +65◇',
    'colony.btnBuild': 'CONSTRUCT',
    'colony.toastCredits': '+{n} Credits',

    // Codex Page
    'codex.title': 'ECOLOGY CODEX',
    'codex.sub': 'STARPORT ARCHIVES',
    'codex.tabMaterials': 'MATERIALS & LOOT',
    'codex.tabAlicia': 'ENTITY: ALICIA',
    'codex.tabRoche': 'ENTITY: ROCHE',
    'codex.tabForbidden': 'RESTRICTED ZONE',
    'codex.tabScale': 'SCALE [TEST]',
    'codex.countPill': 'RECORDS: {n}',
    'codex.catalogTitle': 'MATERIAL & TROPHY CATALOG',
    'codex.filterAll': 'ALL',
    'codex.filterRare': 'RARE',
    'codex.filterCurrency': 'CURRENCY',
    'codex.rareBadge': 'RARE TROPHY',
    'codex.stockOwned': 'OWNED {n}',
    'codex.specNature': 'CLASS',
    'codex.specRareDrop': 'Ultra-Rare Drop Trophy',
    'codex.specStock': 'IN STOCK',
    'codex.specTier': 'TIER',
    'codex.specSource': 'SOURCE',
    'codex.specUsage': 'PRIMARY USE',
    'codex.bioHeader': 'BIOLOGICAL PROFILE // SPECIMEN RECORD',
    'codex.dangerPrefix': 'THREAT CLASS: ',
    'codex.bracketTitle': '[{code}: {name}]',

    // Settings Modal
    'settings.title': 'SYSTEM CONFIG',
    'settings.close': 'CLOSE',
    'settings.langLabel': 'LANGUAGE / 語言',
    'settings.bgm': 'MUSIC VOLUME (BGM)',
    'settings.sfx': 'EFFECTS VOLUME (SFX)',
    'settings.muteLabel': 'MASTER MUTE',
    'settings.resetDesc': 'Reset all campaign progress and Safe-Zone save data',
    'settings.resetBtn': 'RESET SAVE',
    'settings.resetConfirm': 'CONFIRM FULL WIPE?',
    'settings.toastReset': 'Save data reset',

    // Launch & Extraction Return Countdowns
    'launch.alertTag': '▲ CAUTION // STARSHIP LAUNCH SEQUENCE ▲',
    'launch.targetLock': 'TARGET LOCK // {code} · {name}',
    'launch.marqueeTop': '▲ WARNING // LAUNCH BAY DEPRESSURIZING // STARSHIP CATAPULT ARMED // GRAVITY WELL ENTRY ▲',
    'launch.marqueeBot': '▲ ALL HANDS BRACE FOR LAUNCH // INHIBITOR INJECTION ACTIVE // CLEAR CATAPULT DECK ▲',
    'launch.chk1': 'REACTOR IGNITION',
    'launch.chk2': 'CATAPULT LOCKED',
    'launch.chk3': 'GRAVITY WELL ENTRY',
    'launch.step3': 'MAIN REACTOR IGNITION',
    'launch.step2': 'CATAPULT RAIL LOCKED',
    'launch.step1': 'GRAVITY WELL ENTRY // ENGAGE',

    'extract.alertTag': '▲ SPATIAL WARP // EXTRACTION SEQUENCE ▲',
    'extract.targetLock': 'SAFE-ZONE RETURN // {code} · {name}',
    'extract.marqueeTop': '▲ SPATIAL WARP LOCKED // SAFE-ZONE BEACON SYNC // RETURNING TO STARPORT ▲',
    'extract.marqueeBot': '▲ CARGO BAY SEALED // GRAVITY WELL BREAKAWAY // SAFE-ZONE DOCKING CLEARANCE ▲',
    'extract.chk1': 'WARP COORDS LOCKED',
    'extract.chk2': 'CONDUIT OPEN',
    'extract.chk3': 'SAFE-ZONE DOCKING',
    'extract.step3': 'LOCKING SAFE-ZONE COORDINATES',
    'extract.step2': 'OPENING SPATIAL WARP CONDUIT',
    'extract.step1': 'ENTERING SAFE-ZONE STARPORT',

    'eject.alertTag': '▲ EMERGENCY EJECT // ESCAPE POD RETURN ▲',
    'eject.targetLock': 'EMERGENCY RETURN // {code} · {name}',
    'eject.marqueeTop': '▲ EMERGENCY EJECT // ESCAPE POD LAUNCH // SAFE-BOX RECOVERY ACTIVE ▲',
    'eject.marqueeBot': '▲ ABORTING UNSTABLE SECTOR // EMERGENCY WARP BEACON // SAFE-ZONE RECOVERY ▲',
    'eject.chk1': 'POD EJECTION',
    'eject.chk2': 'SAFE-BOX SEALED',
    'eject.chk3': 'SAFE-ZONE RECOVERY',
    'eject.step3': 'ESCAPE POD EJECTION ACTIVE',
    'eject.step2': 'SECURING SAFE-BOX CARGO',
    'eject.step1': 'EMERGENCY SAFE-ZONE RECOVERY',

    // Debrief Modal
    'debrief.badgeWin': 'EXTRACTION COMPLETE',
    'debrief.badgeFail': 'EMERGENCY ESCAPE',
    'debrief.titleWin': 'All Cargo Secured at Safe-Zone Starport',
    'debrief.titleFail': 'Hull Lost · Only Safe-Box Cargo Recovered',
    'debrief.btnHub': 'RETURN TO HUB',
    'debrief.btnRetry': 'SORTIE PREP',
    'debrief.lostModules': 'Damaged physical modules (permanent blueprints kept; rebuild with T1): {list}.',
    'debrief.rescueFee': 'Salvage recovery fee deducted: {fee} Credits.',
    'debrief.inhibKept': 'Retained ({n})',
    'debrief.inhibNone': 'None Wagered',
    'debrief.inhibLost': 'Lost -{n}',
    'debrief.inhibZeroLoss': 'No Loss',
    'debrief.inhibFree': ' (+1 Lab)',
    'debrief.cellOp': 'SORTIE PAYOUT',
    'debrief.cellOpVal': '+{n} CR',
    'debrief.cellColony': 'COLONY BASE YIELD',
    'debrief.cellColonyVal': '+{cr} / +{ker}K / +{scr}A',
    'debrief.cellInhib': 'INHIBITOR WAGER',
    'debrief.cellKills': 'HOSTILES DOWN',
    'debrief.cellKillsVal': '{n}',

    // 3D HUD & Gameplay
    'hud.sector01Title': 'Barren Valley · Toe Crevice',
    'hud.sector02Title': 'Dark Forest · Hair Canopy',
    'hud.shield': 'SHD',
    'hud.hull': 'HULL',
    'hud.boost': 'THRUST',
    'hud.skillScan': 'SCAN',
    'hud.skillSalvo': 'SALVO',
    'hud.skillDash': 'DASH',
    'hud.ready': 'RDY',
    'hud.cargo': 'CARGO',
    'hud.safeBox': 'SAFE',
    'hud.cargoEmpty': 'EMPTY',
    'hud.scenicMode': 'FREE VIEW',
    'hud.scenicFps': 'FREE VIEW (FPS)',
    'hud.scenicDrone': 'FREE VIEW (DRONE)',
    'hud.awareness': 'AWARENESS {n}%',
    'hud.scenicAwareness': 'SCENIC MODE',
    'hud.moodEmergency': 'CRITICAL TREMOR',
    'hud.moodSuspicious': 'UNEASY',
    'hud.moodDoubt': 'DOUBT',
    'hud.moodCalm': 'CALM',
    'hud.btnHub': 'HUB',
    'hud.camChase': 'CHASE',
    'hud.camCockpit': 'COCKPIT',
    'hud.btnTune': 'TUNE',
    'hud.audioOn': 'AUDIO',
    'hud.audioOff': 'MUTED',
    'hud.aliciaName': 'ALICIA',
    'hud.aliciaPokeTitle': 'Listen to Alicia',
    'hud.extractKicker': 'SAFE-ZONE EXTRACTION',
    'hud.extractHold': 'HOLD INSIDE BEAM {sec}s TO WARP',
    'hud.extractIdle': 'EXTRACTION POINT: RETURN HERE WITH CARGO TO WARP',
    'hud.beaconTag': 'EXTRACT',
    'hud.landmarkKickerHot': 'ANOMALY HOTSPOT · {label}',
    'hud.landmarkKicker': 'DERELICT ZONE',
    'hud.landmarkTagHot': 'HOT · {name}',
    'hud.miningLabel': 'MINING {label}  {pct}%',
    'hud.hintSortie': '<span><kbd>WASD</kbd> Fly · <kbd>Space</kbd>/<kbd>C</kbd> Up/Down · <kbd>LMB</kbd> Steer · <kbd>RMB</kbd> Boost</span><span><kbd>Shift</kbd> Fire · <kbd>E</kbd> Mine · <kbd>X</kbd>/<kbd>Tab</kbd> Scan · <kbd>R</kbd> Salvo · <kbd>F</kbd> Dash</span>',
    'hud.hintScenic': '<span><kbd>Drag</kbd> Look · <kbd>WASD</kbd> Move · <kbd>Space</kbd>/<kbd>C</kbd> Up/Down</span><span><kbd>H</kbd> Toggle HUD · <kbd>Alt+Shift+D</kbd> Debug Panel</span>',
    'hud.coordsDf': 'SURF {dist} km · ALT Y {y} km',
    'hud.flashOn': 'Searchlight: ON (T)',
    'hud.flashOff': 'Searchlight: OFF (T)',
    'hud.debugOn': 'Debug / Tuning Mode: ON (Alt+Shift+D to hide)',
    'hud.debugOff': 'Debug / Tuning Mode: OFF',

    // Flight Alerts
    'alert.gravTitle': 'GRAVITY WELL OVERLOAD',
    'alert.gravSubS1': 'Dermal gravity pull active · Vertical thrust decaying (Use Extraction Beam to escape)',
    'alert.gravSubS2': 'Hair-pillar gravity well pulling · Stay near surface (Use Extraction Beam to escape)',
    'alert.gravMeter': 'GRAV LOAD',
    'alert.edgeTitleS1': 'UNSTABLE BOUNDARY WARNING',
    'alert.edgeSubS1': 'Unstable spatial zone ahead — turn back · Spatial shear pushing hull inward',
    'alert.edgeMeterS1': 'SHEAR LOAD',
    'alert.edgeTitleS2': 'LEAVING SAFE CORRIDOR',
    'alert.edgeSubS2': 'Entering Pheromone Dead Zone · Thrust decaying — return to safe canopy altitude',
    'alert.edgeMeterS2': 'TOXICITY',

    // Sortie Toasts & Failure Reasons
    'toast.wagerNote': ' · Wagered {n} Inhibitor(s) ({sec}s)',
    'toast.sortieStartS1': 'Hotspots: {hot}{wager} (Press X to scan contacts & veins)',
    'toast.sortieStartS2': 'Entered Dark Forest Canopy{wager} · Hotspots: {hot}',
    'toast.cargoFull': 'Cargo Full: Return to Extraction Point to warp out',
    'toast.awareHighS1': 'Awareness Rising: Crevice tremors intensifying, timer accelerated',
    'toast.awareHighS2': 'Awareness Rising: Canopy turbulence intensifying, timer accelerated',
    'toast.emergency': 'SEISMIC ALERT: Reach Extraction Point within 15 seconds!',
    'toast.pheromoneWarn': 'Pheromone Saturation: Hull defense decaying (Research Pheromone Neutralizer)',
    'toast.collision': 'Hull Impact: {label}',
    'toast.scanPulse': 'Sonar Pulse Active: Hostiles & veins revealed for {sec}s',
    'toast.relicFound': 'Recovered {label} ×{amt} (+{cr} CR)',
    'toast.acidWarn': 'Caustic Brine Burn: Research [Acid-Proof Shield Lv.1] at Starport',
    'toast.needSweatShield': 'Requires [Acid-Proof Shield Lv.1] to siphon Brine',
    'toast.needDarkBreaker': 'Requires [Void-Monolith Breaker Lv.1] to fracture',
    'toast.needCondExtractor': 'Requires [Condensate Siphon Lv.1] to extract Condensate',
    'toast.monolithBroken': 'Void Monolith Shattered: Released {amt} Void-Matter Crystal(s)',
    'toast.condBroken': 'Condensate Pod Ruptured: Released {amt} Condensate & 1 Pure Pheromone',
    'toast.enemyKillLoot': 'Destroyed {name} · +{amt} Starship Alloy',
    'toast.enemyKillFull': 'Destroyed {name} (Cargo Full)',
    'toast.reinforceS1': 'Alien reinforcement squad entering valley airspace (Press X to scan)',
    'toast.reinforceS2': 'Canopy ambush squad inbound from shadow pillars (Press X to scan)',
    'reason.abort': 'Sortie aborted mid-run. Emergency escape pod recovered Safe-Box items only.',
    'reason.timeoutS1': 'Operation window expired. Alicia shifted her toe, unleashing gale shear; escape pod ejected to Safe Zone.',
    'reason.timeoutS2': 'Operation window expired. Dense pheromone turbulence surged across the canopy; escape pod ejected to Safe Zone.',
    'reason.acid': 'Hull corroded inside caustic brine pool without adequate shielding. Escape pod ejected.',
    'reason.destroyed': 'Starship destroyed by hostile raiders. Escape pod returned with Safe-Box cargo.',
    'reason.warpWin': 'Spatial warp complete. All harvested materials and salvage delivered to Safe-Zone Starport.',

    // Enemy & Node Short Tags
    'enemy.cruiser': 'Cruiser',
    'enemy.frigateElite': 'Elite Frigate',
    'enemy.frigate': 'Frigate',
    'enemy.swarmerElite': 'Elite Swarmer',
    'enemy.swarmer': 'Swarmer',
    'enemy.drone': 'Raider',
    'node.keratin': 'Keratin Vein',
    'node.sweat': 'Brine Pool',
    'node.sweatReq': ' [Need Acid Shd]',
    'node.darkCore': 'Void Monolith',
    'node.darkCoreReq': ' [Need Breaker]',
    'node.sebum': 'Sebum Vein',
    'node.condensate': 'Condensate Pod',
    'node.condensateReq': ' [Need Siphon]',
    'node.coreCache': 'Tactical Overclock Core',
  },
};

export function t(key, vars = null) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS['zh-Hant'];
  let str = dict[key] ?? UI_STRINGS['zh-Hant'][key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function applyStaticI18n(root = document) {
  if (!root) return;
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (key) el.innerHTML = t(key);
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });
}

// =========================================================================
// 2. English Data Overlays (Sectors, Resources, Codex, Ship, Colony, Officers)
// =========================================================================
const EN_SECTORS = {
  sector_01: {
    name: 'Barren Valley',
    statusLabel: 'OPEN',
    pinLeft: true,
    pinTag: '01 Barren Valley',
    threats: 'Caustic Brine · Alien Fleet',
    resources: 'Keratin · Alloy · Brine · Void Crystal',
    launchLabel: 'LAUNCH · Barren Valley',
  },
  sector_02: {
    name: 'Dark Forest',
    statusLabel: 'OPEN',
    pinTag: '02 Dark Forest',
    threats: 'Dense Pheromone · Alien Fleet',
    resources: 'Sebum · Alloy · Condensate · Pheromone',
    launchLabel: 'LAUNCH · Dark Forest',
  },
  sector_03: {
    name: 'Sanctum of End',
    statusLabel: 'LOCKED',
    pinTag: '03 Sanctum of End',
    threats: '----',
    resources: '----',
    launchLabel: 'LOCKED',
  },
};

export function getSectorText(sec) {
  if (!sec) return sec;
  if (currentLang !== 'en') return sec;
  const ov = EN_SECTORS[sec.id];
  return ov ? { ...sec, ...ov } : sec;
}

const EN_RESOURCES = {
  credits: {
    name: 'Credits',
    short: 'CR',
    tierLabel: 'T0',
    source: 'Sortie Payout / Safe Zone / Market',
    usage: 'Universal Safe-Zone Starport Settlement Currency',
    bioFeature:
      'The universal interstellar settlement token of the Safe-Zone Starport. Beneath the suffocating shadow of the colossus, this tiny hexagonal chip keeps an entire microscopic civilization running and funds every sortie.',
  },
  inhibitors: {
    name: 'Neuro-Inhibitor',
    short: 'Inhib',
    tierLabel: 'Wager',
    source: 'Inhibitor Synthesis / Lab Ration',
    usage: 'Pre-Sortie Wager to Extend Safe Operation Window',
    bioFeature:
      'A compound agent formulated to suppress colossal pheromone interference. Loaded aboard before launch, each vial forcibly buys the crew dozens of precious seconds of lucidity—grip it tight to survive a moment longer at a god\'s feet.',
  },
  keratin: {
    name: 'Dermal Keratin',
    short: 'Keratin',
    tierLabel: 'T1',
    source: 'SECTOR 01 · Barren Valley',
    usage: 'Hull Repair / Facility Construction / Module Rebuild',
    bioFeature:
      'A foundational material harvested from Alicia\'s Barren Valley. Though merely flakes of naturally shed colossal skin, high-energy mineral veins are sintered within—forming the structural backbone for hull repairs and module reconstruction.',
  },
  sebum: {
    name: 'Sebum Resin',
    short: 'Sebum',
    tierLabel: 'T1',
    source: 'SECTOR 02 · Dark Forest',
    usage: 'Facility Upgrades / Module Refit / Strategic Fuel',
    bioFeature:
      'A core material harvested within Alicia\'s Dark Forest. This dense metabolic secretion from her dermal surface boasts extraordinary combustion efficiency and viscosity, making it prized both as starship fuel and strategic feedstock.',
  },
  scrap: {
    name: 'Starship Alloy',
    short: 'Alloy',
    tierLabel: 'T1',
    source: 'Hostile Raider Fleets & Derelicts (All Sectors)',
    usage: 'Smelting & Repair / Construction / Module Rebuild',
    bioFeature:
      'High-tensile armor plating salvaged after repelling alien raider fleets. Tempered by cosmic radiation and crushing gravitational wells, once resmelted at the Starport it becomes the shield safeguarding our own hull.',
  },
  sweat: {
    name: 'Saline Brine',
    short: 'Brine',
    tierLabel: 'T2',
    source: 'SECTOR 01 · Barren Valley Tidal Pools',
    usage: 'Neuro-Inhibitor Refining / High-Value Chemical Export',
    bioFeature:
      'A high-purity liquid extracted by venturing deep into the tidal basins of Barren Valley. Radiating faint warmth alongside fierce corrosiveness, it is an indispensable chemical reagent for synthesizing Neuro-Inhibitors.',
  },
  condensate: {
    name: 'Dark-Energy Condensate',
    short: 'Cond',
    tierLabel: 'T2',
    source: 'SECTOR 02 · Dark Forest Cryo-Mist',
    usage: 'Neuro-Inhibitor Refining / Advanced R&D / Liquidation',
    bioFeature:
      'An eerie liquid orb condensed inside the freezing mists of the Dark Forest. Rumor holds it originates from once-mighty cosmic entities captured by Alicia\'s gravity and collapsed into solid stasis at the end of their evolution. Without spatial warp technology, would we meet the exact same fate?',
  },
  darkCore: {
    name: 'Void-Matter Crystal',
    short: 'Void',
    tierLabel: 'T3',
    source: 'SECTOR 01 · Deepest Toe Crevice',
    usage: 'High-Tier Facilities / Advanced Blueprint R&D',
    bioFeature:
      'A pitch-black exotic crystal embedded in the deepest recesses between Alicia\'s toes. Believed to be the technological pinnacle of a once-advanced civilization—effortlessly crushed beneath her toes and transformed through ages of soaking in her secretions. No matter how arrogant a civilization becomes, is this all it amounts to in the end?',
  },
  pheromone: {
    name: 'Pure Pheromone',
    short: 'Phero',
    tierLabel: 'T3',
    source: 'SECTOR 02 · Deep Canopy Follicles',
    usage: 'High-Tier Facilities / Access to Higher Colossal Domains',
    bioFeature:
      'An ultra-rare substance pressurized deep within the roots of the Dark Forest. Both lethal neurotoxin and irresistible hallucinogenic allure to ordinary minds—only those who master it may unlock the threshold to the colossus\'s higher domains.',
  },
  dualVectorFoil: {
    name: 'Dual-Vector Foil',
    short: 'Foil',
    tierLabel: 'Rare Trophy',
    source: 'Defeating 2D Dimensional Remnant Beings (Ultra-Low Drop)',
    usage: 'Magnetic Field Containment / Forbidden Dimensional Study',
    bioFeature:
      'A forbidden slip dropped at an infinitesimal rate upon defeating remnant beings reduced to two dimensions. Thin as a cicada\'s wing yet locking away a bone-chilling dimensional echo, even our finest scholars cannot decipher it—able only to seal it inside a magnetic suspension frame.',
  },
};

export function getResourceText(res) {
  if (!res) return res;
  if (currentLang !== 'en') return res;
  const ov = EN_RESOURCES[res.id];
  return ov ? { ...res, ...ov } : res;
}

const EN_OFFICERS = {
  commander: { name: 'Commander', role: 'Starport Hub' },
  scientist: { name: 'Chief Engineer', role: 'Ship Refit' },
  diplomat: { name: 'Comms Officer', role: 'Interstellar Comms' },
};

export function getOfficerText(officer) {
  if (!officer || currentLang !== 'en') return officer;
  const ov = EN_OFFICERS[officer.id];
  return ov ? { ...officer, ...ov } : officer;
}

const EN_SHIP_UPGRADES = {
  hull: { name: 'Hull Armor', unit: 'HP' },
  shield: { name: 'Energy Shield', unit: 'SHD' },
  cargo: { name: 'Cargo Hold', unit: 'slots' },
  weapon: { name: 'Autocannon & Mining Laser', unit: 'DPS' },
};

export function getUpgradeText(u) {
  if (!u || currentLang !== 'en') return u;
  const ov = EN_SHIP_UPGRADES[u.id];
  return ov ? { ...u, ...ov } : u;
}

const EN_ECOLOGY_TECHS = {
  sweatShield: {
    name: 'Acid-Proof Shield',
    tierLabels: [
      'Lv.0 Uninstalled (Brine pools deal -14 HP/s; cannot harvest T2 Brine)',
      'Lv.1 Acid Coating (Reduced to -3 HP/s; unlocks T2 Brine harvesting)',
      'Lv.2 Full Immunity (0 caustic damage; +50% Brine harvesting speed)',
    ],
  },
  darkBreaker: {
    name: 'Void-Monolith Breaker',
    tierLabels: [
      'Lv.0 Uninstalled (Cannot fracture T3 Void-Matter Monoliths in crevice)',
      'Lv.1 High-Energy Cleave (Unlocks Void Monolith fracturing for T3 Crystals)',
      'Lv.2 Quantum Collapse (Rapid fracture; +1 bonus Void-Matter Crystal)',
    ],
  },
  pheromoneFilter: {
    name: 'Pheromone Neutralizer',
    tierLabels: [
      'Lv.0 Uninstalled (Dark Forest -15% speed; defense decays up to -38%)',
      'Lv.1 Molecular Scrubber (-6% drag; decay capped at 16%; trace recovery)',
      'Lv.2 Total Purification (Immune to drag & decay; +25% shield recharge)',
    ],
  },
  condensateExtractor: {
    name: 'Condensate Siphon',
    tierLabels: [
      'Lv.0 Uninstalled (Cannot siphon T2 Dark-Energy Condensate on hair scales)',
      'Lv.1 Phase Siphon (Unlocks Condensate extraction + bonus T3 Pheromone)',
      'Lv.2 Quantum Cryo-Draw (Rapid siphon; +1 extra Condensate per pod)',
    ],
  },
};

export function getTechText(tech) {
  if (!tech || currentLang !== 'en') return tech;
  const ov = EN_ECOLOGY_TECHS[tech.id];
  return ov ? { ...tech, ...ov } : tech;
}

const EN_COLONY_FACILITIES = {
  refinery: {
    name: 'Surface Refinery',
    tag: 'Base Yield',
    tierLabels: [
      'Offline',
      '+45◇ · +4 Keratin · +3 Alloy / sortie',
      '+80◇ · +7 Keratin · +5 Alloy / sortie',
      '+125◇ · +11 Keratin · +8 Alloy / sortie',
      '+180◇ · +15 Keratin · +12 Alloy / sortie',
    ],
  },
  insurance: {
    name: 'Salvage Insurance',
    tag: 'Loss Cover',
    tierLabels: [
      'Fail: lose up to 2 modules / -30◇ fee',
      'Fail: lose up to 1 module / -15◇ fee',
      'Fail: 0 modules lost / Free recovery',
      '0 modules lost · Safe-Box +2 slots',
    ],
  },
  extractorTower: {
    name: 'Extraction Accelerator',
    tag: 'Fast Warp',
    tierLabels: [
      'Warp 5.6s',
      'Warp 4.4s · Tremor -35%',
      'Warp 3.2s · Tremor -65%',
      'Warp 2.2s · Tremor -85%',
    ],
  },
  inhibitorLab: {
    name: 'Inhibitor Synthesizer',
    tag: 'Inhibitor Boost',
    tierLabels: [
      '+25s / vial',
      '+32s / vial · Synth cost -25%',
      '+40s / vial · +1 free every 2 sorties',
      '+48s / vial · +1 free every sortie',
    ],
  },
  diplomacyArchive: {
    name: 'Comms Support Center',
    tag: 'Negotiation Aid',
    tierLabels: [
      'Max Trust 80',
      'Max Trust 100 · Card Slot +1',
      'Max Trust 125 · Card Slot +2',
      'Max Trust 155 · Damage Resist +5',
    ],
  },
};

export function getFacilityText(fac) {
  if (!fac || currentLang !== 'en') return fac;
  const ov = EN_COLONY_FACILITIES[fac.id];
  return ov ? { ...fac, ...ov } : fac;
}

const EN_COLONY_STAGES = {
  1: 'Dermal Outpost',
  2: 'Orbital Foundry',
  3: 'Safe-Zone Starport',
  4: 'Symbiotic Megastructure',
};

export function getColonyStageText(stageInfo) {
  if (!stageInfo || currentLang !== 'en') return stageInfo;
  return { ...stageInfo, name: EN_COLONY_STAGES[stageInfo.stage] || stageInfo.name };
}

const EN_ALICIA_DOSSIER = {
  code: 'ENTITY PROFILE 001',
  name: 'Alicia',
  englishName: 'ENTITY // ALICIA-00',
  meta: [
    { label: 'CLASSIFICATION / SPECIES', value: 'Unknown (Non-carbon-based; cosmic-scale singular lifeform)' },
    { label: 'OBSERVED SCALE', value: 'Unmeasurable (Exceeds direct rangefinding; many scientists estimate roughly 1 AU / ~150 million km)' },
    { label: 'HUMAN HABITAT', value: 'Alicia\'s Chest Safe Zone (Granted after prolonged diplomatic negotiations)' },
  ],
  sections: [
    {
      title: 'Morphology & Biological Profile',
      body: 'People often describe a giantess as an infinitely scaled-up human woman, yet from an astrobiological standpoint she is far closer to a "living star sector"—her human resemblance is purely convergent evolution. Within all surveyed space, entities of her kind have no known natural predators; her colossal body is simultaneously the universe\'s richest vault and refuge, and its deadliest forbidden zone.',
    },
    {
      title: 'Energy Source & Feeding Habits',
      body: 'Nebulae and entire galaxies appear on her menu, yet long-term observation suggests consuming celestial bodies is little more than idle snacking. The true power source sustaining her vast form remains a mystery; across multiple dialogues, researchers speculate she draws residual energy from "other dead universes." Even humanity\'s vital spatial warp technology was reverse-engineered from studying her bodily secretions.',
    },
    {
      title: 'Dialogue, Memory & the Cost of Coexistence',
      body: '"Alicia" is merely the name she uses when speaking with humanity; we have no way of knowing whether she goes by the same name among other cosmic civilizations. The price humanity pays to maintain the Safe Zone upon her chest is frequent conversation—she appears genuinely fond of talking, and even the tiniest, most fragile civilization holds value as pleasant company so long as it speaks well.\n\nShe is fully aware of how fleeting an individual human life is, yet pays no heed to the succession of Administrators. In her eyes, so long as conversation logs, preferences, and taboos are faithfully passed down across generations, human civilization itself is one single, continuously living individual.',
    },
  ],
};

export function getAliciaDossierText(dossier) {
  if (currentLang !== 'en') return dossier;
  return { ...dossier, ...EN_ALICIA_DOSSIER };
}

const EN_ROCHE_DOSSIER = {
  code: 'ENTITY PROFILE 002',
  name: 'Roche',
  englishName: 'ENTITY // ROCHE-02 · NOCTUMBRA',
  meta: [
    { label: 'CLASSIFICATION / SPECIES', value: 'Noctumbra' },
    { label: 'OBSERVED SCALE', value: '1.8 m to 1,000 km (Variable / Unfixed)' },
    { label: 'CURRENT STATUS', value: 'Covenant Ally / Infrastructure Advisor (Severe Predatory Threat)' },
  ],
  sections: [
    {
      title: 'Nature & Morphological Traits',
      body: 'Roche is neither human nor a cosmic mother-entity of the same origin as Alicia; rather, she is a giant individual actively coalesced from a swarm-predator species whose fundamental essence is "darkness"—the Noctumbra. Living shadow-mist studded with multicolored heterochromatic eyes coils endlessly around her form. According to rare incident logs, even when she wears a standard human exo-suit as a communicative shell, cutting beneath the suit reveals nothing but churning abyssal pitch-blackness, devoid of any carbon-based flesh.',
    },
    {
      title: 'Ecological Mimicry Motive',
      body: 'Roche maintains a humanoid silhouette and adopts human-like cognition not out of affection or kinship toward humanity, but out of cold, pragmatic "ecological mimicry." Keenly observing that Alicia enjoys conversation and finds humanity amusing, Roche deliberately imitates Alicia\'s outline and human reasoning to disguise herself as a conversational individual—solely to secure permanent residency atop Alicia\'s body, the richest resource haven in the cosmos.',
    },
    {
      title: 'Residency Covenant & Frontline Advisory',
      body: 'Roche makes no effort to hide her predatory instinct to treat humans as prey. Under Alicia\'s tacit consent and residency terms, however, she is strictly bound by a "do not harm humanity" clause—putting her in a delicate alliance with the Starport where she even assists Administrators in planning Safe-Zone infrastructure with feline, languid curiosity.\n\nFrontline personnel must never forget: her friendliness rests solely on contract. Should anything feel off during colony operations—and crimson eyes with creeping black mist emerge in the darkness behind distant cold-fog ridges—keep core forcefield floodlights active at all times.',
    },
  ],
};

export function getRocheDossierText(dossier) {
  if (currentLang !== 'en') return dossier;
  return { ...dossier, ...EN_ROCHE_DOSSIER };
}

const EN_FORBIDDEN_ZONES = [
  {
    code: 'RESTRICTED FILE 002',
    name: 'Dead Zone "As Holia"',
    dangerLevel: 'TOP SECRET // ABSOLUTE NO-ENTRY',
    paragraphs: [
      'Rumor speaks of a mysterious dead zone deep across Alicia\'s surface known as "As Holia." It harbors an irresistibly vast concentration of high-energy matter, while simultaneously standing as an unimaginably lethal environmental exclusion zone.',
      'Long ago, a mighty and hubristic interstellar civilization believed its technology could secure a foothold on any corner of Alicia\'s body, and boldly petitioned to build a metropolis there. Paying them little mind, Alicia casually granted permission. Yet shortly after completing their migration, that entire civilization was annihilated without warning—by all accounts Alicia never launched a single deliberate attack; her ordinary, everyday biological processes and secretions alone erased their proud empire completely from the cosmos.',
    ],
  },
];

export function getForbiddenZonesText(list) {
  if (currentLang !== 'en') return list;
  return EN_FORBIDDEN_ZONES;
}

// =========================================================================
// 3. 3D World / Entity / Landmark / Anomaly Label Translator (Zero 3D Rewrites!)
// =========================================================================
const WORLD_LABEL_MAP = {
  // Enemies
  '遺骸寄生無人機': 'Derelict Swarmer',
  '拾荒無人艇': 'Scavenger Gunboat',
  '非法採汗護衛艦': 'Brine-Siphon Frigate',
  '暗核掠奪巡洋艦 (菁英)': 'Void-Core Cruiser (Elite)',
  // Sector 01 Landmarks & Subtitles
  '破碎衛星殘骸': 'Shattered Moonlet Wreck',
  '卡在皮紋間的碎裂衛星地殼裂縫': 'Fractured moonlet crust wedged between dermal ridges',
  '未知星海巨獸肋骨遺骸': 'Cosmic Leviathan Ribcage',
  '嵌在足底峽谷中的遠古巨獸肋骨長廊': 'Ancient leviathan rib corridor embedded in the valley',
  '失事古代星環巨拱': 'Fallen Ringworld Arch',
  '橫跨裂谷中央的斷裂軌道星環殘片': 'Broken orbital ringworld span across the central gorge',
  '擱淺星際方舟殘骸': 'Beached Interstellar Ark',
  '腰斬卡在深谷紋路中的古代運輸方舟': 'Snapped ancient transport ark wedged in the canyon',
  '未知異星甲殼遺骸': 'Petrified Titan Carapace',
  '石化深埋於東北深谷的異星巨蟲背甲': 'Fossilized alien titan shell buried in the northeast gorge',
  // Sector 02 Landmarks & Subtitles
  '毛鱗星環哨站': 'Cuticle Ring Outpost',
  '卡在巨毛鱗片懸崖上的古代星環與非法採油前哨': 'Broken orbital ring & raider oil rig clinging to hair scales',
  '懸吊星際方舟': 'Suspended Colony Ark',
  '斜插在巨毛鱗縫中的失事重型殖民運輸方舟': 'Wrecked heavy colony ark wedged between hair scale ledges',
  '纏繞巨獸骨巢': 'Entangled Leviathan Nest',
  '勾掛於陰影毛鱗之間的遠古星海巨獸肋骨殘骸': 'Ancient cosmic leviathan ribs snagged in shadow scales',
  '碎裂星核岩礁': 'Shattered Core Reef',
  '被黏稠毛脂封固在巨毛背面的碎裂行星地殼': 'Fractured planetary crust cemented in thick sebum resin',
  '高空異星甲殼巢': 'High-Canopy Carapace Nest',
  '盤踞於上層毛冠帶的石化巨蟲背甲與盜採艦據點': 'Fossilized carapace & pirate bastion high in the canopy',
  // Hot Anomaly Modifiers
  '富礦異常 · 物質產量 +1': 'Rich Vein · Material Yield +1',
  '高密度金屬殘骸 · 金屬產量加倍': 'Dense Alloy Wreck · Double Alloy Yield',
  '深空裂縫 · 高機率出現暗質奇點': 'Void Rift · High Dark-Matter Drop Rate',
  '富脂異常 · 油脂產量 +1': 'Rich Sebum Surge · Sebum Yield +1',
  '暗能潮汐 · 高機率出現暗能凝液': 'Dark-Energy Tide · High Condensate Rate',
  // Caches & Mineral Node Labels
  '破碎星核碎晶': 'Shattered Core Shard',
  '巨獸骨髓結晶': 'Leviathan Marrow Crystal',
  '古星環合金黑盒': 'Ringworld Alloy Blackbox',
  '殘骸暗質奇點': 'Derelict Void Singularity',
  '凝縮暗質膠囊': 'Condensed Void Capsule',
  '精煉毛脂桶': 'Refined Sebum Drum',
  '殘骸合金黑盒': 'Salvaged Alloy Blackbox',
  '表皮角質巨脈': 'Dermal Keratin Vein',
  '高純度腳汗滷水湖': 'High-Purity Brine Pool',
  '巨型「黑色形體」礦構': 'Colossal Void Monolith',
  '毛上油脂礦團': 'Sebum Resin Cluster',
  '暗能凝結液囊': 'Dark-Energy Condensate Pod',
  // Common Collider Names (for collision toast)
  '破碎衛星岩壁': 'Moonlet Rock Wall',
  '地殼熔岩裂脊': 'Crustal Magma Ridge',
  '衛星殘骸信標塔': 'Moonlet Beacon Mast',
  '衛星斷裂星環': 'Fractured Moonlet Ring',
  '巨獸化石肋骨': 'Leviathan Fossil Rib',
  '巨獸脊椎骨': 'Leviathan Spine',
  '古代星環巨拱': 'Ancient Ringworld Arch',
  '星環內骨架': 'Ringworld Inner Rib',
  '星環結構塊': 'Ringworld Bulkhead',
  '方舟船首殘骸': 'Ark Bow Wreckage',
  '方舟船尾殘骸': 'Ark Stern Wreckage',
  '方舟鋼梁': 'Ark Steel Girder',
  '方舟貨櫃槽': 'Ark Cargo Pod',
  '異星巨蟲甲殼': 'Alien Titan Carapace',
  '巨蟲大顎': 'Titan Mandible',
  '撤離平台': 'Extraction Pad',
  '撤離塔架': 'Extraction Pylon',
  '表皮角質礦脈': 'Keratin Ore Vein',
  '角質結晶簇': 'Keratin Crystal Cluster',
  '採礦鑽井架': 'Mining Derrick',
  '滷水湖鹽結晶岸岩': 'Brine Salt Bank',
  '地熱礦鹽煙囪': 'Geothermal Salt Chimney',
  '滷水抽吸泵': 'Brine Siphon Pump',
  '黑色形體礦構': 'Void Monolith Spire',
  '前哨平台': 'Outpost Deck',
  '前哨指揮塔': 'Outpost Command Tower',
  '毛鱗前哨平台': 'Scale Outpost Deck',
  '毛鱗前哨採油塔': 'Scale Oil Derrick',
  '卡住的戰艦殘骸': 'Wedged Warship Wreck',
  '卡住的行星碎塊': 'Wedged Planetary Fragment',
  '油脂抽採管': 'Sebum Siphon Pipe',
  '巨毛鱗壁': 'Hair Cuticle Wall',
};

export function translateWorldLabel(zhText) {
  if (!zhText || currentLang !== 'en') return zhText || '';
  if (WORLD_LABEL_MAP[zhText]) return WORLD_LABEL_MAP[zhText];
  // Handle elite prefix: `★ 拾荒無人艇 [菁英]`
  if (zhText.startsWith('★ ') && zhText.endsWith(' [菁英]')) {
    const base = zhText.slice(2, -5);
    const tr = WORLD_LABEL_MAP[base] || base;
    return `★ ${tr} [Elite]`;
  }
  return zhText;
}
