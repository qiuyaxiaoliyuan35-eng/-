'use strict';

/* ==========================================================
   ねんね こいぬ - ゲームのプログラム
   ----------------------------------------------------------
   【調整用の定数】ここの数字を変えるだけで、ゲームの難しさを変えられます。
   ========================================================== */

// ----- 保存 -----
const SAVE_KEY = 'sleepyPuppySave_v1';   // localStorage に保存するときの名前

// ----- 睡眠の報酬 -----
const POINTS_PER_HOUR = 10;      // 1時間ねるごとの成長ポイント
const MAX_REWARD_HOURS = 12;     // 報酬の対象になる最大の時間数
const FOOD_EVERY_HOURS = 2;      // 何時間ごとに「ごはん」が1つもらえるか
const WATER_EVERY_HOURS = 3;     // 何時間ごとに「みず」が1つもらえるか
const CLOTHES_REWARD_HOURS = 6;  // この時間以上ねると新しい服がもらえる
const MIN_SLEEP_MINUTES = 30;    // これより短い睡眠は報酬なし

// ----- 育成コマンド -----
const CARE_POINTS = 3;           // ごはん・みずをあげたときの成長ポイント
const INITIAL_FOOD = 1;          // はじめて遊ぶときのごはんの数
const INITIAL_WATER = 1;         // はじめて遊ぶときのみずの数
const INITIAL_CLOTHES = ['cap', 'ribbon'];   // 最初から持っている服の id（2着）

// ----- 連続記録 -----
// 「リミットの ON_TIME_WINDOW_HOURS 時間前〜リミット」の間に寝ると「リミット前に寝た」と数える
// （昼寝は数えない。リミット後に寝ると連続記録がリセットされる）
const ON_TIME_WINDOW_HOURS = 6;
const STREAK_BONUS_PER_DAY = 2;    // 連続1日あたりのボーナスポイント
const STREAK_BONUS_MAX_DAYS = 7;   // ボーナスの対象になる最大の連続日数
const STREAK_BADGES = [            // 連続日数のバッジ（days 日以上でもらえる）
  { days: 3,  emoji: '🥉', name: 'ブロンズ' },
  { days: 7,  emoji: '🥈', name: 'シルバー' },
  { days: 14, emoji: '🥇', name: 'ゴールド' },
  { days: 30, emoji: '🏆', name: 'チャンピオン' },
];

// ----- 睡眠グラフ -----
const GRAPH_DAYS = 7;          // 何日分を表示するか
const GRAPH_MAX_HOURS = 12;    // 棒の高さが100%になる睡眠時間
const GRAPH_GOOD_HOURS = 6;    // この時間以上は緑色の棒にする
const SLEEP_LOG_MAX = 60;      // 保存しておく睡眠記録の最大件数

// ----- 🏘️ まち（住人たち） -----
const TOWN_MAX_FRIENDSHIP = 10;       // なかよし度の最大値
const TOWN_POINTS_PER_HEART = 2;      // なかよし度いくつで ♥ が1つ増えるか（10 ÷ 2 = ♥5つ）
const TOWN_GIFT_LIKED = 2;            // すきな物をあげたときに増えるなかよし度
const TOWN_GIFT_NORMAL = 1;           // ふつうの物をあげたときに増えるなかよし度
const TOWN_HEART_REWARD_POINTS = 5;   // ♥ が1つ増えるたびに、まりあがもらえる成長ポイント
const TOWN_WALK_AREA = { minX: 6, maxX: 94, minY: 58, maxY: 90 };   // 歩ける範囲（画面に対する%）
const TOWN_BUBBLE_INTERVAL_MS = [2200, 4500];   // ふきだしが出る間隔（最短, 最長）

// 住人。bed=ねる時刻（時）, wake=起きる時刻（時）, likes=すきなプレゼント（food か water）
const TOWN_RESIDENTS = [
  { id: 'taro', name: 'たろう', emoji: '👦', job: '小学生', trait: 'げんきいっぱいの男の子',
    bed: 21, wake: 6, likes: 'food',
    lines: ['かけっこしようよ！', 'きょうも いい天気！', 'おなかすいたなぁ'],
    nightLines: ['ねむくないもん… ふぁ〜'] },
  { id: 'hanako', name: 'はなこ', emoji: '👧', job: '小学生', trait: 'おしゃれ好きの女の子',
    bed: 21, wake: 7, likes: 'water',
    lines: ['あたらしい服、どう？', 'おはなが きれいだよ', 'おともだち いっぱいほしいな'],
    nightLines: ['もうすぐ ねるじかんだ〜'] },
  { id: 'gonbei', name: 'ごんべえ', emoji: '👴', job: 'ひとり暮らし', trait: '朝型のがんこじいさん',
    bed: 20, wake: 4, likes: 'water',
    lines: ['早ね早おきが いちばんじゃ', 'わしの若いころはのう…', 'いい朝じゃのう'],
    nightLines: ['こんな時間まで 起きとるとは…'] },
  { id: 'ume', name: 'うめ', emoji: '👵', job: 'ひとり暮らし', trait: '世話好きのおばあちゃん',
    bed: 21, wake: 5, likes: 'food',
    lines: ['ちゃんと食べてるかい？', 'あめちゃん食べるかい？', 'まあまあ、よく来たねぇ'],
    nightLines: ['夜ふかしは からだに毒だよ'] },
  { id: 'yoko', name: 'ようこ', emoji: '👩‍🍳', job: 'パン屋さん', trait: '朝3時おきの働き者',
    bed: 21, wake: 3, likes: 'food',
    lines: ['焼きたてのパンだよ〜', 'いい香りでしょ？', '今日のおすすめは クロワッサン！'],
    nightLines: ['明日の仕込みがあるから、もう寝なくちゃ'] },
  { id: 'satoshi', name: 'さとし', emoji: '🧑‍💼', job: '会社員', trait: 'いつも残業ぎみ',
    bed: 0, wake: 7, likes: 'water',
    lines: ['今日も会議だらけだ…', 'コーヒーがほしい', '週末まで あと少し…'],
    nightLines: ['まだ仕事が終わらない…'] },
  { id: 'kenji', name: 'けんじ', emoji: '👮', job: '夜のおまわりさん', trait: '昼にねる夜型のパトロール係',
    bed: 8, wake: 16, likes: 'food',
    lines: ['まちの平和は まかせろ', 'パトロールの時間だ'],
    nightLines: ['夜のパトロール中だ', 'こんな時間に出歩くと危ないぞ'] },
  { id: 'reina', name: 'れいな', emoji: '🧑‍🎤', job: 'ミュージシャン', trait: '夜に曲を作る自由人',
    bed: 3, wake: 11, likes: 'water',
    lines: ['♪ らんらん…', '新曲ができそう！'],
    nightLines: ['夜は ひらめくんだよね〜', '♪ ふんふん…'] },
];

// 住人のプレゼントへのお返事・夜更かししているまりあへの声かけ
const TOWN_THANKS_LIKED = ['わぁ、だいすき！ ありがとう！', 'これこれ！ うれしい！'];
const TOWN_THANKS = ['ありがとう！', 'いただきます！'];
const TOWN_WORRY_LINES = ['まりあちゃん、まだ起きてるの？', 'そろそろ ねないと、あしたつらいよ', 'ゆっくり やすんでね'];
const TOWN_QUIET_LINES = ['しーっ、まりあちゃんが ねてるよ', 'ぐっすり ねてるみたい…'];

// 建物。owners=住んでいる人（人数ぶんの家）, deco=かざり。x,y は画面に対する%
const TOWN_BUILDINGS = [
  { owners: ['player'], emoji: '🏡', x: 9,  y: 46, label: 'まりあの家' },
  { owners: ['taro', 'hanako'], emoji: '🏠', x: 23, y: 46, label: 'たろう・はなこ' },
  { owners: ['gonbei', 'ume'], emoji: '🏡', x: 37, y: 46, label: 'ごんべえ・うめ' },
  { owners: ['yoko'], emoji: '🏪', x: 51, y: 46, label: 'パンや' },
  { owners: ['satoshi'], emoji: '🏢', x: 65, y: 46, label: 'さとし' },
  { owners: ['kenji'], emoji: '🏤', x: 79, y: 46, label: 'こうばん' },
  { owners: ['reina'], emoji: '🏠', x: 92, y: 46, label: 'れいな' },
  { deco: true, emoji: '🌳', x: 16, y: 48, size: 0.55 },
  { deco: true, emoji: '🌳', x: 30, y: 48, size: 0.55 },
  { deco: true, emoji: '🌳', x: 44, y: 48, size: 0.55 },
  { deco: true, emoji: '🌳', x: 58, y: 48, size: 0.55 },
  { deco: true, emoji: '🌳', x: 72, y: 48, size: 0.55 },
  { deco: true, emoji: '🌳', x: 85, y: 48, size: 0.55 },
  { deco: true, emoji: '🌷', x: 13, y: 56, size: 0.3 },
  { deco: true, emoji: '🌼', x: 41, y: 56, size: 0.3 },
  { deco: true, emoji: '🌷', x: 68, y: 56, size: 0.3 },
  { deco: true, emoji: '🌼', x: 88, y: 56, size: 0.3 },
];

// ----- 夜更かしペナルティ -----
const DEFAULT_LIMIT_TIME = '00:00';   // 初期のリミット時刻（00:00 = 24:00）
const PENALTY_POINTS = 2;             // 1回のペナルティで減るポイント
const PENALTY_INTERVAL_MINUTES = 10;  // 何分ごとにペナルティが入るか
const PENALTY_WINDOW_HOURS = 6;       // リミットから何時間後までペナルティを続けるか
const CHECK_INTERVAL_MS = 60 * 1000;  // 画面を開いている間のチェック間隔（1分）

