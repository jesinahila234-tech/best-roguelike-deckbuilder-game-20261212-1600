// main.js — input and flow control for Drowned Atlas.
// Owns the current run, translates clicks/keys into state.js + battle.js calls,
// plays the little sounds, and spawns floating combat numbers after each render.
// Screenshot modes (?shot=battle|map|reward|boss) build rich mid-run states
// through the same code paths a player reaches — real renders, no mockups.

import { makeCard, RELICS } from './cards.js';
import { spawnEnemy } from './enemies.js';
import {
  newRun, nodeById, rollCardRewards, rollRelic, gainRelic, makeShop, rollEvent,
} from './state.js';
import {
  createBattle, playCard, needsTarget, aliveEnemies, endPlayerTurn, enemyAct,
  startPlayerTurn, drawCards, log,
} from './battle.js';
import { renderApp } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const app = document.getElementById('app');
const ui = { overlay: null, mode: null, muted: false };
let run = newRun(params.get('seed') || 'ember-1');

function render() {
  app.innerHTML = renderApp(run, ui);
}

// Floating numbers + hit flashes, positioned over the actor they belong to.
function showFx(fx) {
  for (const event of fx) {
    const host = event.target === 'player'
      ? app.querySelector('.player-panel')
      : app.querySelector(`[data-enemy="${event.target}"]`);
    if (!host) continue;
    if (event.kind === 'dmg') {
      host.classList.add('hit-flash');
      setTimeout(() => host.classList.remove('hit-flash'), 400);
    }
    const el = document.createElement('div');
    el.className = `floater ${event.cls || ''}`;
    el.textContent = event.text;
    const arena = app.querySelector('.arena') || app;
    const hostRect = host.getBoundingClientRect();
    const arenaRect = arena.getBoundingClientRect();
    el.style.left = `${hostRect.left - arenaRect.left + hostRect.width / 2 + (Math.random() * 36 - 18)}px`;
    el.style.top = `${hostRect.top - arenaRect.top + 46}px`;
    arena.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function enterNode(nodeId) {
  const node = nodeById(run, nodeId);
  if (!node) return;
  run.position = nodeId;
  run.visited.push(nodeId);
  run.stats.rooms += 1;
  ui.mode = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    createBattle(run, node.kind, node.row);
    run.screen = 'battle';
    sfx.turn();
  } else if (node.kind === 'rest') {
    run.screen = 'rest';
  } else if (node.kind === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
  } else if (node.kind === 'event') {
    run.event = rollEvent(run);
    run.screen = 'event';
  }
  render();
}

function finishBattle() {
  const b = run.battle;
  if (!b.won) {
    run.screen = 'defeat';
    sfx.lose();
    render();
    return;
  }
  run.stats.battles += 1;
  if (b.kind === 'elite') run.stats.elites += 1;
  if (b.kind === 'boss') {
    run.screen = 'victory';
    sfx.win();
    render();
    return;
  }
  if (run.relics.includes('salt_pearl')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const gold = b.kind === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 38);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relic = b.kind === 'elite' ? rollRelic(run) : null;
  if (relic) gainRelic(run, relic);
  run.reward = { gold, relic, elite: b.kind === 'elite', cards: rollCardRewards(run, 3, b.kind === 'elite') };
  run.screen = 'reward';
  sfx.coin();
  render();
}

async function tryPlayCard(uid, targetUid = null) {
  const b = run.battle;
  if (!b || b.busy || b.over) return;
  const card = b.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (needsTarget(card) && aliveEnemies(b).length > 1 && targetUid === null) {
    b.selectedUid = b.selectedUid === uid ? null : uid;
    sfx.draw();
    render();
    return;
  }
  const result = playCard(run, uid, targetUid);
  if (!result.ok) return;
  sfx.play();
  if (result.fx.some((f) => f.kind === 'dmg')) setTimeout(() => sfx.hit(), 90);
  if (result.fx.some((f) => f.kind === 'die')) setTimeout(() => sfx.die(), 160);
  render();
  showFx(result.fx);
  if (b.over) { b.busy = true; await wait(950); finishBattle(); }
}

async function doEndTurn() {
  const b = run.battle;
  if (!b || b.busy || b.over) return;
  b.busy = true;
  sfx.turn();
  endPlayerTurn(run);
  render();
  await wait(420);
  for (const enemy of [...b.enemies]) {
    if (enemy.hp <= 0 || b.over) continue;
    const fx = enemyAct(run, enemy);
    if (fx.some((f) => f.kind === 'dmg' && f.target === 'player' && f.text.startsWith('-'))) sfx.hurt();
    render();
    showFx(fx);
    await wait(620);
  }
  if (b.over) { await wait(650); finishBattle(); return; }
  const fx = startPlayerTurn(run);
  b.busy = false;
  sfx.draw();
  render();
  showFx(fx);
}

function toMap() {
  ui.mode = null;
  run.screen = 'map';
  render();
}

const actions = {
  'start-run': () => {
    const input = document.getElementById('seed-input');
    const seed = (input && input.value.trim()) || run.seedLabel;
    run = newRun(seed);
    run.screen = 'map';
    sfx.power();
    render();
  },
  'random-seed': () => {
    run = newRun(`ember-${Math.floor(Math.random() * 90000 + 10000)}`);
    render();
  },
  'restart': () => { run = newRun(`ember-${Math.floor(Math.random() * 90000 + 10000)}`); run.screen = 'map'; render(); },
  'restart-same': () => { run = newRun(run.seedLabel); run.screen = 'map'; render(); },
  'enter-node': (el) => enterNode(el.dataset.node),
  'play-card': (el) => tryPlayCard(Number(el.dataset.uid)),
  'target-enemy': (el) => {
    const b = run.battle;
    if (b && b.selectedUid !== null) tryPlayCard(b.selectedUid, Number(el.dataset.uid));
  },
  'end-turn': () => doEndTurn(),
  'view-deck': () => { ui.overlay = 'deck'; render(); },
  'view-pile': (el) => { ui.overlay = el.dataset.pile; render(); },
  'view-help': () => { ui.overlay = 'help'; render(); },
  'close-overlay': () => { ui.overlay = null; render(); },
  'toggle-mute': () => { ui.muted = !ui.muted; setMuted(ui.muted); render(); },
  'take-reward': (el) => {
    const id = el.dataset.uid.replace('reward-', '');
    run.deck.push(makeCard(id));
    sfx.power();
    toMap();
  },
  'skip-reward': () => toMap(),
  'rest-heal': () => {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    sfx.coin();
    toMap();
  },
  'rest-upgrade': () => { ui.mode = 'upgrade'; render(); },
  'back-to-rest': () => { ui.mode = null; render(); },
  'upgrade-card': (el) => {
    const card = run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (card) card.up = true;
    sfx.power();
    toMap();
  },
  'buy-card': (el) => {
    const offer = run.shop.cards[Number(el.dataset.uid.replace('shop-', ''))];
    if (!offer || offer.sold || run.gold < offer.price) return;
    run.gold -= offer.price;
    offer.sold = true;
    run.deck.push(makeCard(offer.id));
    sfx.coin();
    render();
  },
  'buy-relic': () => {
    const offer = run.shop.relic;
    if (!offer || offer.sold || run.gold < offer.price) return;
    run.gold -= offer.price;
    offer.sold = true;
    gainRelic(run, offer.id);
    sfx.power();
    render();
  },
  'shop-remove': () => { ui.mode = 'remove'; render(); },
  'back-to-shop': () => { ui.mode = null; render(); },
  'remove-card': (el) => {
    if (run.gold < run.shop.removePrice) return;
    run.gold -= run.shop.removePrice;
    run.shop.removed = true;
    run.deck = run.deck.filter((c) => c.uid !== Number(el.dataset.uid));
    sfx.hit();
    ui.mode = null;
    render();
  },
  'leave-shop': () => toMap(),
  'event-choice': (el) => {
    const choice = run.event.def.choices[Number(el.dataset.index)];
    run.event.resolved = choice.apply(run);
    sfx.coin();
    render();
  },
  'leave-event': () => toMap(),
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'close-overlay' && event.target.closest('[data-stop]') && el.classList.contains('overlay')) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (ui.overlay) { ui.overlay = null; render(); }
    else if (run.battle && run.battle.selectedUid !== null) { run.battle.selectedUid = null; render(); }
    return;
  }
  if (run.screen !== 'battle' || ui.overlay) return;
  if (event.key === ' ' || event.key === 'Enter' || event.key.toLowerCase() === 'e') {
    event.preventDefault();
    doEndTurn();
    return;
  }
  const num = Number(event.key);
  if (num >= 1 && num <= 9) {
    const b = run.battle;
    if (b.selectedUid !== null) {
      const target = aliveEnemies(b)[num - 1];
      if (target) tryPlayCard(b.selectedUid, target.uid);
    } else {
      const card = b.hand[num - 1];
      if (card) tryPlayCard(card.uid);
    }
  }
});

