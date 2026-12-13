// cards.js — every card and relic in Drowned Atlas, defined as data.
// A card instance in a deck is { uid, id, up } where `up` means upgraded at a rest site.
// Numbers live in `n` (base) and `u` (upgraded); `text(n)` turns them into card text,
// so the upgraded wording can never drift from the upgraded numbers.
//
// The two signature statuses:
//   Mark — each attack hit on a Marked enemy consumes 1 Mark for +3 damage.
//   Burn — at the start of the enemy's turn it takes Burn damage, then Burn drops by 1.

export const CARDS = {
  // ---- starter cards -------------------------------------------------------
  plumb_line: {
    name: 'Plumb Line', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: '↓',
    n: [7], u: [10], text: (n) => `Deal ${n[0]} damage.`,
    flavour: 'Straight down, through black water.',
  },
  folded_chart: {
    name: 'Folded Chart', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: '▦',
    n: [6], u: [9], text: (n) => `Gain ${n[0]} Block.`,
    flavour: 'Eight folds. One of them is a wall.',
  },
  flare_mark: {
    name: 'Flare Mark', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', icon: '✦',
    n: [2], u: [3], text: (n) => `Apply ${n[0]} Mark.`,
    flavour: 'Now the whole page knows where you are.',
  },
  tide_step: {
    name: 'Tide Step', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: '≋',
    n: [4, 1], u: [7, 1], text: (n) => `Gain ${n[0]} Block. Draw ${n[1]} card.`,
    flavour: 'Step where the water was, not where it is.',
  },

  // ---- attacks -------------------------------------------------------------
  ink_lance: {
    name: 'Ink Lance', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '✒',
    n: [8, 4], u: [11, 6], text: (n) => `Deal ${n[0]} damage. If the enemy is Marked, deal ${n[1]} more.`,
    flavour: 'Written in a hand that does not shake.',
  },
  compass_cut: {
    name: 'Compass Cut', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: '✂',
    n: [3, 1], u: [5, 1], text: (n) => `Deal ${n[0]} damage. Draw ${n[1]} card.`,
    flavour: 'A circle, opened at one point.',
  },
  twin_needles: {
    name: 'Twin Needles', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '⋈',
    n: [4, 2], u: [6, 2], text: (n) => `Deal ${n[0]} damage ${n[1]} times.`,
    flavour: 'North and south, both sharp.',
  },
  ember_ink: {
    name: 'Ember Ink', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '♨',
    n: [5, 3], u: [7, 5], text: (n) => `Deal ${n[0]} damage. Apply ${n[1]} Burn.`,
    flavour: 'It keeps writing after you stop.',
  },
  brass_harpoon: {
    name: 'Brass Harpoon', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '⚓',
    n: [14], u: [19], text: (n) => `Deal ${n[0]} damage.`,
    flavour: 'For things that surface only once.',
  },
  floodgate: {
    name: 'Floodgate', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: '≣',
    n: [9, 1], u: [12, 2], text: (n) => `Deal ${n[0]} damage to ALL enemies. Apply ${n[1]} Weak to all.`,
    flavour: 'The atlas holds back an ocean. Briefly.',
  },
  anchor_drop: {
    name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '⌖',
    n: [12, 2], u: [16, 3], text: (n) => `Deal ${n[0]} damage. Apply ${n[1]} Mark.`,
    flavour: 'You stay here now.',
  },
  needle_rain: {
    name: 'Needle Rain', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: '☂',
    n: [4, 2], u: [6, 2], text: (n) => `Deal ${n[0]} damage to ALL enemies ${n[1]} times.`,
    flavour: 'Every pin on the map, falling at once.',
  },
  meridian_slash: {
    name: 'Meridian Slash', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', icon: '◐',
    n: [7, 3], u: [10, 4], text: (n) => `Deal ${n[0]} damage, plus ${n[1]} for each Mark on the enemy (Marks are kept).`,
    flavour: 'Cut along the line the world already drew.',
  },
  sunken_bell: {
    name: 'Sunken Bell', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: '◉',
    n: [24, 2], u: [32, 3], text: (n) => `Deal ${n[0]} damage. Apply ${n[1]} Burn.`,
    flavour: 'It tolls once. The water remembers.',
  },
  storm_quill: {
    name: 'Storm Quill', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '≏',
    n: [3], u: [5], text: (n) => `Deal ${n[0]} damage for each card you have played this turn (including this).`,
    flavour: 'The faster you write, the harder it rains.',
  },

  // ---- skills --------------------------------------------------------------
  lantern_oil: {
    name: 'Lantern Oil', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: '☀', exhaust: true,
    n: [1], u: [2], text: (n) => `Gain ${n[0]} Energy. Exhaust.`,
    flavour: 'A brighter page, a shorter night.',
  },
  survey: {
    name: 'Survey', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '◎',
    n: [2], u: [3], text: (n) => `Draw ${n[0]} cards.`,
    flavour: 'Measure twice. Descend once.',
  },
  second_draft: {
    name: 'Second Draft', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '✎',
    n: [2, 1], u: [3, 1], text: (n) => `Draw ${n[0]} cards, then discard ${n[1]} at random.`,
    flavour: 'The first version drowned. This one swims.',
  },
  wax_seal: {
    name: 'Wax Seal', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '⬢',
    n: [8], u: [12], text: (n) => `Gain ${n[0]} Block. Your Block does not expire next turn.`,
    flavour: 'Sealed against tide and tooth alike.',
  },
  sounding_line: {
    name: 'Sounding Line', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: '⌇',
    n: [3, 1], u: [4, 2], text: (n) => `Apply ${n[0]} Mark. Draw ${n[1]} card${n[1] > 1 ? 's' : ''}.`,
    flavour: 'Depth: considerable. Weakness: marked.',
  },
  fair_wind: {
    name: 'Fair Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '➤', exhaust: true,
    n: [1, 1], u: [1, 2], text: (n) => `Gain ${n[0]} Energy. Draw ${n[1]} card${n[1] > 1 ? 's' : ''}. Exhaust.`,
    flavour: 'The atlas exhales, and you move.',
  },
  brine_ward: {
    name: 'Brine Ward', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: '⬣',
    n: [12], u: [17], text: (n) => `Gain ${n[0]} Block. Remove Weak and Frail from yourself.`,
    flavour: 'Salt keeps. So will you.',
  },
  still_water: {
    name: 'Still Water', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '○', exhaust: true,
    n: [4, 4], u: [7, 7], text: (n) => `Heal ${n[0]} HP. Gain ${n[1]} Block. Exhaust.`,
    flavour: 'One calm pool in a drowning book.',
  },
  crosswind: {
    name: 'Crosswind', cost: 1, type: 'skill', rarity: 'common', target: 'all', icon: '≀',
    n: [2, 4], u: [3, 7], text: (n) => `Apply ${n[0]} Weak to ALL enemies. Gain ${n[1]} Block.`,
    flavour: 'Nobody aims well in this weather.',
  },
  gilded_margin: {
    name: 'Gilded Margin', cost: 1, type: 'skill', rarity: 'rare', target: 'self', icon: '▤', exhaust: true,
    n: [2, 25], u: [3, 40], text: (n) => `Draw ${n[0]} cards. Gain ${n[1]} Gold. Exhaust.`,
    flavour: 'Someone annotated this page in gold leaf.',
  },

  // ---- powers --------------------------------------------------------------
  keen_edge: {
    name: 'Keen Edge', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '▲',
    n: [2], u: [3], text: (n) => `Gain ${n[0]} Strength. Attacks deal that much more damage.`,
    flavour: 'Every edge on the page, honed.',
  },
  cartographers_eye: {
    name: "Cartographer's Eye", cost: 1, type: 'power', rarity: 'rare', target: 'self', icon: '◉',
    n: [1], u: [1], text: () => 'The first Attack you play each turn draws 1 card.',
    flavour: 'You see the route inside the fight.',
  },
  ember_lantern: {
    name: 'Ember Lantern', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '✺',
    n: [2], u: [3], text: (n) => `At the start of your turn, apply ${n[0]} Burn to ALL enemies.`,
    flavour: 'It does not light the way. It lights them.',
  },
  tidal_memory: {
    name: 'Tidal Memory', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '◍',
    n: [5], u: [8], text: (n) => `At the end of your turn, keep up to ${n[0]} Block.`,
    flavour: 'The tide goes out. Some of it stays.',
  },
  storm_atlas: {
    name: 'Storm Atlas', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '☈',
    n: [1], u: [2], text: (n) => `Your Attacks apply ${n[0]} Burn.`,
    flavour: 'Every coastline, redrawn in lightning.',
  },
  second_lantern: {
    name: 'Second Lantern', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '☼',
    n: [1], u: [1], text: () => 'Gain 1 max Energy each turn. Gain 1 Energy now.',
    flavour: 'Two lights. Half the shadows.',
  },
};