// ----- 成長ステージ（ポイントが minPoints 以上でそのステージ） -----
// size は子犬の絵文字の大きさ(px)
const STAGES = [
  { name: 'まりあ',         minPoints: 0,   size: 80  },
  { name: 'こいぬ',         minPoints: 40,  size: 110 },
  { name: 'まりあ',         minPoints: 120, size: 140 },
  { name: 'おおきなわんこ', minPoints: 250, size: 175 },
];

// ----- 服（6種類以上）。slot は服を表示する位置（head=頭, face=顔, neck=首） -----
const CLOTHES = [
  { id: 'cap',        emoji: '🧢', name: 'ぼうし',         slot: 'head' },
  { id: 'ribbon',     emoji: '🎀', name: 'リボン',         slot: 'head' },
  { id: 'crown',      emoji: '👑', name: 'おうかん',       slot: 'head' },
  { id: 'tophat',     emoji: '🎩', name: 'シルクハット',   slot: 'head' },
  { id: 'glasses',    emoji: '👓', name: 'めがね',         slot: 'face' },
  { id: 'sunglasses', emoji: '🕶️', name: 'サングラス',     slot: 'face' },
  // drawn を付けた服は、絵文字ではなく CSS で描く（style.css の drawn-○○ を参照）
  { id: 'scarf',      emoji: '🧣', name: 'マフラー',       slot: 'neck', drawn: 'scarf' },
  { id: 'headphones', emoji: '🎧', name: 'ヘッドホン',     slot: 'head' },
  // ----- 🎄 クリスマス仕様 -----
  { id: 'santa',      emoji: '🎅', name: 'サンタぼうし',   slot: 'head', drawn: 'santa' },
  { id: 'antlers',    emoji: '🦌', name: 'トナカイのつの', slot: 'head', drawn: 'antlers' },
  { id: 'xmastree',   emoji: '🎄', name: 'ツリー',         slot: 'head' },
  { id: 'bell',       emoji: '🔔', name: 'すず',           slot: 'neck' },
];

/* ==========================================================
   ゲームの状態（これが localStorage に保存される）
   ========================================================== */
let state = createDefaultState();

function createDefaultState() {
  return {
    points: 0,                       // 成長ポイント
    food: INITIAL_FOOD,              // ごはんの数
    water: INITIAL_WATER,            // みずの数
    ownedClothes: INITIAL_CLOTHES.slice(),   // もらった服の id のリスト（最初は2着）
    initialClothesGiven: true,       // 最初の服を渡し済みか（古い保存データ用の印）
    streak: 0,                       // リミット前に寝た連続日数
    bestStreak: 0,                   // 連続日数の最高記録
    lastStreakTs: null,              // 最後に数えた日のリミット時刻（ミリ秒）
    sleepLog: [],                    // 睡眠の記録 [{ end: 起きた時刻, minutes: 睡眠分 }]
    friendship: {},                  // 住人ごとのなかよし度 { 住人のid: 0〜TOWN_MAX_FRIENDSHIP }
    wornClothes: null,               // 着ている服の id（なければ null）
    sleeping: false,                 // いま寝ているか
    sleepStart: null,                // 寝はじめた時刻（ミリ秒）
    limitTime: DEFAULT_LIMIT_TIME,   // リミット時刻 "HH:MM"
    lastPenaltyCheck: Date.now(),    // 夜更かしペナルティを最後に計算した時刻
  };
}

/* ==========================================================
   HTML の部品を取ってくる
   ========================================================== */
const el = {
  app: document.getElementById('app'),
  stageName: document.getElementById('stageName'),
  pointsText: document.getElementById('pointsText'),
  nextStageText: document.getElementById('nextStageText'),
  progressBar: document.getElementById('progressBar'),
  limitInput: document.getElementById('limitInput'),
  limitHint: document.getElementById('limitHint'),
  warningText: document.getElementById('warningText'),
  dogWrap: document.getElementById('dogWrap'),
  dogEmoji: document.getElementById('dogEmoji'),
  clothesEmoji: document.getElementById('clothesEmoji'),
  sadMark: document.getElementById('sadMark'),
  sleepTimerText: document.getElementById('sleepTimerText'),
  messageText: document.getElementById('messageText'),
  feedButton: document.getElementById('feedButton'),
  waterButton: document.getElementById('waterButton'),
  dressButton: document.getElementById('dressButton'),
  sleepButton: document.getElementById('sleepButton'),
  wakeButton: document.getElementById('wakeButton'),
  foodCount: document.getElementById('foodCount'),
  waterCount: document.getElementById('waterCount'),
  wakeFixBox: document.getElementById('wakeFixBox'),
  wakeTimeInput: document.getElementById('wakeTimeInput'),
  clearWakeTimeButton: document.getElementById('clearWakeTimeButton'),
  streakText: document.getElementById('streakText'),
  pastSleepOpenButton: document.getElementById('pastSleepOpenButton'),
  pastBedInput: document.getElementById('pastBedInput'),
  pastWakeInput: document.getElementById('pastWakeInput'),
  pastSleepButton: document.getElementById('pastSleepButton'),
  pastSleepError: document.getElementById('pastSleepError'),
  sleepGraph: document.getElementById('sleepGraph'),
  sleepAverage: document.getElementById('sleepAverage'),
  wardrobeList: document.getElementById('wardrobeList'),
  // 3D風ステージ
  dogStage: document.getElementById('dogStage'),
  dogTilt: document.getElementById('dogTilt'),
  // メニュー
  recordsButton: document.getElementById('recordsButton'),
  settingsButton: document.getElementById('settingsButton'),
  helpButton: document.getElementById('helpButton'),
  fullscreenButton: document.getElementById('fullscreenButton'),
  limitChip: document.getElementById('limitChip'),
  settingsHelp: document.getElementById('settingsHelp'),
  resetButton: document.getElementById('resetButton'),
  recordStreak: document.getElementById('recordStreak'),
  recordBest: document.getElementById('recordBest'),
  badgeList: document.getElementById('badgeList'),
  helpList: document.getElementById('helpList'),
  // かくにん画面
  confirmTitle: document.getElementById('confirmTitle'),
  confirmText: document.getElementById('confirmText'),
  confirmOkButton: document.getElementById('confirmOkButton'),
  // けっか画面
  resultModal: document.getElementById('resultModal'),
  resultCard: document.getElementById('resultCard'),
  resultIcon: document.getElementById('resultIcon'),
  resultTitle: document.getElementById('resultTitle'),
  resultSub: document.getElementById('resultSub'),
  resultRows: document.getElementById('resultRows'),
  resultNote: document.getElementById('resultNote'),
};

/* ==========================================================
   保存と読み込み
   ========================================================== */
function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    // 保存できない環境（プライベートモードなど）でもゲームは止めない
    console.warn('保存できませんでした', e);
  }
}

function loadState() {
  const base = createDefaultState();
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return base;
    const saved = JSON.parse(text);

    // 壊れたデータでも動くように、1つずつ型を確認して取り込む
    if (isFiniteNumber(saved.points)) base.points = Math.max(0, saved.points);
    if (isFiniteNumber(saved.food)) base.food = Math.max(0, Math.floor(saved.food));
    if (isFiniteNumber(saved.water)) base.water = Math.max(0, Math.floor(saved.water));
    if (Array.isArray(saved.ownedClothes)) {
      base.ownedClothes = saved.ownedClothes.filter(function (id) { return findClothes(id); });
    }
    // 最初の服がまだ渡されていない古い保存データには、ここで渡す
    if (saved.initialClothesGiven !== true) {
      INITIAL_CLOTHES.forEach(function (id) {
        if (!base.ownedClothes.includes(id)) base.ownedClothes.push(id);
      });
    }
    if (isFiniteNumber(saved.streak)) base.streak = Math.max(0, Math.floor(saved.streak));
    if (isFiniteNumber(saved.bestStreak)) base.bestStreak = Math.max(0, Math.floor(saved.bestStreak));
    if (isFiniteNumber(saved.lastStreakTs)) base.lastStreakTs = saved.lastStreakTs;
    if (saved.friendship && typeof saved.friendship === 'object') {
      TOWN_RESIDENTS.forEach(function (res) {
        const value = saved.friendship[res.id];
        if (isFiniteNumber(value)) {
          base.friendship[res.id] = Math.min(TOWN_MAX_FRIENDSHIP, Math.max(0, Math.floor(value)));
        }
      });
    }
    if (Array.isArray(saved.sleepLog)) {
      base.sleepLog = saved.sleepLog.filter(function (item) {
        return item && isFiniteNumber(item.end) && isFiniteNumber(item.minutes);
      }).slice(-SLEEP_LOG_MAX);
    }
    if (typeof saved.wornClothes === 'string' && base.ownedClothes.includes(saved.wornClothes)) {
      base.wornClothes = saved.wornClothes;
    }
    if (saved.sleeping === true && isFiniteNumber(saved.sleepStart)) {
      base.sleeping = true;
      base.sleepStart = saved.sleepStart;
    }
    if (isValidTimeText(saved.limitTime)) base.limitTime = saved.limitTime;
    if (isFiniteNumber(saved.lastPenaltyCheck)) base.lastPenaltyCheck = saved.lastPenaltyCheck;
  } catch (e) {
    console.warn('保存データを読めなかったので、はじめからにします', e);
  }
  return base;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidTimeText(text) {
  return typeof text === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
}

/* ==========================================================
   便利な小さい関数
   ========================================================== */
function findClothes(id) {
  return CLOTHES.find(function (c) { return c.id === id; }) || null;
}

