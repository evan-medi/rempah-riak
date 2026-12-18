// Rempah & Riak — a spice-port card duel.
// Sail three harbors against rival captains. Four spice suits, three docks,
// wind as mana, a draft between harbors. Fully offline, no assets: glyphs,
// CSS gradients and synthesized WebAudio only.

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

// ---------- seeded randomness (screenshot states stay reproducible) ----------
let seed = Number(params.get('seed') || (Date.now() % 100000));
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- the four spices ----------
const SUITS = {
  clove:    { name: 'Clove',    icon: '🌸', trick: 'strikes +2 facing an empty dock' },
  nutmeg:   { name: 'Nutmeg',   icon: '🌰', trick: 'repairs your hull' },
  pepper:   { name: 'Pepper',   icon: '🌶️', trick: 'burns on arrival' },
  cinnamon: { name: 'Cinnamon', icon: '🪵', trick: 'earns coins & shields' },
};

// name, suit, cost, power, health, icon, flavour / rule text
const CARDS = [
  ['Cengkeh Bud Runner', 'clove', 1, 2, 1, '🏃', 'Quick feet, quicker prices.'],
  ['Harbor Lookout', 'clove', 1, 1, 3, '🔭', 'Sees the rival sail first.'],
  ['Clove Sloop', 'clove', 2, 3, 2, '⛵', 'Fast hull, fragrant cargo.'],
  ['Ternate Broker', 'clove', 3, 4, 3, '🤝', 'Every handshake hides a hook.'],
  ['Sultan’s Clove Guard', 'clove', 4, 5, 5, '🗡️', 'They guard the groves by night.'],
  ['Golden Clove Galleon', 'clove', 5, 7, 6, '🚢', 'Its hold smells of money.'],
  ['Nutmeg Picker', 'nutmeg', 1, 1, 2, '🧺', 'Baskets full before dawn.'],
  ['Banda Midwife', 'nutmeg', 2, 2, 3, '🌿', 'Mends sailors and sails alike.'],
  ['Mace Weaver', 'nutmeg', 2, 3, 3, '🧵', 'Red lace over golden seed.'],
  ['Nutmeg Orchard Warden', 'nutmeg', 3, 3, 5, '🌳', 'Roots deeper than anchors.'],
  ['Healer of Run Island', 'nutmeg', 4, 4, 6, '⚕️', 'No fever survives her broth.'],
  ['Ancient Nutmeg Tree', 'nutmeg', 5, 5, 9, '🌴', 'Older than every harbor here.'],
  ['Pepper Spark', 'pepper', 1, 2, 1, '🔥', 'Small. Loud. Gone.'],
  ['Chili Smuggler', 'pepper', 2, 3, 2, '🎒', 'Customs never checks the hat.'],
  ['Lampung Firebrand', 'pepper', 3, 4, 3, '🧨', 'Negotiates with a lit fuse.'],
  ['Pepper Corsair', 'pepper', 3, 5, 2, '🏴‍☠️', 'Boards first, bargains later.'],
  ['Volcano Ash Dancer', 'pepper', 4, 6, 4, '🌋', 'She dances where the ground smokes.'],
  ['Dragon Pepper Wyrm', 'pepper', 6, 9, 7, '🐉', 'The reef itself moves aside.'],
  ['Cinnamon Bark Porter', 'cinnamon', 1, 1, 3, '🎋', 'Carries sweetness by the bundle.'],
  ['Quill Counter', 'cinnamon', 2, 2, 3, '🧮', 'Counts quills, coins, debts.'],
  ['Cinnamon Caravan', 'cinnamon', 3, 3, 4, '🐪', 'Slow road, certain profit.'],
  ['Ledger Keeper', 'cinnamon', 3, 2, 5, '📒', 'Your debt is written. Twice.'],
  ['Ceylon Quill Master', 'cinnamon', 4, 5, 5, '👑', 'Rolls bark thinner than paper.'],
  ['Imperial Cinnamon Vault', 'cinnamon', 5, 4, 10, '🏦', 'A fortress that smells divine.'],
].map(([name, suit, cost, pow, hp, icon, text], i) => ({ id: i, name, suit, cost, pow, hp, icon, text }));