export const STARTER_DECK = [
  'plumb_line', 'plumb_line', 'plumb_line', 'plumb_line',
  'folded_chart', 'folded_chart', 'folded_chart', 'folded_chart',
  'flare_mark', 'tide_step',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

let uidCounter = 1;
export function makeCard(id, up = false) {
  return { uid: uidCounter++, id, up };
}
export function cardDef(card) { return CARDS[card.id]; }
export function cardNums(card) { const d = CARDS[card.id]; return card.up ? d.u : d.n; }
export function cardText(card) { const d = CARDS[card.id]; return d.text(cardNums(card)); }
export function cardName(card) { return CARDS[card.id].name + (card.up ? '+' : ''); }

// Relics: passive treasures from elites, shops and events. `hook` names are
// checked in battle.js / run.js; keep the text honest about what the code does.
export const RELICS = {
  brass_sextant: { name: 'Brass Sextant', icon: '⌖', text: 'Draw 1 extra card on the first turn of each battle.' },
  storm_glass: { name: 'Storm Glass', icon: '◍', text: 'Gain 1 extra Energy on the first turn of each battle.' },
  mothwing_cloak: { name: 'Mothwing Cloak', icon: '≋', text: 'Start each battle with 6 Block.' },
  salt_pearl: { name: 'Salt Pearl', icon: '○', text: 'Heal 3 HP after each battle.' },
  ember_wick: { name: 'Ember Wick', icon: '♨', text: 'Your Burn effects apply 1 extra Burn.' },
  iron_bookmark: { name: 'Iron Bookmark', icon: '▤', text: 'Start each battle with 1 Mark on every enemy.' },
  gilded_key: { name: 'Gilded Key', icon: '⚿', text: 'Shop prices are 25% lower.' },
  tide_heart: { name: 'Tide Heart', icon: '♥', text: '+10 Max HP. Heal 10 HP now.' },
};
