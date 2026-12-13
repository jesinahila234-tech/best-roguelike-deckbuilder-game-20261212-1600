// render.js — turns run state into HTML for every screen of Drowned Atlas.
// It only reads state; main.js owns input and re-renders after each action.
// Creatures and the cartographer are inline SVG drawn here — no image assets.

import { CARDS, RELICS, cardDef, cardName, cardText } from './cards.js';
import { currentMove, intentDamage } from './enemies.js';
import { ROOM_INFO, availableNodes, nodeById, currentRow } from './state.js';
import { aliveEnemies, playable } from './battle.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- creature portraits (original SVG silhouettes, one per enemy shape) ----
export function creatureSvg(shape, hue, size = 150) {
  const body = {
    moth: `<ellipse cx="75" cy="82" rx="17" ry="34" fill="${hue}"/><path d="M60 55 Q5 15 18 78 Q28 118 62 96Z" fill="${hue}" opacity=".72"/><path d="M90 55 Q145 15 132 78 Q122 118 88 96Z" fill="${hue}" opacity=".72"/><circle cx="68" cy="52" r="5" fill="#ffe9a8"/><circle cx="82" cy="52" r="5" fill="#ffe9a8"/><path d="M66 40 Q52 18 38 16 M84 40 Q98 18 112 16" stroke="${hue}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    eel: `<path d="M18 108 Q45 40 78 78 Q108 112 132 46" stroke="${hue}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M18 108 Q45 40 78 78 Q108 112 132 46" stroke="#ffffff33" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="130" cy="42" r="17" fill="${hue}"/><circle cx="136" cy="38" r="4" fill="#fff"/><path d="M142 50 l12 4 l-12 5Z" fill="#ffe9a8"/>`,
    bell: `<path d="M75 18 Q112 30 112 88 L122 112 L28 112 L38 88 Q38 30 75 18Z" fill="${hue}"/><rect x="62" y="8" width="26" height="16" rx="7" fill="${hue}"/><circle cx="75" cy="122" r="13" fill="#8a6a24"/><path d="M48 78 Q75 92 102 78" stroke="#00000044" stroke-width="6" fill="none"/><circle cx="60" cy="58" r="5" fill="#2b1d05"/><circle cx="90" cy="58" r="5" fill="#2b1d05"/>`,
    crab: `<ellipse cx="75" cy="88" rx="46" ry="32" fill="${hue}"/><circle cx="26" cy="52" r="24" fill="${hue}"/><circle cx="124" cy="52" r="24" fill="${hue}"/><path d="M14 44 l18 10 M136 44 l-18 10" stroke="#7a3c1c" stroke-width="6" stroke-linecap="round"/><path d="M38 116 l-20 16 M58 120 l-10 18 M92 120 l10 18 M112 116 l20 16" stroke="${hue}" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="80" r="6" fill="#fff"/><circle cx="90" cy="80" r="6" fill="#fff"/><circle cx="60" cy="80" r="3" fill="#222"/><circle cx="90" cy="80" r="3" fill="#222"/>`,
    scribe: `<path d="M75 14 Q104 40 100 92 L112 134 L38 134 L50 92 Q46 40 75 14Z" fill="${hue}"/><ellipse cx="75" cy="52" rx="21" ry="26" fill="#eef3f8"/><circle cx="67" cy="50" r="3.5" fill="#223"/><circle cx="83" cy="50" r="3.5" fill="#223"/><path d="M64 68 Q75 74 86 68" stroke="#223" stroke-width="3" fill="none"/><path d="M96 84 L128 46 l8 8 L104 96Z" fill="#f4e3b2"/><path d="M128 46 l14-16-4 22Z" fill="#fff"/>`,
    leech: `<path d="M30 118 Q26 52 72 34 Q124 16 122 72 Q120 118 76 124 Q44 128 30 118Z" fill="${hue}"/><circle cx="78" cy="72" r="27" fill="#fff3b0"/><circle cx="78" cy="72" r="15" fill="#ffcf4d"/><circle cx="52" cy="46" r="5" fill="#5c4a08"/><circle cx="104" cy="46" r="5" fill="#5c4a08"/><path d="M58 108 Q78 98 98 108" stroke="#5c4a08" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    wraith: `<path d="M75 12 Q116 34 110 92 L118 136 L94 118 L76 138 L58 118 L34 136 L42 92 Q36 34 75 12Z" fill="${hue}" opacity=".88"/><ellipse cx="75" cy="54" rx="24" ry="28" fill="#dff4ff"/><circle cx="66" cy="52" r="4" fill="#123"/><circle cx="84" cy="52" r="4" fill="#123"/><path d="M64 74 Q75 66 86 74" stroke="#123" stroke-width="3" fill="none"/><path d="M30 84 Q8 96 16 116 M120 84 Q142 96 134 116" stroke="${hue}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
    hound: `<ellipse cx="72" cy="92" rx="44" ry="28" fill="${hue}"/><circle cx="116" cy="64" r="25" fill="${hue}"/><path d="M102 46 L92 18 L116 34 M126 44 L132 14 L142 40Z" fill="${hue}"/><ellipse cx="134" cy="74" rx="15" ry="10" fill="#dceaff"/><circle cx="122" cy="60" r="4" fill="#fff"/><path d="M34 84 Q8 70 14 42" stroke="${hue}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M52 116 v22 M94 116 v22" stroke="${hue}" stroke-width="10" stroke-linecap="round"/>`,
    golem: `<rect x="38" y="42" width="74" height="78" rx="8" fill="${hue}"/><rect x="50" y="14" width="50" height="38" rx="7" fill="${hue}"/><rect x="8" y="52" width="30" height="66" rx="12" fill="${hue}"/><rect x="112" y="52" width="30" height="66" rx="12" fill="${hue}"/><path d="M46 66 h58 M46 84 h58 M46 102 h40" stroke="#00000038" stroke-width="5"/><circle cx="64" cy="32" r="4" fill="#ffe9a8"/><circle cx="86" cy="32" r="4" fill="#ffe9a8"/><rect x="52" y="120" width="18" height="22" fill="${hue}"/><rect x="82" y="120" width="18" height="22" fill="${hue}"/>`,
    heron: `<ellipse cx="70" cy="96" rx="42" ry="27" fill="${hue}"/><path d="M96 84 Q118 44 104 22" stroke="${hue}" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="104" cy="20" r="14" fill="${hue}"/><path d="M116 22 L148 30 L116 36Z" fill="#f4b942"/><path d="M40 82 Q6 56 14 22 Q48 38 62 76Z" fill="${hue}" opacity=".75"/><path d="M62 120 v24 M84 120 v24" stroke="#d9a441" stroke-width="5" stroke-linecap="round"/><circle cx="108" cy="17" r="3" fill="#123"/>`,
    leviathan: `<path d="M8 104 Q30 34 82 30 Q140 28 144 84 Q146 122 104 130 L30 130 Q6 126 8 104Z" fill="${hue}"/><path d="M22 98 Q76 118 138 92 L132 116 Q74 138 28 118Z" fill="#7c2438"/><path d="M40 108 l7 14 8-13 M72 114 l7 14 8-13 M104 110 l7 13 8-12" fill="#fff4d6"/><circle cx="112" cy="62" r="9" fill="#ffe9a8"/><circle cx="112" cy="62" r="4" fill="#40101c"/><path d="M52 34 Q66 6 88 22 Q72 30 70 44Z M88 30 Q108 8 124 28 Q106 34 100 46Z" fill="${hue}" opacity=".8"/><path d="M16 78 Q-6 66 4 40" stroke="${hue}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  }[shape] || '';
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 150 150" aria-hidden="true">${body}</svg>`;
}

export function cartographerSvg(size = 150) {
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 150 150" aria-hidden="true">
    <path d="M75 18 Q104 44 100 96 L112 138 L38 138 L50 96 Q46 44 75 18Z" fill="#31556b"/>
    <path d="M75 18 Q104 44 100 96 L112 138 L75 138Z" fill="#3d6a84"/>
    <ellipse cx="75" cy="52" rx="20" ry="24" fill="#f0c8a0"/>
    <path d="M52 44 Q75 20 98 44 L102 34 Q75 8 48 34Z" fill="#c96f3b"/>
    <circle cx="68" cy="52" r="3" fill="#26303a"/><circle cx="82" cy="52" r="3" fill="#26303a"/>
    <path d="M68 66 Q75 70 82 66" stroke="#8a5a3b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="34" y="88" width="34" height="26" rx="3" fill="#e8d9ae" transform="rotate(-8 51 101)"/>
    <path d="M40 98 Q52 90 62 100" stroke="#7a9a5b" stroke-width="3" fill="none"/>
    <circle cx="114" cy="92" r="19" fill="#ffcf6b" opacity=".35"/>
    <rect x="104" y="76" width="20" height="30" rx="5" fill="#8a5a24"/>
    <circle cx="114" cy="91" r="8" fill="#ffe9a8"/>
    <path d="M100 84 Q92 96 98 108" stroke="#f0c8a0" stroke-width="8" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ---- shared pieces -----------------------------------------------------------

export function topBar(run, ui) {
  const relics = run.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].icon} ${esc(RELICS[id].name)}</span>`).join('');
  return `<header class="topbar">
    <div class="brand">✦ DROWNED ATLAS</div>
    <div class="stat hp-stat" title="Health">♥ <b>${run.hp}</b>/${run.maxHp}</div>
    <div class="hp-track"><div class="hp-fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div></div>
    <div class="stat gold-stat" title="Gold">● <b>${run.gold}</b> gold</div>
    <button class="stat deck-stat" data-action="view-deck" title="View your deck">▦ Deck <b>${run.deck.length}</b></button>
    <div class="stat" title="Rooms cleared">Floor <b>${Math.max(0, currentRow(run) + 1)}</b>/10</div>
    <div class="relics">${relics}</div>
    <div class="spacer"></div>
    <div class="seed" title="Run seed">seed ${esc(run.seedLabel)}</div>
    <button class="icon-btn" data-action="toggle-mute" title="Sound on/off">${ui.muted ? '✕♪' : '♪'}</button>
    <button class="icon-btn" data-action="view-help" title="How to play">?</button>
  </header>`;
}

export function cardHtml(card, { action = '', index = null, disabled = false, selected = false, price = null, small = false } = {}) {
  const def = cardDef(card);
  const key = index !== null && index < 9 ? `<span class="card-key">${index + 1}</span>` : '';
  const priceTag = price !== null ? `<span class="card-price">● ${price}</span>` : '';
  return `<button class="card type-${def.type} rarity-${def.rarity} ${selected ? 'selected' : ''} ${small ? 'small' : ''}"
      ${action ? `data-action="${action}" data-uid="${card.uid}"` : ''} ${disabled ? 'disabled' : ''}
      title="${esc(def.name)} — ${esc(cardText(card))}">
    <span class="card-cost" title="Energy cost">${def.cost}</span>${key}${priceTag}
    <span class="card-name">${esc(cardName(card))}</span>
    <span class="card-art"><span class="card-icon">${def.icon}</span></span>
    <span class="card-type">${def.type} · ${def.rarity}${def.exhaust ? ' · exhaust' : ''}</span>
    <span class="card-text">${esc(cardText(card))}</span>
    <span class="card-flavour">${esc(def.flavour)}</span>
  </button>`;
}

function statusChips(list) {
  return list.filter(([, v]) => v > 0)
    .map(([label, v, cls]) => `<span class="chip ${cls}">${label} ${v}</span>`).join('');
}

// ---- title -------------------------------------------------------------------

function titleScreen(run) {
  return `<main class="title-screen">
    <div class="title-art">${cartographerSvg(210)}${creatureSvg('leviathan', '#d65f7a', 210)}</div>
    <h1>DROWNED ATLAS</h1>
    <p class="subtitle">The Cartographer's Descent — a roguelike deckbuilder</p>
    <p class="title-blurb">The great atlas has flooded, and its coastlines are drowning. You are the
      lantern-cartographer sent down to redraw them. Chart a path through ten flooded rooms,
      build a deck of map-tools and weather, read each enemy's intent, and face
      <b>The Unmapped Leviathan</b> where the page ends.</p>
    <div class="title-rules">
      <div><b>✦ Mark</b><span>Attack hits consume Mark for +3 damage. Set it up, then cash it in.</span></div>
      <div><b>♨ Burn</b><span>Burning enemies take damage at the start of their turn.</span></div>
      <div><b>⚔ Intents</b><span>The icon above an enemy is exactly what it will do. Plan around it.</span></div>
      <div><b>☾ The road</b><span>Elites grant relics, rests heal or upgrade, shops sell power. Choose your path.</span></div>
    </div>
    <div class="title-actions">
      <button class="big-btn primary" data-action="start-run">Begin the descent →</button>
      <label class="seed-box">Seed <input id="seed-input" value="${esc(run.seedLabel)}" maxlength="24"></label>
      <button class="big-btn" data-action="random-seed">Random seed</button>
    </div>
    <p class="controls-hint">Mouse or keys: <b>1–9</b> play a card · <b>Space</b> end turn · <b>Esc</b> cancel / close</p>
  </main>`;
}

// ---- map ---------------------------------------------------------------------

function mapScreen(run) {
  const available = new Set(availableNodes(run));
  const visited = new Set(run.visited);
  const rows = run.map.length;
  const pos = (node) => {
    const rowLength = run.map[node.row].length;
    const x = rowLength === 1 ? 50 : 14 + (node.col / (rowLength - 1)) * 72;
    const y = 94 - (node.row / (rows - 1)) * 88;
    return { x, y };
  };
  let edges = '';
  for (const row of run.map) for (const node of row) {
    for (const nextId of node.next) {
      const target = nodeById(run, nextId);
      const a = pos(node), b = pos(target);
      const taken = visited.has(node.id) && visited.has(nextId);
      const open = node.id === run.position && available.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge ${taken ? 'taken' : ''} ${open ? 'open' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const row of run.map) for (const node of row) {
    const { x, y } = pos(node);
    const info = ROOM_INFO[node.kind];
    const state = node.id === run.position ? 'current'
      : available.has(node.id) ? 'available'
      : visited.has(node.id) ? 'visited' : 'locked';
    nodes += `<button class="map-node kind-${node.kind} ${state}" style="left:${x}%;top:${y}%"
        ${state === 'available' ? `data-action="enter-node" data-node="${node.id}"` : 'disabled'}
        title="${info.label} — ${info.hint}">
      <span class="node-icon">${visited.has(node.id) && node.id !== run.position ? '✓' : info.icon}</span>
      <span class="node-label">${info.label}</span>
    </button>`;
  }
  const legend = Object.entries(ROOM_INFO).map(([kind, info]) =>
    `<div class="legend-row"><span class="legend-icon kind-${kind}">${info.icon}</span><b>${info.label}</b><span>${info.hint}</span></div>`).join('');
  const here = run.position ? ROOM_INFO[nodeById(run, run.position).kind].label : 'the flooded margin';
  return `<main class="map-screen">
    <aside class="map-side">
      <h2>The Flooded Chart</h2>
      <p>You stand at <b>${here}</b>. Gold-ringed rooms are reachable — pick your road to the Leviathan at the top.</p>
      <div class="legend">${legend}</div>
      <div class="run-summary">
        <div>♥ HP <b>${run.hp}/${run.maxHp}</b></div><div>● Gold <b>${run.gold}</b></div>
        <div>▦ Deck <b>${run.deck.length} cards</b></div><div>✦ Relics <b>${run.relics.length}</b></div>
      </div>
      <button class="big-btn" data-action="view-deck">View deck (${run.deck.length})</button>
    </aside>
    <section class="map-board">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
      <div class="map-start">▲ you enter here · the boss waits at the top ▲</div>
    </section>
  </main>`;
}

// ---- battle --------------------------------------------------------------------

function intentPill(enemy) {
  const move = currentMove(enemy);
  const map = {
    attack: ['⚔', `Attack ${intentDamage(enemy)}${move.hits > 1 ? ` ×${move.hits}` : ''}`, 'intent-attack'],
    defend: ['⬣', `Block ${move.val}`, 'intent-defend'],
    buff: ['↑', `Strength +${move.val}`, 'intent-buff'],
    debuff: ['↓', move.status === 'weak' ? `Weak ${move.val}` : `Frail ${move.val}`, 'intent-debuff'],
    charge: ['⚠', 'CHARGING!', 'intent-charge'],
    summon: ['✦', 'Summon', 'intent-buff'],
    heal: ['♥', `Heal ${move.val}`, 'intent-defend'],
  };
  const [icon, text, cls] = map[move.kind];
  return `<div class="intent ${cls}" title="Intent: ${esc(move.label)} — ${esc(text)}">
    <span class="intent-main">${icon} ${text}</span><span class="intent-label">${esc(move.label)}</span></div>`;
}

function enemyHtml(run, enemy) {
  const b = run.battle;
  const selected = b.selectedUid !== null;
  const dead = enemy.hp <= 0;
  const chips = statusChips([
    ['✦ Mark', enemy.mark, 'mark'], ['♨ Burn', enemy.burn, 'burn'],
    ['↓ Weak', enemy.weak, 'weak'], ['↑ Str', enemy.strength, 'power'],
  ]);
  return `<div class="enemy ${dead ? 'dead' : ''} ${enemy.boss ? 'boss' : ''} ${selected && !dead ? 'targetable' : ''}"
      data-enemy="${enemy.uid}" ${selected && !dead ? `data-action="target-enemy" data-uid="${enemy.uid}" role="button"` : ''}>
    ${dead ? '<div class="intent intent-dead">dissolved</div>' : intentPill(enemy)}
    <div class="enemy-art" style="--hue:${enemy.hue}">${creatureSvg(enemy.shape, enemy.hue, enemy.boss ? 190 : 140)}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' ♛' : ''}</div>
    <div class="hp-bar"><div class="hp-bar-fill enemy-fill" style="width:${(enemy.hp / enemy.maxHp) * 100}%"></div>
      <span class="hp-bar-text">♥ ${enemy.hp}/${enemy.maxHp}</span>
      ${enemy.block > 0 ? `<span class="block-badge" title="Block">⬣ ${enemy.block}</span>` : ''}</div>
    <div class="chips">${chips}</div>
  </div>`;
}

function battleScreen(run) {
  const b = run.battle;
  const orbs = Array.from({ length: Math.max(b.maxEnergy, b.energy) }, (_, i) =>
    `<span class="orb ${i < b.energy ? 'full' : 'spent'}"></span>`).join('');
  const hand = b.hand.map((card, i) => cardHtml(card, {
    action: 'play-card', index: i,
    disabled: !playable(run, card),
    selected: b.selectedUid === card.uid,
  })).join('');
  const playerChips = statusChips([
    ['↑ Strength', b.strength, 'power'], ['↓ Weak', b.weak, 'weak'], ['↓ Frail', b.frail, 'weak'],
  ]) + b.powers.map((p) => `<span class="chip power" title="${esc(CARDS[p.id].text([p.n]))}">✦ ${esc(CARDS[p.id].name)}</span>`).join('');
  const selectedCard = b.hand.find((c) => c.uid === b.selectedUid);
  const hint = b.over ? ''
    : selectedCard ? `Choose a target for <b>${esc(cardName(selectedCard))}</b> — click an enemy, or Esc to cancel.`
    : 'Click a card (or press 1–9) to play it. Watch the intents, then End Turn (Space).';
  const logLines = b.log.slice(-6).map((line) => `<div>${esc(line)}</div>`).join('');

  return `<main class="battle-screen">
    <section class="arena">
      <div class="player-panel" data-enemy="player">
        <div class="turn-banner">${b.kind === 'boss' ? '☠ FINAL BATTLE' : b.kind === 'elite' ? '♛ ELITE BATTLE' : '⚔ BATTLE'} · Turn ${b.turn}</div>
        <div class="player-art">${cartographerSvg(150)}</div>
        <div class="enemy-name">The Cartographer</div>
        <div class="hp-bar"><div class="hp-bar-fill" style="width:${(run.hp / run.maxHp) * 100}%"></div>
          <span class="hp-bar-text">♥ ${run.hp}/${run.maxHp}</span>
          ${b.playerBlock > 0 ? `<span class="block-badge" title="Block absorbs damage">⬣ ${b.playerBlock}</span>` : ''}</div>
        <div class="chips">${playerChips}</div>
      </div>
      <div class="enemies">${b.enemies.map((e) => enemyHtml(run, e)).join('')}</div>
      <aside class="battle-log"><h3>Expedition log</h3>${logLines}</aside>
    </section>
    <section class="hand-bar">
      <div class="pile-col">
        <button class="pile" data-action="view-pile" data-pile="draw" title="Draw pile — click to view">
          <span class="pile-icon">▦</span><b>${b.drawPile.length}</b><span>Draw</span></button>
        <div class="energy" title="Energy: spend it on cards, refills each turn">
          <div class="orbs">${orbs}</div>
          <div class="energy-num">${b.energy}<span>/${b.maxEnergy}</span></div>
          <div class="energy-label">ENERGY</div>
        </div>
      </div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand — End Turn to draw again.</div>'}</div>
      <div class="pile-col">
        <button class="pile" data-action="view-pile" data-pile="discard" title="Discard pile — click to view">
          <span class="pile-icon">▤</span><b>${b.discardPile.length}</b><span>Discard</span></button>
        <button class="pile small-pile" data-action="view-pile" data-pile="exhaust" title="Exhausted cards are gone for this battle">
          <span class="pile-icon">✕</span><b>${b.exhaustPile.length}</b><span>Exhaust</span></button>
        <button class="end-turn" data-action="end-turn" ${b.busy || b.over ? 'disabled' : ''}>
          End Turn<span>Space ⏎</span></button>
      </div>
    </section>
    <div class="battle-hint">${hint}</div>
  </main>`;
}

// ---- between-battle screens -----------------------------------------------------

function rewardScreen(run) {
  const r = run.reward;
  const cards = r.cards.map((id) => {
    const probe = { uid: `reward-${id}`, id, up: false };
    return cardHtml(probe, { action: 'take-reward' });
  }).join('');
  return `<main class="choice-screen">
    <h2>${r.elite ? '♛ Elite defeated!' : '⚔ Victory!'}</h2>
    <p class="choice-sub">You salvage <b class="gold-text">● ${r.gold} gold</b>${r.relic ? ` and claim the relic <b>${RELICS[r.relic].icon} ${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text.replace(/\.$/, ''))}` : ''}.<br>
    Choose <b>one card</b> to add to your deck (${run.deck.length} cards), or skip to keep it lean.</p>
    <div class="card-row">${cards}</div>
    <button class="big-btn" data-action="skip-reward">Skip — take no card</button>
  </main>`;
}

function restScreen(run, ui) {
  if (ui.mode === 'upgrade') {
    const cards = run.deck.map((card) => cardHtml(card, {
      action: card.up ? '' : 'upgrade-card', disabled: card.up, small: true,
    })).join('');
    return `<main class="choice-screen wide">
      <h2>☾ Upgrade a card</h2>
      <p class="choice-sub">Choose one card to improve for the rest of the run.</p>
      <div class="card-grid">${cards}</div>
      <button class="big-btn" data-action="back-to-rest">← Back</button>
    </main>`;
  }
  const heal = Math.floor(run.maxHp * 0.3);
  return `<main class="choice-screen">
    <h2>☾ A Dry Alcove</h2>
    <p class="choice-sub">For once, the page is dry and the lantern burns steady. Rest here — but only once.</p>
    <div class="choice-cards">
      <button class="choice-card" data-action="rest-heal">
        <span class="choice-icon">♥</span><b>Rest</b>
        <span>Heal ${heal} HP<br>(${run.hp} → ${Math.min(run.maxHp, run.hp + heal)} / ${run.maxHp})</span></button>
      <button class="choice-card" data-action="rest-upgrade">
        <span class="choice-icon">✎</span><b>Annotate</b>
        <span>Upgrade one card<br>in your deck, permanently</span></button>
    </div>
  </main>`;
}

function shopScreen(run, ui) {
  const shop = run.shop;
  if (ui.mode === 'remove') {
    const cards = run.deck.map((card) => cardHtml(card, { action: 'remove-card', small: true })).join('');
    return `<main class="choice-screen wide">
      <h2>⚖ Remove a card — ● ${shop.removePrice}</h2>
      <p class="choice-sub">A leaner deck draws its best cards more often. Choose one to burn.</p>
      <div class="card-grid">${cards}</div>
      <button class="big-btn" data-action="back-to-shop">← Back to shop</button>
    </main>`;
  }
  const cards = shop.cards.map((offer, i) => offer.sold
    ? '<div class="sold-slot">SOLD</div>'
    : cardHtml({ uid: `shop-${i}`, id: offer.id, up: false },
        { action: 'buy-card', price: offer.price, disabled: run.gold < offer.price })).join('');
  const relic = shop.relic && !shop.relic.sold
    ? `<button class="choice-card relic-offer" data-action="buy-relic" ${run.gold < shop.relic.price ? 'disabled' : ''}>
        <span class="choice-icon">${RELICS[shop.relic.id].icon}</span><b>${esc(RELICS[shop.relic.id].name)}</b>
        <span>${esc(RELICS[shop.relic.id].text)}</span><span class="price">● ${shop.relic.price}</span></button>`
    : '<div class="sold-slot">Relic sold</div>';
  return `<main class="choice-screen">
    <h2>⚖ The Drowned Market</h2>
    <p class="choice-sub">A stall lashed together from wrecked shelves. You have <b class="gold-text">● ${run.gold} gold</b>.</p>
    <div class="card-row">${cards}${relic}</div>
    <div class="choice-cards">
      <button class="choice-card slim" data-action="shop-remove" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}>
        <b>✕ Remove a card</b><span>${shop.removed ? 'Already used' : `Burn one card from your deck — ● ${shop.removePrice}`}</span></button>
      <button class="choice-card slim" data-action="leave-shop"><b>→ Leave</b><span>Back to the chart</span></button>
    </div>
  </main>`;
}

function eventScreen(run) {
  const ev = run.event;
  if (ev.resolved) {
    return `<main class="choice-screen">
      <h2>? ${esc(ev.def.title)}</h2>
      <p class="event-body">${esc(ev.resolved)}</p>
      <button class="big-btn primary" data-action="leave-event">Continue →</button>
    </main>`;
  }
  const choices = ev.def.choices.map((choice, i) => `
    <button class="choice-card wide-choice" data-action="event-choice" data-index="${i}">
      <b>${esc(choice.label)}</b><span>${esc(choice.detail)}</span></button>`).join('');
  return `<main class="choice-screen">
    <h2>? ${esc(ev.def.title)}</h2>
    <p class="event-body">${esc(ev.def.body)}</p>
    <div class="choice-stack">${choices}</div>
  </main>`;
}

function endScreen(run, won) {
  const s = run.stats;
  const rows = [
    ['Rooms charted', s.rooms], ['Battles won', s.battles], ['Elites defeated', s.elites],
    ['Cards played', s.cardsPlayed], ['Damage dealt', s.damageDealt],
    ['Gold earned', s.goldEarned], ['Final deck', `${run.deck.length} cards`],
    ['Relics claimed', run.relics.length], ['Seed', run.seedLabel],
  ].map(([k, v]) => `<div class="stat-row"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
  return `<main class="choice-screen end-screen">
    <div class="title-art">${won ? cartographerSvg(170) : creatureSvg('leviathan', '#d65f7a', 170)}</div>
    <h2>${won ? '✦ The Atlas Is Whole Again' : '☠ The Page Closes Over You'}</h2>
    <p class="choice-sub">${won
      ? 'The Leviathan dissolves into a thousand honest coastlines. You draw the last one yourself, in ember ink, and the water finally agrees to stay where the map says.'
      : 'Ink closes over the lantern. Somewhere above, a coastline goes quietly unmapped — but the next cartographer will find your notes in the margin.'}</p>
    <div class="stats-box">${rows}</div>
    <div class="title-actions">
      <button class="big-btn primary" data-action="restart">New descent (new seed)</button>
      <button class="big-btn" data-action="restart-same">Retry seed ${esc(run.seedLabel)}</button>
    </div>
  </main>`;
}