const REWARDS = [
  ['Storm Clove Admiral', 'clove', 5, 8, 6, '⚓', 'Reward: the wind obeys her flag.'],
  ['Heart of Banda', 'nutmeg', 4, 4, 8, '💛', 'Reward: repairs 4 hull on arrival.'],
  ['Pepper Monsoon', 'pepper', 5, 7, 5, '🌪️', 'Reward: burns every rival dock.'],
  ['Golden Quill Syndicate', 'cinnamon', 4, 5, 6, '🪙', 'Reward: coins rain on arrival.'],
  ['Riak Wave Rider', 'clove', 3, 5, 3, '🌊', 'Reward: rides the swell in first.'],
  ['Cinnamon Lighthouse', 'cinnamon', 3, 2, 7, '🗼', 'Reward: a shield for the whole row.'],
].map(([name, suit, cost, pow, hp, icon, text], i) => ({ id: 100 + i, name, suit, cost, pow, hp, icon, text, reward: true }));

const HARBORS = [
  { name: 'Teluk Cengkeh', rival: 'Captain Laras', face: '🧕', hull: 22, windBonus: 0, smarts: 0.45 },
  { name: 'Pelabuhan Pala', rival: 'Admiral Bram', face: '👳', hull: 27, windBonus: 0, smarts: 0.7 },
  { name: 'Selat Lada Api', rival: 'The Pepper Widow', face: '🦹‍♀️', hull: 32, windBonus: 1, smarts: 0.92 },
];
const LANES = ['West Dock', 'Middle Dock', 'East Dock'];
const DIFF = { calm: { hull: -4, smarts: -0.2 }, trade: { hull: 0, smarts: 0 }, storm: { hull: 5, smarts: 0.15 } };

// ---------- sound (synthesized, no files) ----------
let audio = null, muted = false;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch { /* sound is optional */ }
}
const sfx = {
  pick: () => tone(660, 0.07, 'triangle'),
  play: () => { tone(392, 0.1, 'triangle'); tone(587, 0.14, 'triangle', 0.06, 0.07); },
  hit: () => tone(140, 0.16, 'sawtooth', 0.05),
  coin: () => { tone(1175, 0.09, 'square', 0.035); tone(1568, 0.14, 'square', 0.035, 0.08); },
  heal: () => { tone(523, 0.16, 'sine'); tone(784, 0.2, 'sine', 0.05, 0.1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, i * 0.17)),
};

// ---------- state ----------
let S = null;
function newVoyage(diff = 'trade') {
  S = {
    diff, harbor: 0, turn: 1, coins: 0, busy: false, selected: -1,
    you: { hull: 24, maxHull: 24, wind: 3, maxWind: 3, deck: [], hand: [], discard: [], lanes: [null, null, null] },
    rival: { hull: 22, maxHull: 22, wind: 3, maxWind: 3, deck: [], hand: [], discard: [], lanes: [null, null, null] },
    stats: { played: 0, sunk: 0, damage: 0, turns: 0 },
  };
  S.you.deck = shuffle(CARDS.flatMap((c) => [c, c]).slice(0, 30).map(inst));
  startHarbor();
}
let uid = 1;
function inst(c) { return { ...c, uid: uid++, curHp: c.hp, shield: false }; }

function startHarbor() {
  const h = HARBORS[S.harbor], d = DIFF[S.diff];
  S.turn = 1; S.selected = -1; S.busy = false;
  S.rival.maxHull = S.rival.hull = h.hull + d.hull;
  S.rival.deck = shuffle(CARDS.flatMap((c) => [c, c]).slice(0, 30).map(inst));
  S.rival.hand = []; S.rival.discard = []; S.rival.lanes = [null, null, null];
  S.you.hand = []; S.you.lanes = [null, null, null];
  S.you.maxWind = S.rival.maxWind = 3 + h.windBonus;
  S.you.wind = S.you.maxWind; S.rival.wind = S.rival.maxWind;
  draw(S.you, 5); draw(S.rival, 5);
  banner(`⚓ Harbor ${S.harbor + 1} — ${h.name}`);
  log(`${h.rival} blocks the channel. Sink her hull before she sinks yours.`);
  show('table'); render();
}
function draw(side, n) {
  for (let i = 0; i < n && side.hand.length < 7; i++) {
    if (!side.deck.length) { side.deck = shuffle(side.discard); side.discard = []; }
    if (side.deck.length) side.hand.push(side.deck.pop());
  }
}

