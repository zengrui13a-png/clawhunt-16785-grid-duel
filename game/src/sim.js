// Grid Duel v0.1 prototype sim — UMD pure logic, fixed tick, no DOM/wall-clock/Math.random.
// Spec: 9x9, 45s, same-cell freeze, 3 nodes double score. Tick rate 60/s.
// v0.1 is the real first prototype: it has NO freeze-escape (same-cell
// contests can deadlock — a real v0.1 bug, see review/bug-candidates.md)
// and NO behaviour switches of any kind. Later versions change code for
// real; bug replay runs the tagged code, never a flag.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GridDuelSim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TICK_RATE = 60, SIZE = 9, DURATION_TICKS = 45 * TICK_RATE;
  var NODES = [[4, 1], [4, 4], [4, 7]]; // symmetric column
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function createState(seed) {
    return {
      seed: seed >>> 0, tick: 0, phase: 'playing',
      players: [{ x: 0, y: 4, dir: [1, 0] }, { x: 8, y: 4, dir: [-1, 0] }],
      owner: new Array(SIZE * SIZE).fill(-1), // -1 none, 0/1 player
      frozen: 0, freezeStreak: 0, maxFreezeStreak: 0,
      freezeEpisodes: 0, events: []
    };
  }
  function idx(x, y) { return y * SIZE + x; }
  function isNode(x, y) { return NODES.some(function (n) { return n[0] === x && n[1] === y; }); }
  function score(state) {
    var s = [0, 0];
    for (var i = 0; i < state.owner.length; i++) {
      if (state.owner[i] < 0) continue;
      var x = i % SIZE, y = Math.floor(i / SIZE);
      s[state.owner[i]] += isNode(x, y) ? 2 : 1; // node double score
    }
    return s;
  }
  // inputs: [{dx,dy},{dx,dy}] discrete actions per tick (human/AI/script same interface)
  var MOVE_EVERY = 10; // ticks per cell (6 cells/sec at 60Hz)
  function step(state, inputs) {
    if (state.phase !== 'playing') return state;
    if (state.tick % MOVE_EVERY !== 0) { state.tick++;
      if (state.tick >= DURATION_TICKS) state.phase = 'settlement'; return state; }
    var next = state.players.map(function (p, i) {
      var d = inputs[i] || { dx: 0, dy: 0 };
      return {
        x: Math.max(0, Math.min(SIZE - 1, p.x + Math.sign(d.dx || 0))),
        y: Math.max(0, Math.min(SIZE - 1, p.y + Math.sign(d.dy || 0)))
      };
    });
    var sameCell = next[0].x === next[1].x && next[0].y === next[1].y;
    var swap = next[0].x === state.players[1].x && next[0].y === state.players[1].y &&
               next[1].x === state.players[0].x && next[1].y === state.players[0].y;
    if (sameCell) { // v0.1: swap pass-through is not frozen (prototype behaviour)
      if (state.freezeStreak === 0) state.freezeEpisodes++;
      state.frozen++; state.freezeStreak++;
      if (state.freezeStreak > state.maxFreezeStreak)
        state.maxFreezeStreak = state.freezeStreak;
      state.events.push({ tick: state.tick, event: 'freeze', cell: [next[0].x, next[0].y] });
    } else {
      state.freezeStreak = 0;
      state.players = next;
      next.forEach(function (p, i) {
        if (state.owner[idx(p.x, p.y)] !== i) {
          state.owner[idx(p.x, p.y)] = i;
          if (isNode(p.x, p.y)) state.events.push({ tick: state.tick, event: 'node-captured', player: i, cell: [p.x, p.y] });
        }
      });
    }
    state.tick++;
    if (state.tick >= DURATION_TICKS) state.phase = 'settlement';
    return state;
  }
  // Rule AI: utility over candidate cells, decision every 12 ticks (200ms),
  // outputs same discrete input interface. Deterministic given rng.
  function aiInput(state, me, rng) {
    var p = state.players[me], best = null, bestScore = -1e9;
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
      var dist = Math.abs(x - p.x) + Math.abs(y - p.y);
      if (dist === 0) continue;
      var gain = state.owner[idx(x, y)] === me ? 0 : (isNode(x, y) ? 6 : 2);
      var opp = state.players[1 - me];
      var oppDist = Math.abs(x - opp.x) + Math.abs(y - opp.y);
      var oppPenalty = (x === opp.x && y === opp.y) ? 100
        : (oppDist <= dist ? 3 : 0); // contested target: prefer uncontested cells
      var s = gain - dist * 0.7 - oppPenalty + rng() * 0.5;
      if (s > bestScore) { bestScore = s; best = { x: x, y: y }; }
    }
    if (!best) return { dx: 0, dy: 0 };
    var intended = best.x !== p.x
      ? { dx: Math.sign(best.x - p.x), dy: 0 }
      : { dx: 0, dy: Math.sign(best.y - p.y) };
    return intended;
  }
  function snapshot(state) {
    var s = score(state);
    return {
      tick: state.tick, tMs: Math.round(state.tick * 1000 / TICK_RATE),
      phase: state.phase, score: s,
      positions: state.players.map(function (p) { return [p.x, p.y]; }),
      frozen: state.frozen, freezeStreak: state.freezeStreak,
      maxFreezeStreak: state.maxFreezeStreak,
      freezeEpisodes: state.freezeEpisodes,
      winner: state.phase === 'settlement' ? (s[0] === s[1] ? -1 : (s[0] > s[1] ? 0 : 1)) : null
    };
  }
  return { TICK_RATE: TICK_RATE, SIZE: SIZE, DURATION_TICKS: DURATION_TICKS, NODES: NODES,
           mulberry32: mulberry32, createState: createState, step: step,
           aiInput: aiInput, score: score, snapshot: snapshot };
});