// ポイントから、いまのステージの番号を返す
function getStageIndex(points) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (points >= STAGES[i].minPoints) index = i;
  }
  return index;
}

// "HH:MM" の文字を「時」と「分」の数字にする
function parseTimeText(text) {
  const parts = text.split(':');
  return { hour: Number(parts[0]), minute: Number(parts[1]) };
}

// ミリ秒の時刻 → 同じ日のリミット時刻（ミリ秒）
function limitTimeOnSameDay(timestamp) {
  const t = parseTimeText(state.limitTime);
  const d = new Date(timestamp);
  d.setHours(t.hour, t.minute, 0, 0);
  return d.getTime();
}

// ミリ秒の時刻に「日数」を足す（夏時間があっても正しく動くよう Date を使う）
function addDays(timestamp, days) {
  const d = new Date(timestamp);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

// 「いまから見て、いちばん最近のリミット時刻」を返す
function latestLimitBefore(now) {
  let limit = limitTimeOnSameDay(now);
  if (limit > now) limit = addDays(limit, -1);
  return limit;
}

// 時刻(ミリ秒) → "HH:MM"
function formatClock(timestamp) {
  const d = new Date(timestamp);
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// 分 → 「○時間○分」
function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60);
  if (hours === 0) return minutes + '分';
  if (minutes === 0) return hours + '時間';
  return hours + '時間' + minutes + '分';
}

/* ==========================================================
   成長ポイントの増減
   ========================================================== */
// ステージが上がったときの、新しいステージの番号（結果画面で使う。なければ null）
let pendingStageUp = null;

// ポイントを足す。ステージが上がったらメッセージ用の文字を返す
function addPoints(amount) {
  const before = getStageIndex(state.points);
  state.points = Math.max(0, state.points + amount);
  const after = getStageIndex(state.points);
  if (after > before) {
    pendingStageUp = after;
    return '🎉 「' + STAGES[after].name + '」に成長したよ！';
  }
  return '';
}

// 記録しておいたステージアップを取り出す（取り出すと空になる）
function takeStageUp() {
  const value = pendingStageUp;
  pendingStageUp = null;
  return value;
}

// ステージアップしていたら、お祝いの結果画面を出す
function showStageUpIfNeeded() {
  const index = takeStageUp();
  if (index === null) return;
  showResult({
    icon: '🎉',
    title: 'ステージアップ！',
    sub: '「' + STAGES[index].name + '」に成長したよ',
    rows: [{ icon: '⭐', label: 'いまの成長ポイント', value: Math.floor(state.points) + ' pt' }],
    tone: 'good',
  });
}

/* ==========================================================
   夜更かしペナルティ
   ----------------------------------------------------------
   考え方：
   ・リミット時刻から PENALTY_WINDOW_HOURS 時間の間（ペナルティ期間）だけ有効
   ・期間の中で、リミットから PENALTY_INTERVAL_MINUTES 分ごとに
     PENALTY_POINTS ポイント減る
   ・「前回計算した時刻」から「いま」までに通過した区切りの数だけ減らす
     → 画面を閉じていても、次に開いたときにまとめて計算できる
   ========================================================== */
// 戻り値：実際に減ったポイント
function applyPenalty(now) {
  // 寝ている間は減らない（計算した時刻だけ進めておく）
  if (state.sleeping) {
    state.lastPenaltyCheck = now;
    return 0;
  }
  // 端末の時計が戻っていた場合の保険
  if (state.lastPenaltyCheck > now) {
    state.lastPenaltyCheck = now;
  }

  const intervalMs = PENALTY_INTERVAL_MINUTES * 60 * 1000;
  const windowMs = PENALTY_WINDOW_HOURS * 60 * 60 * 1000;

  // 前回チェックした日の「前日のリミット」から順番に調べる
  let limit = addDays(limitTimeOnSameDay(state.lastPenaltyCheck), -1);
  let totalTicks = 0;

  while (limit < now) {
    // このリミットのペナルティ期間のうち、今回チェックする範囲
    const from = Math.max(state.lastPenaltyCheck, limit);
    const to = Math.min(now, limit + windowMs);
    if (to > from) {
      // リミットからの経過で「何回目の区切りか」を数え、その差が今回の回数
      totalTicks += Math.floor((to - limit) / intervalMs) - Math.floor((from - limit) / intervalMs);
    }
    limit = addDays(limit, 1);
  }

  state.lastPenaltyCheck = now;

  const wanted = totalTicks * PENALTY_POINTS;
  const lost = Math.min(wanted, state.points);   // 0未満にならない
  state.points -= lost;
  return lost;
}

// いま「夜更かし中」かどうか
function isStayingUpLate(now) {
  if (state.sleeping) return false;
  const limit = latestLimitBefore(now);
  return now < limit + PENALTY_WINDOW_HOURS * 60 * 60 * 1000;
}

// ペナルティを計算して、減ったらメッセージを出す
function checkPenaltyAndNotify(prefix) {
  const before = getStageIndex(state.points);
  const lost = applyPenalty(Date.now());
  if (lost > 0) {
    const after = getStageIndex(state.points);
    let text = prefix + '夜更かしで成長ポイントが ' + lost + ' 減っちゃった…';
    if (after < before) text += ' ステージが「' + STAGES[after].name + '」に戻っちゃった。';
    showMessage(text, true);
  }
  saveState();
  render();
}

/* ==========================================================
   ボタンの動き
   ========================================================== */

// ----- おやすみ（寝る） -----
function goToSleep() {
  if (state.sleeping) return;
  const now = Date.now();
  applyPenalty(now);             // 寝る直前までの夜更かしを先に計算
  state.sleeping = true;
  state.sleepStart = now;
  state.lastPenaltyCheck = now;
  el.wakeTimeInput.value = '';
  closeAllModals(true);
  showMessage('おやすみなさい… 🌙 ぐっすり寝ると子犬が育つよ。');
  saveState();
  render();
}

// ----- おはよう（起きた） -----
function wakeUp() {
  if (!state.sleeping) return;
  const now = Date.now();
  let wakeTime = now;

  // 手動で起きた時刻が入力されていたら、それを使う
  const typed = el.wakeTimeInput.value;
  if (typed) {
    const t = parseTimeText(typed);
    const d = new Date(now);
    d.setHours(t.hour, t.minute, 0, 0);
    let candidate = d.getTime();
    if (candidate > now) candidate = addDays(candidate, -1);   // 未来なら昨日の時刻とみなす
    if (candidate <= state.sleepStart) {
      showMessage('その時刻は寝た時刻より前になっちゃう。入れ直してね。', true);
      return;
    }
    wakeTime = candidate;
  }

  const sleepStart = state.sleepStart;
  state.sleeping = false;
  state.sleepStart = null;
  state.lastPenaltyCheck = now;
  el.wakeTimeInput.value = '';

  settleSleep(sleepStart, wakeTime);
}

// ----- 睡眠の精算（報酬・連続記録・グラフ用の記録） -----
// 「おはよう」と「あとから入力」の両方から使う共通の処理
function settleSleep(startTs, endTs) {
  const minutes = (endTs - startTs) / 60000;

  takeStageUp();   // 前回の残りを消しておく

  // 30分未満は報酬なし
  if (minutes < MIN_SLEEP_MINUTES) {
    showMessage('もう少し寝よう… 💤（' + formatDuration(minutes) + 'しか寝ていないよ。' + MIN_SLEEP_MINUTES + '分以上でごほうび！）');
    saveState();
    render();
    showResult({
      icon: '💤',
      title: 'もう少し寝よう',
      sub: formatDuration(minutes) + 'しか寝ていないよ',
      rows: [],
      note: MIN_SLEEP_MINUTES + '分以上寝ると、ごほうびがもらえるよ。',
      tone: 'neutral',
    });
    return;
  }

  // 報酬の計算（時間は切り捨て、最大 MAX_REWARD_HOURS 時間まで）
  const rewardHours = Math.min(Math.floor(minutes / 60), MAX_REWARD_HOURS);
  const gainPoints = rewardHours * POINTS_PER_HOUR;
  const gainFood = Math.floor(rewardHours / FOOD_EVERY_HOURS);
  const gainWater = Math.floor(rewardHours / WATER_EVERY_HOURS);

  let stageMessage = addPoints(gainPoints);
  state.food += gainFood;
  state.water += gainWater;

  let text = formatDuration(minutes) + 'ねたよ！ 成長+' + gainPoints +
             '、ごはん+' + gainFood + '、みず+' + gainWater;

  // 結果画面に出す行
  const rows = [
    { icon: '🕘', label: 'ねた時間', sub: formatClock(startTs) + ' → ' + formatClock(endTs), value: formatDuration(minutes) },
    { icon: '⭐', label: '成長ポイント', value: '+' + gainPoints },
    { icon: '🍖', label: 'ごはん', value: '+' + gainFood },
    { icon: '💧', label: 'みず', value: '+' + gainWater },
  ];
  let note = '';

  // 6時間以上で新しい服
  if (rewardHours >= CLOTHES_REWARD_HOURS) {
    const notOwned = CLOTHES.filter(function (c) { return !state.ownedClothes.includes(c.id); });
    if (notOwned.length > 0) {
      const picked = notOwned[Math.floor(Math.random() * notOwned.length)];
      state.ownedClothes.push(picked.id);
      text += ' 👕 新しい服「' + picked.emoji + picked.name + '」をゲット！';
      rows.push({ icon: picked.emoji, label: '新しい服をゲット！', value: picked.name, highlight: true });
    } else {
      text += ' 服はぜんぶそろっているよ！';
      note = '服はぜんぶそろっているよ！';
    }
  }

  // 連続記録（寝はじめた時刻で判定）
  const streak = recordBedtimeForStreak(startTs);
  if (streak.text) text += ' ' + streak.text;
  if (streak.bonus > 0) {
    rows.push({ icon: '🔥', label: '連続' + state.streak + '日ボーナス', value: '+' + streak.bonus });
    const bonusStage = addPoints(streak.bonus);
    if (bonusStage) stageMessage += ' ' + bonusStage;
  }
  streak.badges.forEach(function (badge) {
    rows.push({ icon: badge.emoji, label: 'バッジをゲット！', value: badge.name, highlight: true });
  });
  if (streak.reset) note = streak.text;
  if (stageMessage) text += ' ' + stageMessage;

  // グラフ用に睡眠の記録を残す
  state.sleepLog.push({ end: endTs, minutes: minutes });
  if (state.sleepLog.length > SLEEP_LOG_MAX) {
    state.sleepLog = state.sleepLog.slice(-SLEEP_LOG_MAX);
  }

  showMessage(text, streak.reset);
  saveState();
  render();

  // 結果画面：ステージアップしたら、そのあとにお祝い画面を出す
  showResult({
    icon: '☀️',
    title: 'おはよう！',
    sub: formatDuration(minutes) + ' ねたよ',
    rows: rows,
    note: note,
    tone: streak.reset ? 'warning' : 'good',
  });
  showStageUpIfNeeded();
}