// ---------- rendering ----------
function show(name) {
  for (const n of ['title', 'how', 'table', 'draft', 'end'])
    $(`#screen-${n}`).classList.toggle('hidden', n !== name);
}
function cardEl(c, cls = '') {
  const el = document.createElement('div');
  el.className = `card ${cls}` + (c.shield ? ' shielded' : '');
  el.dataset.suit = c.suit; el.dataset.uid = c.uid;
  el.innerHTML = `<div class="cost">${c.cost}</div>
    <div class="art">${c.icon}</div>
    <div class="cname">${c.name}</div>
    <div class="csuit">${SUITS[c.suit].icon} ${SUITS[c.suit].name}</div>
    <div class="ctext">${c.text}</div>
    <div class="stats"><span class="pow">⚔ ${c.pow}</span><span class="hp${c.curHp < c.hp ? ' hurt' : ''}">♥ ${c.curHp}</span></div>`;
  return el;
}
function render() {
  const h = HARBORS[S.harbor];
  $('#rival-name').textContent = h.rival;
  $('#rival-portrait').textContent = h.face;
  $('#harbor-label').textContent = `Harbor ${S.harbor + 1} · ${h.name}`;
  $('#turn-label').textContent = S.busy ? 'The rival moves…' : `Turn ${S.turn} — your move`;
  document.querySelectorAll('#harbor-pips .pip').forEach((p, i) => p.classList.toggle('on', i <= S.harbor));
  for (const [side, pre] of [[S.you, 'you'], [S.rival, 'rival']]) {
    $(`#${pre}-hull-fill`).style.width = `${Math.max(0, (side.hull / side.maxHull) * 100)}%`;
    $(`#${pre}-hull-text`).textContent = `${Math.max(0, side.hull)} / ${side.maxHull} hull`;
  }
  $('#coins').textContent = S.coins;
  $('#deck-count').textContent = S.you.deck.length;
  $('#rival-wind').textContent = S.rival.wind;
  $('#rival-hand-count').textContent = S.rival.hand.length;
  $('#rival-hand').innerHTML = S.rival.hand.map(() => '<div class="card-back">⚓</div>').join('');
  $('#wind-pips').innerHTML = Array.from({ length: S.you.maxWind }, (_, i) =>
    `<span class="${i < S.you.wind ? '' : 'off'}">💨</span>`).join('') + ` <b>${S.you.wind}/${S.you.maxWind}</b>`;

  for (const [side, rowId, mine] of [[S.rival, '#rival-lanes', false], [S.you, '#you-lanes', true]]) {
    const row = $(rowId); row.innerHTML = '';
    side.lanes.forEach((c, i) => {
      const lane = document.createElement('div'); lane.className = 'lane';
      const slot = document.createElement('div'); slot.className = 'lane-slot';
      slot.dataset.lane = i;
      if (c) slot.appendChild(cardEl(c, 'in-lane'));
      else if (mine && S.selected >= 0 && !S.busy) {
        slot.classList.add('target');
        slot.innerHTML = '<span style="font-size:34px;opacity:.85">⬇</span>';
        slot.onclick = () => playSelected(i);
      }
      lane.appendChild(slot);
      const nm = document.createElement('div'); nm.className = 'lane-name';
      nm.textContent = `${mine ? '⚓' : '🏴'} ${LANES[i]}`;
      lane.appendChild(nm); row.appendChild(lane);
    });
  }

  const hand = $('#hand'); hand.innerHTML = '';
  S.you.hand.forEach((c, i) => {
    const el = cardEl(c);
    if (c.cost > S.you.wind || S.busy) el.classList.add('unaffordable');
    if (i === S.selected) el.classList.add('selected');
    el.innerHTML += `<span class="key">${i + 1}</span>`;
    el.onclick = () => selectCard(i);
    hand.appendChild(el);
  });
  $('#btn-end').disabled = S.busy;
  $('#hint').textContent = S.busy ? 'Hold fast…'
    : S.selected >= 0 ? `${S.you.hand[S.selected].name} selected — click a glowing dock (A / S / D).`
    : S.you.hand.some((c) => c.cost <= S.you.wind) ? 'Pick a card from your hand, or end the turn to clash.'
    : 'No card fits your wind — end the turn to clash.';
}
function banner(t) { $('#banner').textContent = t; }
function log(t) { $('#log').textContent = t; }
function floatNum(laneEl, text, color = '#ffdf6b') {
  if (!laneEl) return;
  const n = document.createElement('div'); n.className = 'float-num'; n.textContent = text;
  n.style.color = color; n.style.left = '42%'; n.style.top = '18%';
  laneEl.appendChild(n); setTimeout(() => n.remove(), 1150);
}
const laneSlot = (mine, i) => document.querySelectorAll(mine ? '#you-lanes .lane-slot' : '#rival-lanes .lane-slot')[i];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- playing cards ----------
function selectCard(i) {
  if (S.busy) return;
  const c = S.you.hand[i];
  if (!c || c.cost > S.you.wind) { log(c ? `Not enough wind for ${c.name} (needs ${c.cost}).` : ''); return; }
  S.selected = S.selected === i ? -1 : i; sfx.pick(); render();
}
function onPlay(side, foe, c, lane, mine) {
  // the four spice tricks, fired the moment a card lands
  if (c.suit === 'nutmeg') {
    const heal = c.reward ? 4 : 2;
    side.hull = Math.min(side.maxHull, side.hull + heal); sfx.heal();
    log(`${c.name} repairs ${mine ? 'your' : 'the rival'} hull +${heal}.`);
  } else if (c.suit === 'pepper') {
    if (c.reward) { foe.lanes.forEach((f, i) => { if (f) hurtCard(foe, i, 2, mine); }); log('Pepper Monsoon burns every rival dock!'); }
    else {
      const f = foe.lanes[lane];
      if (f) { hurtCard(foe, lane, 2, mine); log(`${c.name} burns ${f.name} for 2.`); }
      else { foe.hull -= 1; log(`${c.name} scorches the enemy hull for 1.`); }
    }
    sfx.hit();
  } else if (c.suit === 'cinnamon') {
    c.shield = true;
    if (mine) { S.coins += c.reward ? 6 : 2; sfx.coin(); }
    if (c.reward) side.lanes.forEach((f) => { if (f) f.shield = true; });
    log(`${c.name} raises a shield${mine ? ' and earns coins' : ''}.`);
  } else if (c.suit === 'clove') {
    log(`${c.name} watches the ${LANES[lane]} — +2 power if it faces open water.`);
  }
}
function hurtCard(side, lane, dmg, byPlayer) {
  const c = side.lanes[lane]; if (!c) return;
  if (c.shield) { c.shield = false; log(`${c.name}’s shield absorbs the blow.`); return; }
  c.curHp -= dmg;
  if (c.curHp <= 0) {
    side.lanes[lane] = null; side.discard.push(c);
    if (byPlayer) { S.stats.sunk++; S.coins += 3; sfx.coin(); }
    log(`${c.name} goes down with its cargo!`);
  }
}
function playSelected(lane) {
  if (S.busy || S.selected < 0 || S.you.lanes[lane]) return;
  const c = S.you.hand.splice(S.selected, 1)[0];
  S.selected = -1; S.you.wind -= c.cost; S.you.lanes[lane] = c; S.stats.played++;
  sfx.play(); onPlay(S.you, S.rival, c, lane, true); render();
  const el = laneSlot(true, lane)?.querySelector('.card'); el?.classList.add('play-in');
  checkEnd();
}

