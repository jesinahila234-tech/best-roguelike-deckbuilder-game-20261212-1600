// battle.js — turn-based combat rules for Drowned Atlas.
// Pure logic: functions mutate run.battle and return a list of "fx" events
// ({kind, target, text}) that render.js turns into floating numbers and flashes.
// Intents are honest: the move shown above an enemy is the move executed here.

import { CARDS, cardDef, cardNums } from './cards.js';
import { ENCOUNTERS_EARLY, ENCOUNTERS_LATE, ELITES, BOSS, spawnEnemy, currentMove, intentDamage } from './enemies.js';

export function createBattle(run, kind, row) {
  const rng = run.rng;
  let ids;
  if (kind === 'boss') ids = BOSS;
  else if (kind === 'elite') ids = rng.pick(ELITES);
  else ids = rng.pick(row <= 2 ? ENCOUNTERS_EARLY : ENCOUNTERS_LATE);

  const battle = {
    kind, row, turn: 1, over: false, won: false,
    enemies: ids.map((id) => spawnEnemy(id, rng, row)),
    drawPile: rng.shuffle(run.deck),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3,
    playerBlock: 0, retainBlock: false,
    strength: 0, weak: 0, frail: 0,
    powers: [], // {id, n} — n is the number from the card that granted it
    cardsPlayedThisTurn: 0, firstAttackUsed: false,
    selectedUid: null, busy: false,
    log: [],
  };
  run.battle = battle;

  // Relic openers.
  if (run.relics.includes('mothwing_cloak')) battle.playerBlock += 6;
  if (run.relics.includes('iron_bookmark')) battle.enemies.forEach((e) => { e.mark += 1; });
  if (run.relics.includes('storm_glass')) battle.energy += 1;
  const openingDraw = 5 + (run.relics.includes('brass_sextant') ? 1 : 0);
  drawCards(run, openingDraw);
  log(battle, kind === 'boss' ? 'The page ends. Something vast turns it over.'
    : kind === 'elite' ? 'An elite guardian bars the flooded road.'
    : 'Ink-dark water. Something moves in it.');
  return battle;
}

export function log(battle, line) {
  battle.log.push(line);
  if (battle.log.length > 30) battle.log.shift();
}

export function aliveEnemies(battle) { return battle.enemies.filter((e) => e.hp > 0); }

export function drawCards(run, count) {
  const b = run.battle;
  const fx = [];
  for (let i = 0; i < count; i++) {
    if (b.hand.length >= 10) break;
    if (b.drawPile.length === 0) {
      if (b.discardPile.length === 0) break;
      b.drawPile = run.rng.shuffle(b.discardPile);
      b.discardPile = [];
      log(b, 'Discard pile shuffled back into the deck.');
    }
    b.hand.push(b.drawPile.pop());
  }
  return fx;
}

function applyBurn(run, enemy, amount, fx) {
  const total = amount + (run.relics.includes('ember_wick') ? 1 : 0);
  enemy.burn += total;
  fx.push({ kind: 'status', target: enemy.uid, text: `Burn +${total}`, cls: 'burn' });
}

// One hit on an enemy. Attack hits consume Mark (+3 each) and, with the
// Storm Atlas power, kindle Burn. Returns damage actually dealt to HP.
export function hitEnemy(run, enemy, base, fx, { isAttack = true } = {}) {
  const b = run.battle;
  if (enemy.hp <= 0) return 0;
  let dmg = base;
  if (isAttack) {
    dmg += b.strength;
    if (b.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (enemy.mark > 0) { enemy.mark -= 1; dmg += 3; fx.push({ kind: 'status', target: enemy.uid, text: 'Mark +3', cls: 'mark' }); }
  }
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const hpDamage = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - hpDamage);
  run.stats.damageDealt += hpDamage;
  fx.push({ kind: 'dmg', target: enemy.uid, text: blocked && !hpDamage ? 'Blocked' : `-${hpDamage}`, cls: hpDamage ? 'dmg' : 'blocked' });
  if (isAttack) {
    const storm = b.powers.find((p) => p.id === 'storm_atlas');
    if (storm && enemy.hp > 0) applyBurn(run, enemy, storm.n, fx);
  }
  if (enemy.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.strength += 3;
    log(b, 'The Leviathan is wounded — and furious. +3 Strength!');
    fx.push({ kind: 'status', target: enemy.uid, text: 'ENRAGED +3', cls: 'burn' });
  }
  if (enemy.hp <= 0) {
    log(b, `${enemy.name} dissolves into loose ink.`);
    fx.push({ kind: 'die', target: enemy.uid, text: '✦', cls: 'die' });
  }
  return hpDamage;
}

