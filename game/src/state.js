// state.js — one run of Drowned Atlas: the cartographer, their deck, the flooded
// map of rooms, and the choices waiting in each room (rewards, shops, events).
// Battle-only state lives in battle.js; this file owns everything between battles.

import { Rng } from './rng.js';
import { CARDS, RELICS, REWARD_POOL, STARTER_DECK, makeCard } from './cards.js';

export const MAP_ROWS = 9; // rows of rooms, then the boss row

export const ROOM_INFO = {
  battle: { icon: '⚔', label: 'Battle', hint: 'Fight for gold and a card' },
  elite: { icon: '♛', label: 'Elite', hint: 'A hard fight. Win a relic' },
  rest: { icon: '☾', label: 'Rest', hint: 'Heal, or upgrade a card' },
  shop: { icon: '⚖', label: 'Shop', hint: 'Spend gold on cards & relics' },
  event: { icon: '?', label: 'Mystery', hint: 'Something stirs in the margin' },
  boss: { icon: '☠', label: 'The Unmapped', hint: 'End of the atlas. End of the run' },
};

export function newRun(seedLabel) {
  const rng = new Rng(seedLabel);
  const run = {
    seedLabel: String(seedLabel),
    rng,
    hp: 85, maxHp: 85, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: generateMap(rng),
    position: null, // node id the player stands on; null = before row 0
    visited: [],
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, rooms: 0 },
    screen: 'title',
    battle: null,
    reward: null,
    shop: null,
    event: null,
    message: '',
  };
  return run;
}

// A branching chart: 9 rows of 3–4 rooms, every room wired to 1–2 rooms in the
// next row, one boss room at the end. Room kinds are placed so a run always
// offers rests before the boss and a shop somewhere in the middle.
export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const cols = r === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push({ id: `r${r}c${c}`, row: r, col: c, kind: 'battle', next: [] });
    }
    rows.push(row);
  }
  // Place special rooms by row band, then fill the rest with battles/elites.
  const place = (rowIdx, kind, count) => {
    const shuffled = rng.shuffle(rows[rowIdx]);
    let placed = 0;
    for (const node of shuffled) {
      if (placed >= count) break;
      if (node.kind === 'battle') { node.kind = kind; placed++; }
    }
  };
  place(2, 'event', 1); place(3, 'shop', 1); place(3, 'elite', 1);
  place(4, 'rest', 1); place(5, 'elite', 1); place(5, 'event', 1);
  place(6, 'shop', 1); place(7, 'rest', 2); place(6, 'elite', 1);
  place(1, 'event', 1); place(8, 'rest', 1);
  for (let r = 1; r < MAP_ROWS; r++) {
    for (const node of rows[r]) {
      if (node.kind === 'battle' && r >= 4 && rng.chance(0.14)) node.kind = 'elite';
    }
  }
  const boss = { id: 'boss', row: MAP_ROWS, col: 1.5, kind: 'boss', next: [] };
  rows.push([boss]);

  // Wire edges: each room leads to the nearest rooms below it (by column),
  // and every room below is guaranteed at least one way in.
  const colPos = (node, rowLength) => (rowLength === 1 ? 0.5 : node.col / (rowLength - 1));
  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r], below = rows[r + 1];
    for (const node of here) {
      const sorted = [...below].sort((a, b) =>
        Math.abs(colPos(a, below.length) - colPos(node, here.length)) -
        Math.abs(colPos(b, below.length) - colPos(node, here.length)));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of below) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = [...here].sort((a, b) =>
          Math.abs(colPos(a, here.length) - colPos(target, below.length)) -
          Math.abs(colPos(b, here.length) - colPos(target, below.length)))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

export function nodeById(run, id) {
  for (const row of run.map) for (const node of row) if (node.id === id) return node;
  return null;
}

// Rooms the player may enter next: row 0 at the start, else the current
// room's outgoing edges. This is what makes the map a real choice of path.
export function availableNodes(run) {
  if (!run.position) return run.map[0].map((n) => n.id);
  const current = nodeById(run, run.position);
  return current ? [...current.next] : [];
}

export function currentRow(run) {
  if (!run.position) return -1;
  const node = nodeById(run, run.position);
  return node ? node.row : -1;
}

// ---- rewards, shops, events -------------------------------------------------

