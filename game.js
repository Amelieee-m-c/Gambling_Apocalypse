// ===== 遊戲狀態 =====
const INITIAL_CHIPS = 1000;
const MAX_ROUNDS = 10;

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const RANK_VALUES = {
  '2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'10':10,
  'J':11,'Q':12,'K':13,'A':14
};
const RED_SUITS = ['♥', '♦'];

// 夢子的台詞
const YUMEKO_QUOTES = {
  win: [
    "哈哈哈！這種感覺……太棒了！",
    "賭博的快感……讓我渾身顫抖！",
    "你的表情……真是太美了！",
    "這就是賭博的醍醐味！"
  ],
  lose: [
    "……有趣。你讓我感受到了刺激。",
    "這種感覺……我喜歡。再來一局？",
    "輸了也好，這才是賭博的真諦。",
    "你的眼神……讓我興奮起來了。"
  ],
  draw: [
    "平局……命運真是捉弄人呢。",
    "有趣……我們的運氣旗鼓相當。"
  ],
  roundWin: [
    "這張牌……命運選擇了我！",
    "哈哈！",
    "太刺激了！"
  ],
  roundLose: [
    "……不錯嘛。",
    "有意思……",
    "這回合是你的。"
  ]
};

const PLAYER_WIN_QUOTES = [
  "你戰勝了賭博女王！",
  "你的直覺超越了命運！",
  "這一局，你是真正的賭徒！"
];

const PLAYER_LOSE_QUOTES = [
  "賭博的深淵吞噬了你……",
  "夢子的瘋狂讓你無法招架。",
  "下次，帶著更強的意志來挑戰吧。"
];

let gameState = {};

// ===== 初始化 =====
function initGame() {
  gameState = {
    playerChips: INITIAL_CHIPS,
    opponentChips: INITIAL_CHIPS,
    currentRound: 1,
    currentBet: 100,
    pot: 0,
    phase: 'bet', // bet | draw | result
    deck: [],
    playerCard: null,
    opponentCard: null,
    playerWins: 0,
    opponentWins: 0,
    draws: 0
  };
  gameState.deck = createDeck();
}

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, value: RANK_VALUES[rank] });
    }
  }
  return shuffle(deck);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawCard() {
  if (gameState.deck.length === 0) {
    gameState.deck = createDeck();
  }
  return gameState.deck.pop();
}

// ===== 畫面控制 =====
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function showRules() {
  showScreen('screen-rules');
}

function startGame() {
  initGame();
  showScreen('screen-game');
  updateUI();
  setPhase('bet');
}

function restartGame() {
  startGame();
}

// ===== UI 更新 =====
function updateUI() {
  document.getElementById('player-chips').textContent = gameState.playerChips;
  document.getElementById('opponent-chips').textContent = gameState.opponentChips;
  document.getElementById('current-round').textContent = gameState.currentRound;
  document.getElementById('pot-amount').textContent = gameState.pot;
  document.getElementById('bet-amount').textContent = gameState.currentBet;
}

function setPhase(phase) {
  gameState.phase = phase;
  const betArea = document.getElementById('bet-area');
  const drawArea = document.getElementById('draw-area');
  const nextArea = document.getElementById('next-area');

  betArea.style.display = phase === 'bet' ? 'block' : 'none';
  drawArea.style.display = phase === 'draw' ? 'block' : 'none';
  nextArea.style.display = phase === 'result' ? 'block' : 'none';

  if (phase === 'bet') {
    document.getElementById('result-display').textContent = '';
    document.getElementById('player-status').textContent = '';
    document.getElementById('opponent-status').textContent = '';
    resetCards();
  }
}

function resetCards() {
  setCardBack('player-card');
  setCardBack('opponent-card');
}

function setCardBack(id) {
  const card = document.getElementById(id);
  card.className = 'card card-back';
  card.innerHTML = `<div class="card-inner"><div class="card-back-design">${id === 'player-card' ? '♥' : '♠'}</div></div>`;
}

function setCardFace(id, cardData) {
  const card = document.getElementById(id);
  const isRed = RED_SUITS.includes(cardData.suit);
  card.className = `card card-face ${isRed ? 'red-card' : 'black-card'} flip-in`;
  card.innerHTML = `
    <div class="card-inner">
      <div class="card-rank">${cardData.rank}</div>
      <div class="card-suit">${cardData.suit}</div>
    </div>
  `;
}