// ---- screenshot setups ---------------------------------------------------------
// Rich, legible mid-run states built with the real game objects.

function shotRun() {
  run = newRun(params.get('seed') || 'ember-7');
  run.hp = 68; run.maxHp = 85; run.gold = 145;
  run.deck = [
    'plumb_line', 'plumb_line', 'plumb_line', 'folded_chart', 'folded_chart', 'folded_chart',
    'flare_mark', 'tide_step', 'ink_lance', 'ember_ink', 'twin_needles', 'survey',
    'wax_seal', 'brass_harpoon', 'keen_edge', 'sounding_line',
  ].map((id, i) => makeCard(id, i === 8 || i === 13));
  run.relics = ['brass_sextant', 'ember_wick', 'mothwing_cloak'];
  run.stats = { battles: 4, elites: 1, cardsPlayed: 41, damageDealt: 238, goldEarned: 212, rooms: 5 };
  return run;
}

function shotBattle() {
  shotRun();
  run.position = run.map[4][1].id;
  run.visited = [run.map[0][1].id, run.map[1][1].id, run.map[2][1].id, run.map[3][1].id, run.map[4][1].id];
  createBattle(run, 'battle', 4);
  const b = run.battle;
  b.enemies = ['brass_crab', 'pale_scribe', 'ink_moth'].map((id) => spawnEnemy(id, run.rng, 4));
  const [crab, scribe, moth] = b.enemies;
  crab.hp = Math.round(crab.maxHp * 0.62); crab.mark = 2; crab.burn = 3; crab.moveIndex = 0; // Twin Pincers 7x2
  scribe.hp = Math.round(scribe.maxHp * 0.85); scribe.block = 6; scribe.moveIndex = 0; // buff
  moth.hp = Math.round(moth.maxHp * 0.5); moth.mark = 1; moth.weak = 1; moth.moveIndex = 0; // attack
  b.turn = 3; b.energy = 3; b.maxEnergy = 3; b.playerBlock = 7; b.strength = 2;
  b.powers = [{ id: 'cartographers_eye', n: 1 }];
  b.hand = ['ink_lance', 'ember_ink', 'twin_needles', 'wax_seal', 'storm_atlas'].map((id, i) => makeCard(id, i === 0));
  b.drawPile = run.deck.slice(0, 9);
  b.discardPile = run.deck.slice(9, 13);
  b.exhaustPile = [makeCard('lantern_oil')];
  b.log = [
    'Brass Crab braces behind 8 Block.',
    'Flare Mark: Brass Crab is Marked (2).',
    'Ember Ink burns the Brass Crab.',
    '— Your turn 3 —',
  ];
  run.screen = 'battle';
}

