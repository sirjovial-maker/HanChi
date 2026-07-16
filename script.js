/* =========================================================
   هان؟ چی؟  —  Game Logic
   Designed by Saeed Sahebelm
   ========================================================= */

/* ---------- Embedded word bank (works fully offline, no fetch needed) ---------- */
/* If words.json is edited and the app is served over http(s), it will be
   loaded instead of this embedded copy — see loadWordBank(). */
const EMBEDDED_WORDS = {
  "بازیگران": ["محمدرضا گلزار","رضا عطاران","شهاب حسینی","پرویز پرستویی","هدیه تهرانی","لیلا حاتمی","بهرام رادان","نگار جواهریان","امین حیایی","الناز شاکردوست","سحر دولتشاهی","جواد عزتی"],
  "خوانندگان": ["داریوش","ابی","گوگوش","معین","شادمهر عقیلی","رضا صادقی","محسن یگانه","بنیامین بهادری","همایون شجریان","علیرضا افتخاری","مهستی","ستار"],
  "ورزشکاران": ["علی دایی","کیانوش رستمی","حسین رضازاده","سجاد غریبی","بهداد سلیمی","کیمیا علیزاده","سارا بهمنیار","یاسمین بستامی"],
  "فوتبالیست‌ها": ["علی کریمی","مهدی مهدوی کیا","کریم انصاری‌فرد","سردار آزمون","علیرضا جهانبخش","وحید امیری","احمد نوراللهی","کاوه رضایی","مسی","رونالدو","نیمار","مباپه"],
  "دانشمندان": ["ابن سینا","خوارزمی","زکریای رازی","خیام","انیشتین","نیوتن","داروین","تسلا","ماری کوری"],
  "شخصیت‌های تاریخی": ["کوروش کبیر","داریوش بزرگ","فردوسی","سعدی","حافظ","امیرکبیر","نادرشاه","بابک خرمدین"],
  "شهرها": ["تهران","اصفهان","شیراز","مشهد","تبریز","یزد","کرمان","رشت","اهواز","کیش","قزوین","همدان","ساری","بندرعباس"],
  "کشورها": ["ایران","ترکیه","فرانسه","آلمان","ژاپن","چین","برزیل","کانادا","مصر","هند","اسپانیا","ایتالیا"],
  "اماکن معروف": ["برج آزادی","میدان نقش جهان","پل خواجو","تخت جمشید","برج ایفل","دیوار چین","برج خلیفه","کولوسئوم"],
  "غذاها": ["قورمه سبزی","قیمه","فسنجان","چلوکباب","زرشک پلو","آبگوشت","کشک بادمجان","دلمه","پیتزا","لازانیا"],
  "میوه‌ها": ["سیب","پرتقال","موز","هندوانه","انگور","گلابی","خرمالو","انار","توت‌فرنگی","آلبالو","زردآلو"],
  "نوشیدنی‌ها": ["دوغ","چای","قهوه","شربت آبلیمو","آب‌هویج","شیر کاکائو"],
  "حیوانات": ["شیر","پلنگ","فیل","زرافه","میمون","روباه","گرگ","خرگوش","کبوتر","طوطی","دلفین","کوسه","شتر","گوزن"],
  "اشیا": ["ساعت","کیف","عینک","چتر","دوچرخه","گیتار","کتاب","دفتر","قاشق","بالش","آینه","چراغ"],
  "مشاغل": ["پزشک","معلم","مهندس","خلبان","نجار","آشپز","نقاش","خبرنگار","وکیل","کشاورز","راننده","آرایشگر"],
  "تکنولوژی": ["تلفن همراه","رایانه","اینترنت","هدفون","دوربین","ربات","ماهواره","پرینتر","باتری","یخچال"],
  "طبیعت": ["کوهستان","رودخانه","دریاچه","جنگل","بیابان","آبشار","غار","ساحل","رنگین‌کمان","طوفان","برف","آتشفشان"]
};

const PERSIAN_LETTERS = ["ا","ب","پ","ت","ث","ج","چ","ح","خ","د","ذ","ر","ز","ژ","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ک","گ","ل","م","ن","و","ه","ی"];

