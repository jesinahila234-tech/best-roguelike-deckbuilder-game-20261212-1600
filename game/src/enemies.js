// enemies.js — the drowned things that guard the atlas, as data.
// Each enemy cycles through `moves`; the move it will use next is shown to the
// player as its intent, and battle.js executes exactly that move. Move kinds:
//   attack (val damage, hits times) · defend (val Block) · buff (+val Strength)
//   debuff (applies `status` to the player) · charge (a warning: next move is huge)
//   summon (calls `summon` ally) · heal (val HP)

export const ENEMIES = {
  ink_moth: {
    name: 'Ink Moth', hp: [20, 26], shape: 'moth', hue: '#8a6fd6',
    moves: [
      { kind: 'attack', val: 6, label: 'Wing Buffet' },
      { kind: 'debuff', status: 'weak', val: 1, label: 'Ink Dust' },
      { kind: 'attack', val: 4, hits: 2, label: 'Flutter Cut' },
    ],
  },
  reed_eel: {
    name: 'Reed Eel', hp: [24, 31], shape: 'eel', hue: '#3fae8a',
    moves: [
      { kind: 'attack', val: 7, label: 'Snap' },
      { kind: 'attack', val: 5, hits: 2, label: 'Coil Lash' },
      { kind: 'defend', val: 8, label: 'Reed Screen' },
    ],
  },
  drowned_bell: {
    name: 'Drowned Bell', hp: [32, 40], shape: 'bell', hue: '#c9a24b',
    moves: [
      { kind: 'defend', val: 10, label: 'Bronze Shell' },
      { kind: 'attack', val: 10, label: 'Deep Toll' },
      { kind: 'debuff', status: 'frail', val: 1, label: 'Muffled Peal' },
    ],
  },
  brass_crab: {
    name: 'Brass Crab', hp: [29, 36], shape: 'crab', hue: '#d97b4f',
    moves: [
      { kind: 'attack', val: 6, hits: 2, label: 'Twin Pincers' },
      { kind: 'defend', val: 12, label: 'Riveted Carapace' },
      { kind: 'attack', val: 11, label: 'Crush' },
    ],
  },
  pale_scribe: {
    name: 'Pale Scribe', hp: [26, 33], shape: 'scribe', hue: '#b8c4d4',
    moves: [
      { kind: 'buff', val: 2, label: 'Revise Itself' },
      { kind: 'attack', val: 8, label: 'Redaction' },
      { kind: 'debuff', status: 'weak', val: 2, label: 'Footnote of Doubt' },
    ],
  },
  lantern_leech: {
    name: 'Lantern Leech', hp: [19, 24], shape: 'leech', hue: '#e0c341',
    moves: [
      { kind: 'attack', val: 6, label: 'Drink Light' },
      { kind: 'heal', val: 6, label: 'Glow Digest' },
      { kind: 'attack', val: 9, label: 'Bright Bite' },
    ],
  },
  chart_wraith: {
    name: 'Chart Wraith', hp: [31, 38], shape: 'wraith', hue: '#6fb7d6',
    moves: [
      { kind: 'attack', val: 9, label: 'Cold Meridian' },
      { kind: 'debuff', status: 'frail', val: 2, label: 'Smudged Coast' },
      { kind: 'attack', val: 5, hits: 3, label: 'Triangulate' },
    ],
  },
  tide_hound: {
    name: 'Tide Hound', hp: [22, 28], shape: 'hound', hue: '#4f7fd9',
    moves: [
      { kind: 'attack', val: 6, label: 'Foam Fang' },
      { kind: 'buff', val: 1, label: 'Bay at the Moon' },
      { kind: 'attack', val: 5, hits: 2, label: 'Double Surge' },
    ],
  },
  // ---- elites --------------------------------------------------------------
  archive_golem: {
    name: 'Archive Golem', hp: [76, 86], shape: 'golem', hue: '#a08b6d', elite: true,
    moves: [
      { kind: 'defend', val: 16, label: 'Stack the Shelves' },
      { kind: 'attack', val: 13, label: 'Falling Index' },
      { kind: 'attack', val: 7, hits: 2, label: 'Card Catalogue' },
      { kind: 'buff', val: 2, label: 'Rebind' },
    ],
  },
  storm_heron: {
    name: 'Storm Heron', hp: [64, 74], shape: 'heron', hue: '#7fd0c9', elite: true,
    moves: [
      { kind: 'attack', val: 5, hits: 3, label: 'Rain of Beaks' },
      { kind: 'debuff', status: 'weak', val: 2, label: 'Squall' },
      { kind: 'charge', label: 'Gather the Storm' },
      { kind: 'attack', val: 22, label: 'Lightning Strike' },
    ],
  },
  // ---- boss ------------------------------------------------------------------
  unmapped_leviathan: {
    name: 'The Unmapped Leviathan', hp: [150, 150], shape: 'leviathan', hue: '#d65f7a', boss: true,
    moves: [
      { kind: 'attack', val: 12, label: 'Continental Jaw' },
      { kind: 'summon', summon: 'ink_moth', label: 'Shed a Page' },
      { kind: 'defend', val: 18, label: 'Uncharted Hide' },
      { kind: 'charge', label: 'The Deep Inhales' },
      { kind: 'attack', val: 26, label: 'Tsunami of Ink' },
      { kind: 'debuff', status: 'frail', val: 2, label: 'Erode the Shore' },
    ],
  },
};

// Encounter tables by depth. Each entry is a list of enemy ids for one battle.
export const ENCOUNTERS_EARLY = [
  ['ink_moth'], ['reed_eel'], ['ink_moth', 'ink_moth'], ['lantern_leech', 'ink_moth'],
  ['tide_hound'], ['drowned_bell'],
];
export const ENCOUNTERS_LATE = [
  ['brass_crab', 'ink_moth'], ['pale_scribe', 'tide_hound'], ['chart_wraith'],
  ['reed_eel', 'reed_eel'], ['drowned_bell', 'lantern_leech'], ['brass_crab', 'pale_scribe'],
  ['chart_wraith', 'ink_moth'], ['tide_hound', 'ink_moth'],
];
export const ELITES = [['archive_golem'], ['storm_heron']];
export const BOSS = ['unmapped_leviathan'];

let enemyUid = 1;
// Build a live enemy for a battle, scaled by map row so later rooms bite harder.
export function spawnEnemy(id, rng, row = 0) {
  const def = ENEMIES[id];
  // The boss is tuned as written; elites scale gently, regulars a little more.
  const hpScale = def.boss ? 1 : 1 + row * (def.elite ? 0.02 : 0.035);
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    uid: enemyUid++, id, name: def.name, shape: def.shape, hue: def.hue,
    elite: !!def.elite, boss: !!def.boss,
    hp: maxHp, maxHp, block: 0,
    mark: 0, burn: 0, weak: 0, strength: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    enraged: false,
  };
}

export function currentMove(enemy) {
  return ENEMIES[enemy.id].moves[enemy.moveIndex % ENEMIES[enemy.id].moves.length];
}

// Damage one intent hit will actually deal right now (Strength and Weak included),
// so the number above the enemy is the number the player must plan around.
export function intentDamage(enemy) {
  const move = currentMove(enemy);
  if (move.kind !== 'attack') return 0;
  let dmg = move.val + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}