// ---- overlays ---------------------------------------------------------------------

function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  if (ui.overlay === 'help') {
    return `<div class="overlay" data-action="close-overlay"><div class="modal" data-stop="1">
      <h2>How to play Drowned Atlas</h2>
      <p><b>Goal:</b> cross the flooded chart (10 floors) and defeat The Unmapped Leviathan.</p>
      <p><b>Battle:</b> each turn you have <b>3 Energy</b> (gold orbs) and draw 5 cards. Play cards by
      clicking them or pressing <b>1–9</b>; single-target cards then ask you to click an enemy.
      <b>Space</b> ends your turn. Block absorbs damage and expires next turn.</p>
      <p><b>Intents:</b> the pill above each enemy is exactly what it will do after your turn —
      ⚔ attack, ⬣ block, ↑ buff, ↓ debuff, ⚠ charging something huge. Kill or block accordingly.</p>
      <p><b>✦ Mark:</b> each attack hit on a Marked enemy consumes 1 Mark for +3 damage, so multi-hit
      cards love a marked target. <b>♨ Burn</b> damages enemies at the start of their turn.
      <b>Weak</b> cuts attack damage by 25%; <b>Frail</b> cuts Block gained by 25%.</p>
      <p><b>The road:</b> after each battle pick 1 of 3 cards (or skip). Elites ♛ grant relics,
      rests ☾ heal or upgrade, shops ⚖ sell cards/relics/removal, mysteries ? are gambles.
      A lean, synergistic deck beats a fat one.</p>
      <button class="big-btn primary" data-action="close-overlay">Back to the descent</button>
    </div></div>`;
  }
  const piles = {
    deck: ['Your deck', run.deck],
    draw: ['Draw pile', run.battle ? run.battle.drawPile : []],
    discard: ['Discard pile', run.battle ? run.battle.discardPile : []],
    exhaust: ['Exhausted (gone this battle)', run.battle ? run.battle.exhaustPile : []],
  };
  const [title, cards] = piles[ui.overlay] || piles.deck;
  const sorted = [...cards].sort((a, b) =>
    CARDS[a.id].type.localeCompare(CARDS[b.id].type) || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  const grid = sorted.length
    ? sorted.map((card) => cardHtml(card, { small: true })).join('')
    : '<p class="choice-sub">Empty.</p>';
  return `<div class="overlay" data-action="close-overlay"><div class="modal wide-modal" data-stop="1">
    <h2>${title} — ${cards.length} cards</h2>
    <div class="card-grid">${grid}</div>
    <button class="big-btn primary" data-action="close-overlay">Close (Esc)</button>
  </div></div>`;
}

// ---- root ---------------------------------------------------------------------------

export function renderApp(run, ui) {
  let screen;
  switch (run.screen) {
    case 'title': screen = titleScreen(run); break;
    case 'map': screen = mapScreen(run); break;
    case 'battle': screen = battleScreen(run); break;
    case 'reward': screen = rewardScreen(run); break;
    case 'rest': screen = restScreen(run, ui); break;
    case 'shop': screen = shopScreen(run, ui); break;
    case 'event': screen = eventScreen(run); break;
    case 'victory': screen = endScreen(run, true); break;
    case 'defeat': screen = endScreen(run, false); break;
    default: screen = mapScreen(run);
  }
  const alive = run.battle ? aliveEnemies(run.battle).length : 0;
  void alive;
  return `${run.screen === 'title' ? '' : topBar(run, ui)}${screen}${overlayHtml(run, ui)}`;
}