function normalize(ch){
  if(ch === "ي") return "ی";
  if(ch === "ك") return "ک";
  return ch;
}

/* ---------- Global state ---------- */
const state = {
  settings: {
    targetScore: 10,
    showCategory: true,
    timer: 0,
    sfx: true,
    music: false
  },
  playerCount: 2,
  players: [],           // {name, score}
  currentPlayerIndex: 0,
  wordBank: EMBEDDED_WORDS,
  usedWords: new Set(),
  currentWord: "",
  currentCategory: "",
  guessedLetters: new Set(),
  wrongLetters: [],
  timerInterval: null,
  timeLeft: 0,
  awaitingGuessDecision: false
};

/* ---------- Persistence (settings only) ---------- */
function saveSettings(){
  try{ localStorage.setItem("hanchi-settings", JSON.stringify(state.settings)); }catch(e){}
}
function loadSettings(){
  try{
    const raw = localStorage.getItem("hanchi-settings");
    if(raw) Object.assign(state.settings, JSON.parse(raw));
  }catch(e){}
}

async function loadWordBank(){
  try{
    const res = await fetch("words.json");
    if(res.ok){
      const data = await res.json();
      if(data && Object.keys(data).length) state.wordBank = data;
    }
  }catch(e){ /* offline / file:// — embedded bank is used */ }
}