export function gainBlock(run, amount, fx) {
  const b = run.battle;
  const gained = b.frail > 0 ? Math.floor(amount * 0.75) : amount;
  b.playerBlock += gained;
  fx.push({ kind: 'block', target: 'player', text: `Block +${gained}`, cls: 'block' });
  return gained;
}

function hurtPlayer(run, amount, fx, sourceName) {
  const b = run.battle;
  const blocked = Math.min(b.playerBlock, amount);
  b.playerBlock -= blocked;
  const hpDamage = amount - blocked;
  run.hp = Math.max(0, run.hp - hpDamage);
  fx.push({ kind: 'dmg', target: 'player', text: hpDamage ? `-${hpDamage}` : 'Blocked', cls: hpDamage ? 'hurt' : 'blocked' });
  if (hpDamage) log(b, `${sourceName} hits you for ${hpDamage}${blocked ? ` (${blocked} blocked)` : ''}.`);
  else log(b, `${sourceName}'s attack is fully blocked.`);
  return hpDamage;
}

// Can this card be played right now, and does it need a chosen enemy?
export function playable(run, card) {
  const b = run.battle;
  if (!b || b.over || b.busy) return false;
  return CARDS[card.id].cost <= b.energy;
}
export function needsTarget(card) { return CARDS[card.id].target === 'enemy'; }

