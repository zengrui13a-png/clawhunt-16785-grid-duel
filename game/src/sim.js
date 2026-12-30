// Grid Duel v0.3 sim — UMD pure logic, fixed tick, no DOM/wall-clock/Math.random.
// Spec: 9x9, 45s, same-cell freeze, 3 nodes triple score (raised from
// double in v0.2: v0.1 review found nodes too small a share of the board
// to drive the designed snowball). Tick rate 60/s.
// v0.2: freeze-escape+cooldown (bug-001), swap freeze (bug-002),
// greedy scripted baseline (bug-003), node triple score.
// v0.3: territory decay — a claimed cell reverts to neutral after
// 25 s unless its owner revisits it (v0.2 review: early territory
// locked games wire-to-wire, session-06; late churn evaporated
// 18-point leads, session-09). No switches; replay runs tagged code.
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
      ownerAge: new Array(SIZE * SIZE).fill(-1), // tick last claimed/refreshed
      frozen: 0, freezeStreak: 0, maxFreezeStreak: 0, escapes: 0,
      freezeEpisodes: 0, events: [],
      cooldown: [{ until: -1, cell: null }, { until: -1, cell: null }]
    };
  }
  function idx(x, y) { return y * SIZE + x; }
  function isNode(x, y) { return NODES.some(function (n) { return n[0] === x && n[1] === y; }); }
  function score(state) {
    var s = [0, 0];
    for (var i = 0; i < state.owner.length; i++) {
      if (state.owner[i] < 0) continue;
      var x = i % SIZE, y = Math.floor(i / SIZE);
      s[state.owner[i]] += isNode(x, y) ? 3 : 1; // node triple score (v0.2)
    }
    return s;
  }
  // inputs: [{dx,dy},{dx,dy}] discrete actions per tick (human/AI/script same interface)
  var MOVE_EVERY = 10; // ticks per cell (6 cells/sec at 60Hz)
  var ESCAPE_AFTER = 3; // frozen move-steps before yielder sidesteps
  var DECAY_TICKS = 1500; // territory expires after 25 s unvisited (v0.3)
  function step(state, inputs) {
    if (state.phase !== 'playing') return state;
    if (state.tick % MOVE_EVERY !== 0) { state.tick++;
      if (state.tick >= DURATION_TICKS) state.phase = 'settlement'; return state; }
    for (var di = 0; di < state.owner.length; di++) {
      if (state.owner[di] >= 0 && state.tick - state.ownerAge[di] > DECAY_TICKS) {
        state.owner[di] = -1; state.ownerAge[di] = -1;
      }
    }
    var next = state.players.map(function (p, i) {
      var d = inputs[i] || { dx: 0, dy: 0 };
      return {
        x: Math.max(0, Math.min(SIZE - 1, p.x + Math.sign(d.dx || 0))),
        y: Math.max(0, Math.min(SIZE - 1, p.y + Math.sign(d.dy || 0)))
      };
    });
    // Post-escape contest cooldown: yielder may not re-enter the
    // contested cell for 3 s (sim rule, applies to every input source);
    // its move is converted to a vertical sidestep instead. Without
    // this both AIs re-rush the node and re-freeze in a 4-step loop.
    for (var ci = 0; ci < 2; ci++) {
      var cd = state.cooldown[ci];
      if (cd.cell && state.tick < cd.until &&
          next[ci].x === cd.cell[0] && next[ci].y === cd.cell[1]) {
        var cp = state.players[ci];
        next[ci] = { x: cp.x, y: Math.max(0, Math.min(SIZE - 1, cp.y + (cp.y < 4 ? 1 : -1))) };
      }
    }
    var sameCell = next[0].x === next[1].x && next[0].y === next[1].y;
    var swap = next[0].x === state.players[1].x && next[0].y === state.players[1].y &&
               next[1].x === state.players[0].x && next[1].y === state.players[0].y;
    if (sameCell || swap) {
      if (state.freezeStreak === 0) state.freezeEpisodes++;
      state.frozen++; state.freezeStreak++;
      if (state.freezeStreak > state.maxFreezeStreak)
        state.maxFreezeStreak = state.freezeStreak;
      state.events.push({ tick: state.tick, event: 'freeze', cell: [next[0].x, next[0].y] });
      if (state.freezeStreak > ESCAPE_AFTER) {
        // Freeze-escape (bug-001 fix): deterministic yielder sidesteps
        // vertically toward board centre, the other player takes the
        // contested cell. Yielder alternates by episode; no rng/clock.
        var yielder = (state.seed + state.freezeEpisodes) % 2;
        var other = 1 - yielder;
        var yp = state.players[yielder];
        var dy = yp.y < 4 ? 1 : -1;
        var esc = next.slice();
        esc[yielder] = { x: yp.x, y: Math.max(0, Math.min(SIZE - 1, yp.y + dy)) };
        esc[other] = next[other];
        if (esc[0].x === esc[1].x && esc[0].y === esc[1].y)
          esc[yielder] = { x: yp.x, y: Math.max(0, Math.min(SIZE - 1, yp.y - dy)) };
        state.escapes++; state.freezeStreak = 0;
        state.cooldown[yielder] = { until: state.tick + 180, cell: [next[other].x, next[other].y] };
        state.events.push({ tick: state.tick, event: 'freeze-escape', player: yielder,
          cell: [esc[yielder].x, esc[yielder].y] });
        state.players = esc;
        esc.forEach(function (pp, i) {
          state.ownerAge[idx(pp.x, pp.y)] = state.tick;
          if (state.owner[idx(pp.x, pp.y)] !== i) {
            state.owner[idx(pp.x, pp.y)] = i;
            if (isNode(pp.x, pp.y)) state.events.push({ tick: state.tick, event: 'node-captured', player: i, cell: [pp.x, pp.y] });
          }
        });
      }
    } else {
      state.freezeStreak = 0;
      state.players = next;
      next.forEach(function (p, i) {
        state.ownerAge[idx(p.x, p.y)] = state.tick;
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
      var gain = state.owner[idx(x, y)] === me
        ? (state.tick - state.ownerAge[idx(x, y)] > 1000 ? 1 : 0)
        : (isNode(x, y) ? 6 : 2);
      var opp = state.players[1 - me];
      var oppDist = Math.abs(x - opp.x) + Math.abs(y - opp.y);
      var oppPenalty = (x === opp.x && y === opp.y) ? 100
        : (oppDist <= dist ? 6 : 0); // contested target: prefer uncontested cells (v0.2: stronger, node-rush loop)
      var s = gain - dist * 0.7 - oppPenalty + rng() * 1.5;
      if (s > bestScore) { bestScore = s; best = { x: x, y: y }; }
    }
    if (!best) return { dx: 0, dy: 0 };
    var intended = best.x !== p.x
      ? { dx: Math.sign(best.x - p.x), dy: 0 }
      : { dx: 0, dy: Math.sign(best.y - p.y) };
    return intended;
  }
  // Deterministic greedy scripted baseline (v0.2): node/territory greedy,
  // no rng, weaker opponent modelling than aiInput (no contested-cell
  // penalty beyond avoiding the opponent's current cell). Replaces the
  // v0.1 fixed 8-step cycle that lost by 65-76 points on every seed.
  function scriptedInput(state, me) {
    var p = state.players[me], opp = state.players[1 - me];
    var best = null, bestScore = -1e9;
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
      var dist = Math.abs(x - p.x) + Math.abs(y - p.y);
      if (dist === 0) continue;
      if (x === opp.x && y === opp.y) continue;
      var gain = state.owner[idx(x, y)] === me
        ? (state.tick - state.ownerAge[idx(x, y)] > 1000 ? 1 : 0)
        : (isNode(x, y) ? 5 : 2);
      var s = gain - dist * 0.9;
      if (s > bestScore) { bestScore = s; best = { x: x, y: y }; }
    }
    if (!best) return { dx: 0, dy: 0 };
    return best.x !== p.x
      ? { dx: Math.sign(best.x - p.x), dy: 0 }
      : { dx: 0, dy: Math.sign(best.y - p.y) };
  }
  function snapshot(state) {
    var s = score(state);
    return {
      tick: state.tick, tMs: Math.round(state.tick * 1000 / TICK_RATE),
      phase: state.phase, score: s,
      positions: state.players.map(function (p) { return [p.x, p.y]; }),
      frozen: state.frozen, freezeStreak: state.freezeStreak,
      maxFreezeStreak: state.maxFreezeStreak,
      freezeEpisodes: state.freezeEpisodes, escapes: state.escapes || 0,
      winner: state.phase === 'settlement' ? (s[0] === s[1] ? -1 : (s[0] > s[1] ? 0 : 1)) : null
    };
  }
  return { TICK_RATE: TICK_RATE, SIZE: SIZE, DURATION_TICKS: DURATION_TICKS, NODES: NODES,
           mulberry32: mulberry32, createState: createState, step: step,
           aiInput: aiInput, scriptedInput: scriptedInput, score: score, snapshot: snapshot };
});