// ===== 賭注控制 =====
function adjustBet(amount) {
  const maxBet = gameState.playerChips;
  let newBet = gameState.currentBet + amount;
  newBet = Math.max(50, Math.min(newBet, maxBet));
  gameState.currentBet = newBet;
  document.getElementById('bet-amount').textContent = newBet;
}

function allIn() {
  gameState.currentBet = gameState.playerChips;
  document.getElementById('bet-amount').textContent = gameState.currentBet;
  // 震動效果
  document.getElementById('bet-area').classList.add('shake');
  setTimeout(() => document.getElementById('bet-area').classList.remove('shake'), 500);
}

function confirmBet() {
  const bet = gameState.currentBet;
  if (bet > gameState.playerChips) {
    showMessage('籌碼不足！', 'lose');
    return;
  }
  if (bet < 50) {
    showMessage('最低賭注為 50！', 'lose');
    return;
  }

  // AI 也下注（隨機策略）
  const aiBet = getAIBet();

  // 雙方都下注相同金額（取較小值，確保公平）
  const finalBet = Math.min(bet, gameState.playerChips, aiBet, gameState.opponentChips);

  gameState.playerChips -= finalBet;
  gameState.opponentChips -= finalBet;
  gameState.pot = finalBet * 2;
  gameState.currentBet = finalBet;

  updateUI();
  setPhase('draw');
}

function getAIBet() {
  // AI 策略：根據籌碼比例隨機下注
  const chips = gameState.opponentChips;
  const ratio = Math.random();
  if (ratio < 0.3) return Math.floor(chips * 0.1);
  if (ratio < 0.6) return Math.floor(chips * 0.2);
  if (ratio < 0.85) return Math.floor(chips * 0.3);
  return chips; // 全押
}

// ===== 抽牌 =====
function drawCards() {
  gameState.playerCard = drawCard();
  gameState.opponentCard = drawCard();

  // 先顯示玩家牌
  setCardFace('player-card', gameState.playerCard);

  // 延遲顯示對手牌（製造緊張感）
  setTimeout(() => {
    setCardFace('opponent-card', gameState.opponentCard);
    setTimeout(() => resolveRound(), 600);
  }, 800);
}

// ===== 回合結算 =====
function resolveRound() {
  const pVal = gameState.playerCard.value;
  const oVal = gameState.opponentCard.value;
  const pot = gameState.pot;

  let resultText = '';
  let resultClass = '';
  let playerStatus = '';
  let opponentStatus = '';

  if (pVal > oVal) {
    // 玩家贏
    gameState.playerChips += pot;
    gameState.playerWins++;
    resultText = '你贏了這回合！';
    resultClass = 'win-color';
    playerStatus = '✦ 勝';
    opponentStatus = '✗ 敗';
    showFlash('rgba(240, 192, 64, 0.15)');
    spawnParticles(['💰', '✨', '♠', '♥']);
    showOpponentQuote('roundLose');
  } else if (oVal > pVal) {
    // 對手贏
    gameState.opponentChips += pot;
    gameState.opponentWins++;
    resultText = '夢子贏了這回合！';
    resultClass = 'lose-color';
    playerStatus = '✗ 敗';
    opponentStatus = '✦ 勝';
    showFlash('rgba(192, 57, 43, 0.2)');
    showOpponentQuote('roundWin');
  } else {
    // 平局
    gameState.playerChips += pot / 2;
    gameState.opponentChips += pot / 2;
    gameState.draws++;
    resultText = '平局！賭注退回';
    resultClass = 'draw-color';
    playerStatus = '△ 平';
    opponentStatus = '△ 平';
    showOpponentQuote('draw');
  }

  gameState.pot = 0;

  const resultEl = document.getElementById('result-display');
  resultEl.textContent = resultText;
  resultEl.style.color = resultClass === 'win-color' ? 'var(--gold)' :
                          resultClass === 'lose-color' ? 'var(--red)' : 'var(--text-dim)';

  document.getElementById('player-status').textContent = playerStatus;
  document.getElementById('player-status').style.color =
    playerStatus.includes('勝') ? 'var(--gold)' :
    playerStatus.includes('敗') ? 'var(--red)' : 'var(--text-dim)';

  document.getElementById('opponent-status').textContent = opponentStatus;
  document.getElementById('opponent-status').style.color =
    opponentStatus.includes('勝') ? 'var(--gold)' :
    opponentStatus.includes('敗') ? 'var(--red)' : 'var(--text-dim)';

  updateUI();

  // 檢查遊戲結束
  if (gameState.playerChips <= 0 || gameState.opponentChips <= 0 ||
      gameState.currentRound >= MAX_ROUNDS) {
    setTimeout(() => endGame(), 1500);
  } else {
    setPhase('result');
  }
}

