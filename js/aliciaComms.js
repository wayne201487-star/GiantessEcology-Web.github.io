/**
 * Top-Right Alicia Ambient Monologue Overlay (Bilingual `zh-Hant` / `en`):
 * Non-tutorial, unhurried, self-absorbed cosmic giantess soliloquies.
 * Uses the 4 dedicated transparent bust-up portraits (separate from the sky giantess).
 */

import { getLang } from './i18n.js';

const PORTRAITS = {
  doubt: 'assets/characters/alicia_talk_sigh.png',
  tease: 'assets/characters/alicia_talk_tease.png',
  happy: 'assets/characters/alicia_talk_happy.png',
  blush: 'assets/characters/alicia_talk_blush.png',
  sigh:  'assets/characters/alicia_talk_sigh.png',
};

const MOOD_LABELS = {
  'zh-Hant': {
    doubt: '微感質疑',
    tease: '自言自語',
    happy: '心血來潮',
    blush: '微感發癢',
    sigh:  '倦怠低語',
  },
  en: {
    doubt: 'QUIZZICAL',
    tease: 'MUSINGS',
    happy: 'WHIMSICAL',
    blush: 'TICKLISH',
    sigh:  'IDLE SIGH',
  },
};

const DOUBT_IDLE = {
  sector_01: {
    'zh-Hant': '……嗯？右腳趾癢癢的……？',
    en: '...Hmm? Why does my right toe tickle...?',
  },
  sector_02: {
    'zh-Hant': '……嗯？肚子餓……？',
    en: '...Hmm? Am I getting hungry...?',
  },
};

const MONOLOGUE_BANK = {
  sortie_start: [
    {
      mood: 'doubt',
      zh: '……一知道在哪兒，世界就變得像一張地圖那麼小了；不知道在哪兒，感覺世界才廣闊呢……',
      en: '...Once you know where you are, the world shrinks to the size of a map; only when you\'re lost does it feel truly vast...',
    },
    {
      mood: 'doubt',
      zh: '我能看到你喔……？',
      en: 'I can see you, you know...?',
    },
    {
      mood: 'doubt',
      zh: '唔……在你們那邊看來，是什麼風景呢？',
      en: 'Mmm... what kind of scenery does it look like from down where you are?',
    },
  ],
  ambient: [
    {
      mood: 'sigh',
      zh: '明明才剛經過銀河外緣，這片宙域的星際塵埃未免也太多了，總覺得周圍蒙了一層灰。',
      en: 'I only just passed the galactic rim, yet there\'s so much interstellar dust out here—everything feels coated in gray.',
    },
    {
      mood: 'happy',
      zh: '要不要把前面那團矮星系捲起來當零嘴呢……算了，星雲的雜質太多，吃起來肯定很乾澀。',
      en: 'Should I swirl up that dwarf galaxy ahead as a snack... nah, too many nebula impurities—it\'d taste terribly dry.',
    },
    {
      mood: 'tease',
      zh: '宇宙很大，我也很大。',
      en: 'The universe is huge. And so am I.',
    },
    {
      mood: 'happy',
      zh: '要不要把前面那團矮星系捲成棉花糖吃掉呢……不過星雲的熱量好像有點高啊。',
      en: 'Maybe I could spin that dwarf galaxy into cotton candy... though nebulae do seem a little high in calories.',
    },
    {
      mood: 'tease',
      zh: '文明這個詞真是可愛呢.....',
      en: '"Civilization"—what an adorable little word...',
    },
    {
      mood: 'tease',
      zh: '這片星海安靜得有點無聊……再往深空走一點，說不定能遇上比較合胃口的新生恆星系。',
      en: 'This stretch of space is almost boringly quiet... maybe deeper out I\'ll find a tastier newborn star system.',
    },
    {
      mood: 'tease',
      zh: '嗯？剛剛好像有一粒亮亮的小灰塵飄過去……。',
      en: 'Hmm? Did a tiny, shiny speck of dust just drift past...?',
    },
    {
      mood: 'happy',
      zh: '曾經有個文明說過「毀滅你，與你何干？」但是他們被我吃掉之前還在求饒...',
      en: 'A civilization once declared, "If I destroy you, what business is it of yours?" Yet they still begged before I ate them...',
    },
    {
      mood: 'blush',
      zh: '非安全區域……是在嫌棄我那很臭嗎......',
      en: '"Unsafe Zone"... are you subtly calling that spot smelly...?',
    },
    {
      mood: 'tease',
      zh: '後面癢癢的。',
      en: 'My backside feels a bit itchy.',
    },
  ],
  sweat_tickle: [
    {
      mood: 'blush',
      zh: '唔、欸……！腳汗乾涸留下的東西你們也要阿……',
      en: 'Ngh, hey...! You\'re even collecting the dried residue of my foot sweat...?',
    },
    {
      mood: 'blush',
      zh: '真的很可愛呢……',
      en: 'Truly adorable...',
    },
  ],
  big_spark: [
    {
      mood: 'tease',
      zh: '恭喜你成功打敗一隻小細菌。',
      en: 'Congratulations—you defeated a single little bacterium.',
    },
    {
      mood: 'happy',
      zh: '為了腳皮上的東西打得你死我活也太不值得了',
      en: 'Fighting to the death over flakes on my foot hardly seems worth it.',
    },
  ],
  awareness_high: [
    {
      mood: 'sigh',
      zh: '唔……適可而止喔。',
      en: 'Mmm... don\'t push your luck now.',
    },
    {
      mood: 'blush',
      zh: '不要在腳上得意忘形喔。',
      en: 'Don\'t get carried away down on my foot, alright?',
    },
  ],
  emergency: [
    {
      mood: 'blush',
      zh: '腳趾癢癢的，不想被壓扁就快跑吧……！',
      en: 'My toes are getting itchy—better run if you don\'t want to get squished...!',
    },
  ],
};