// ---------- rival AI ----------
function rivalTurn() {
  const h = HARBORS[S.harbor], smarts = Math.min(1, h.smarts + DIFF[S.diff].smarts);
  let guard = 0;
  while (guard++ < 4) {
    const affordable = S.rival.hand.filter((c) => c.cost <= S.rival.wind);
    const open = [0, 1, 2].filter((i) => !S.rival.lanes[i]);
    if (!affordable.length || !open.length) break;
    affordable.sort((a, b) => (b.pow + b.hp) / b.cost - (a.pow + a.hp) / a.cost);
    const c = rnd() < smarts ? affordable[0] : pick(affordable);
    // block the strongest unblocked player card, else take the emptiest lane
    let lane = open[0], best = -1;
    for (const i of open) {
      const threat = S.you.lanes[i] ? S.you.lanes[i].pow : 0;
      const score = rnd() < smarts ? threat : rnd() * 4;
      if (score > best) { best = score; lane = i; }
    }
    S.rival.hand.splice(S.rival.hand.indexOf(c), 1);
    S.rival.wind -= c.cost; S.rival.lanes[lane] = c;
    onPlay(S.rival, S.you, c, lane, false);
  }
}

// ---------- the clash ----------
async function clash() {
  banner('⚔ THE CLASH ⚔'); sfx.hit(); await sleep(650);
  for (let i = 0; i < 3; i++) {
    for (const [atk, def, mine] of [[S.you, S.rival, true], [S.rival, S.you, false]]) {
      const c = atk.lanes[i]; if (!c) continue;
      let dmg = c.pow + (c.suit === 'clove' && !def.lanes[i] ? 2 : 0);
      const foe = def.lanes[i];
      const el = laneSlot(mine, i)?.querySelector('.card');
      el?.classList.add('hit');
      if (foe) {
        floatNum(laneSlot(!mine, i), `-${dmg}`, '#ffb3a7');
        hurtCard(def, i, dmg, mine);
        log(`${c.name} strikes ${foe.name} for ${dmg}.`);
      } else {
        def.hull -= dmg;
        if (mine) { S.stats.damage += dmg; S.coins += 1; }
        floatNum(laneSlot(!mine, i), `💥 -${dmg} hull`);
        log(`${c.name} rakes the ${mine ? 'rival' : 'your'} hull for ${dmg}!`);
      }
      sfx.hit(); render(); await sleep(620);
      if (checkEnd()) return true;
    }
  }
  return false;
}