// Play a card from hand. `targetUid` is required for single-enemy cards when
// more than one enemy lives; with one enemy it is chosen automatically.
export function playCard(run, uid, targetUid = null) {
  const b = run.battle;
  const fx = [];
  const index = b.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return { ok: false, fx };
  const card = b.hand[index];
  const def = cardDef(card);
  if (!playable(run, card)) return { ok: false, fx, reason: 'energy' };

  const alive = aliveEnemies(b);
  let target = null;
  if (def.target === 'enemy') {
    target = alive.find((e) => e.uid === targetUid) || (alive.length === 1 ? alive[0] : null);
    if (!target) return { ok: false, fx, reason: 'target' };
  }

  b.hand.splice(index, 1);
  b.energy -= def.cost;
  b.cardsPlayedThisTurn += 1;
  run.stats.cardsPlayed += 1;
  const n = cardNums(card);
  const hit = (enemy, base) => hitEnemy(run, enemy, base, fx);
  const hitAll = (base, times = 1) => {
    for (let t = 0; t < times; t++) for (const e of aliveEnemies(b)) hit(e, base);
  };

  switch (card.id) {
    case 'plumb_line': case 'brass_harpoon': hit(target, n[0]); break;
    case 'ink_lance': hit(target, n[0] + (target.mark > 0 ? n[1] : 0)); break;
    case 'compass_cut': hit(target, n[0]); drawCards(run, n[1]); break;
    case 'twin_needles': hit(target, n[0]); hit(target, n[0]); break;
    case 'ember_ink': hit(target, n[0]); if (target.hp > 0) applyBurn(run, target, n[1], fx); break;
    case 'floodgate': hitAll(n[0]); aliveEnemies(b).forEach((e) => { e.weak += n[1]; }); break;
    case 'anchor_drop': hit(target, n[0]); if (target.hp > 0) { target.mark += n[1]; fx.push({ kind: 'status', target: target.uid, text: `Mark +${n[1]}`, cls: 'mark' }); } break;
    case 'needle_rain': hitAll(n[0], n[1]); break;
    case 'meridian_slash': {
      // Keeps Marks: add the bonus, then refund the Mark the hit consumed.
      const marksBefore = target.mark;
      hit(target, n[0] + n[1] * marksBefore);
      if (target.hp > 0 && marksBefore > 0) target.mark += 1;
      break;
    }
    case 'sunken_bell': hit(target, n[0]); if (target.hp > 0) applyBurn(run, target, n[1], fx); break;
    case 'storm_quill': hit(target, n[0] * b.cardsPlayedThisTurn); break;

    case 'folded_chart': gainBlock(run, n[0], fx); break;
    case 'tide_step': gainBlock(run, n[0], fx); drawCards(run, n[1]); break;
    case 'flare_mark': target.mark += n[0]; fx.push({ kind: 'status', target: target.uid, text: `Mark +${n[0]}`, cls: 'mark' }); break;
    case 'sounding_line': target.mark += n[0]; fx.push({ kind: 'status', target: target.uid, text: `Mark +${n[0]}`, cls: 'mark' }); drawCards(run, n[1]); break;
    case 'lantern_oil': b.energy += n[0]; fx.push({ kind: 'energy', target: 'player', text: `Energy +${n[0]}`, cls: 'energy' }); break;
    case 'survey': drawCards(run, n[0]); break;
    case 'second_draft': {
      drawCards(run, n[0]);
      if (b.hand.length) {
        const [discarded] = b.hand.splice(run.rng.int(0, b.hand.length - 1), 1);
        b.discardPile.push(discarded);
        log(b, `Second Draft discards ${CARDS[discarded.id].name}.`);
      }
      break;
    }
    case 'wax_seal': gainBlock(run, n[0], fx); b.retainBlock = true; break;
    case 'fair_wind': b.energy += n[0]; drawCards(run, n[1]); break;
    case 'brine_ward': gainBlock(run, n[0], fx); b.weak = 0; b.frail = 0; break;
    case 'still_water': {
      const healed = Math.min(run.maxHp - run.hp, n[0]);
      run.hp += healed;
      fx.push({ kind: 'heal', target: 'player', text: `Heal +${healed}`, cls: 'heal' });
      gainBlock(run, n[1], fx);
      break;
    }
    case 'crosswind':
      aliveEnemies(b).forEach((e) => { e.weak += n[0]; fx.push({ kind: 'status', target: e.uid, text: `Weak +${n[0]}`, cls: 'weak' }); });
      gainBlock(run, n[1], fx);
      break;
    case 'gilded_margin':
      drawCards(run, n[0]); run.gold += n[1]; run.stats.goldEarned += n[1];
      fx.push({ kind: 'gold', target: 'player', text: `+${n[1]} Gold`, cls: 'gold' });
      break;

    case 'keen_edge': b.strength += n[0]; fx.push({ kind: 'status', target: 'player', text: `Strength +${n[0]}`, cls: 'power' }); break;
    case 'second_lantern': b.maxEnergy += 1; b.energy += 1; b.powers.push({ id: card.id, n: n[0] }); break;
    default:
      if (def.type === 'power') {
        b.powers.push({ id: card.id, n: n[0] });
        fx.push({ kind: 'status', target: 'player', text: def.name, cls: 'power' });
      }
      break;
  }

  // Cartographer's Eye: first Attack each turn draws.
  if (def.type === 'attack' && !b.firstAttackUsed) {
    b.firstAttackUsed = true;
    if (b.powers.some((p) => p.id === 'cartographers_eye')) {
      drawCards(run, 1);
      log(b, "Cartographer's Eye draws a card.");
    }
  }

  if (def.type === 'power' || def.exhaust) b.exhaustPile.push(card);
  else b.discardPile.push(card);
  b.selectedUid = null;
  checkBattleEnd(run);
  return { ok: true, fx, card };
}

export function checkBattleEnd(run) {
  const b = run.battle;
  if (!b || b.over) return b?.over;
  if (run.hp <= 0) { b.over = true; b.won = false; }
  else if (aliveEnemies(b).length === 0) { b.over = true; b.won = true; }
  return b.over;
}

// End the player's turn: hand is discarded, lingering statuses tick down.
// Enemy actions are stepped one at a time by the caller (for animation),
// then startPlayerTurn() begins the next round.
export function endPlayerTurn(run) {
  const b = run.battle;
  b.discardPile.push(...b.hand);
  b.hand = [];
  b.selectedUid = null;
  if (b.weak > 0) b.weak -= 1;
  if (b.frail > 0) b.frail -= 1;
  log(b, '— Enemy turn —');
}