// ===== 下一回合 =====
function nextRound() {
  gameState.currentRound++;
  gameState.currentBet = Math.min(100, gameState.playerChips);
  updateUI();
  setPhase('bet');
}

// ===== 遊戲結束 =====
function endGame() {
  const pChips = gameState.playerChips;
  const oChips = gameState.opponentChips;

  const playerLost = pChips <= 0 || (gameState.currentRound >= MAX_ROUNDS && pChips < oChips);
  const playerWon  = oChips <= 0 || (gameState.currentRound >= MAX_ROUNDS && pChips > oChips);

  if (playerLost) {
    // 先播放失敗演出，結束後再顯示結果畫面
    showLoseCinematic(() => _showResultScreen(false, false));
  } else if (playerWon) {
    _showResultScreen(true, false);
  } else {
    _showResultScreen(false, true);
  }
}

function _showResultScreen(won, isDraw) {
  const pChips = gameState.playerChips;
  const oChips = gameState.opponentChips;

  let titleText, titleClass, message, quote;

  if (!won && !isDraw) {
    titleText = '敗北';
    titleClass = 'lose';
    message = PLAYER_LOSE_QUOTES[Math.floor(Math.random() * PLAYER_LOSE_QUOTES.length)];
    quote = getRandomQuote('lose');
  } else if (won) {
    titleText = '勝利';
    titleClass = 'win';
    message = PLAYER_WIN_QUOTES[Math.floor(Math.random() * PLAYER_WIN_QUOTES.length)];
    quote = getRandomQuote('win');
    spawnParticles(['🎉', '💰', '✨', '♠', '♥', '♦', '♣'], 20);
  } else {
    titleText = '平局';
    titleClass = 'draw';
    message = '勢均力敵的對決……';
    quote = getRandomQuote('draw');
  }

  document.getElementById('result-title').textContent = titleText;
  document.getElementById('result-title').className = `result-title ${titleClass}`;
  document.getElementById('result-message').textContent = message;
  document.getElementById('result-stats').innerHTML = `
    你的籌碼：<strong style="color:var(--gold)">${pChips}</strong><br>
    夢子的籌碼：<strong style="color:var(--red)">${oChips}</strong><br>
    勝 ${gameState.playerWins} 回合 ／ 敗 ${gameState.opponentWins} 回合 ／ 平 ${gameState.draws} 回合
  `;
  document.getElementById('result-quote').textContent = `"${quote}"`;

  showScreen('screen-result');
}

// ===== 特效 =====
function showFlash(color) {
  const layer = document.getElementById('effect-layer');
  const flash = document.createElement('div');
  flash.className = 'flash-overlay';
  flash.style.background = color;
  layer.appendChild(flash);
  setTimeout(() => flash.remove(), 500);
}

function spawnParticles(symbols, count = 12) {
  const layer = document.getElementById('effect-layer');
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'particle';
      p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      p.style.left = Math.random() * 100 + 'vw';
      p.style.top = '-30px';
      p.style.animationDuration = (1.5 + Math.random()) + 's';
      p.style.fontSize = (1 + Math.random()) + 'rem';
      layer.appendChild(p);
      setTimeout(() => p.remove(), 3000);
    }, i * 80);
  }
}

function showOpponentQuote(type) {
  const quotes = YUMEKO_QUOTES[type] || YUMEKO_QUOTES.roundWin;
  const quote = quotes[Math.floor(Math.random() * quotes.length)];
  const nameEl = document.querySelector('.opponent-area .player-name');
  if (nameEl) {
    const original = nameEl.textContent;
    nameEl.textContent = quote;
    nameEl.style.color = 'var(--gold)';
    setTimeout(() => {
      nameEl.textContent = original;
      nameEl.style.color = '';
    }, 2000);
  }
}

function getRandomQuote(type) {
  const quotes = YUMEKO_QUOTES[type] || [];
  return quotes[Math.floor(Math.random() * quotes.length)] || '';
}

function showMessage(text, type) {
  const el = document.getElementById('result-display');
  el.textContent = text;
  el.style.color = type === 'lose' ? 'var(--red)' : 'var(--gold)';
  setTimeout(() => {
    if (el.textContent === text) el.textContent = '';
  }, 2000);
}