async function endTurn() {
  if (S.busy) return;
  S.busy = true; S.selected = -1; S.stats.turns++; render();
  banner('🏴 The rival plays…'); await sleep(750);
  rivalTurn(); render(); await sleep(650);
  if (await clash()) return;
  S.turn++;
  S.you.maxWind = Math.min(6, 3 + HARBORS[S.harbor].windBonus + Math.floor((S.turn - 1) / 2));
  S.rival.maxWind = S.you.maxWind;
  S.you.wind = S.you.maxWind; S.rival.wind = S.rival.maxWind;
  draw(S.you, 1); draw(S.rival, 1);
  S.busy = false;
  banner(`🌬 Turn ${S.turn} — wind ${S.you.maxWind}`);
  log('Fresh wind fills the sails. Your move, Captain.');
  render();
}

// ---------- endings ----------
function checkEnd() {
  if (S.rival.hull <= 0) { harborWon(); return true; }
  if (S.you.hull <= 0) { voyageLost(); return true; }
  return false;
}
function harborWon() {
  S.coins += 10; sfx.win();
  if (S.harbor >= 2) return endScreen(true);
  S.you.hull = Math.min(S.you.maxHull, S.you.hull + 6);
  $('#draft-title').textContent = `🏆 ${HARBORS[S.harbor].name} cleared!`;
  $('#draft-sub').textContent = `${HARBORS[S.harbor].rival} strikes her colors. The harbormaster offers one crate for your deck:`;
  const box = $('#draft-cards'); box.innerHTML = '';
  shuffle([...REWARDS]).slice(0, 3).forEach((c) => {
    const el = cardEl(inst(c));
    el.onclick = () => {
      S.you.deck.push(inst(c)); shuffle(S.you.deck); S.harbor++;
      log(`${c.name} joins your deck.`);
      startHarbor();
    };
    box.appendChild(el);
  });
  show('draft');
}
function voyageLost() { sfx.lose(); endScreen(false); }
function endScreen(won) {
  $('#end-emoji').textContent = won ? '🏆' : '🌊';
  $('#end-title').textContent = won ? 'The Spice Route is yours!' : 'The sea keeps your cargo…';
  $('#end-text').textContent = won
    ? `Three harbors, three rival captains, one hold full of clove, nutmeg, pepper and cinnamon. The markets of the archipelago will speak of Captain You for a generation.`
    : `Your hull gives way in ${HARBORS[S.harbor].name} and the crates drift off on the tide. Mend the sails, Captain — the route is still there tomorrow.`;
  $('#end-stats').innerHTML = [
    [S.coins, '🪙 coins earned'], [S.stats.played, '🃏 cards played'],
    [S.stats.sunk, '💥 rival cards sunk'], [S.stats.damage, '⚔ hull damage dealt'],
  ].map(([v, l]) => `<div class="stat-box"><b>${v}</b><span>${l}</span></div>`).join('');
  show('end');
}

