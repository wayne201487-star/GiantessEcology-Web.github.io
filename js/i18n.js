/**
 * GIANTESS ECOLOGY — Modular Localization Engine (`zh-Hant` <-> `en`)
 * Early-stage scalable i18n architecture separating UI copy, Codex records,
 * Colony/Ship registries, and 3D world labels from gameplay logic.
 * Adding future languages (e.g. `ja`, `ko`) only requires adding a locale block here.
 */

export const SUPPORTED_LANGS = ['zh-Hant', 'en', 'ja'];

let currentLang = 'zh-Hant';

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === 'en';
}

export function isJa() {
  return currentLang === 'ja';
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
    'hub.subzonesTitle': '可進入子區塊 // SUB-ZONES',
    'hub.subzoneOpen': '開放',
    'hub.subzoneLocked': '未開放',
    'hub.subzoneEmpty': '此空域尚無已測繪子區塊',
    'hub.subzoneTapHint': '點擊子區塊進入整備與詳情',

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
    'prep.drydockTitle': '哥德重型採礦巡洋艦',
    'prep.orbitHint': '拖曳旋轉視角 · 滾輪縮放',
    'prep.mountedSummary': '已掛載 {n} / 6 戰艦模組',
    'prep.statExtract': '撤離光束',
    'prep.statDash': '閃避 / 航速',
    'prep.wagerTitle': '攜帶神經抑制劑',
    'prep.wagerStock': '庫存 {n} 支',
    'prep.wagerReadout': '基礎 {base}s + <strong>{bonus}s</strong> = <strong>{total} 秒</strong>',
    'prep.wagerRisk': '出擊即消耗 · 無論成敗',
    'prep.modulesTitle': '本次出擊戰艦模組',
    'prep.modulesRisk': '可消耗裝備 · 失敗損毀',
    'prep.tierNone': '卸載',
    'prep.btnCraftToggle': '⚒ 合成',
    'prep.btnCraftDo': '合成 +1',
    'prep.toastCrafted': '已合成 {name} Lv.{lv}（庫存 +1）',
    'prep.warnNoInhib': '⚠ 未攜帶神經抑制劑（僅剩基礎滯留時間）',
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
    'codex.tabGiantess': '巨娘生態檔案',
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
    'settings.skinLabel': '愛麗西亞外觀 (基建天幕)',
    'settings.skinDefault': 'Live2D 預設',
    'settings.skinUniform': 'Live2D 制服',
    'settings.skinStatic': '靜態貼圖',
    'settings.saveCodeLabel': '存檔碼備份與轉移 (Save Code)',
    'settings.saveCodeHint': '跨裝置轉移或防止手機快取清除（含星艦與安定區進度）',
    'settings.saveCodePlaceholder': '點擊「複製存檔碼」產生，或在此貼上備份碼後點擊載入...',
    'settings.exportCodeBtn': '複製存檔碼',
    'settings.importCodeBtn': '載入存檔碼',
    'settings.importCodeConfirm': '確認覆蓋目前存檔？',
    'settings.toastCodeCopied': '已複製存檔碼（含安定區進度），可貼到記事本備份',
    'settings.toastCodeSelected': '存檔碼已產生並全選，請手動複製（Ctrl+C 或長按複製）',
    'settings.toastCodeEmpty': '請先在欄位中貼上存檔碼',
    'settings.toastCodeInvalid': '存檔碼格式錯誤或有缺字，未變更現有進度',
    'settings.toastCodeImported': '存檔碼載入成功！已還原星艦與安定區進度',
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
    'debrief.lostModules': '出擊失敗・已損毀並扣除庫存的戰艦模組：{list}。',
    'debrief.rescueFee': '已扣除打撈救援費 {fee} 信用點。',
    'debrief.inhibConsumed': '已消耗 -{n} 支',
    'debrief.inhibKept': '已消耗 -{n} 支',
    'debrief.inhibNone': '未攜帶',
    'debrief.inhibLost': '已消耗 -{n} 支',
    'debrief.inhibZeroLoss': '未攜帶',
    'debrief.inhibFree': ' (+1廠產)',
    'debrief.cellOp': '作戰結算',
    'debrief.cellOpVal': '+{n} 信用',
    'debrief.cellColony': '安定區保底',
    'debrief.cellColonyVal': '+{cr} / +{ker}皮 / +{scr}金',
    'debrief.cellInhib': '神經抑制劑',
    'debrief.cellKills': '擊毀敵艦',
    'debrief.cellKillsVal': '{n} 架',

    // 3D HUD & Gameplay
    'hud.sector01Title': '荒蕪之谷 · 趾間裂谷',
    'hud.sector02Title': '黑暗森林 · 毛冠帶',
    'hud.shield': '護盾',
    'hud.hull': '裝甲',
    'hud.boost': '推進',
    'hud.skillScan': '掃描',
    'hud.skillSalvo': '開砲',
    'hud.skillDash': '閃避',
    'hud.mobFire': '開砲',
    'hud.mobMine': '採礦',
    'hud.mobBoost': '衝刺',
    'hud.mobScan': '掃描',
    'mob.rotateTitle': '請將裝置橫放遊玩',
    'mob.rotateSub': '本系統為橫向視界優化，請旋轉螢幕進入橫屏模式以解鎖操控介面。',
    'hud.ready': '就緒',
    'hud.cargo': '貨艙',
    'hud.safeBox': '保險箱',
    'hud.cargoEmpty': '空艙',
    'hud.scenicMode': '自由觀景',
    'hud.scenicFps': '自由觀景 (FPS)',
    'hud.scenicDrone': '自由觀景 (DRONE)',
    'hud.awareness': '環境不穩定度 {n}%',
    'hud.scenicAwareness': '觀景模式',
    'hub.anomalyLabel': '環境特殊狀態',
    'prep.anomalyLabel': '空域環境狀態（出擊後刷新）',
    'toast.quakeWarn': '▲ 偵測到表皮微顫預兆（環境震盪即將發生！）',
    'toast.quakeHit': '▲ 環境震盪爆發！艦體受創並強制下壓（敵艦同受衝擊）',
    'toast.anomalyIntro': '空域環境狀態：{list}',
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
    'hud.fullscreenOn': '全螢幕',
    'hud.fullscreenOff': '退出全螢幕',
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
    'hud.hintSortie': '<span><kbd>WASD</kbd> 沿準心飛行 · <kbd>滑鼠</kbd> 準心轉向 · <kbd>左鍵</kbd> 齊射開砲 · <kbd>右鍵</kbd> 加速</span><span><kbd>E</kbd> 切換採礦 · <kbd>Space</kbd> 閃避 · <kbd>X</kbd> 掃描 · <kbd>V</kbd> 視角</span>',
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

    // Two-Stage New-Game Tutorial & Settings Replay
    'settings.replayTutDesc': '重新觀看循環簡報與飛船操控引導',
    'settings.replayTutBtn': '重播新手教學',
    'settings.toastReplayTut': '已重置教學引導',
    'tut.badge': 'SYSTEM BRIEFING // GIANTESS ECOLOGY',
    'tut.title': '3D 數十公里級星艦採礦撤離 × 天文級巨物表層據點建設',
    'tut.sub': '你將駕駛約 40 公里級重型採礦星艦深入天文級巨型觀測體「愛麗西亞（1 AU）」表層，執行資源採集、限時空間撤離與殖民地擴建',
    'tut.s1Tag': 'PHASE 01 // 空域採集與作戰',
    'tut.s1Title': '星艦開採與武裝交戰',
    'tut.s1Body': '選定空域後駕駛星艦出擊，啟動採礦光束獲取表層礦物並擊墜非法敵艦。注意：進行開採可能會提升局部環境不穩定性，進而誘發環境震盪。',
    'tut.s2Tag': 'PHASE 02 // 限時空間撤離',
    'tut.s2Title': '切入綠色撤離光束返航',
    'tut.s2Body': '每次作戰皆受限時倒數約束（可攜帶神經抑制劑延長）。務必於時限歸零前駛入綠色「撤離光束」以帶回全部物資；艦體損毀或超時僅能保留保險箱內的資源。',
    'tut.s3Tag': 'PHASE 03 // 安定區建設',
    'tut.s3Title': '殖民據點與戰艦模組整裝',
    'tut.s3Body': '返回星港後可進入「安定區經營」擴建殖民設施與產線（該模式內附獨立引導教學），並製造、裝配消耗性戰艦模組以應對高階空域。',
    'tut.btnStart': '確認簡報，進入星圖整備',
    'tut.flightTitle': '飛船操控實戰提示',
    'tut.flightClose': '跳過',
    'tut.stepMovePc': '移動滑鼠轉向準心 ＋ WASD 飛行',
    'tut.stepMoveMob': '左搖桿飛行 ＋ 右側滑動轉向視角',
    'tut.stepFirePc': '左鍵（或 R）發射全彈齊射飛彈',
    'tut.stepFireMob': '點擊右下「開砲」鈕發射齊射飛彈',
    'tut.stepMinePc': '靠近礦點按 E 鍵切換採礦光束',
    'tut.stepMineMob': '靠近礦點點擊「採礦」鈕開關光束',
    'tut.stepDashPc': 'Space 閃避 / 右鍵推進（滿載飛向綠光束撤離）',
    'tut.stepDashMob': '點擊「閃避/加速」鈕（滿載飛向綠光束撤離）',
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
    'hub.subzonesTitle': 'DEPLOYABLE SUB-ZONES',
    'hub.subzoneOpen': 'OPEN',
    'hub.subzoneLocked': 'LOCKED',
    'hub.subzoneEmpty': 'No charted sub-zones in this sector yet',
    'hub.subzoneTapHint': 'Select a sub-zone for intel & loadout',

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
    'prep.sub': 'LOADOUT & MODULES',
    'prep.targetBadge': '{code} · {name}',
    'prep.drydockTitle': 'GOTHIC MINING CRUISER',
    'prep.orbitHint': 'DRAG TO ORBIT · SCROLL ZOOM',
    'prep.mountedSummary': 'MOUNTED {n} / 6 MODULES',
    'prep.statExtract': 'WARP HOLD',
    'prep.statDash': 'DASH / SPEED',
    'prep.wagerTitle': 'NEURO-INHIBITORS',
    'prep.wagerStock': 'STOCK: {n}',
    'prep.wagerReadout': 'BASE {base}s + <strong>{bonus}s</strong> = <strong>{total}s</strong>',
    'prep.wagerRisk': 'CONSUMED ON LAUNCH (WIN OR FAIL)',
    'prep.modulesTitle': 'SORTIE SHIP MODULES',
    'prep.modulesRisk': 'CONSUMABLE · DESTROYED ON FAIL',
    'prep.tierNone': 'OFF',
    'prep.btnCraftToggle': '⚒ CRAFT',
    'prep.btnCraftDo': 'CRAFT +1',
    'prep.toastCrafted': 'Crafted {name} Lv.{lv} (+1 Stock)',
    'prep.warnNoInhib': '⚠ NO INHIBITORS LOADED (BASE WINDOW ONLY)',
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
    'codex.tabGiantess': 'GIANTESS ARCHIVE',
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
    'settings.skinLabel': 'ALICIA APPEARANCE (COLONY SKY)',
    'settings.skinDefault': 'Live2D Default',
    'settings.skinUniform': 'Live2D Uniform',
    'settings.skinStatic': 'Static Texture',
    'settings.saveCodeLabel': 'SAVE CODE BACKUP / TRANSFER',
    'settings.saveCodeHint': 'Protect against browser wipes or move progress across devices (includes Safe-Zone)',
    'settings.saveCodePlaceholder': 'Tap Copy Save Code to generate, or paste a save code here to load...',
    'settings.exportCodeBtn': 'COPY SAVE CODE',
    'settings.importCodeBtn': 'LOAD SAVE CODE',
    'settings.importCodeConfirm': 'OVERWRITE CURRENT SAVE?',
    'settings.toastCodeCopied': 'Save code copied (includes Safe-Zone). Paste into Notes to back up.',
    'settings.toastCodeSelected': 'Save code generated & selected — please copy manually.',
    'settings.toastCodeEmpty': 'Paste a save code into the box first.',
    'settings.toastCodeInvalid': 'Invalid or truncated save code. Current save untouched.',
    'settings.toastCodeImported': 'Save code loaded! Starship & Safe-Zone progress restored.',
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
    'debrief.lostModules': 'Sortie failed — equipped consumable modules destroyed (-1 stock): {list}.',
    'debrief.rescueFee': 'Salvage recovery fee deducted: {fee} Credits.',
    'debrief.inhibConsumed': 'Consumed -{n}',
    'debrief.inhibKept': 'Consumed -{n}',
    'debrief.inhibNone': 'None Used',
    'debrief.inhibLost': 'Consumed -{n}',
    'debrief.inhibZeroLoss': 'None Used',
    'debrief.inhibFree': ' (+1 Lab)',
    'debrief.cellOp': 'SORTIE PAYOUT',
    'debrief.cellOpVal': '+{n} CR',
    'debrief.cellColony': 'COLONY BASE YIELD',
    'debrief.cellColonyVal': '+{cr} / +{ker}K / +{scr}A',
    'debrief.cellInhib': 'INHIBITORS',
    'debrief.cellKills': 'HOSTILES DOWN',
    'debrief.cellKillsVal': '{n}',

    // 3D HUD & Gameplay
    'hud.sector01Title': 'Barren Valley · Toe Crevice',
    'hud.sector02Title': 'Dark Forest · Hair Canopy',
    'hud.shield': 'SHD',
    'hud.hull': 'HULL',
    'hud.boost': 'THRUST',
    'hud.skillScan': 'SCAN',
    'hud.skillSalvo': 'FIRE',
    'hud.skillDash': 'DASH',
    'hud.mobFire': 'FIRE',
    'hud.mobMine': 'MINE',
    'hud.mobBoost': 'BOOST',
    'hud.mobScan': 'SCAN',
    'mob.rotateTitle': 'ROTATE TO LANDSCAPE',
    'mob.rotateSub': 'Landscape orientation is required for cockpit & dual-stick controls.',
    'hud.ready': 'RDY',
    'hud.cargo': 'CARGO',
    'hud.safeBox': 'SAFE',
    'hud.cargoEmpty': 'EMPTY',
    'hud.scenicMode': 'FREE VIEW',
    'hud.scenicFps': 'FREE VIEW (FPS)',
    'hud.scenicDrone': 'FREE VIEW (DRONE)',
    'hud.awareness': 'INSTABILITY {n}%',
    'hud.scenicAwareness': 'SCENIC MODE',
    'hub.anomalyLabel': 'SECTOR ANOMALIES',
    'prep.anomalyLabel': 'ACTIVE ANOMALIES (CLEARED ON SORTIE)',
    'toast.quakeWarn': '▲ DERMAL MICRO-TREMOR DETECTED — QUAKE IMMINENT!',
    'toast.quakeHit': '▲ ENVIRONMENTAL QUAKE! Hull damaged & forced drop (All hostiles hit)',
    'toast.anomalyIntro': 'Sector Anomalies: {list}',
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
    'hud.fullscreenOn': 'FULLSCREEN',
    'hud.fullscreenOff': 'EXIT FULL',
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
    'hud.hintSortie': '<span><kbd>WASD</kbd> Fly · <kbd>Mouse</kbd> Aim · <kbd>LMB</kbd> Fire Salvo · <kbd>RMB</kbd> Boost</span><span><kbd>E</kbd> Mine · <kbd>Space</kbd> Dash · <kbd>X</kbd> Scan · <kbd>V</kbd> View</span>',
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

    // Two-Stage New-Game Tutorial & Settings Replay
    'settings.replayTutDesc': 'Replay core loop briefing & flight controls guide',
    'settings.replayTutBtn': 'REPLAY TUTORIAL',
    'settings.toastReplayTut': 'Tutorial guide reset',
    'tut.badge': 'SYSTEM BRIEFING // GIANTESS ECOLOGY',
    'tut.title': '3D 40-km-Class Starship Extraction × Cosmic-Scale Colony Builder',
    'tut.sub': 'Pilot a 40-km-class heavy mining cruiser across cosmic-scale entity Alicia (1 AU) — conduct surface extraction, warp out before collapse, and expand your colony.',
    'tut.s1Tag': 'PHASE 01 // EXTRACTION & COMBAT',
    'tut.s1Title': 'Surface Mining & Hostile Intercept',
    'tut.s1Body': 'Deploy into a sector to harvest mineral veins with your mining beam and neutralize hostile raiders. Caution: extraction activity elevates local environmental instability, risking seismic quakes.',
    'tut.s2Tag': 'PHASE 02 // TIMED EXTRACTION',
    'tut.s2Title': 'Enter the Green Warp Conduit',
    'tut.s2Body': 'Each sortie operates under a strict stability window (extendable via Neuro-Inhibitors). Reach the green Extraction Beam before time expires to secure all cargo; failure recovers Safe-Box slots only.',
    'tut.s3Tag': 'PHASE 03 // SAFE-ZONE COLONY',
    'tut.s3Title': 'Colony Infrastructure & Ship Modules',
    'tut.s3Body': 'Invest recovered resources in Safe-Zone Colony facilities (includes its own dedicated tutorial), and fabricate consumable ship modules for higher-risk sectors.',
    'tut.btnStart': 'CONFIRM BRIEFING · PROCEED',
    'tut.flightTitle': 'FLIGHT CONTROLS CHECKLIST',
    'tut.flightClose': 'SKIP',
    'tut.stepMovePc': 'Move mouse to aim + WASD to fly',
    'tut.stepMoveMob': 'Left stick to fly + Drag right side to aim',
    'tut.stepFirePc': 'Left Click (or R) for Homing Salvo',
    'tut.stepFireMob': 'Tap FIRE button for Homing Salvo',
    'tut.stepMinePc': 'Press E near nodes to toggle Mining Beam',
    'tut.stepMineMob': 'Tap MINE near nodes to toggle Beam',
    'tut.stepDashPc': 'Space Dash / RMB Boost (Enter Green Beam to Warp)',
    'tut.stepDashMob': 'Tap BOOST/DASH (Enter Green Beam to Warp)',
  },
  ja: {
    // Title Screen
    'title.kicker': '巨像生態計画 · 深宇宙資源採掘',
    'title.epigraph': '「我々はみな溝の底の虫けらだが、それでも星を見上げる者はいる。」',
    'title.continue': '観測を再開する',
    'title.new': '新規観測を開始',
    'title.settings': 'システム設定',
    'title.saveMeta': '出撃 {sorties} 回 · 開発度 DEV {dev}',
    'title.noSave': 'セーブデータなし',
    'title.audioOn': '音声：オン',
    'title.audioOff': '音声：ミュート',
    'title.langToggle': '言語：日本語',

    // Topbar / Shared Navigation
    'hub.subtitle': '安全区星港 · 指揮ハブ',
    'hub.reviewLocked': '🔒 遠隔通信：未開放',
    'nav.starchart': '星図 · 出撃',
    'nav.colony': '安全区拠点',
    'nav.codex': '生態図鑑',
    'nav.codexBadge': '資料',
    'nav.comms': '星間通信',
    'nav.locked': '🔒 未開放',
    'nav.scenic': '自由観覧',
    'nav.settings': '設定',
    'nav.backTitle': 'タイトルへ',
    'nav.backHub': '← 星図へ戻る',
    'nav.backMainTitle': 'タイトル',
    'res.group.t0': 'T0',

    // Hub Star-Chart & Right Dock
    'hub.recordPill': '出撃 {sorties} · 撃破 {kills}',
    'hub.threatPrefix': '脅威：',
    'hub.resourcePrefix': '産出：',
    'hub.lockedTitle': '🔒 航路未開放',
    'hub.lockedSub': '今後のアップデートで開放予定',
    'hub.intelStatus': '航路状態',
    'hub.intelThreat': '主な脅威',
    'hub.intelResource': '採掘資源',
    'hub.intelInhibitor': '抑制剤在庫',
    'hub.vialUnit': '{n} 本',
    'hub.statHullShield': '艦体 / シールド',
    'hub.statCargoSafe': '貨物 / 安全金庫',
    'hub.statWeaponMine': '機銃 / 採掘倍率',
    'hub.statEstTime': '予測稼働時間',
    'hub.secUnit': '{n} 秒',
    'hub.warnDamaged': '⚠ {n} 基のモジュールが損傷 — 整備室で再構築してください',
    'hub.ctaSelectPrep': '{name} を選択 · 出撃整備へ',
    'hub.ctaLocked': '🔒 航路未開放',
    'hub.ctaSubPrep': '出撃整備へ進む',
    'hub.subzonesTitle': '展開可能サブエリア // SUB-ZONES',
    'hub.subzoneOpen': '開放中',
    'hub.subzoneLocked': '未開放',
    'hub.subzoneEmpty': 'この空域に解放済みサブエリアはありません',
    'hub.subzoneTapHint': 'サブエリアを選択して詳細・出撃整備へ',

    // Locked Comms View
    'comms.title': '星間通信',
    'comms.heroTitle': '🔒 星間通信・カード交渉（未開放）',
    'comms.statusLocked': '状態：未開放',
    'comms.trustCap': '信頼上限：{n}',
    'comms.affection': '好感度：Lv.{n}',
    'comms.btnLocked': '🔒 未開放',
    'comms.frameHeader': '🔒 交渉カード枠（未開放）',
    'comms.cardTagLocked': '未開放',
    'comms.cardReserved': '予約スロット',
    'comms.slotName': '交渉枠 {num}',
    'comms.trumpSlotName': '切り札枠 {num}',

    // Prep Page
    'prep.title': '出撃整備',
    'prep.sub': '艦載装備 ＆ モジュール',
    'prep.targetBadge': '{code} · {name}',
    'prep.drydockTitle': 'ゴシック採掘巡洋艦',
    'prep.orbitHint': 'ドラッグで回転 · ホイールで拡大縮小',
    'prep.mountedSummary': '搭載中 {n} / 6 モジュール',
    'prep.statExtract': 'ワープ保持',
    'prep.statDash': 'ダッシュ / 航速',
    'prep.wagerTitle': '神経抑制剤',
    'prep.wagerStock': '在庫：{n} 本',
    'prep.wagerReadout': '基本 {base} 秒 + <strong>{bonus} 秒</strong> = <strong>{total} 秒</strong>',
    'prep.wagerRisk': '出撃時に消費（成否を問わず）',
    'prep.modulesTitle': '艦載消耗モジュール',
    'prep.modulesRisk': '消耗品 · 失敗時に損傷消失',
    'prep.tierNone': '未装備',
    'prep.btnCraftToggle': '⚒ 製造',
    'prep.btnCraftDo': '+1 製造',
    'prep.toastCrafted': '{name} Lv.{lv} を製造しました（在庫 +1）',
    'prep.warnNoInhib': '⚠ 抑制剤未搭載（基本時間のみ）',
    'prep.ctaLaunch': '装備確定 · {name} へ進入',
    'prep.ctaLaunchSub': '出撃開始',
    'prep.bpLevel': '設計図 Lv.{lv}',
    'prep.modDamagedTag': '損傷 · Lv.1 相当で稼働 ({val} {unit})',
    'prep.btnRebuild': 'T1 再構築',
    'prep.btnUpgrade': '強化 Lv.{lv}',
    'prep.btnResearch': '研究 Lv.{lv}',
    'prep.maxed': '最大強化',
    'prep.mastered': '研究完了',
    'prep.nextTier': '次段階：',
    'prep.toastRebuild': '{name} Lv.{lv} を再構築しました',
    'prep.synthHeader': '抑制剤在庫：{n} 本（+{sec} 秒/本）',
    'prep.synthPerVial': '+{sec} 秒/本',
    'prep.synthFromSweat': '抑制剤 +1 合成（T2 高濃度塩水）',
    'prep.synthFromCond': '抑制剤 +1 合成（T2 暗能凝縮液）',
    'prep.btnSynth': '+1 合成',
    'prep.toastSynth': '神経抑制剤 +1',

    // Colony Page
    'colony.title': '安全区拠点',
    'colony.sub': '表皮都市',
    'colony.actualStage': '現在段階',
    'colony.previewSuffix': '{code}（プレビュー）',
    'colony.kpiScale': '拠点規模 / 開発度',
    'colony.kpiYield': '出撃ごとの基礎収入',
    'colony.kpiYieldVal': '+{cr}◇ · +{ker} 角質 · +{scr} 合金',
    'colony.kpiMarket': 'T2 資源換金',
    'colony.sellSweat': '塩水 ×1 → +32◇',
    'colony.sellCond': '凝縮液 ×1 → +65◇',
    'colony.btnBuild': '建造',
    'colony.toastCredits': '+{n} クレジット',

    // Codex Page
    'codex.title': '生態図鑑',
    'codex.sub': '星港アーカイブ',
    'codex.tabMaterials': '物質・戦利品',
    'codex.tabGiantess': '巨大娘生態ファイル',
    'codex.tabAlicia': '観測体：アリシア',
    'codex.tabRoche': '観測体：ロシェ',
    'codex.tabForbidden': '絶対禁区',
    'codex.tabScale': '縮尺比較 [TEST]',
    'codex.countPill': '収録：{n} 件',
    'codex.catalogTitle': '物質・希少標本カタログ',
    'codex.filterAll': 'すべて',
    'codex.filterRare': '希少',
    'codex.filterCurrency': '通貨',
    'codex.rareBadge': '希少戦利品',
    'codex.stockOwned': '所持 {n}',
    'codex.specNature': '分類',
    'codex.specRareDrop': '極低確率ドロップ標本',
    'codex.specStock': '現在在庫',
    'codex.specTier': '階層',
    'codex.specSource': '主な産出地',
    'codex.specUsage': '主な用途',
    'codex.bioHeader': '生体生態記録 // SPECIMEN RECORD',
    'codex.dangerPrefix': '危険度：',
    'codex.bracketTitle': '【{code}：{name}】',

    // Settings Modal
    'settings.title': 'システム設定 · SYSTEM CONFIG',
    'settings.close': '閉じる',
    'settings.langLabel': '表示言語 (Language)',
    'settings.bgm': 'BGM 音量',
    'settings.sfx': '効果音 (SFX) 音量',
    'settings.muteLabel': '全体ミュート',
    'settings.skinLabel': 'アリシア外観（拠点空域）',
    'settings.skinDefault': 'Live2D 通常服',
    'settings.skinUniform': 'Live2D 制服',
    'settings.skinStatic': '静的テクスチャ',
    'settings.saveCodeLabel': 'セーブコード出力・引継ぎ (Save Code)',
    'settings.saveCodeHint': '端末間移行やキャッシュ消去対策（星艦・安全区拠点データ込み）',
    'settings.saveCodePlaceholder': '「コードをコピー」で生成、またはここに貼り付けて「読み込む」...',
    'settings.exportCodeBtn': 'コードをコピー',
    'settings.importCodeBtn': 'コードを読み込む',
    'settings.importCodeConfirm': '現在のデータを上書きしますか？',
    'settings.toastCodeCopied': 'セーブコードをコピーしました（拠点データ込み）。メモ帳等に保存してください。',
    'settings.toastCodeSelected': 'セーブコードを生成・選択しました。手動でコピーしてください。',
    'settings.toastCodeEmpty': '先にセーブコードを貼り付けてください。',
    'settings.toastCodeInvalid': 'セーブコードの形式不正または欠損です。現在のデータは保持されました。',
    'settings.toastCodeImported': 'セーブコードを読み込みました！星艦・拠点データを復元完了。',
    'settings.resetDesc': 'すべての進行状況と安全区拠点データを初期化',
    'settings.resetBtn': 'データ初期化',
    'settings.resetConfirm': '本当に初期化しますか？',
    'settings.toastReset': 'セーブデータを初期化しました',

    // Launch & Extraction Return Countdowns
    'launch.alertTag': '▲ CAUTION // 宇宙艦発進シーケンス ▲',
    'launch.targetLock': '目標ロック // {code} · {name}',
    'launch.marqueeTop': '▲ 警告 // 発進ドック減圧中 // 電磁カタパルト充填完了 // 重力井戸進入準備 ▲',
    'launch.marqueeBot': '▲ 全員衝撃に備えよ // 神経抑制剤注入作動 // カタパルト甲板退避 ▲',
    'launch.chk1': '主炉点火',
    'launch.chk2': 'カタパルト固定',
    'launch.chk3': '重力井戸進入',
    'launch.step3': '主反応炉 点火完了',
    'launch.step2': '電磁カタパルト 射出準備',
    'launch.step1': '重力井戸へ突入 // 発進',

    'extract.alertTag': '▲ SPATIAL WARP // 空間ワープ帰還シーケンス ▲',
    'extract.targetLock': '安全区帰還 // {code} · {name}',
    'extract.marqueeTop': '▲ 空間座標ロック完了 // 安全区ビーコン同期 // 星港へ帰投中 ▲',
    'extract.marqueeBot': '▲ 貨物倉密閉 // 重力圏離脱完了 // 安全区ドック着艦許可 ▲',
    'extract.chk1': '座標ロック',
    'extract.chk2': 'ワープ航路開放',
    'extract.chk3': '安全区ドッキング',
    'extract.step3': '安全区座標をロック中',
    'extract.step2': '空間ワープ通路を開放',
    'extract.step1': '安全区星港へ帰還完了',

    'eject.alertTag': '▲ EMERGENCY EJECT // 緊急脱出ポッド帰還 ▲',
    'eject.targetLock': '緊急帰還 // {code} · {name}',
    'eject.marqueeTop': '▲ 緊急脱出 // 脱出ポッド射出 // 安全金庫のみ回収作動 ▲',
    'eject.marqueeBot': '▲ 不安定域より緊急離脱 // 緊急ワープビーコン // 安全区へ強制回収 ▲',
    'eject.chk1': 'ポッド射出',
    'eject.chk2': '安全金庫密閉',
    'eject.chk3': '安全区回収',
    'eject.step3': '緊急脱出ポッド射出作動',
    'eject.step2': '安全金庫貨物を保護中',
    'eject.step1': '安全区へ緊急回収完了',

    // Debrief Modal
    'debrief.badgeWin': '採掘帰還成功',
    'debrief.badgeFail': '緊急脱出帰還',
    'debrief.titleWin': '全貨物を安全区星港へ搬入完了',
    'debrief.titleFail': '艦体喪失 · 安全金庫の貨物のみ回収',
    'debrief.btnHub': '星港ハブへ戻る',
    'debrief.btnRetry': '出撃整備へ',
    'debrief.lostModules': '出撃失敗 — 搭載中の消耗モジュールが破損しました（在庫 -1）：{list}。',
    'debrief.rescueFee': '緊急サルベージ費用を徴収しました：{fee} クレジット。',
    'debrief.inhibConsumed': '消費 -{n}',
    'debrief.inhibKept': '消費 -{n}',
    'debrief.inhibNone': '未使用',
    'debrief.inhibLost': '消費 -{n}',
    'debrief.inhibZeroLoss': '未使用',
    'debrief.inhibFree': '（研究所 +1）',
    'debrief.cellOp': '出撃報酬',
    'debrief.cellOpVal': '+{n} CR',
    'debrief.cellColony': '拠点基礎産出',
    'debrief.cellColonyVal': '+{cr} / +{ker}角 / +{scr}合',
    'debrief.cellInhib': '神経抑制剤',
    'debrief.cellKills': '敵艦撃破数',
    'debrief.cellKillsVal': '{n}',

    // 3D HUD & Gameplay
    'hud.sector01Title': '荒廃の谷 · 足指の隙間',
    'hud.sector02Title': '黑暗森林 · 巨毛樹冠',
    'hud.shield': 'SHD',
    'hud.hull': 'HULL',
    'hud.boost': '推進',
    'hud.skillScan': '索敵',
    'hud.skillSalvo': '斉射',
    'hud.skillDash': '回避',
    'hud.mobFire': '斉射',
    'hud.mobMine': '採掘',
    'hud.mobBoost': '加速',
    'hud.mobScan': '索敵',
    'mob.rotateTitle': '画面を横向きにしてください',
    'mob.rotateSub': '操縦 HUD とデュアルスティック操作には横画面が必要です。',
    'hud.ready': '準備完了',
    'hud.cargo': '貨物倉',
    'hud.safeBox': '安全金庫',
    'hud.cargoEmpty': '空',
    'hud.scenicMode': '自由観覧',
    'hud.scenicFps': '自由観覧 (FPS)',
    'hud.scenicDrone': '自由観覧 (ドローン)',
    'hud.awareness': '環境不安定度 {n}%',
    'hud.scenicAwareness': '観覧モード',
    'hub.anomalyLabel': '空域異常',
    'prep.anomalyLabel': '今回の異常状態（出撃後に更新）',
    'toast.quakeWarn': '▲ 表皮微振動を検知 — 間もなく局地振動が発生！',
    'toast.quakeHit': '▲ 環境振動発生！艦体損傷・強制ドロップ（全敵艦にもダメージ）',
    'toast.anomalyIntro': '空域異常：{list}',
    'hud.moodEmergency': '劇烈振動',
    'hud.moodSuspicious': '不安',
    'hud.moodDoubt': '困惑',
    'hud.moodCalm': '平穏',
    'hud.btnHub': '帰港',
    'hud.camChase': '追尾',
    'hud.camCockpit': '艦橋',
    'hud.btnTune': '調整',
    'hud.audioOn': '音声',
    'hud.audioOff': '消音',
    'hud.fullscreenOn': '全画面',
    'hud.fullscreenOff': '解除',
    'hud.aliciaName': 'アリシア',
    'hud.aliciaPokeTitle': 'アリシアの気配を聴く',
    'hud.extractKicker': '安全区帰還ビーム',
    'hud.extractHold': 'ビーム内で {sec} 秒待機してワープ',
    'hud.extractIdle': '撤収地点：貨物を積載してここへ戻ると帰還可能',
    'hud.beaconTag': '撤収',
    'hud.landmarkKickerHot': '高資源ホットスポット · {label}',
    'hud.landmarkKicker': '廃墟残骸域',
    'hud.landmarkTagHot': '高資源 · {name}',
    'hud.miningLabel': '採掘中 {label}  {pct}%',
    'hud.hintSortie': '<span><kbd>WASD</kbd> 飛行 · <kbd>マウス</kbd> 照準 · <kbd>左クリック</kbd> 全弾斉射 · <kbd>右クリック</kbd> 加速</span><span><kbd>E</kbd> 採掘 · <kbd>Space</kbd> 回避 · <kbd>X</kbd> 索敵 · <kbd>V</kbd> 視点</span>',
    'hud.hintScenic': '<span><kbd>ドラッグ</kbd> 視点 · <kbd>WASD</kbd> 移動 · <kbd>Space</kbd>/<kbd>C</kbd> 上昇/下降</span><span><kbd>H</kbd> UI表示切替 · <kbd>Alt+Shift+D</kbd> デバッグ</span>',
    'hud.coordsDf': '表皮距離 {dist} km · 高度 Y {y} km',
    'hud.flashOn': '探照灯：オン (T)',
    'hud.flashOff': '探照灯：オフ (T)',
    'hud.debugOn': 'デバッグ調整モード：オン (Alt+Shift+D で非表示)',
    'hud.debugOff': 'デバッグ調整モード：オフ',

    // Flight Alerts
    'alert.gravTitle': '重力井戸過負荷',
    'alert.gravSubS1': '表皮重力場の干渉を検知 · 上昇推力低下（撤収ビームで離脱してください）',
    'alert.gravSubS2': '巨毛重力井戸が艦体を牽引中 · 低空を維持（撤収ビームで離脱）',
    'alert.gravMeter': '重力負荷',
    'alert.edgeTitleS1': '不安定境界警告',
    'alert.edgeSubS1': '前方空間が不安定です — 反転してください · 空間剪断力で押し戻されています',
    'alert.edgeMeterS1': '剪断負荷',
    'alert.edgeTitleS2': '安全空域外',
    'alert.edgeSubS2': '高濃度フェロモン死域に進入 · 推力減衰中 — 安全樹冠高度へ戻ってください',
    'alert.edgeMeterS2': '毒性濃度',

    // Sortie Toasts & Failure Reasons
    'toast.wagerNote': ' · 抑制剤 {n} 本投入 (+{sec} 秒)',
    'toast.sortieStartS1': '高資源帯：{hot}{wager}（X キーで敵艦と鉱脈をスキャン）',
    'toast.sortieStartS2': '黑暗森林樹冠域へ進入{wager} · 高資源帯：{hot}',
    'toast.cargoFull': '貨物倉が満杯です：撤収地点へ戻りワープ帰還してください',
    'toast.awareHighS1': '警戒上昇：足指隙間の振動が増大、時間経過が加速しています',
    'toast.awareHighS2': '警戒上昇：黑暗森林の気流乱流が増大、時間経過が加速しています',
    'toast.emergency': '緊急振動警報：15 秒以内に撤収地点へ到達してください！',
    'toast.pheromoneWarn': 'フェロモン飽和警告：防御力が低下中（フェロモン中和装置の研究を推奨）',
    'toast.collision': '艦体衝突：{label}',
    'toast.scanPulse': 'ソナーパルス発動：敵艦と鉱脈を {sec} 秒間マーク',
    'toast.relicFound': '{label} ×{amt} を回収 (+{cr} CR)',
    'toast.acidWarn': '強酸塩水による腐食損傷：星港で【耐酸腐食シールド Lv.1】を研究してください',
    'toast.needSweatShield': '塩水採掘には【耐酸腐食シールド Lv.1】が必要です',
    'toast.needDarkBreaker': '破砕には【暗質岩破砕装置 Lv.1】が必要です',
    'toast.needCondExtractor': '凝縮液抽出には【凝縮液サイフォン Lv.1】が必要です',
    'toast.monolithBroken': '暗質鉱構を破砕：黒色結晶 ×{amt} を放出',
    'toast.condBroken': '凝縮液嚢を破砕：暗能凝縮液 ×{amt} ＆ 純粋フェロモン ×1 を放出',
    'toast.enemyKillLoot': '{name} を撃破 · 星艦合金 +{amt}',
    'toast.enemyKillFull': '{name} を撃破（貨物倉満杯）',
    'toast.reinforceS1': '異星増援部隊が渓谷空域に進入（X キーでスキャン）',
    'toast.reinforceS2': '陰影毛柱より伏兵部隊が接近中（X キーでスキャン）',
    'reason.abort': '作戦を途中で中断しました。緊急脱出ポッドが安全金庫の貨物のみ回収しました。',
    'reason.timeoutS1': '作戦限界時間超過。アリシアが足指を動かし空間乱流が発生、脱出ポッドで安全区へ帰還しました。',
    'reason.timeoutS2': '作戦限界時間超過。高濃度フェロモン乱流が樹冠を覆い、脱出ポッドで安全区へ緊急離脱しました。',
    'reason.acid': '十分な耐酸防御なしに強酸塩水池へ進入し、艦体が腐食破損しました。脱出ポッドで帰還。',
    'reason.destroyed': '敵襲により艦体が大破しました。脱出ポッドが安全金庫の貨物のみ回収して帰還。',
    'reason.warpWin': '空間ワープ完了。回収した全資源と戦利品を安全区星港へ無事に搬入しました。',

    // Enemy & Node Short Tags
    'enemy.cruiser': '巡洋艦',
    'enemy.frigateElite': '精鋭護衛艦',
    'enemy.frigate': '護衛艦',
    'enemy.swarmerElite': '精鋭無人機',
    'enemy.swarmer': '無人機',
    'enemy.drone': '襲撃艇',
    'node.keratin': '角質鉱脈',
    'node.sweat': '塩水池',
    'node.sweatReq': ' [耐酸シールド要]',
    'node.darkCore': '暗質鉱構',
    'node.darkCoreReq': ' [破砕装置要]',
    'node.sebum': '皮脂鉱脈',
    'node.condensate': '凝縮液嚢',
    'node.condensateReq': ' [サイフォン要]',
    'node.coreCache': '戦術過負荷コア',

    // Two-Stage New-Game Tutorial & Settings Replay
    'settings.replayTutDesc': 'ゲームループ説明と操縦ガイドを再生します',
    'settings.replayTutBtn': 'チュートリアル再生',
    'settings.toastReplayTut': 'チュートリアルを再開しました',
    'tut.badge': 'SYSTEM BRIEFING // GIANTESS ECOLOGY',
    'tut.title': '3D 数十キロ級星艦採掘脱出 × 天文級巨体表層コロニー開拓',
    'tut.sub': '全長約 40 km 級の重型採掘巡洋艦を操縦し、天文級巨体「アリシア（1 AU）」の表層へ降下。資源採掘・時間内離脱・拠点拡張を遂行せよ。',
    'tut.s1Tag': 'PHASE 01 // 採掘と交戦',
    'tut.s1Title': '表層採掘と敵性艦艇の迎撃',
    'tut.s1Body': '空域へ出撃し、採掘ビームで資源を回収しつつ敵性艦艇を撃破します。注意：採掘作業により局所的な環境不安定度が上昇し、環境振動を引き起こす可能性があります。',
    'tut.s2Tag': 'PHASE 02 // 時間内ワープ帰還',
    'tut.s2Title': '緑色の脱出光柱へ突入せよ',
    'tut.s2Body': '各作戦には安定限界時間が設定されています（神経抑制剤で延長可能）。時間切れ前に緑色の「脱出ビーム」へ進入すれば全物資を持ち帰れます（失敗時は安全金庫分のみ保護）。',
    'tut.s3Tag': 'PHASE 03 // 安全区開拓',
    'tut.s3Title': '殖民拠点拡張と艦載モジュール整備',
    'tut.s3Body': '帰還後は「安全区経営」で拠点施設や生産ラインを拡張し（専用チュートリアル内蔵）、高脅威空域に備えて消耗型モジュールを製造・装備できます。',
    'tut.btnStart': 'ブリーフィング確認・星図へ進む',
    'tut.flightTitle': '艦艇操縦チェックリスト',
    'tut.flightClose': '閉じる',
    'tut.stepMovePc': 'マウスで照準移動 ＋ WASDで飛行',
    'tut.stepMoveMob': '左スティックで飛行 ＋ 右側スワイプで照準',
    'tut.stepFirePc': '左クリック（または R）で一斉ミサイル',
    'tut.stepFireMob': '右下の「発射」ボタンで一斉ミサイル',
    'tut.stepMinePc': '鉱脈付近で E キー押下（採掘ビーム切替）',
    'tut.stepMineMob': '鉱脈付近で「採掘」ボタン（ビーム切替）',
    'tut.stepDashPc': 'Space 回避 / 右クリック加速（緑の光柱で帰還）',
    'tut.stepDashMob': '「回避/加速」ボタン（緑の光柱で帰還）',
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

const JA_SECTORS = {
  sector_01: {
    name: '荒廃の谷',
    statusLabel: '開放中',
    pinLeft: true,
    pinTag: '01 荒廃の谷',
    threats: '強酸塩水 · 異星艦隊',
    resources: '角質 · 合金 · 塩水 · 暗質結晶',
    launchLabel: '出撃 · 荒廃の谷',
  },
  sector_02: {
    name: '黑暗森林',
    statusLabel: '開放中',
    pinTag: '02 黑暗森林',
    threats: '高濃度フェロモン · 異星艦隊',
    resources: '皮脂 · 合金 · 凝縮液 · フェロモン',
    launchLabel: '出撃 · 黑暗森林',
  },
  sector_03: {
    name: '終焉の聖域',
    statusLabel: '未開放',
    pinTag: '03 終焉の聖域',
    threats: '----',
    resources: '----',
    launchLabel: '未開放',
  },
};

function _pickOverlay(enMap, jaMap, key) {
  if (currentLang === 'en') return enMap?.[key];
  if (currentLang === 'ja') return jaMap?.[key];
  return null;
}

export function getSectorText(sec) {
  if (!sec) return sec;
  const ov = _pickOverlay(EN_SECTORS, JA_SECTORS, sec.id);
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
      'The universal interstellar settlement token of the Safe-Zone Starport. Beneath the suffocating shadow of the cosmic colossus, this hexagonal chip keeps an entire frontier civilization running and funds every sortie.',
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

const JA_RESOURCES = {
  credits: {
    name: '星港クレジット',
    short: 'CR',
    tierLabel: 'T0',
    source: '出撃報酬 / 安全区 / 換金市場',
    usage: '安全区星港の汎用決済通貨',
    bioFeature:
      '安全区星港で流通する汎用決済トークン。巨像の圧倒的な影の下、この極小の六角チップが人類の微小文明とすべての出撃任務を支えている。',
  },
  inhibitors: {
    name: '神経抑制剤',
    short: '抑制剤',
    tierLabel: '投入品',
    source: '抑制剤合成 / 研究所配給',
    usage: '出撃前に投入し安全稼働時間を延長する',
    bioFeature:
      '巨像のフェロモン干渉を抑制する複合薬剤。発進前に艦載することで、搭乗員に数十秒の貴重な覚醒時間を確保する――神の足元で一瞬でも長く生き延びるための命綱。',
  },
  keratin: {
    name: '表皮角質',
    short: '角質',
    tierLabel: 'T1',
    source: 'SECTOR 01 · 荒廃の谷',
    usage: '艦体修復 / 拠点建造 / モジュール再構築',
    bioFeature:
      'アリシアの荒廃の谷で採取される基礎資材。自然に剥離した巨像の表皮片に過ぎないが、内部に高エネルギー鉱脈が焼結されており、艦体補修と拠点建造の骨格となる。',
  },
  sebum: {
    name: '毛上油脂',
    short: '油脂',
    tierLabel: 'T1',
    source: 'SECTOR 02 · 黑暗森林',
    usage: '拠点強化 / モジュール改造 / 戦略燃料',
    bioFeature:
      'アリシアの黑暗森林で採取される主要資材。巨像の表皮代謝による高密度分泌物であり、極めて高い燃焼効率と粘性を持つため、宇宙艦の燃料兼戦略原料として重宝される。',
  },
  scrap: {
    name: '星艦合金',
    short: '合金',
    tierLabel: 'T1',
    source: '敵性襲撃艦隊 ＆ 残骸域（全宙域）',
    usage: '精錬補修 / 施設建造 / モジュール再構築',
    bioFeature:
      '異星襲撃艦隊を撃破して回収した高強度装甲片。宇宙放射線と強大な重力井戸で鍛えられた金属は、星港で再精錬され我々の艦体を守る盾となる。',
  },
  sweat: {
    name: '高濃度塩水',
    short: '塩水',
    tierLabel: 'T2',
    source: 'SECTOR 01 · 荒廃の谷 潮汐池',
    usage: '神経抑制剤精製 / 高価値化学貿易',
    bioFeature:
      '荒廃の谷の潮汐盆地深部から抽出される高純度液体。微かな温もりと強烈な腐食性を併せ持ち、神経抑制剤の合成に不可欠な化学試薬である。',
  },
  condensate: {
    name: '暗能凝縮液',
    short: '凝縮液',
    tierLabel: 'T2',
    source: 'SECTOR 02 · 黑暗森林 極冷霧帯',
    usage: '神経抑制剤精製 / 先端研究 / 換金',
    bioFeature:
      '黑暗森林の極冷霧の中で凝縮する不気味な液球。かつてアリシアの重力に捕らわれた宇宙存在が進化の果てに崩壊した残滓とも噂される。ワープ技術がなければ我々も同じ末路を辿るのか？',
  },
  darkCore: {
    name: '暗質結晶',
    short: '暗質',
    tierLabel: 'T3',
    source: 'SECTOR 01 · 足指最深部の隙間',
    usage: '高階拠点施設 / 先端設計図研究',
    bioFeature:
      'アリシアの足指最深部に埋もれた漆黒の異質結晶。かつて栄えた星間文明の技術の結晶が、彼女の足元で容易く砕かれ、分泌物に浸り変質した姿とされる。',
  },
  pheromone: {
    name: '純粋フェロモン',
    short: 'フェロモン',
    tierLabel: 'T3',
    source: 'SECTOR 02 · 深層毛根帯',
    usage: '高階拠点施設 / 上位巨像領域への進入資格',
    bioFeature:
      '黑暗森林の根元深部で高圧結晶化した超希少物質。常人にとっては致死性の神経毒かつ抗いがたい幻覚物質であり、これを制する者のみが巨像のさらなる深域へ踏み込める。',
  },
  dualVectorFoil: {
    name: '二向箔',
    short: '二向箔',
    tierLabel: '希少戦利品',
    source: '二次元残存生命体の撃破（極低確率）',
    usage: '磁場封存展示 / 禁忌次元研究',
    bioFeature:
      '二次元へと落とし込められた残存存在を撃破した際、極稀に落下する禁忌の薄片。蝉の羽より薄く、戦慄すべき次元の残響を封じ込めている。学者にも解読不能で、磁気浮遊枠に封印するしかない。',
  },
};

export function getResourceText(res) {
  if (!res) return res;
  const ov = _pickOverlay(EN_RESOURCES, JA_RESOURCES, res.id);
  return ov ? { ...res, ...ov } : res;
}

const EN_OFFICERS = {
  commander: { name: 'Commander', role: 'Starport Hub' },
  scientist: { name: 'Chief Engineer', role: 'Ship Refit' },
  diplomat: { name: 'Comms Officer', role: 'Interstellar Comms' },
};

const JA_OFFICERS = {
  commander: { name: '総司令官', role: '星港ハブ' },
  scientist: { name: '主任技師', role: '艦艇改修' },
  diplomat: { name: '星間通信官', role: '星間通信' },
};

export function getOfficerText(officer) {
  if (!officer) return officer;
  const ov = _pickOverlay(EN_OFFICERS, JA_OFFICERS, officer.id);
  return ov ? { ...officer, ...ov } : officer;
}

const EN_SHIP_UPGRADES = {
  hull: { name: 'Hull Armor', unit: 'HP' },
  shield: { name: 'Energy Shield', unit: 'SHD' },
  cargo: { name: 'Cargo Hold', unit: 'slots' },
  weapon: { name: 'Autocannon & Mining Laser', unit: 'DPS' },
};

const JA_SHIP_UPGRADES = {
  hull: { name: '艦体装甲', unit: 'HP' },
  shield: { name: 'エネルギーシールド', unit: 'SHD' },
  cargo: { name: '貨物倉容量', unit: '枠' },
  weapon: { name: '機銃＆採掘レーザー', unit: 'DPS' },
};

export function getUpgradeText(u) {
  if (!u) return u;
  const ov = _pickOverlay(EN_SHIP_UPGRADES, JA_SHIP_UPGRADES, u.id);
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

const JA_ECOLOGY_TECHS = {
  sweatShield: {
    name: '耐酸腐食シールド',
    tierLabels: [
      'Lv.0 未搭載（塩水池で -14 HP/秒、T2 塩水採掘不可）',
      'Lv.1 耐酸被膜（-3 HP/秒へ軽減、T2 塩水採掘開放）',
      'Lv.2 完全免疫（腐食ダメージ 0、塩水採掘速度 +50%）',
    ],
  },
  darkBreaker: {
    name: '暗質岩破砕装置',
    tierLabels: [
      'Lv.0 未搭載（足指隙間深部の T3 暗質鉱構を破砕不可）',
      'Lv.1 高エネルギー切断（暗質鉱構を破砕し T3 暗質結晶を獲得）',
      'Lv.2 量子崩壊（高速破砕＋暗質結晶追加 +1）',
    ],
  },
  pheromoneFilter: {
    name: 'フェロモン中和装置',
    tierLabels: [
      'Lv.0 未搭載（黑暗森林で航速 -15%、防御最大 -38% 低下）',
      'Lv.1 分子浄化（減速 -6%、防御低下上限 16%、微量回復）',
      'Lv.2 完全浄化（減速と防御低下を無効化、シールド回復 +25%）',
    ],
  },
  condensateExtractor: {
    name: '凝縮液サイフォン',
    tierLabels: [
      'Lv.0 未搭載（巨毛鱗片上の T2 暗能凝縮液を抽出不可）',
      'Lv.1 位相吸引（暗能凝縮液の抽出開放＋T3 フェロモン副産物）',
      'Lv.2 量子低温抽出（高速抽出＋凝縮液追加 +1）',
    ],
  },
};

export function getTechText(tech) {
  if (!tech) return tech;
  const ov = _pickOverlay(EN_ECOLOGY_TECHS, JA_ECOLOGY_TECHS, tech.id);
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
    tag: 'Fast Warp & Quake Damp',
    tierLabels: [
      'Warp 5.6s · Quake DMG 100%',
      'Warp 4.4s · Quake DMG -35%',
      'Warp 3.2s · Quake DMG -65%',
      'Warp 2.2s · Quake DMG -85%',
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

const JA_COLONY_FACILITIES = {
  refinery: {
    name: '表皮精錬所',
    tag: '基礎産出',
    tierLabels: [
      '未稼働',
      '出撃毎に +45◇ · +4 角質 · +3 合金',
      '出撃毎に +80◇ · +7 角質 · +5 合金',
      '出撃毎に +125◇ · +11 角質 · +8 合金',
      '出撃毎に +180◇ · +15 角質 · +12 合金',
    ],
  },
  insurance: {
    name: '艦載保険局',
    tag: '損耗軽減',
    tierLabels: [
      '失敗時：最大 2 モジュール破損 / 救援費 -30◇',
      '失敗時：最大 1 モジュール破損 / 救援費 -15◇',
      '失敗時：モジュール破損 0 / 救援無料',
      '破損 0 · 安全金庫 +2 枠',
    ],
  },
  extractorTower: {
    name: '撤収加速塔',
    tag: '高速ワープ＆耐震',
    tierLabels: [
      'ワープ 5.6秒 · 振動ダメ 100%',
      'ワープ 4.4秒 · 振動ダメ -35%',
      'ワープ 3.2秒 · 振動ダメ -65%',
      'ワープ 2.2秒 · 振動ダメ -85%',
    ],
  },
  inhibitorLab: {
    name: '抑制剤合成廠',
    tag: '抑制剤強化',
    tierLabels: [
      '+25秒 / 本',
      '+32秒 / 本 · 合成コスト -25%',
      '+40秒 / 本 · 2 回出撃毎に +1 無料配給',
      '+48秒 / 本 · 毎出撃 +1 無料配給',
    ],
  },
  diplomacyArchive: {
    name: '通信支援センター',
    tag: '交渉支援',
    tierLabels: [
      '信頼上限 80',
      '信頼上限 100 · 手札枠 +1',
      '信頼上限 125 · 手札枠 +2',
      '信頼上限 155 · ダメージ耐性 +5',
    ],
  },
};

export function getFacilityText(fac) {
  if (!fac) return fac;
  const ov = _pickOverlay(EN_COLONY_FACILITIES, JA_COLONY_FACILITIES, fac.id);
  return ov ? { ...fac, ...ov } : fac;
}

const EN_COLONY_STAGES = {
  1: 'Dermal Outpost',
  2: 'Orbital Foundry',
  3: 'Safe-Zone Starport',
  4: 'Symbiotic Megastructure',
};

const JA_COLONY_STAGES = {
  1: '表皮前哨基地',
  2: '軌道鋳造拠点',
  3: '安全区星港',
  4: '共生巨構都市',
};

export function getColonyStageText(stageInfo) {
  if (!stageInfo) return stageInfo;
  if (currentLang === 'en') return { ...stageInfo, name: EN_COLONY_STAGES[stageInfo.stage] || stageInfo.name };
  if (currentLang === 'ja') return { ...stageInfo, name: JA_COLONY_STAGES[stageInfo.stage] || stageInfo.name };
  return stageInfo;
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

const JA_ALICIA_DOSSIER = {
  code: '観測個体記録 001',
  name: 'アリシア',
  englishName: 'ENTITY // ALICIA-00',
  meta: [
    { label: '分類 / 種別', value: '不明（非炭素系・宇宙規模特異生命体）' },
    { label: '観測体長', value: '計測不能（直接測距限界を超過、多くの学者は約 1 天文単位 / 約 1.5 億 km と推定）' },
    { label: '人類居住域', value: 'アリシア胸部安全区（長期外交交渉を経て認可）' },
  ],
  sections: [
    {
      title: '形態および生体特性',
      body: '人々はよく巨大娘を「無限に拡大された人間の女性」と形容するが、宇宙生物学的にはむしろ「生きた星域」と呼ぶに近く、人類に似た外見は収斂進化に過ぎない。観測された全宇宙において、この種の存在に天敵は確認されておらず、その巨大な肉体は宇宙で最も豊かな資源庫・避難所であると同時に、最も危険な禁区でもある。',
    },
    {
      title: 'エネルギー源と摂食習性',
      body: '星雲や銀河系さえ彼女の食卓に上ることがあるが、長期観測によれば天体の捕食は気まぐれな間食に近い。その膨大な肉体を維持する真のエネルギー源は今も謎に包まれており、対話記録からは「他の死滅した宇宙」の残余エネルギーを摂取している可能性が推測されている。人類の基盤である空間ワープ技術さえ、彼女の体表分泌物の研究から逆解析されたものである。',
    },
    {
      title: '対話、記憶、そして共存の代償',
      body: '「アリシア」は人類との対話時に名乗る呼称に過ぎず、他の宇宙文明でも同じ名を使っているかは定かではない。胸部安全区を維持するために人類が支払う代償は「頻繁な会話」である――彼女は対話そのものを好み、どれほど微小で脆弱な文明であっても、話が面白ければ良き話し相手として価値を認める。\n\n彼女は人間一人の寿命がいかに短いかを熟知しているが、管理官の代替わりを気にかけることはない。会話記録、嗜好、禁忌が世代を超えて確実に受け継がれている限り、人類文明そのものが「連続して生きる一つの個体」に等しいからである。',
    },
  ],
};

export function getAliciaDossierText(dossier) {
  if (currentLang === 'en') return { ...dossier, ...EN_ALICIA_DOSSIER };
  if (currentLang === 'ja') return { ...dossier, ...JA_ALICIA_DOSSIER };
  return dossier;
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

const JA_ROCHE_DOSSIER = {
  code: '観測個体記録 002',
  name: 'ロシェ',
  englishName: 'ENTITY // ROCHE-02 · NOCTUMBRA',
  meta: [
    { label: '分類 / 種別', value: 'ノクトゥンブラ（闇棲群捕食種）' },
    { label: '観測体長', value: '1.8 m ～ 1,000 km（可変 / 固定されず）' },
    { label: '現在状態', value: '契約協力者 / 拠点開発顧問（高危険度捕食脅威）' },
  ],
  sections: [
    {
      title: '本質と形態的特徴',
      body: 'ロシェは人間でも、アリシアと同源の宇宙母体でもない。「闇」そのものを本質とする群棲捕食種族――ノクトゥンブラが自発的に凝集して形成された巨大個体である。全身には多色の異色瞳を宿す生きた闇霧が絶えず渦巻いている。稀少な記録によれば、人間型の標準宇宙服を外殻として纏っている時でさえ、服の内側を切り裂けばあるのは炭素系の肉体ではなく、蠢く深淵の漆黒だけである。',
    },
    {
      title: '生態擬態の動機',
      body: 'ロシェが人型の輪郭と人間的な思考様式を保っているのは、人類への親愛や同情からではなく、冷徹で合理的な「生態擬態」によるものだ。彼女はアリシアが会話好きで人類を気に入っていることを鋭く見抜き、対話可能な個体を装うことで――宇宙で最も肥沃な資源楽園であるアリシアの体表における永住権を手に入れたのである。',
    },
    {
      title: '居住契約と前線への警告',
      body: 'ロシェは人類を「獲物」とみなす捕食衝動を隠そうともしない。ただしアリシアの黙認と居住条件により「人類を害さない」という厳格な契約に縛られており、現在は星港と微妙な協力関係にある。気まぐれな猫のような好奇心から、管理官の安全区拠点計画に助言を与えることさえある。\n\n前線要員は決して忘れてはならない――彼女の友好は契約の上にのみ成り立っている。拠点稼働中に異変を感じ、冷霧の彼方の闇から赤い瞳と這い寄る黒霧が覗いたなら、ただちに主防衛力場投光灯を最大出力に維持せよ。',
    },
  ],
};

export function getRocheDossierText(dossier) {
  if (currentLang === 'en') return { ...dossier, ...EN_ROCHE_DOSSIER };
  if (currentLang === 'ja') return { ...dossier, ...JA_ROCHE_DOSSIER };
  return dossier;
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

const JA_FORBIDDEN_ZONES = [
  {
    code: '極秘記録 002',
    name: '死域「アス・ホリア」',
    dangerLevel: 'TOP SECRET // 絶対進入禁止',
    paragraphs: [
      'アリシアの体表深部には「アス・ホリア」と呼ばれる謎の死域が存在すると伝えられている。そこには抗いがたいほど膨大な高エネルギー物質が濃縮されていると同時に、想像を絶する致死性環境隔離帯を形成している。',
      'かつて強大で傲慢な星間文明が、自らの科学技術ならアリシアの身体のどこにでも都市を築けると過信し、その領域への入植許可を願い出た。アリシアは深く気に留めることもなく気楽に許可を与えたが、移住完了から間もなくその文明は前触れもなく完全に消滅した――記録によればアリシアは意図的な攻撃を一切行っておらず、ただ日常的な生理現象と分泌物だけで、その誇り高き帝国を宇宙から跡形もなく消し去ったという。',
    ],
  },
];

export function getForbiddenZonesText(list) {
  const src = currentLang === 'en' ? EN_FORBIDDEN_ZONES : (currentLang === 'ja' ? JA_FORBIDDEN_ZONES : list);
  return src.map((item, i) => ({ ...(list[i] || {}), ...item }));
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

const JA_WORLD_LABEL_MAP = {
  '遺骸寄生無人機': '残骸寄生ドローン',
  '拾荒無人艇': 'スカベンジャー無人艇',
  '非法採汗護衛艦': '違法採掘フリゲート',
  '暗核掠奪巡洋艦 (菁英)': '暗核略奪巡洋艦（精鋭）',
  '破碎衛星殘骸': '破砕衛星の残骸',
  '卡在皮紋間的碎裂衛星地殼裂縫': '皮紋の隙間に挟まった破砕衛星地殻の裂け目',
  '未知星海巨獸肋骨遺骸': '未知の星海巨獣の肋骨遺骸',
  '嵌在足底峽谷中的遠古巨獸肋骨長廊': '足底峡谷に埋まった太古巨獣の肋骨回廊',
  '失事古代星環巨拱': '墜落した古代星環アーチ',
  '橫跨裂谷中央的斷裂軌道星環殘片': '裂谷中央を跨ぐ断裂軌道星環の残片',
  '擱淺星際方舟殘骸': '座礁した星間方舟の残骸',
  '腰斬卡在深谷紋路中的古代運輸方舟': '深谷の紋様に挟まった古代輸送方舟',
  '未知異星甲殼遺骸': '未知の異星甲殻遺骸',
  '石化深埋於東北深谷的異星巨蟲背甲': '北東深谷に埋もれた化石化巨蟲背甲',
  '毛鱗星環哨站': '毛鱗星環哨戒基地',
  '卡在巨毛鱗片懸崖上的古代星環與非法採油前哨': '巨毛鱗片の崖に挟まった古代星環と違法採油前哨',
  '懸吊星際方舟': '懸垂星間方舟',
  '斜插在巨毛鱗縫中的失事重型殖民運輸方舟': '巨毛鱗の隙間に突き刺さった重型殖民輸送方舟',
  '纏繞巨獸骨巢': '絡みつく巨獣の骨巣',
  '勾掛於陰影毛鱗之間的遠古星海巨獸肋骨殘骸': '陰影毛鱗の間に引っ掛かった太古巨獣の肋骨',
  '碎裂星核岩礁': '破砕星核岩礁',
  '被黏稠毛脂封固在巨毛背面的碎裂行星地殼': '粘稠な毛脂で巨毛裏面に封じられた破砕惑星地殻',
  '高空異星甲殼巢': '高空異星甲殻巣',
  '盤踞於上層毛冠帶的石化巨蟲背甲與盜採艦據點': '上層毛冠帯に鎮座する化石化巨蟲背甲と海賊拠点',
  '富礦異常 · 物質產量 +1': '富鉱異常 · 物質産出 +1',
  '高密度金屬殘骸 · 金屬產量加倍': '高密度金属残骸 · 金属産出 2倍',
  '深空裂縫 · 高機率出現暗質奇點': '深空裂縫 · 暗質特異点出現率上昇',
  '富脂異常 · 油脂產量 +1': '富脂異常 · 油脂産出 +1',
  '暗能潮汐 · 高機率出現暗能凝液': '暗能潮汐 · 暗能凝縮液出現率上昇',
  '破碎星核碎晶': '破砕星核砕晶',
  '巨獸骨髓結晶': '巨獣骨髄結晶',
  '古星環合金黑盒': '古代星環合金ブラックボックス',
  '殘骸暗質奇點': '残骸暗質特異点',
  '凝縮暗質膠囊': '凝縮暗質カプセル',
  '精煉毛脂桶': '精製毛脂ドラム',
  '殘骸合金黑盒': '回収合金ブラックボックス',
  '表皮角質巨脈': '表皮角質大鉱脈',
  '高純度腳汗滷水湖': '高純度塩水湖',
  '巨型「黑色形體」礦構': '巨大「黒色形体」鉱構',
  '毛上油脂礦團': '毛上油脂鉱塊',
  '暗能凝結液囊': '暗能凝縮液嚢',
  '破碎衛星岩壁': '破砕衛星岩壁',
  '地殼熔岩裂脊': '地殻溶岩尾根',
  '衛星殘骸信標塔': '衛星残骸ビーコン塔',
  '衛星斷裂星環': '衛星断裂星環',
  '巨獸化石肋骨': '巨獣化石肋骨',
  '巨獸脊椎骨': '巨獣脊椎骨',
  '古代星環巨拱': '古代星環アーチ',
  '星環內骨架': '星環内部骨格',
  '星環結構塊': '星環構造ブロック',
  '方舟船首殘骸': '方舟船首残骸',
  '方舟船尾殘骸': '方舟船尾残骸',
  '方舟鋼梁': '方舟鋼梁',
  '方舟貨櫃槽': '方舟貨物槽',
  '異星巨蟲甲殼': '異星巨蟲甲殻',
  '巨蟲大顎': '巨蟲大顎',
  '撤離平台': '撤収プラットフォーム',
  '撤離塔架': '撤収パイロン',
  '表皮角質礦脈': '表皮角質鉱脈',
  '角質結晶簇': '角質結晶クラスター',
  '採礦鑽井架': '採掘リグ',
  '滷水湖鹽結晶岸岩': '塩水湖塩結晶岸壁',
  '地熱礦鹽煙囪': '地熱鉱塩チムニー',
  '滷水抽吸泵': '塩水吸引ポンプ',
  '黑色形體礦構': '黒色形体鉱構',
  '前哨平台': '前哨デッキ',
  '前哨指揮塔': '前哨司令塔',
  '毛鱗前哨平台': '毛鱗前哨デッキ',
  '毛鱗前哨採油塔': '毛鱗前哨採油塔',
  '卡住的戰艦殘骸': '挟まった戦艦残骸',
  '卡住的行星碎塊': '挟まった惑星破片',
  '油脂抽採管': '油脂抽出パイプ',
  '巨毛鱗壁': '巨毛鱗壁',
};

export function translateWorldLabel(zhText) {
  if (!zhText || (currentLang !== 'en' && currentLang !== 'ja')) return zhText || '';
  const map = currentLang === 'ja' ? JA_WORLD_LABEL_MAP : WORLD_LABEL_MAP;
  if (map[zhText]) return map[zhText];
  // Handle elite prefix: `★ 拾荒無人艇 [菁英]`
  if (zhText.startsWith('★ ') && zhText.endsWith(' [菁英]')) {
    const base = zhText.slice(2, -5);
    const tr = map[base] || base;
    return currentLang === 'ja' ? `★ ${tr} [精鋭]` : `★ ${tr} [Elite]`;
  }
  return zhText;
}