// Sector 02 (Dark Forest) dedicated soliloquies
const MONOLOGUE_BANK_DF = {
  sortie_start: [
    {
      mood: 'doubt',
      zh: '宇宙就是一座黑暗森林……？原來對你們而言宇宙那麼小嗎。',
      en: 'The cosmos is a dark forest...? So to you, the entire universe really is that small.',
    },
    {
      mood: 'doubt',
      zh: '我能看到你喔……',
      en: 'I can see you, you know...',
    },
    {
      mood: 'doubt',
      zh: '唔……順便幫我清理一下吧',
      en: 'Mmm... while you\'re down there, tidy things up a bit for me.',
    },
  ],
  ambient: [
    {
      mood: 'tease',
      zh: '這片星海安靜得有點無聊……再往深空走一點，說不定能遇上比較合胃口的新生恆星系。',
      en: 'This stretch of space is almost boringly quiet... maybe deeper out I\'ll find a tastier newborn star system.',
    },
    {
      mood: 'sigh',
      zh: '每次穿過那片冷星雲，毛髮上就會黏滿一堆自稱文明的屑屑……真難清理。',
      en: 'Every time I drift through that cold nebula, clumps of crumbs calling themselves civilizations cling to me... such a chore to brush off.',
    },
    {
      mood: 'tease',
      zh: '努力迷路吧。',
      en: 'Do try your best to get lost.',
    },
    {
      mood: 'tease',
      zh: '嗯？剛才好像有哪根毛柱之間閃過一點橘色微光……算了，大概是靜電吧。',
      en: 'Hmm? Thought I saw a faint orange flicker between the strands... oh well, probably just static.',
    },
    {
      mood: 'blush',
      zh: '穿過這片高能星雲帶的時候，體溫稍微升高了一點……',
      en: 'Passing through this high-energy nebula belt warmed me up a little...',
    },
    {
      mood: 'blush',
      zh: '非安全區域……是在嫌棄我那很臭嗎......',
      en: '"Unsafe Zone"... are you subtly calling that spot smelly...?',
    },
  ],
  sweat_tickle: [
    {
      mood: 'blush',
      zh: '那種東西……對你們是重要的資源阿',
      en: 'Something like that... is really a precious resource to you?',
    },
  ],
  big_spark: [
    {
      mood: 'tease',
      zh: '細菌打起來了呢。',
      en: 'Look, the bacteria are fighting each other.',
    },
    {
      mood: 'happy',
      zh: '喔呀，好厲害？',
      en: 'Oh my, how impressive?',
    },
  ],
  awareness_high: [
    {
      mood: 'sigh',
      zh: '唔……適可而止喔。',
      en: 'Mmm... don\'t push your luck now.',
    },
    {
      mood: 'blush',
      zh: '嗯唔……癢',
      en: 'Mmnh... that tickles.',
    },
  ],
  emergency: [
    {
      mood: 'blush',
      zh: '嗯……我要搔癢了喔',
      en: 'Mmm... I\'m going to scratch it now, okay?',
    },
  ],
};

export class AliciaComms {
  constructor(dom, sfx, onMoodChange = null) {
    this.dom = dom;
    this.sfx = sfx;
    this.onMoodChange = onMoodChange;
    this.sectorId = 'sector_01';

    this.fullText = '';
    this.currentEntry = null;
    this.shownChars = 0;
    this.charAccum = 0;
    this.currentMood = 'doubt';
    this.lastEventAt = 0;
    this.ambientTimer = 34;
    this.lastCategoryTime = {};
    this.lastLineByCategory = {};

    if (this.dom.pokeBtn) {
      this.dom.pokeBtn.addEventListener('click', () => {
        this.trigger('ambient', { force: true });
      });
    }

    this.resetToDoubt('sector_01');
  }