export function rollCardRewards(run, count = 3, elite = false) {
  const weights = elite
    ? { common: 35, uncommon: 45, rare: 20 }
    : { common: 60, uncommon: 32, rare: 8 };
  const offers = [];
  let guard = 0;
  while (offers.length < count && guard++ < 200) {
    const rarity = run.rng.weighted(Object.entries(weights).map(([item, w]) => ({ item, w })));
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !offers.includes(id));
    if (pool.length) offers.push(run.rng.pick(pool));
  }
  return offers;
}

export function rollRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'tide_heart') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
}

export function makeShop(run) {
  const discount = run.relics.includes('gilded_key') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = rollCardRewards(run, 3).map((id) => ({
    id, sold: false,
    price: price({ common: 55, uncommon: 85, rare: 140 }[CARDS[id].rarity] + run.rng.int(-8, 12)),
  }));
  const relicId = rollRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: price(160), sold: false } : null,
    removePrice: price(75),
    removed: false,
  };
}

export const EVENTS = [
  {
    id: 'sunken_library', title: 'The Sunken Library',
    body: 'Shelves rise from black water, still dry above the tide line. One book is chained open, its margins crawling with helpful notes in your own handwriting — dated next week.',
    choices: [
      { label: 'Study the margins', detail: 'Upgrade a random card. Lose 6 HP to the cold.', apply(run) {
        const upgradable = run.deck.filter((c) => !c.up);
        if (upgradable.length) run.rng.pick(upgradable).up = true;
        run.hp = Math.max(1, run.hp - 6);
        return 'You memorise a page you have not written yet. It hurts, usefully.';
      } },
      { label: 'Take the brass fittings', detail: 'Gain 70 Gold.', apply(run) {
        run.gold += 70; run.stats.goldEarned += 70;
        return 'The chain, the clasps, the corner guards. The book sighs and sinks.';
      } },
      { label: 'Leave it chained', detail: 'Heal 8 HP in the dry quiet.', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 8);
        return 'Some pages are load-bearing. You rest instead.';
      } },
    ],
  },
  {
    id: 'moth_merchant', title: 'The Moth Merchant',
    body: 'A moth the size of a wardrobe unfolds a wing covered in pinned price tags. "MEMORIES," it whispers. "FRESH ONES. YOURS LOOK… UNUSED."',
    choices: [
      { label: 'Sell a memory', detail: 'Remove a random card from your deck. Gain 90 Gold.', apply(run) {
        if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
        run.gold += 90; run.stats.goldEarned += 90;
        return 'You cannot recall what you sold. The gold is real enough.';
      } },
      { label: 'Buy a bottled sunrise', detail: 'Pay 50 Gold. Heal 18 HP.', apply(run) {
        if (run.gold < 50) return 'The moth folds its wing. No credit, not even for cartographers.';
        run.gold -= 50; run.hp = Math.min(run.maxHp, run.hp + 18);
        return 'Warmth, bottled at dawn. You drink the whole morning.';
      } },
      { label: 'Bow and back away', detail: 'Nothing happens.', apply() {
        return 'The moth bows back, lower. Manners cost nothing down here.';
      } },
    ],
  },
  {
    id: 'drowned_shrine', title: 'Shrine of the First Coast',
    body: 'A shrine to whoever drew the first coastline. The offering bowl holds seawater that reflects a sky you do not recognise. Your lantern flame leans toward it.',
    choices: [
      { label: 'Offer your blood to the chart', detail: 'Lose 10 HP. Gain a random relic.', apply(run) {
        run.hp = Math.max(1, run.hp - 10);
        const relic = rollRelic(run);
        if (relic) { gainRelic(run, relic); return `The bowl gives back ${RELICS[relic].name}. The reflection nods.`; }
        run.gold += 60; return 'The bowl is empty of relics, but not of gold.';
      } },
      { label: 'Pray for safe passage', detail: 'Heal 12 HP.', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 12);
        return 'The water stills. For a moment, every coast is where it should be.';
      } },
      { label: 'Sketch the shrine', detail: 'Add a random uncommon card to your deck.', apply(run) {
        const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === 'uncommon');
        const id = run.rng.pick(pool);
        run.deck.push(makeCard(id));
        return `You sketch until the shrine fits on a card: ${CARDS[id].name}.`;
      } },
    ],
  },
];

export function rollEvent(run) {
  const def = run.rng.pick(EVENTS);
  return { def, resolved: null };
}