/* ---------- Simple WebAudio SFX (no external files needed) ---------- */
let audioCtx = null;
function ensureAudio(){
  if(!audioCtx){
    try{ audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){}
  }
}
function beep(freq, duration, type="sine", volume=0.15){
  if(!state.settings.sfx || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  osc.stop(audioCtx.currentTime + duration);
}
function sfxCorrect(){ beep(660,.18); setTimeout(()=>beep(880,.2),90); }
function sfxWrong(){ beep(160,.25,"sawtooth",.12); }
function sfxWin(){ beep(523,.15); setTimeout(()=>beep(659,.15),120); setTimeout(()=>beep(784,.3),240); }
function sfxClick(){ beep(400,.06,"square",.06); }

/* ---------- Screen navigation ---------- */
function showScreen(id){
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

/* ---------- Settings UI ---------- */
function renderSettingsUI(){
  document.querySelectorAll('[data-setting="targetScore"] .chip').forEach(chip=>{
    chip.classList.toggle("active", Number(chip.dataset.value) === state.settings.targetScore);
  });
  document.querySelectorAll('[data-setting="timer"] .chip').forEach(chip=>{
    chip.classList.toggle("active", Number(chip.dataset.value) === state.settings.timer);
  });
  document.getElementById("toggle-category").checked = state.settings.showCategory;
  document.getElementById("toggle-sfx").checked = state.settings.sfx;
  document.getElementById("toggle-music").checked = state.settings.music;
}

document.querySelectorAll('[data-setting="targetScore"] .chip').forEach(chip=>{
  chip.addEventListener("click", ()=>{
    state.settings.targetScore = Number(chip.dataset.value);
    saveSettings(); renderSettingsUI(); sfxClick();
  });
});
document.querySelectorAll('[data-setting="timer"] .chip').forEach(chip=>{
  chip.addEventListener("click", ()=>{
    state.settings.timer = Number(chip.dataset.value);
    saveSettings(); renderSettingsUI(); sfxClick();
  });
});
document.getElementById("toggle-category").addEventListener("change", e=>{
  state.settings.showCategory = e.target.checked; saveSettings();
});
document.getElementById("toggle-sfx").addEventListener("change", e=>{
  state.settings.sfx = e.target.checked; saveSettings();
});
document.getElementById("toggle-music").addEventListener("change", e=>{
  state.settings.music = e.target.checked; saveSettings();
});

/* ---------- Players setup UI ---------- */
function renderPlayerCount(){
  const persianDigits = ["۰","۱","۲","۳","۴","۵","۶","۷","۸"];
  document.getElementById("player-count-display").textContent = persianDigits[state.playerCount] || state.playerCount;
  renderPlayerNameInputs();
}
function renderPlayerNameInputs(){
  const list = document.getElementById("player-name-list");
  const existing = Array.from(list.querySelectorAll("input")).map(i=>i.value);
  list.innerHTML = "";
  for(let i=0;i<state.playerCount;i++){
    const row = document.createElement("div");
    row.className = "player-name-row";
    row.innerHTML = `<span class="player-avatar-emoji">🙂</span>
      <input type="text" maxlength="16" placeholder="نام بازیکن ${i+1}" value="${existing[i] ? existing[i].replace(/"/g,'') : ''}">`;
    list.appendChild(row);
  }
}
document.querySelector('[data-action="inc-players"]').addEventListener("click", ()=>{
  if(state.playerCount < 8){ state.playerCount++; renderPlayerCount(); sfxClick(); }
});
document.querySelector('[data-action="dec-players"]').addEventListener("click", ()=>{
  if(state.playerCount > 2){ state.playerCount--; renderPlayerCount(); sfxClick(); }
});

document.querySelector('[data-action="start-round-flow"]').addEventListener("click", ()=>{
  const inputs = Array.from(document.querySelectorAll("#player-name-list input"));
  state.players = inputs.map((inp,i)=>({
    name: inp.value.trim() || `بازیکن ${i+1}`,
    score: 0
  }));
  state.currentPlayerIndex = 0;
  state.usedWords = new Set();
  ensureAudio();
  startRound();
});

/* ---------- Round / word logic ---------- */
function pickWord(){
  const categories = Object.keys(state.wordBank);
  let tries = 0;
  while(tries < 60){
    const cat = categories[Math.floor(Math.random()*categories.length)];
    const words = state.wordBank[cat];
    const word = words[Math.floor(Math.random()*words.length)];
    if(!state.usedWords.has(word)){
      state.usedWords.add(word);
      if(state.usedWords.size >= totalWordCount()) state.usedWords = new Set();
      return { word, category: cat };
    }
    tries++;
  }
  const cat = categories[0];
  return { word: state.wordBank[cat][0], category: cat };
}
function totalWordCount(){
  return Object.values(state.wordBank).reduce((sum,arr)=>sum+arr.length,0);
}

function startRound(){
  const picked = pickWord();
  state.currentWord = picked.word;
  state.currentCategory = picked.category;
  state.guessedLetters = new Set();
  state.wrongLetters = [];
  goToTurnHandoff();
}

function goToTurnHandoff(){
  const player = state.players[state.currentPlayerIndex];
  document.getElementById("turn-player-name").textContent = player.name;
  showScreen("screen-turn");
}

document.querySelector('[data-action="begin-turn"]').addEventListener("click", ()=>{
  ensureAudio();
  showScreen("screen-game");
  renderGameScreen();
  startTimer();
});

/* ---------- Game screen rendering ---------- */
function renderGameScreen(){
  const player = state.players[state.currentPlayerIndex];
  document.getElementById("game-current-player").textContent = player.name;

  const catBox = document.getElementById("game-category");
  if(state.settings.showCategory){
    catBox.classList.remove("hidden");
    catBox.querySelector("span").textContent = state.currentCategory;
  } else {
    catBox.classList.add("hidden");
  }

  renderScoreboard();
  renderWordDisplay();
  renderWrongLetters();
  renderKeyboard();
}

function renderScoreboard(){
  const box = document.getElementById("scoreboard");
  box.innerHTML = "";
  state.players.forEach((p,i)=>{
    const pill = document.createElement("div");
    pill.className = "score-pill" + (i===state.currentPlayerIndex ? " is-turn" : "");
    pill.textContent = `${p.name}: ${toPersianDigits(p.score)}`;
    box.appendChild(pill);
  });
}

function renderWordDisplay(){
  const box = document.getElementById("word-display");
  box.innerHTML = "";
  const parts = state.currentWord.split(" ").filter(w => w.length > 0);
  parts.forEach(part=>{
    const row = document.createElement("div");
    row.className = "word-row";
    Array.from(part).forEach(ch=>{
      const tile = document.createElement("div");
      const norm = normalize(ch);
      const isRevealed = state.guessedLetters.has(norm);
      tile.className = "letter-tile" + (isRevealed ? " revealed" : "");
      tile.textContent = isRevealed ? ch : "";
      row.appendChild(tile);
    });
    box.appendChild(row);
  });
}

function renderWrongLetters(){
  const el = document.getElementById("wrong-letters-list");
  el.textContent = state.wrongLetters.length ? state.wrongLetters.join(" - ") : "—";
}

function renderKeyboard(){
  const kb = document.getElementById("keyboard");
  kb.innerHTML = "";
  PERSIAN_LETTERS.forEach(letter=>{
    const btn = document.createElement("button");
    btn.className = "key-btn";
    btn.textContent = letter;
    if(state.guessedLetters.has(letter)) btn.classList.add("correct");
    if(state.wrongLetters.includes(letter)) btn.classList.add("wrong");
    btn.addEventListener("click", ()=> handleLetterPick(letter));
    kb.appendChild(btn);
  });
}

function toPersianDigits(n){
  const map = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
  return String(n).split("").map(d => map[d] !== undefined ? map[d] : d).join("");
}

/* ---------- Timer ---------- */
function startTimer(){
  clearInterval(state.timerInterval);
  const timerBox = document.getElementById("game-timer");
  if(!state.settings.timer){
    timerBox.classList.add("hidden");
    return;
  }
  state.timeLeft = state.settings.timer;
  timerBox.classList.remove("hidden");
  timerBox.classList.remove("warn");
  timerBox.textContent = toPersianDigits(state.timeLeft);

  state.timerInterval = setInterval(()=>{
    state.timeLeft--;
    timerBox.textContent = toPersianDigits(Math.max(state.timeLeft,0));
    if(state.timeLeft <= 5) timerBox.classList.add("warn");
    if(state.timeLeft <= 0){
      clearInterval(state.timerInterval);
      passTurn();
    }
  },1000);
}
function stopTimer(){ clearInterval(state.timerInterval); }

/* ---------- Letter selection ---------- */
function handleLetterPick(letter){
  if(state.awaitingGuessDecision) return;
  if(state.guessedLetters.has(letter) || state.wrongLetters.includes(letter)) return;

  const wordNormLetters = Array.from(state.currentWord).map(normalize);
  const found = wordNormLetters.includes(letter);

  if(found){
    state.guessedLetters.add(letter);
    sfxCorrect();
    renderWordDisplay();
    renderScoreboard();
    renderKeyboard();

    if(isWordFullyRevealed()){
      stopTimer();
      awardRoundWin("با حروف کامل شد!");
      return;
    }
    stopTimer();
    openGuessOfferModal();
  } else {
    state.wrongLetters.push(letter);
    sfxWrong();
    renderWrongLetters();
    renderKeyboard();
    stopTimer();
    setTimeout(passTurn, 700);
  }
}

function isWordFullyRevealed(){
  return Array.from(state.currentWord).every(ch => ch === " " || state.guessedLetters.has(normalize(ch)));
}

/* ---------- Guess-the-word flow ---------- */
function openGuessOfferModal(){
  state.awaitingGuessDecision = true;
  document.getElementById("modal-guess").classList.remove("hidden");
}
document.querySelector('[data-action="decline-guess"]').addEventListener("click", ()=>{
  document.getElementById("modal-guess").classList.add("hidden");
  state.awaitingGuessDecision = false;
  startTimer();
});
document.querySelector('[data-action="accept-guess"]').addEventListener("click", ()=>{
  document.getElementById("modal-guess").classList.add("hidden");
  document.getElementById("guess-input").value = "";
  document.getElementById("modal-guess-input").classList.remove("hidden");
  setTimeout(()=>document.getElementById("guess-input").focus(), 50);
});
document.querySelector('[data-action="cancel-guess-input"]').addEventListener("click", ()=>{
  document.getElementById("modal-guess-input").classList.add("hidden");
  state.awaitingGuessDecision = false;
  startTimer();
});
document.querySelector('[data-action="submit-guess"]').addEventListener("click", submitWordGuess);
document.getElementById("guess-input").addEventListener("keydown", e=>{
  if(e.key === "Enter") submitWordGuess();
});

function submitWordGuess(){
  const raw = document.getElementById("guess-input").value.trim();
  document.getElementById("modal-guess-input").classList.add("hidden");
  state.awaitingGuessDecision = false;

  const normalizedGuess = Array.from(raw).map(normalize).join("");
  const normalizedWord = Array.from(state.currentWord).map(normalize).join("");

  if(normalizedGuess && normalizedGuess === normalizedWord){
    awardRoundWin("کلمه رو درست حدس زد!");
  } else {
    passTurn();
  }
}

/* ---------- Round result / winner ---------- */
function awardRoundWin(reasonText){
  const player = state.players[state.currentPlayerIndex];
  player.score++;
  sfxWin();
  renderScoreboard();

  if(player.score >= state.settings.targetScore){
    showRoundResult(`${player.name} امتیاز لازم رو گرفت! 🏆`, reasonText, true);
  } else {
    showRoundResult(`${player.name} این مرحله رو برد! 🎉`, reasonText, false);
  }
}

function showRoundResult(title, sub, isGameOver){
  document.getElementById("round-result-title").textContent = title;
  document.getElementById("round-result-sub").textContent = sub;
  const modal = document.getElementById("modal-round-result");
  const btn = modal.querySelector('[data-action="next-round"]');
  btn.textContent = isGameOver ? "مشاهده نتیجه نهایی" : "مرحله بعد";
  modal.dataset.gameOver = isGameOver ? "1" : "0";
  modal.classList.remove("hidden");
}

document.querySelector('[data-action="next-round"]').addEventListener("click", ()=>{
  const modal = document.getElementById("modal-round-result");
  const gameOver = modal.dataset.gameOver === "1";
  modal.classList.add("hidden");

  if(gameOver){
    showWinnerScreen();
  } else {
    advancePlayerIndex();
    startRound();
  }
});

function passTurn(){
  document.getElementById("modal-guess").classList.add("hidden");
  document.getElementById("modal-guess-input").classList.add("hidden");
  state.awaitingGuessDecision = false;
  advancePlayerIndex();
  goToTurnHandoff();
}

function advancePlayerIndex(){
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
}

/* ---------- Winner screen ---------- */
function showWinnerScreen(){
  stopTimer();
  const sorted = [...state.players].sort((a,b)=>b.score-a.score);
  const winner = sorted[0];
  document.getElementById("winner-name").textContent = winner.name;

  const box = document.getElementById("final-scoreboard");
  box.innerHTML = "";
  sorted.forEach(p=>{
    const row = document.createElement("div");
    row.className = "final-score-row" + (p===winner ? " winner-row" : "");
    row.innerHTML = `<span>${p.name}</span><span>${toPersianDigits(p.score)}</span>`;
    box.appendChild(row);
  });

  showScreen("screen-winner");
}

document.querySelector('[data-action="replay"]').addEventListener("click", ()=>{
  state.players.forEach(p=>p.score=0);
  state.currentPlayerIndex = 0;
  state.usedWords = new Set();
  startRound();
});
document.querySelector('[data-action="to-menu-from-winner"]').addEventListener("click", ()=>{
  showScreen("screen-menu");
});

/* ---------- Quit mid-game ---------- */
document.querySelector('[data-action="quit-to-menu"]').addEventListener("click", ()=>{
  stopTimer();
  document.getElementById("modal-guess").classList.add("hidden");
  document.getElementById("modal-guess-input").classList.add("hidden");
  showScreen("screen-menu");
});

/* ---------- Menu navigation ---------- */
document.querySelector('[data-action="new-game"]').addEventListener("click", ()=>{
  renderPlayerCount();
  showScreen("screen-players");
});
document.querySelector('[data-action="open-settings"]').addEventListener("click", ()=>{
  renderSettingsUI();
  showScreen("screen-settings");
});
document.querySelector('[data-action="open-about"]').addEventListener("click", ()=>{
  showScreen("screen-about");
});
document.querySelectorAll('[data-action="back-to-menu"]').forEach(btn=>{
  btn.addEventListener("click", ()=> showScreen("screen-menu"));
});

/* ---------- Boot ---------- */
async function boot(){
  loadSettings();
  await loadWordBank();
  renderPlayerCount();
  showScreen("screen-splash");
  setTimeout(()=>{ showScreen("screen-menu"); }, 1800);
}
boot();