// One enemy takes its turn: Burn ticks first (it can kill), its old Block
// falls away, then it performs exactly the intent that was displayed.
export function enemyAct(run, enemy) {
  const b = run.battle;
  const fx = [];
  if (enemy.hp <= 0 || b.over) return fx;

  if (enemy.burn > 0) {
    const burnDamage = enemy.burn;
    enemy.burn -= 1;
    enemy.hp = Math.max(0, enemy.hp - burnDamage);
    run.stats.damageDealt += burnDamage;
    fx.push({ kind: 'dmg', target: enemy.uid, text: `Burn -${burnDamage}`, cls: 'burn' });
    log(b, `${enemy.name} burns for ${burnDamage}.`);
    if (enemy.hp <= 0) {
      log(b, `${enemy.name} burns away to a smudge.`);
      fx.push({ kind: 'die', target: enemy.uid, text: '✦', cls: 'die' });
      checkBattleEnd(run);
      return fx;
    }
  }
  enemy.block = 0;
  const move = currentMove(enemy);
  enemy.moveIndex += 1;

  switch (move.kind) {
    case 'attack': {
      const perHit = intentDamage({ ...enemy, moveIndex: enemy.moveIndex - 1 });
      const hits = move.hits || 1;
      for (let i = 0; i < hits && run.hp > 0; i++) hurtPlayer(run, perHit, fx, enemy.name);
      break;
    }
    case 'defend':
      enemy.block += move.val;
      fx.push({ kind: 'block', target: enemy.uid, text: `Block +${move.val}`, cls: 'block' });
      log(b, `${enemy.name} braces behind ${move.val} Block.`);
      break;
    case 'buff':
      enemy.strength += move.val;
      fx.push({ kind: 'status', target: enemy.uid, text: `Strength +${move.val}`, cls: 'power' });
      log(b, `${enemy.name} grows stronger (+${move.val} Strength).`);
      break;
    case 'debuff':
      b[move.status] += move.val;
      fx.push({ kind: 'status', target: 'player', text: `${move.status === 'weak' ? 'Weak' : 'Frail'} +${move.val}`, cls: 'weak' });
      log(b, `${enemy.name} afflicts you with ${move.status === 'weak' ? 'Weak' : 'Frail'} (${move.val}).`);
      break;
    case 'heal': {
      const healed = Math.min(enemy.maxHp - enemy.hp, move.val);
      enemy.hp += healed;
      fx.push({ kind: 'heal', target: enemy.uid, text: `Heal +${healed}`, cls: 'heal' });
      break;
    }
    case 'charge':
      log(b, `${enemy.name} is charging something terrible…`);
      fx.push({ kind: 'status', target: enemy.uid, text: 'CHARGING!', cls: 'burn' });
      break;
    case 'summon': {
      if (aliveEnemies(b).length < 3) {
        const ally = spawnEnemy(move.summon, run.rng, Math.min(b.row, 4));
        b.enemies.push(ally);
        log(b, `${enemy.name} sheds a page — ${ally.name} joins the fight!`);
        fx.push({ kind: 'status', target: ally.uid, text: 'Summoned!', cls: 'power' });
      } else {
        enemy.block += 12;
        log(b, `${enemy.name} hardens its hide instead.`);
      }
      break;
    }
    default: break;
  }
  if (enemy.weak > 0) enemy.weak -= 1;
  checkBattleEnd(run);
  return fx;
}

export function startPlayerTurn(run) {
  const b = run.battle;
  const fx = [];
  b.turn += 1;
  // Block expires, unless sealed (Wax Seal) or partly kept (Tidal Memory).
  const tidal = b.powers.find((p) => p.id === 'tidal_memory');
  if (b.retainBlock) { b.retainBlock = false; log(b, 'Wax Seal holds your Block.'); }
  else b.playerBlock = tidal ? Math.min(b.playerBlock, tidal.n) : 0;
  b.energy = b.maxEnergy;
  b.cardsPlayedThisTurn = 0;
  b.firstAttackUsed = false;
  const lantern = b.powers.find((p) => p.id === 'ember_lantern');
  if (lantern) {
    for (const e of aliveEnemies(b)) applyBurn(run, e, lantern.n, fx);
    log(b, 'Ember Lantern kindles every enemy.');
  }
  drawCards(run, 5);
  log(b, `— Your turn ${b.turn} —`);
  checkBattleEnd(run);
  return fx;
}