// ----- 連続記録 -----
// 日付を "2026-11-28" のような文字にする（同じ日かどうかの比較用）
function dateKey(timestamp) {
  const d = new Date(timestamp);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

// 寝た時刻が「リミット前(ontime)」「夜更かし(late)」「昼寝など(none)」のどれか調べる
function classifyBedtime(timestamp) {
  const hourMs = 60 * 60 * 1000;
  const lastLimit = latestLimitBefore(timestamp);
  if (timestamp < lastLimit + PENALTY_WINDOW_HOURS * hourMs) {
    return { type: 'late' };
  }
  const nextLimit = addDays(lastLimit, 1);
  if (nextLimit - timestamp <= ON_TIME_WINDOW_HOURS * hourMs) {
    return { type: 'ontime', limitTs: nextLimit };
  }
  return { type: 'none' };
}

// 寝た時刻から連続記録を更新する。戻り値：{ text: 表示文, bonus: ボーナスpt, reset: リセットしたか }
function recordBedtimeForStreak(bedTs) {
  const result = { text: '', bonus: 0, reset: false, badges: [] };
  const kind = classifyBedtime(bedTs);

  if (kind.type === 'late') {
    if (state.streak > 0) {
      state.streak = 0;
      result.text = '夜更かしで連続記録がリセットされちゃった…';
      result.reset = true;
    }
    return result;
  }
  if (kind.type !== 'ontime') return result;

  // 同じ日のリミットはもう数えている
  const key = dateKey(kind.limitTs);
  if (state.lastStreakTs !== null && dateKey(state.lastStreakTs) === key) return result;

  // 前回が「ひとつ前の日」なら連続、そうでなければ1日目からやり直し
  const consecutive = state.lastStreakTs !== null &&
                      dateKey(addDays(state.lastStreakTs, 1)) === key;
  const oldBest = state.bestStreak;
  state.streak = consecutive ? state.streak + 1 : 1;
  state.lastStreakTs = kind.limitTs;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;

  result.bonus = Math.min(state.streak, STREAK_BONUS_MAX_DAYS) * STREAK_BONUS_PER_DAY;
  result.text = '🔥 リミット前に寝て連続' + state.streak + '日！ ボーナス+' + result.bonus;

  // 新しくもらえたバッジ
  STREAK_BADGES.forEach(function (badge) {
    if (state.streak >= badge.days && oldBest < badge.days) {
      result.text += ' ' + badge.emoji + '「' + badge.name + '」バッジをゲット！';
      result.badges.push(badge);
    }
  });
  return result;
}

// ----- 寝た時刻・起きた時刻をあとから入力（押し忘れ用） -----
function recordPastSleep() {
  if (state.sleeping) return;
  const bedText = el.pastBedInput.value;
  const wakeText = el.pastWakeInput.value;
  if (!isValidTimeText(bedText) || !isValidTimeText(wakeText)) {
    // 画面の裏にあるメッセージ欄ではなく、入力画面の中にエラーを出す
    el.pastSleepError.textContent = '寝た時刻と起きた時刻を両方入れてね。';
    el.pastSleepError.hidden = false;
    return;
  }
  el.pastSleepError.hidden = true;
  closeAllModals(true);

  const now = Date.now();
  // 起きた時刻：「いまより前でいちばん近いその時刻」
  let wakeTs = timeTextOnDay(wakeText, now);
  if (wakeTs > now) wakeTs = addDays(wakeTs, -1);
  // 寝た時刻：「起きた時刻より前でいちばん近いその時刻」（同じ時刻なら前日）
  let bedTs = timeTextOnDay(bedText, wakeTs);
  if (bedTs >= wakeTs) bedTs = addDays(bedTs, -1);

  el.pastBedInput.value = '';
  el.pastWakeInput.value = '';
  settleSleep(bedTs, wakeTs);
}

// "HH:MM" と日付(ミリ秒)から、その日のその時刻(ミリ秒)を作る
function timeTextOnDay(text, dayTimestamp) {
  const t = parseTimeText(text);
  const d = new Date(dayTimestamp);
  d.setHours(t.hour, t.minute, 0, 0);
  return d.getTime();
}

// ----- ごはん -----
function feedDog() {
  if (state.sleeping || state.food <= 0) return;
  state.food -= 1;
  const stageMessage = addPoints(CARE_POINTS);
  showMessage('もぐもぐ… 🍖 おいしいね！ 成長+' + CARE_POINTS + ' ' + stageMessage);
  saveState();
  render();
  showStageUpIfNeeded();
}

// ----- みず -----
function giveWater() {
  if (state.sleeping || state.water <= 0) return;
  state.water -= 1;
  const stageMessage = addPoints(CARE_POINTS);
  showMessage('ごくごく… 💧 すっきり！ 成長+' + CARE_POINTS + ' ' + stageMessage);
  saveState();
  render();
  showStageUpIfNeeded();
}

// ----- きせかえ -----
function openWardrobe() {
  renderWardrobe();
  openModal('wardrobe');
}

function wearClothes(id) {
  state.wornClothes = id;   // null なら「ぬぐ」
  saveState();
  render();
  renderWardrobe();
}

// ----- リミット時刻の変更 -----
function changeLimit() {
  const value = el.limitInput.value;
  if (!isValidTimeText(value)) {
    el.limitInput.value = state.limitTime;   // 空などは元に戻す
    return;
  }
  applyPenalty(Date.now());          // 変更前のリミットで、ここまでの分を先に計算
  state.limitTime = value;
  state.lastPenaltyCheck = Date.now();
  showMessage('リミットを ' + displayLimit(value) + ' にしたよ。');
  saveState();
  render();
}

/* ==========================================================
   画面の表示
   ========================================================== */
function showMessage(text, isWarning) {
  el.messageText.textContent = text;
  el.messageText.classList.toggle('is-warning', Boolean(isWarning));
}

// 00:00 は 24:00 と表示する
function displayLimit(text) {
  return text === '00:00' ? '24:00' : text;
}

function render() {
  const now = Date.now();
  const stageIndex = getStageIndex(state.points);
  const stage = STAGES[stageIndex];
  const nextStage = STAGES[stageIndex + 1];
  const sleeping = state.sleeping;
  const staying = isStayingUpLate(now);

  // 上部ステータス
  el.stageName.textContent = stage.name;
  const pointsLabel = String(Math.floor(state.points));
  if (el.pointsText.textContent !== pointsLabel) {
    el.pointsText.textContent = pointsLabel;
    el.pointsText.classList.remove('bump');   // 数字が変わったときだけ、ぽんと跳ねさせる
    void el.pointsText.offsetWidth;
    el.pointsText.classList.add('bump');
  }
  if (nextStage) {
    const remain = nextStage.minPoints - state.points;
    el.nextStageText.textContent = '次の「' + nextStage.name + '」まであと ' + Math.ceil(remain) + ' pt';
    const range = nextStage.minPoints - stage.minPoints;
    el.progressBar.style.width = Math.min(100, ((state.points - stage.minPoints) / range) * 100) + '%';
  } else {
    el.nextStageText.textContent = '最大ステージだよ！';
    el.progressBar.style.width = '100%';
  }

  // リミット（入力中に書き換えてしまわないよう、フォーカス中は触らない）
  if (document.activeElement !== el.limitInput) el.limitInput.value = state.limitTime;
  el.limitHint.textContent = displayLimit(state.limitTime);

  // 子犬と服
  // 実際の大きさは CSS が「ステージの大きさ × 画面の広さ」で決める
  el.dogWrap.style.setProperty('--dog-size', stage.size + 'px');
  // 見た目（写真が暗くなる・😴が出る）は、.app の "sleeping" クラスに合わせて CSS が切り替える
  const worn = findClothes(state.wornClothes);
  // drawn の服は文字を出さず、CSS で描いた見た目を使う
  el.clothesEmoji.textContent = (worn && !worn.drawn) ? worn.emoji : '';
  el.clothesEmoji.className = 'clothes-emoji' +
    (worn ? ' slot-' + worn.slot : '') +
    (worn && worn.drawn ? ' drawn-' + worn.drawn : '');

  // 状態による見た目の切り替え
  el.app.classList.toggle('sleeping', sleeping);
  el.app.classList.toggle('sad', staying);
  el.sadMark.hidden = !staying;
  el.warningText.hidden = !staying;

  // ボタン
  el.foodCount.textContent = state.food;
  el.waterCount.textContent = state.water;
  el.feedButton.disabled = sleeping || state.food <= 0;
  el.waterButton.disabled = sleeping || state.water <= 0;
  el.dressButton.disabled = sleeping;
  el.sleepButton.hidden = sleeping;
  el.wakeButton.hidden = !sleeping;
  el.wakeFixBox.hidden = !sleeping;
  el.pastSleepOpenButton.hidden = sleeping;

  renderStreak();
  renderSleepGraph();
  renderSleepTimer();
}

// 連続記録とバッジの表示（メイン画面のチップと、きろく画面の両方）
function renderStreak() {
  el.streakText.textContent = '🔥 連続 ' + state.streak + '日';
  el.recordStreak.textContent = state.streak;
  el.recordBest.textContent = state.bestStreak;

  el.badgeList.innerHTML = '';
  STREAK_BADGES.forEach(function (badge) {
    const earned = state.bestStreak >= badge.days;
    const item = document.createElement('div');
    item.className = 'badge' + (earned ? '' : ' locked');
    const emoji = document.createElement('span');
    emoji.className = 'badge-emoji';
    emoji.textContent = earned ? badge.emoji : '🔒';
    item.appendChild(emoji);
    item.appendChild(document.createTextNode(badge.name));
    const days = document.createElement('span');
    days.textContent = badge.days + '日';
    item.appendChild(days);
    el.badgeList.appendChild(item);
  });
}

// 過去 GRAPH_DAYS 日間の睡眠時間を棒グラフにする（起きた日ごとに合計）
function renderSleepGraph() {
  el.sleepGraph.innerHTML = '';
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  const today = new Date();
  today.setHours(12, 0, 0, 0);   // 日付だけ使うので正午にそろえる
  let sumHours = 0;              // 平均を出すための合計
  let countedDays = 0;           // 睡眠の記録がある日数

  for (let i = GRAPH_DAYS - 1; i >= 0; i--) {
    const dayTs = addDays(today.getTime(), -i);
    const key = dateKey(dayTs);
    let total = 0;
    state.sleepLog.forEach(function (item) {
      if (dateKey(item.end) === key) total += item.minutes;
    });
    const hours = total / 60;
    if (total > 0) {
      sumHours += hours;
      countedDays += 1;
    }

    const col = document.createElement('div');
    col.className = 'graph-col';

    const value = document.createElement('span');
    value.className = 'graph-value';
    value.textContent = total > 0 ? hours.toFixed(1) : '-';

    const area = document.createElement('div');
    area.className = 'graph-bar-area';
    const bar = document.createElement('div');
    bar.className = 'graph-bar' + (hours >= GRAPH_GOOD_HOURS ? ' good' : '');
    bar.style.height = Math.min(100, (hours / GRAPH_MAX_HOURS) * 100) + '%';
    area.appendChild(bar);

    const label = document.createElement('span');
    label.className = 'graph-label' + (i === 0 ? ' today' : '');
    label.textContent = weekdays[new Date(dayTs).getDay()];

    col.appendChild(value);
    col.appendChild(area);
    col.appendChild(label);
    el.sleepGraph.appendChild(col);
  }

  el.sleepAverage.textContent = countedDays > 0
    ? (sumHours / countedDays).toFixed(1) + '時間'
    : '-';
}

// 寝ている時間の表示（1秒ごとに更新）
function renderSleepTimer() {
  if (!state.sleeping) {
    el.sleepTimerText.hidden = true;
    return;
  }
  const minutes = (Date.now() - state.sleepStart) / 60000;
  el.sleepTimerText.hidden = false;
  el.sleepTimerText.textContent =
    formatClock(state.sleepStart) + ' から ' + formatDuration(Math.max(0, minutes)) + ' ねてるよ 💤';
}

// きせかえ画面の中身を作る
function renderWardrobe() {
  el.wardrobeList.innerHTML = '';

  // 「ぬぐ」ボタン
  el.wardrobeList.appendChild(makeWardrobeButton('🐶', 'ぬぐ', state.wornClothes === null, false, function () {
    wearClothes(null);
  }));

  // 服ぜんぶ。もらっていない服は「？」で表示（押せない）
  CLOTHES.forEach(function (c) {
    const owned = state.ownedClothes.includes(c.id);
    el.wardrobeList.appendChild(makeWardrobeButton(
      owned ? c.emoji : '❓',
      owned ? c.name : 'まだない',
      state.wornClothes === c.id,
      !owned,
      function () { wearClothes(c.id); }
    ));
  });
}

function makeWardrobeButton(emoji, label, selected, disabled, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wardrobe-item' + (selected ? ' selected' : '');
  button.disabled = disabled;
  const emojiSpan = document.createElement('span');
  emojiSpan.className = 'item-emoji';
  emojiSpan.textContent = emoji;
  button.appendChild(emojiSpan);
  button.appendChild(document.createTextNode(label));
  button.addEventListener('click', onClick);
  return button;
}

/* ==========================================================
   モーダル画面（ポップアップ）の仕組み
   ----------------------------------------------------------
   ・index.html の class="modal" の画面を、名前（wardrobe, settings など）で開閉する
   ・data-close-modal の付いたボタン、背景のタップ、Escキーで閉じる
   ・結果画面（おはよう・ステージアップなど）は、順番待ちの列(resultQueue)に入れて
     1つずつ表示する
   ========================================================== */
const resultQueue = [];          // 順番待ちの結果画面
let lastFocusedElement = null;   // モーダルを開く前にフォーカスがあったボタン
let confirmAction = null;        // かくにん画面で OK が押されたときにする処理

function getModal(name) {
  return document.getElementById(name + 'Modal');
}

// 名前でモーダルを開く（すでに開いている別のモーダルは閉じる）
function openModal(name) {
  const modal = getModal(name);
  if (!modal) return;
  closeAllModals(true);
  lastFocusedElement = document.activeElement;
  modal.hidden = false;
  const card = modal.querySelector('.modal-card');
  if (card) card.focus();        // キーボードや読み上げ機能のために、カードにフォーカスを移す
}

// 名前でモーダルを閉じる。結果画面なら、順番待ちの次を表示する
function closeModal(name, skipQueue) {
  const modal = getModal(name);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  if (name === 'town') stopTownLoop();   // まちを閉じたら、住人の動きを止める
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
  if (name === 'result' && !skipQueue && resultQueue.length > 0) {
    setTimeout(showNextResult, 250);
  }
}

// 開いているモーダルをすべて閉じる（skipQueue が true なら次の結果画面は出さない）
function closeAllModals(skipQueue) {
  document.querySelectorAll('.modal').forEach(function (modal) {
    if (!modal.hidden) closeModal(modal.id.replace(/Modal$/, ''), skipQueue);
  });
}

// ----- 結果画面 -----
// data の形：{ icon, title, sub, rows: [{ icon, label, sub, value, highlight }], note, tone }
function showResult(data) {
  resultQueue.push(data);
  if (el.resultModal.hidden) showNextResult();
}

function showNextResult() {
  const data = resultQueue.shift();
  if (!data) return;

  el.resultCard.className = 'modal-card result-card tone-' + (data.tone || 'good');
  el.resultIcon.textContent = data.icon || '☀️';
  el.resultTitle.textContent = data.title || '';
  el.resultSub.textContent = data.sub || '';
  el.resultSub.hidden = !data.sub;

  el.resultRows.innerHTML = '';
  (data.rows || []).forEach(function (row, index) {
    const li = document.createElement('li');
    if (row.highlight) li.className = 'highlight';
    li.style.setProperty('--i', index);   // 1行ずつ順番に出すための番号

    const icon = document.createElement('span');
    icon.className = 'row-icon';
    icon.textContent = row.icon;

    const label = document.createElement('span');
    label.className = 'row-label';
    label.textContent = row.label;
    if (row.sub) {
      const small = document.createElement('small');
      small.textContent = row.sub;
      label.appendChild(small);
    }

    const value = document.createElement('span');
    value.className = 'row-value';
    value.textContent = row.value;

    li.appendChild(icon);
    li.appendChild(label);
    li.appendChild(value);
    el.resultRows.appendChild(li);
  });
  el.resultRows.hidden = !(data.rows && data.rows.length > 0);

  el.resultNote.textContent = data.note || '';
  el.resultNote.hidden = !data.note;

  openModal('result');
}

// ----- かくにん画面 -----
function askConfirm(options) {
  el.confirmTitle.textContent = options.title;
  el.confirmText.textContent = options.text;
  el.confirmOkButton.textContent = options.okLabel || 'OK';
  confirmAction = options.onOk;
  openModal('confirm');
}

// ----- データのリセット -----
function resetGame() {
  state = createDefaultState();
  resultQueue.length = 0;
  saveState();
  showMessage('データをリセットしたよ。はじめからスタート！');
  render();
}

/* ==========================================================
   あそびかた・せってい画面の文章
   数字は game.js 先頭の定数から作るので、定数を変えても説明が古くならない
   ========================================================== */
function renderHelp() {
  const items = [
    ['🌙', 'ねる', '寝る前に「おやすみ」、起きたら「おはよう」を押します。寝ている間は、ごはん・みず・きせかえは使えません。'],
    ['⭐', 'ごほうび',
      '寝た時間が長いほど成長します。1時間ごとに成長+' + POINTS_PER_HOUR + '（最大' + MAX_REWARD_HOURS + '時間分）、' +
      FOOD_EVERY_HOURS + '時間ごとにごはん+1、' + WATER_EVERY_HOURS + '時間ごとにみず+1。' +
      CLOTHES_REWARD_HOURS + '時間以上寝ると新しい服がもらえます。' + MIN_SLEEP_MINUTES + '分未満はごほうびなしです。'],
    ['🍖', 'おせわ', 'ごはん・みずをあげると、成長+' + CARE_POINTS + 'ずつ。持っている数が0のときは押せません。'],
    ['🏘️', 'まち',
      '上の家のボタンで、まちの人たちに会えます。ごはん・みずをプレゼントするとなかよし度が上がり、♥が増えるたびに成長+' +
      TOWN_HEART_REWARD_POINTS + '。♥がMAXになると服がもらえることも。住人にも寝る時間があり、夜のまちはしずかです。'],
    ['⏰', 'ねるリミット',
      'リミットを過ぎても寝ないと、' + PENALTY_INTERVAL_MINUTES + '分ごとに成長ポイントが' + PENALTY_POINTS +
      '減ります（リミットの' + PENALTY_WINDOW_HOURS + '時間後まで）。ステージが下がることもあります。'],
    ['🔥', '連続記録',
      'リミットの' + ON_TIME_WINDOW_HOURS + '時間前〜リミットの間に寝ると、連続日数が増えてボーナスがもらえます。夜更かしするとリセットです。'],
    ['📝', '押し忘れたとき', '「押し忘れ入力」で寝た時刻と起きた時刻をあとから入れられます。寝ている間は、起きた時刻を直してから「おはよう」を押せます。'],
  ];

  el.helpList.innerHTML = '';
  items.forEach(function (item) {
    const li = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'help-icon';
    icon.textContent = item[0];
    const body = document.createElement('div');
    const title = document.createElement('span');
    title.className = 'help-title';
    title.textContent = item[1];
    const text = document.createElement('span');
    text.className = 'help-body';
    text.textContent = item[2];
    body.appendChild(title);
    body.appendChild(text);
    li.appendChild(icon);
    li.appendChild(body);
    el.helpList.appendChild(li);
  });

  el.settingsHelp.textContent =
    'この時刻を過ぎても寝ていないと、' + PENALTY_INTERVAL_MINUTES + '分ごとに成長ポイントが' + PENALTY_POINTS +
    '減ります。00:00 は 24:00 のことです。';
}

/* ==========================================================
   子犬の3D風の動き
   ・指やマウスの位置に合わせて、子犬と台が立体的に傾く
   ・タップするとぷにっと動く
   ========================================================== */
function setupDogInteraction() {
  const stage = el.dogStage;
  const tilt = el.dogTilt;

  function tiltToPointer(event) {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;    // -0.5 〜 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    tilt.style.setProperty('--ry', (x * 28).toFixed(1) + 'deg');
    tilt.style.setProperty('--rx', (-y * 20).toFixed(1) + 'deg');
  }

  function resetTilt() {
    tilt.style.setProperty('--rx', '0deg');
    tilt.style.setProperty('--ry', '0deg');
  }

  stage.addEventListener('pointermove', tiltToPointer);
  stage.addEventListener('pointerdown', tiltToPointer);
  stage.addEventListener('pointerleave', resetTilt);
  stage.addEventListener('pointercancel', resetTilt);
  stage.addEventListener('pointerup', function (event) {
    if (event.pointerType !== 'mouse') resetTilt();   // 指を離したら元にもどす
  });

  // タップ：ぷにっと動く（寝ているときはそっとしておく）
  stage.addEventListener('click', function () {
    if (state.sleeping) return;
    el.dogEmoji.classList.remove('poked');
    void el.dogEmoji.offsetWidth;                     // アニメーションをやり直すためのおまじない
    el.dogEmoji.classList.add('poked');
  });
}

/* ==========================================================
   🏘️ まち（トモダチコレクション風）
   ----------------------------------------------------------
   ・まちには、まりあと8人の住人がいて、ぶらぶら歩いたり、おしゃべりしたりする
   ・住人にはそれぞれ「ねる時間」があり、時刻（本物の時計）に合わせて家に帰って寝る
     （夜のまちは静か。夜型の人だけ起きている）
   ・住人をタップして、ごはん・みずをプレゼントするとなかよし度が上がる
   ・まちを開いている間だけ、requestAnimationFrame で動かす
   ========================================================== */
const townEl = {
  scene: document.getElementById('townScene'),
  layer: document.getElementById('townLayer'),
  celestial: document.getElementById('townCelestial'),
  clock: document.getElementById('townClock'),
  toast: document.getElementById('townToast'),
  panelEmoji: document.getElementById('townPanelEmoji'),
  panelName: document.getElementById('townPanelName'),
  panelJob: document.getElementById('townPanelJob'),
  panelHearts: document.getElementById('townPanelHearts'),
  panelText: document.getElementById('townPanelText'),
  feedButton: document.getElementById('townFeedButton'),
  waterButton: document.getElementById('townWaterButton'),
  talkButton: document.getElementById('townTalkButton'),
  openButton: document.getElementById('townButton'),
};

const town = {
  built: false,          // 建物と住人を作ったか
  running: false,        // 動かしている最中か
  walkers: [],           // 歩く人たち（まりあ＋住人）
  byId: {},              // id から歩く人を探す
  buildings: [],         // 建物 { data, node }
  last: 0,               // 前回のフレームの時刻
  rafId: 0,
  selectedId: null,      // タップして選んでいる人
  panelFor: null,        // パネルに表示中の人（写真を描き直さないための印）
  nextBubbleAt: 0,
  lastPanelAt: 0,
  lastClockMinute: -1,
  toastTimer: 0,
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// bed 時〜wake 時の間が「ねている時間」。日をまたぐ場合（21時〜6時など）も扱える
function inSleepWindow(hour, bed, wake) {
  return bed > wake ? (hour >= bed || hour < wake) : (hour >= bed && hour < wake);
}

function findResident(id) {
  return TOWN_RESIDENTS.find(function (r) { return r.id === id; }) || null;
}

function getFriendship(id) {
  return state.friendship[id] || 0;
}

function heartsOf(friendship) {
  return Math.floor(friendship / TOWN_POINTS_PER_HEART);
}

function isWalkerAsleep(walker, hour) {
  if (walker.isPlayer) return state.sleeping;
  return inSleepWindow(hour, walker.data.bed, walker.data.wake);
}

// 家の前の場所（ここから出てきて、ここに帰る）
function doorFor(id) {
  const building = TOWN_BUILDINGS.find(function (b) { return b.owners && b.owners.includes(id); });
  return building ? { x: building.x, y: Math.max(building.y + 11, 57) } : { x: 50, y: 70 };
}

// ----- まちを作る（最初に開いたとき1回だけ） -----
function buildTown() {
  if (town.built) return;
  town.built = true;

  // 建物とかざり
  TOWN_BUILDINGS.forEach(function (data) {
    const node = document.createElement('div');
    node.className = 'town-building' + (data.deco ? ' decor' : '');
    node.style.left = data.x + '%';
    node.style.top = data.y + '%';
    node.style.zIndex = Math.round(data.y * 10);
    node.style.setProperty('--bk', data.size || 1);

    const emoji = document.createElement('span');
    emoji.className = 'building-emoji';
    emoji.textContent = data.emoji;
    node.appendChild(emoji);

    if (data.label) {
      const label = document.createElement('span');
      label.className = 'building-label';
      label.textContent = data.label;
      node.appendChild(label);
    }
    if (data.owners) {
      const zzz = document.createElement('span');
      zzz.className = 'building-zzz';
      zzz.textContent = '💤';
      node.appendChild(zzz);
      node.addEventListener('click', function () { selectTownPerson(data.owners[0]); });
    }
    townEl.layer.appendChild(node);
    town.buildings.push({ data: data, node: node });
  });

  // 歩く人たち：まりあ ＋ 住人
  createWalker({ id: 'player', name: 'まりあ' }, true);
  TOWN_RESIDENTS.forEach(function (res) { createWalker(res, false); });
}

function createWalker(data, isPlayer) {
  const node = document.createElement('div');
  node.className = 'town-walker';
  node.hidden = true;

  const bubble = document.createElement('div');
  bubble.className = 'walker-bubble';

  const hop = document.createElement('div');
  hop.className = 'walker-hop';
  const body = document.createElement('div');
  body.className = 'walker-body';
  if (isPlayer) {
    const photo = document.createElement('img');
    photo.className = 'walker-photo';
    photo.src = 'maria.jpg';
    photo.alt = data.name;
    photo.draggable = false;
    body.appendChild(photo);
  } else {
    body.textContent = data.emoji;
  }
  hop.appendChild(body);

  const name = document.createElement('div');
  name.className = 'walker-name';
  name.textContent = data.name;

  node.appendChild(bubble);
  node.appendChild(hop);
  node.appendChild(name);
  node.addEventListener('click', function (event) {
    event.stopPropagation();
    selectTownPerson(data.id);
  });

  const door = doorFor(data.id);
  const walker = {
    id: data.id, data: data, isPlayer: isPlayer, el: node, bubble: bubble,
    x: door.x, y: door.y, tx: door.x, ty: door.y,
    speed: randomBetween(5, 8),    // 1秒に進む距離（%）
    wait: 0, mode: 'asleep',       // idle=立ち止まる / walk=歩く / goHome=帰る / asleep=家の中
    door: door, bubbleTimer: 0,
  };
  townEl.layer.appendChild(node);
  town.walkers.push(walker);
  town.byId[walker.id] = walker;
}

// ----- まちを開く／閉じる -----
function openTown() {
  buildTown();
  openModal('town');
  measureTown();

  // いまの時刻に合わせて、起きている人は街に、寝ている人は家の中に
  const hour = new Date().getHours();
  town.walkers.forEach(function (w) {
    if (isWalkerAsleep(w, hour)) {
      w.mode = 'asleep';
      w.el.hidden = true;
    } else if (w.mode === 'asleep') {
      w.x = randomBetween(TOWN_WALK_AREA.minX, TOWN_WALK_AREA.maxX);
      w.y = randomBetween(TOWN_WALK_AREA.minY, TOWN_WALK_AREA.maxY);
      w.mode = 'idle';
      w.wait = randomBetween(0.2, 2);
      w.el.hidden = false;
      setWalkerPosition(w);
    }
  });

  town.panelFor = undefined;     // パネルを描き直す
  town.lastClockMinute = -1;
  renderTownPanel();
  startTownLoop();
}

function startTownLoop() {
  if (town.running) return;
  town.running = true;
  town.last = performance.now();
  town.nextBubbleAt = town.last + 800;
  town.rafId = requestAnimationFrame(townTick);
}

function stopTownLoop() {
  town.running = false;
  cancelAnimationFrame(town.rafId);
}

// 画面の広さに合わせて、建物や人の大きさを決める（CSS の --ts）
function measureTown() {
  const width = townEl.scene.clientWidth || 440;
  townEl.scene.style.setProperty('--ts', clampNumber(width / 440, 0.8, 1.7).toFixed(2));
}

// ----- 1フレームごとの処理 -----
function townTick(timestamp) {
  if (!town.running) return;
  const dt = Math.min(0.1, (timestamp - town.last) / 1000);
  town.last = timestamp;
  const now = new Date();
  const hour = now.getHours();

  town.walkers.forEach(function (w) { updateWalker(w, dt, hour); });
  updateTownBuildings(hour);

  if (now.getMinutes() !== town.lastClockMinute) {
    town.lastClockMinute = now.getMinutes();
    updateTownClock(now);
  }
  if (timestamp >= town.nextBubbleAt) {
    speakRandomly(hour);
    town.nextBubbleAt = timestamp + randomBetween(TOWN_BUBBLE_INTERVAL_MS[0], TOWN_BUBBLE_INTERVAL_MS[1]);
  }
  if (timestamp - town.lastPanelAt > 1500) {   // ねた・起きたの変化をパネルに反映
    town.lastPanelAt = timestamp;
    renderTownPanel();
  }
  town.rafId = requestAnimationFrame(townTick);
}

function updateWalker(w, dt, hour) {
  const sleepy = isWalkerAsleep(w, hour);
  if (sleepy) {
    if (w.mode === 'asleep') return;
    if (w.mode !== 'goHome') {            // ねる時間になったら、家に帰る
      w.mode = 'goHome';
      w.tx = w.door.x;
      w.ty = w.door.y;
    }
  } else if (w.mode === 'asleep' || w.mode === 'goHome') {
    if (w.mode === 'asleep') {            // 起きて、家の前に出てくる
      w.x = w.door.x;
      w.y = w.door.y;
      w.el.hidden = false;
      setWalkerPosition(w);
    }
    w.mode = 'idle';
    w.wait = randomBetween(0.3, 2);
  }

  if (w.mode === 'idle') {
    w.el.classList.remove('walking');
    w.wait -= dt;
    if (w.wait <= 0) {
      pickTownTarget(w);
      w.mode = 'walk';
    }
    return;
  }

  // 目的地に向かって歩く
  const dx = w.tx - w.x;
  const dy = w.ty - w.y;
  const dist = Math.hypot(dx, dy);
  const step = w.speed * dt;
  if (dist <= step) {                      // 到着
    w.x = w.tx;
    w.y = w.ty;
    setWalkerPosition(w);
    w.el.classList.remove('walking');
    if (w.mode === 'goHome') {
      w.mode = 'asleep';
      w.el.hidden = true;
      w.el.classList.remove('speaking');
    } else {
      w.mode = 'idle';
      w.wait = randomBetween(1.2, 4);
    }
    return;
  }
  w.x += (dx / dist) * step;
  w.y += (dy / dist) * step;
  if (Math.abs(dx) > 0.3) w.el.classList.toggle('face-left', dx < 0);
  w.el.classList.add('walking');
  setWalkerPosition(w);
}

// 次に行く場所を決める。ときどき、ほかの人のところへおしゃべりしに行く
function pickTownTarget(w) {
  const area = TOWN_WALK_AREA;
  const others = town.walkers.filter(function (o) {
    return o !== w && (o.mode === 'idle' || o.mode === 'walk');
  });
  if (others.length > 0 && Math.random() < 0.25) {
    const friend = pickOne(others);
    w.tx = clampNumber(friend.x + randomBetween(-7, 7), area.minX, area.maxX);
    w.ty = clampNumber(friend.y + randomBetween(-4, 4), area.minY, area.maxY);
  } else {
    w.tx = randomBetween(area.minX, area.maxX);
    w.ty = randomBetween(area.minY, area.maxY);
  }
}

// 位置・手前奥の重なり・遠近の大きさを反映
function setWalkerPosition(w) {
  w.el.style.left = w.x + '%';
  w.el.style.top = w.y + '%';
  w.el.style.zIndex = Math.round(w.y * 10);
  w.el.style.setProperty('--wy', (22 + w.y * 0.28).toFixed(1));   // 手前ほど大きく
}

// 建物：中で誰かが寝ていれば 💤、夜に誰かが起きていれば明かりをつける
function updateTownBuildings(hour) {
  const night = hour >= 19 || hour < 5;
  town.buildings.forEach(function (b) {
    if (!b.data.owners) return;
    const owners = b.data.owners.map(function (id) { return town.byId[id]; });
    const someoneSleeping = owners.some(function (w) { return w && w.mode === 'asleep'; });
    const someoneAwake = owners.some(function (w) { return w && w.mode !== 'asleep'; });
    b.node.classList.toggle('sleeping', someoneSleeping);
    b.node.classList.toggle('lit', night && someoneAwake);
  });
}

// 空の色・太陽/月・時計表示
function updateTownClock(now) {
  const hour = now.getHours();
  let phase = 'night';
  let icon = '🌙';
  let label = 'よる';
  if (hour >= 5 && hour < 7)        { phase = 'dawn';    icon = '🌅'; label = 'あさやけ'; }
  else if (hour >= 7 && hour < 16)  { phase = 'day';     icon = '☀️'; label = 'ひる'; }
  else if (hour >= 16 && hour < 19) { phase = 'evening'; icon = '🌇'; label = 'ゆうがた'; }

  townEl.scene.className = 'town-scene tod-' + phase;
  townEl.celestial.textContent = phase === 'night' ? '🌙' : (phase === 'evening' ? '🌇' : '☀️');

  const residents = town.walkers.filter(function (w) { return !w.isPlayer; });
  const awake = residents.filter(function (w) { return w.mode !== 'asleep'; }).length;
  townEl.clock.textContent = icon + ' ' + label + ' ' + pad2(hour) + ':' + pad2(now.getMinutes()) +
                             '　おきてる ' + awake + '/' + residents.length + '人';
}

// ----- ふきだし -----
function showBubble(w, text, durationMs) {
  w.bubble.textContent = text;
  w.el.classList.add('speaking');
  clearTimeout(w.bubbleTimer);
  w.bubbleTimer = setTimeout(function () { w.el.classList.remove('speaking'); }, durationMs || 3200);
}

// いまの状況に合ったセリフを選ぶ
function pickLineFor(w, hour) {
  const res = w.data;
  const night = hour >= 21 || hour < 5;
  if (state.sleeping && Math.random() < 0.5) return pickOne(TOWN_QUIET_LINES);
  if (!state.sleeping && isStayingUpLate(Date.now()) && Math.random() < 0.5) return pickOne(TOWN_WORRY_LINES);
  if (night && res.nightLines && res.nightLines.length > 0) return pickOne(res.nightLines);
  return pickOne(res.lines);
}

function speakRandomly(hour) {
  const candidates = town.walkers.filter(function (w) {
    return !w.isPlayer && w.mode !== 'asleep' && !w.el.classList.contains('speaking');
  });
  if (candidates.length === 0) return;
  const w = pickOne(candidates);
  showBubble(w, pickLineFor(w, hour));
}

// ----- 人を選ぶ・パネル -----
function selectTownPerson(id) {
  town.selectedId = id;
  town.walkers.forEach(function (w) { w.el.classList.toggle('selected', w.id === id); });
  renderTownPanel();
}

function renderTownPanel() {
  const id = town.selectedId;
  const hour = new Date().getHours();

  // 選んでいる人が変わったときだけ、顔（絵文字・写真）を描き直す
  if (town.panelFor !== id) {
    town.panelFor = id;
    townEl.panelEmoji.innerHTML = '';
    if (id === 'player') {
      const photo = document.createElement('img');
      photo.className = 'panel-photo';
      photo.src = 'maria.jpg';
      photo.alt = 'まりあ';
      townEl.panelEmoji.appendChild(photo);
    } else {
      const res = findResident(id);
      townEl.panelEmoji.textContent = res ? res.emoji : '👋';
    }
  }

  // だれも選んでいない
  if (!id) {
    townEl.panelName.textContent = 'まちの人をタップしてみよう';
    townEl.panelJob.textContent = '';
    townEl.panelHearts.textContent = '';
    townEl.panelText.textContent = '住人は、ねる時間になると家に帰って寝ます。夜のまちはしずかです。';
    setTownButtons(false, false, false);
    return;
  }

  // まりあ本人
  if (id === 'player') {
    townEl.panelName.textContent = 'まりあ';
    townEl.panelJob.textContent = 'あなた（' + STAGES[getStageIndex(state.points)].name + '）';
    townEl.panelHearts.textContent = '';
    townEl.panelText.textContent = '成長ポイント ' + Math.floor(state.points) + ' pt ／ 連続 ' + state.streak + '日' +
      (state.sleeping ? '　いまは ねています 💤' : '');
    setTownButtons(false, false, false);
    return;
  }

  // 住人
  const res = findResident(id);
  const walker = town.byId[id];
  const asleep = walker.mode === 'asleep' || walker.mode === 'goHome';
  const friendship = getFriendship(id);
  const hearts = heartsOf(friendship);
  const maxHearts = heartsOf(TOWN_MAX_FRIENDSHIP);

  townEl.panelName.textContent = res.name;
  townEl.panelJob.textContent = res.job;
  townEl.panelHearts.textContent = '♥'.repeat(hearts) + '♡'.repeat(maxHearts - hearts);
  townEl.panelText.textContent = res.trait + '。すきなもの：' + (res.likes === 'food' ? 'ごはん 🍖' : 'みず 💧') +
    '。ねる時間：' + res.bed + '時ごろ〜' + res.wake + '時。' +
    (asleep ? '　いまは ねています 💤' : '');

  const canGift = !state.sleeping && !asleep && friendship < TOWN_MAX_FRIENDSHIP;
  townEl.feedButton.textContent = '🍖 ごはん ' + state.food;
  townEl.waterButton.textContent = '💧 みず ' + state.water;
  setTownButtons(canGift && state.food > 0, canGift && state.water > 0, !asleep);
}

function setTownButtons(feed, water, talk) {
  townEl.feedButton.disabled = !feed;
  townEl.waterButton.disabled = !water;
  townEl.talkButton.disabled = !talk;
}

// ----- おはなし -----
function talkToTownPerson() {
  const w = town.byId[town.selectedId];
  if (!w || w.isPlayer || w.mode === 'asleep') return;
  showBubble(w, pickLineFor(w, new Date().getHours()), 3600);
}

// ----- プレゼント -----
function giveTownGift(kind) {
  const id = town.selectedId;
  const res = findResident(id);
  const walker = town.byId[id];
  if (!res || !walker) return;

  if (state.sleeping) {
    showTownToast('寝ている間は、プレゼントできないよ');
    return;
  }
  if (walker.mode === 'asleep' || walker.mode === 'goHome') {
    showTownToast(res.name + 'は ねているよ 💤');
    return;
  }
  const before = getFriendship(id);
  if (before >= TOWN_MAX_FRIENDSHIP) {
    showTownToast(res.name + 'とは もうなかよしMAXだよ！');
    return;
  }
  if (state[kind] <= 0) return;

  state[kind] -= 1;
  const liked = res.likes === kind;
  const after = Math.min(TOWN_MAX_FRIENDSHIP, before + (liked ? TOWN_GIFT_LIKED : TOWN_GIFT_NORMAL));
  state.friendship[id] = after;

  showBubble(walker, pickOne(liked ? TOWN_THANKS_LIKED : TOWN_THANKS), 3200);
  let text = res.name + 'は ' + (liked ? 'とても よろこんでいる！' : 'よろこんでいる。');

  // ♥ が増えたら、まりあに成長ポイント
  const newHearts = heartsOf(after) - heartsOf(before);
  if (newHearts > 0) {
    const reward = newHearts * TOWN_HEART_REWARD_POINTS;
    addPoints(reward);
    text += ' ❤️ なかよし度アップ！ 成長+' + reward;
  }

  // なかよしMAXになったら、新しい服をプレゼントしてくれる
  if (after >= TOWN_MAX_FRIENDSHIP) {
    const notOwned = CLOTHES.filter(function (c) { return !state.ownedClothes.includes(c.id); });
    if (notOwned.length > 0) {
      const picked = notOwned[Math.floor(Math.random() * notOwned.length)];
      state.ownedClothes.push(picked.id);
      text += ' 🎁 お礼に服「' + picked.emoji + picked.name + '」をもらった！';
    }
  }

  // ステージアップは、まちを閉じてしまわないよう、ここでは文字で知らせる
  const up = takeStageUp();
  if (up !== null) text += ' 🎉 「' + STAGES[up].name + '」に成長！';

  showTownToast(text);
  saveState();
  render();
  renderTownPanel();
}

// まちの画面の中に出る、小さなお知らせ
function showTownToast(text) {
  townEl.toast.textContent = text;
  townEl.toast.classList.add('show');
  clearTimeout(town.toastTimer);
  town.toastTimer = setTimeout(function () { townEl.toast.classList.remove('show'); }, 4200);
}

/* ==========================================================
   全画面表示
   ・右上のボタン、または F キーで切り替える
   ・iPhone の Safari など、全画面に対応していないブラウザではボタンを隠す
     （その場合は「ホーム画面に追加」すると、アドレスバーなしで開ける）
   ========================================================== */
function setupFullscreen() {
  const root = document.documentElement;
  const requestFs = root.requestFullscreen || root.webkitRequestFullscreen;
  const exitFs = document.exitFullscreen || document.webkitExitFullscreen;
  if (!requestFs || !exitFs) {
    el.fullscreenButton.hidden = true;
    return;
  }

  function isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function toggleFullscreen() {
    // 失敗しても（ブラウザに断られても）ゲームは止めない
    const promise = isFullscreen() ? exitFs.call(document) : requestFs.call(root);
    if (promise && typeof promise.catch === 'function') promise.catch(function () {});
  }

  function updateFullscreenState() {
    el.app.classList.toggle('is-fullscreen', isFullscreen());
    el.fullscreenButton.setAttribute('aria-label', isFullscreen() ? '全画面を終了' : '全画面表示');
  }

  el.fullscreenButton.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', updateFullscreenState);
  document.addEventListener('webkitfullscreenchange', updateFullscreenState);
  document.addEventListener('keydown', function (event) {
    const typing = event.target && /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
    if ((event.key === 'f' || event.key === 'F') && !typing && !event.ctrlKey && !event.metaKey) {
      toggleFullscreen();
    }
  });
}

/* ==========================================================
   スタート
   ========================================================== */
function startGame() {
  state = loadState();

  // 画面を閉じていた間の夜更かし分を、まとめて計算
  const before = Math.floor(state.points);
  const lost = applyPenalty(Date.now());
  saveState();
  renderHelp();
  render();
  if (lost > 0) {
    showMessage('おかえり… 夜更かしで成長ポイントが ' + lost + ' 減っちゃってた（' + before + '→' + Math.floor(state.points) + '）', true);
    showResult({
      icon: '🥺',
      title: 'おかえり…',
      sub: '夜更かしの間に、子犬が悲しんでいたよ',
      rows: [{ icon: '⭐', label: '成長ポイント', sub: before + ' → ' + Math.floor(state.points), value: '-' + lost }],
      note: 'リミットまでに「おやすみ」を押して寝ようね。',
      tone: 'warning',
    });
  } else if (state.sleeping) {
    showMessage('ぐっすり寝ているよ… 😴');
  }

  // ボタンにイベントをつなぐ
  el.sleepButton.addEventListener('click', goToSleep);
  el.wakeButton.addEventListener('click', wakeUp);
  el.feedButton.addEventListener('click', feedDog);
  el.waterButton.addEventListener('click', giveWater);
  el.dressButton.addEventListener('click', openWardrobe);
  el.limitInput.addEventListener('change', changeLimit);
  el.clearWakeTimeButton.addEventListener('click', function () { el.wakeTimeInput.value = ''; });
  el.pastSleepButton.addEventListener('click', recordPastSleep);

  // メニューのボタン
  el.recordsButton.addEventListener('click', function () { openModal('records'); });
  el.settingsButton.addEventListener('click', function () { openModal('settings'); });
  el.limitChip.addEventListener('click', function () { openModal('settings'); });
  el.helpButton.addEventListener('click', function () { openModal('help'); });

  // まち
  townEl.openButton.addEventListener('click', openTown);
  townEl.feedButton.addEventListener('click', function () { giveTownGift('food'); });
  townEl.waterButton.addEventListener('click', function () { giveTownGift('water'); });
  townEl.talkButton.addEventListener('click', talkToTownPerson);
  window.addEventListener('resize', function () { if (town.running) measureTown(); });
  el.pastSleepOpenButton.addEventListener('click', function () {
    el.pastSleepError.hidden = true;
    openModal('pastSleep');
  });
  el.resetButton.addEventListener('click', function () {
    askConfirm({
      title: 'データをリセット',
      text: '成長ポイント・服・記録がぜんぶ消えて、はじめからになります。ほんとうにいい？',
      okLabel: 'リセットする',
      onOk: resetGame,
    });
  });
  el.confirmOkButton.addEventListener('click', function () {
    const action = confirmAction;
    confirmAction = null;
    closeAllModals(true);
    if (action) action();
  });

  // モーダルを閉じる操作：×ボタン・「とじる」ボタン・背景のタップ・Escキー
  document.querySelectorAll('[data-close-modal]').forEach(function (button) {
    button.addEventListener('click', function () { closeAllModals(); });
  });
  document.querySelectorAll('.modal').forEach(function (modal) {
    modal.addEventListener('click', function (event) {
      if (event.target === modal) closeAllModals();
    });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeAllModals();
  });

  setupDogInteraction();
  setupFullscreen();

  // 1分ごとに夜更かしチェック
  setInterval(function () { checkPenaltyAndNotify(''); }, CHECK_INTERVAL_MS);
  // 寝ている時間の表示は1秒ごとに更新
  setInterval(renderSleepTimer, 1000);
  // 別のタブから戻ってきたときもすぐチェック（バックグラウンドではタイマーが止まりやすいため）
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) checkPenaltyAndNotify('おかえり… ');
  });
}

startGame();