function shotMap() {
  shotRun();
  // Walk a real path down the generated chart so edges light up honestly.
  let node = run.map[0][1];
  run.visited = [node.id];
  for (let step = 0; step < 4; step++) {
    const nextId = node.next[0];
    node = nodeById(run, nextId);
    run.visited.push(node.id);
  }
  run.position = node.id;
  run.screen = 'map';
}

function shotReward() {
  shotRun();
  run.position = run.map[5][1].id;
  run.visited = run.map.slice(0, 6).map((row) => row[1].id);
  run.gold = 213; // includes the 68 just salvaged, as in the real flow
  run.reward = {
    gold: 68, elite: true, relic: 'storm_glass',
    cards: ['meridian_slash', 'needle_rain', 'fair_wind'],
  };
  gainRelic(run, 'storm_glass');
  run.screen = 'reward';
}

function shotBoss() {
  shotRun();
  run.hp = 54; run.gold = 203;
  run.position = 'boss';
  run.visited = run.map.slice(0, 9).map((row) => row[1].id).concat('boss');
  createBattle(run, 'boss', 9);
  const b = run.battle;
  const boss = b.enemies[0];
  boss.hp = 96; boss.mark = 3; boss.burn = 4; boss.block = 12; boss.strength = 3; boss.enraged = true;
  boss.moveIndex = 4; // Tsunami of Ink — the big one
  const moth = spawnEnemy('ink_moth', run.rng, 4);
  moth.hp = 18; moth.moveIndex = 2;
  b.enemies.push(moth);
  b.turn = 6; b.energy = 4; b.maxEnergy = 4; b.playerBlock = 11; b.strength = 2; b.weak = 0;
  b.powers = [{ id: 'ember_lantern', n: 2 }, { id: 'second_lantern', n: 1 }];
  b.hand = ['meridian_slash', 'sunken_bell', 'brine_ward', 'compass_cut', 'sounding_line']
    .map((id, i) => makeCard(id, i === 3));
  b.drawPile = run.deck.slice(0, 7);
  b.discardPile = run.deck.slice(7, 14);
  b.exhaustPile = [makeCard('still_water'), makeCard('fair_wind')];
  b.log = [
    'The Leviathan is wounded — and furious. +3 Strength!',
    'It sheds a page — Ink Moth joins the fight!',
    'Ember Lantern kindles every enemy.',
    '— Your turn 6 —',
  ];
  run.screen = 'battle';
}

const shot = params.get('shot');
if (shot === 'battle') shotBattle();
else if (shot === 'map') shotMap();
else if (shot === 'reward') shotReward();
else if (shot === 'boss') shotBoss();
else if (shot === 'title') run.screen = 'title';

void drawCards; void log; void RELICS; void isMuted;
render();