  _pickText(entry) {
    if (!entry) return '';
    return getLang() === 'en' ? (entry.en || entry.zh || '') : (entry.zh || entry.en || '');
  }

  _moodLabel(mood) {
    const table = MOOD_LABELS[getLang()] || MOOD_LABELS['zh-Hant'];
    return table[mood] || table.doubt;
  }

  refreshLanguage() {
    if (this.dom.moodTag) {
      this.dom.moodTag.textContent = this._moodLabel(this.currentMood);
    }
    if (this.currentEntry) {
      this.fullText = this._pickText(this.currentEntry);
      this.shownChars = this.fullText.length;
      if (this.dom.textEl) {
        this.dom.textEl.textContent = this.fullText;
      }
    }
  }

  resetToDoubt(sectorId = this.sectorId) {
    this.sectorId = sectorId || 'sector_01';
    const pair = this.sectorId === 'sector_02' ? DOUBT_IDLE.sector_02 : DOUBT_IDLE.sector_01;
    this.currentEntry = { mood: 'doubt', zh: pair['zh-Hant'], en: pair.en };
    this._present('doubt', this._pickText(this.currentEntry), true);
  }

  resetForSortie(sectorId = 'sector_01') {
    this.sectorId = sectorId || 'sector_01';
    this.lastCategoryTime = {};
    this.ambientTimer = 32 + Math.random() * 12;
    this.trigger('sortie_start', { force: true });
  }

  trigger(category, { force = false, priority = false } = {}) {
    const bank = this.sectorId === 'sector_02' ? MONOLOGUE_BANK_DF : MONOLOGUE_BANK;
    const list = bank[category] || MONOLOGUE_BANK[category];
    if (!list || list.length === 0) return false;

    const now = performance.now();
    const minGlobalGap = priority ? 8500 : 20000;
    const minCatGap = priority ? 12000 : 32000;
    if (!force && now - this.lastEventAt < minGlobalGap) return false;
    if (!force && this.lastCategoryTime[category] && now - this.lastCategoryTime[category] < minCatGap) {
      return false;
    }

    const prevIdx = this.lastLineByCategory[category];
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === prevIdx) idx = (idx + 1) % list.length;
    this.lastLineByCategory[category] = idx;

    const entry = list[idx];
    this.currentEntry = entry;
    this.lastEventAt = now;
    this.lastCategoryTime[category] = now;
    this.ambientTimer = 34 + Math.random() * 14;

    this._present(entry.mood, this._pickText(entry));
    return true;
  }

  _present(mood, text, silent = false) {
    this.currentMood = mood || 'doubt';
    this.fullText = text;
    this.shownChars = 0;
    this.charAccum = 0;

    if (this.dom.portrait) {
      const targetSrc = PORTRAITS[this.currentMood] || PORTRAITS.doubt;
      if (!this.dom.portrait.getAttribute('src')?.endsWith(targetSrc)) {
        this.dom.portrait.setAttribute('src', targetSrc);
      }
      this.dom.portrait.classList.remove('portrait-pop');
      void this.dom.portrait.offsetWidth;
      this.dom.portrait.classList.add('portrait-pop');
    }
    if (this.dom.moodTag) {
      this.dom.moodTag.textContent = this._moodLabel(this.currentMood);
      this.dom.moodTag.className = `comms-mood ${this.currentMood}`;
    }
    if (this.dom.card) {
      this.dom.card.classList.add('speaking');
    }
    if (this.dom.textEl) {
      this.dom.textEl.textContent = '';
    }
    if (this.onMoodChange) {
      this.onMoodChange(this.currentMood, silent);
    }
    if (!silent && this.sfx && this.lastEventAt > 0) {
      this.sfx.playCommsChime();
    }
  }

  update(dt, isActiveSortie = false) {
    if (this.shownChars < this.fullText.length) {
      const charsPerSec = getLang() === 'en' ? 52 : 30;
      this.charAccum += dt * charsPerSec;
      const nextCount = Math.min(this.fullText.length, Math.floor(this.charAccum));
      if (nextCount !== this.shownChars) {
        this.shownChars = nextCount;
        if (this.dom.textEl) {
          this.dom.textEl.textContent = this.fullText.slice(0, this.shownChars);
        }
      }
      if (this.shownChars >= this.fullText.length && this.dom.card) {
        this.dom.card.classList.remove('speaking');
      }
    }

    if (isActiveSortie) {
      this.ambientTimer -= dt;
      if (this.ambientTimer <= 0) {
        this.trigger('ambient');
        this.ambientTimer = 34 + Math.random() * 14;
      }
    }
  }
}