// ---------- wiring ----------
let chosenDiff = 'trade';
$('#title-suits').innerHTML = Object.values(SUITS).map((s) =>
  `<div class="suit-chip"><span class="ic">${s.icon}</span><b>${s.name.toUpperCase()}</b><small>${s.trick}</small></div>`).join('');
document.querySelectorAll('.diff').forEach((b) => b.onclick = () => {
  chosenDiff = b.dataset.diff;
  document.querySelectorAll('.diff').forEach((x) => x.classList.toggle('on', x === b));
  sfx.pick();
});
$('#btn-start').onclick = () => { sfx.play(); newVoyage(chosenDiff); };
$('#btn-how').onclick = () => show('how');
$('#btn-how-back').onclick = () => show('title');
$('#btn-end').onclick = endTurn;
$('#btn-quit').onclick = () => show('title');
$('#btn-again').onclick = () => newVoyage(chosenDiff);
$('#btn-menu').onclick = () => show('title');
$('#btn-sound').onclick = () => { muted = !muted; $('#btn-sound').textContent = muted ? '🔇' : '🔊'; };
document.addEventListener('keydown', (e) => {
  if (!S || $('#screen-table').classList.contains('hidden')) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '7') selectCard(Number(k) - 1);
  else if (k === 'a') playSelected(0);
  else if (k === 's') playSelected(1);
  else if (k === 'd') playSelected(2);
  else if (k === ' ' || k === 'enter') { e.preventDefault(); endTurn(); }
  else if (k === 'm') $('#btn-sound').click();
  else if (k === 'escape') { S.selected = -1; render(); }
});

// ---------- deterministic screenshot states (?shot=title|table|victory|defeat) ----------
function stage(shot) {
  newVoyage('trade');
  if (shot === 'title') { show('title'); return; }
  // a rich mid-game table: cards on both rows, one shielded, hulls dented
  const put = (side, lane, name, hurt = 0, shield = false) => {
    const c = inst(CARDS.find((x) => x.name === name));
    c.curHp -= hurt; c.shield = shield; side.lanes[lane] = c;
  };
  put(S.rival, 0, 'Pepper Corsair', 1);
  put(S.rival, 1, 'Nutmeg Orchard Warden', 2);
  put(S.rival, 2, 'Clove Sloop');
  put(S.you, 0, 'Ternate Broker');
  put(S.you, 1, 'Cinnamon Caravan', 0, true);
  S.you.hull = 17; S.rival.hull = 13; S.coins = 14; S.turn = 4;
  S.you.maxWind = S.you.wind = 5; S.rival.wind = 2;
  S.you.hand = ['Golden Clove Galleon', 'Banda Midwife', 'Chili Smuggler', 'Ledger Keeper', 'Cengkeh Bud Runner']
    .map((n) => inst(CARDS.find((x) => x.name === n)));
  S.selected = 1;
  banner('⚔ Turn 4 — the docks are loaded');
  log('Banda Midwife selected — the East Dock glows. Click it, or press D.');
  render();
  if (shot === 'victory') { S.harbor = 2; S.coins = 47; S.stats = { played: 31, sunk: 14, damage: 58, turns: 17 }; endScreen(true); }
  if (shot === 'defeat') { S.harbor = 1; S.coins = 19; S.stats = { played: 18, sunk: 7, damage: 29, turns: 11 }; endScreen(false); }
}
const shot = params.get('shot');
if (shot) stage(shot); else show('title');
