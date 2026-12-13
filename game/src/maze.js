// MIRRORMAZE core: symmetric maze, mirrored twin runners, joint-state solver.
// One keyboard drives both runners; horizontal input is flipped for the pink
// runner. Colour doors sit at non-mirrored spots, so the twins desync and
// the player must re-align them. Every generated maze is proven solvable by
// an A* search over the joint state (cyan cell, pink cell, keys, locks).
(function (root) {
  'use strict';
  var COLS = 20, ROWS = 13;
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W

  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function idx(x, y) { return y * COLS + x; }
  function xy(i) { return [i % COLS, (i / COLS) | 0]; }
  function mirrorX(x) { return COLS - 1 - x; }

  // Walls stored per cell as bitmask N=1 E=2 S=4 W=8. The maze is carved
  // on the left half only, then mirrored to the right half, so mirrored
  // runners face identical geometry until a colour door desyncs them.
  function genWalls(rand) {
    var HALF = COLS / 2;
    var walls = new Array(COLS * ROWS).fill(15);
    var seen = new Array(COLS * ROWS).fill(false);
    var stack = [idx(0, 0)]; seen[idx(0, 0)] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var c = xy(cur), opts = [];
      for (var d = 0; d < 4; d++) {
        var nx = c[0] + DIRS[d][0], ny = c[1] + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= HALF || ny >= ROWS) continue;
        if (!seen[idx(nx, ny)]) opts.push(d);
      }
      if (!opts.length) { stack.pop(); continue; }
      var dir = opts[(rand() * opts.length) | 0];
      var tx = c[0] + DIRS[dir][0], ty = c[1] + DIRS[dir][1];
      walls[cur] &= ~(1 << dir);
      walls[idx(tx, ty)] &= ~(1 << ((dir + 2) % 4));
      seen[idx(tx, ty)] = true;
      stack.push(idx(tx, ty));
    }
    // Braid the left half: wrong turns cost steps, not the whole run.
    for (var y0 = 0; y0 < ROWS; y0++) for (var x0 = 0; x0 < HALF; x0++) {
      if (rand() < 0.22) {
        var d2 = (rand() * 4) | 0;
        var qx = x0 + DIRS[d2][0], qy = y0 + DIRS[d2][1];
        if (qx >= 0 && qy >= 0 && qx < HALF && qy < ROWS) {
          walls[idx(x0, y0)] &= ~(1 << d2);
          walls[idx(qx, qy)] &= ~(1 << ((d2 + 2) % 4));
        }
      }
    }
    // Mirror left half onto right half (E/W swap).
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < HALF; x++) {
      var w = walls[idx(x, y)], m = 15;
      if (!(w & 1)) m &= ~1;
      if (!(w & 4)) m &= ~4;
      if (!(w & 2)) m &= ~8;
      if (!(w & 8)) m &= ~2;
      walls[idx(mirrorX(x), y)] = m;
    }
    // Centre seam doors so a desynced runner can cross and recover.
    for (var cy = 1; cy < ROWS; cy += 4) {
      walls[idx(9, cy)] &= ~2; walls[idx(10, cy)] &= ~8;
    }
    return walls;
  }

  function bfsDist(walls, from, blocked) {
    var dist = new Array(COLS * ROWS).fill(-1);
    var q = [from]; dist[from] = 0;
    while (q.length) {
      var cur = q.shift(), c = xy(cur);
      for (var d = 0; d < 4; d++) {
        if (walls[cur] & (1 << d)) continue;
        var nx = c[0] + DIRS[d][0], ny = c[1] + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        var n = idx(nx, ny);
        if (dist[n] >= 0 || (blocked && blocked[n])) continue;
        dist[n] = dist[cur] + 1; q.push(n);
      }
    }
    return dist;
  }

  // Level layout: starts top corners, keys mid-field, gates bottom centre.
  function layout(seed, level) {
    var rand = rng(seed * 7919 + level * 104729 + 13);
    var walls = genWalls(rand);
    var startA = idx(0, 0), startB = idx(COLS - 1, 0);
    var gateA = idx(8, ROWS - 1), gateB = idx(11, ROWS - 1);
    var dA = bfsDist(walls, startA, null);
    // Keys: far-ish cells on each half, mirrored pair.
    var keyA = idx(2, 6), best = -1;
    for (var y = 3; y < ROWS - 2; y++) for (var x = 0; x < 9; x++) {
      var i = idx(x, y);
      if (dA[i] > best && rand() < 0.7) { best = dA[i]; keyA = i; }
    }
    var kp = xy(keyA), keyB = idx(mirrorX(kp[0]), kp[1]);
    // Colour doors: block only their own colour, deliberately NOT mirrored.
    var doorsA = {}, doorsB = {}, tries = 0, want = 2 + Math.min(3, (level / 3) | 0);
    var special = {}; [startA, startB, gateA, gateB, keyA, keyB].forEach(function (s) { special[s] = 1; });
    while (Object.keys(doorsA).length < want && tries++ < 400) {
      var cell = idx((rand() * 9) | 0, 1 + ((rand() * (ROWS - 2)) | 0));
      if (!special[cell] && !doorsA[cell]) doorsA[cell] = 1;
    }
    tries = 0;
    while (Object.keys(doorsB).length < want && tries++ < 400) {
      var cell2 = idx(11 + ((rand() * 9) | 0), 1 + ((rand() * (ROWS - 2)) | 0));
      if (!special[cell2] && !doorsB[cell2]) doorsB[cell2] = 1;
    }
    // Mirror pads: stepping on one re-syncs the other runner to the mirror.
    var padA = idx(4, ROWS - 3), padB = idx(mirrorX(4), ROWS - 3);
    return {
      walls: walls, startA: startA, startB: startB, gateA: gateA, gateB: gateB,
      keyA: keyA, keyB: keyB, doorsA: doorsA, doorsB: doorsB,
      padA: padA, padB: padB, seed: seed, level: level
    };
  }

  // One joint step. dir is the cyan runner's direction; pink flips E/W.
  function step(L, st, dir) {
    var a = st.a, b = st.b;
    if (!st.lockA) {
      var pa = xy(a), nx = pa[0] + DIRS[dir][0], ny = pa[1] + DIRS[dir][1];
      if (!(L.walls[a] & (1 << dir)) && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS
          && !L.doorsA[idx(nx, ny)]) a = idx(nx, ny);
    }
    if (!st.lockB) {
      var md = dir === 1 ? 3 : dir === 3 ? 1 : dir;
      var pb = xy(b), mx = pb[0] + DIRS[md][0], my = pb[1] + DIRS[md][1];
      if (!(L.walls[b] & (1 << md)) && mx >= 0 && my >= 0 && mx < COLS && my < ROWS
          && !L.doorsB[idx(mx, my)]) b = idx(mx, my);
    }
    var keyA = st.keyA || a === L.keyA, keyB = st.keyB || b === L.keyB;
    // Mirror pads re-sync the partner (only if the mirror cell is legal).
    if (a === L.padA && !st.lockB) {
      var pa2 = xy(a), t = idx(mirrorX(pa2[0]), pa2[1]);
      if (!L.doorsB[t]) b = t;
    }
    if (b === L.padB && !st.lockA) {
      var pb2 = xy(b), t2 = idx(mirrorX(pb2[0]), pb2[1]);
      if (!L.doorsA[t2]) a = t2;
    }
    return {
      a: a, b: b, keyA: keyA, keyB: keyB,
      lockA: st.lockA || (keyA && a === L.gateA),
      lockB: st.lockB || (keyB && b === L.gateB)
    };
  }

  function startState(L) {
    return { a: L.startA, b: L.startB, keyA: false, keyB: false, lockA: false, lockB: false };
  }

  // A* over joint state; returns move list or null. Heuristic: each runner
  // still owes key-then-gate (or gate) distance; joint cost >= max of both.
  function solve(L, cap) {
    var dKeyA = bfsDist(L.walls, L.keyA, L.doorsA), dGateA = bfsDist(L.walls, L.gateA, L.doorsA);
    var dKeyB = bfsDist(L.walls, L.keyB, L.doorsB), dGateB = bfsDist(L.walls, L.gateB, L.doorsB);
    function owe(pos, hasKey, locked, dKey, dGate, keyCell) {
      if (locked) return 0;
      if (hasKey) return Math.max(0, dGate[pos]);
      return Math.max(0, dKey[pos]) + Math.max(0, dGate[keyCell]);
    }
    function heur(st) {
      return Math.max(
        owe(st.a, st.keyA, st.lockA, dKeyA, dGateA, L.keyA),
        owe(st.b, st.keyB, st.lockB, dKeyB, dGateB, L.keyB));
    }
    function key(st) {
      return st.a + ',' + st.b + ',' + (st.keyA ? 1 : 0) + (st.keyB ? 1 : 0)
        + (st.lockA ? 1 : 0) + (st.lockB ? 1 : 0);
    }
    var start = startState(L);
    var open = [{ st: start, g: 0, f: heur(start), path: [] }];
    var seen = {}; seen[key(start)] = 0;
    var pops = 0;
    while (open.length) {
      var bi = 0;
      for (var i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      var node = open.splice(bi, 1)[0];
      if (++pops > (cap || 60000)) return null;
      if (node.st.lockA && node.st.lockB) return node.path;
      for (var d = 0; d < 4; d++) {
        var ns = step(L, node.st, d);
        if (ns.a === node.st.a && ns.b === node.st.b && ns.keyA === node.st.keyA
            && ns.keyB === node.st.keyB) continue;
        var k = key(ns), g = node.g + 1;
        if (seen[k] !== undefined && seen[k] <= g) continue;
        seen[k] = g;
        open.push({ st: ns, g: g, f: g + heur(ns), path: node.path.concat(d) });
      }
    }
    return null;
  }

  // Generate until the joint solver proves the level beatable in range.
  function makeLevel(seed, level) {
    for (var attempt = 0; attempt < 60; attempt++) {
      var L = layout(seed + attempt * 131, level);
      var sol = solve(L, 40000);
      if (sol && sol.length >= 26 && sol.length <= 130) {
        L.solution = sol; L.par = sol.length;
        return L;
      }
    }
    var fallback = layout(seed, level);
    fallback.doorsA = {}; fallback.doorsB = {};
    fallback.solution = solve(fallback, 40000) || [];
    fallback.par = fallback.solution.length;
    return fallback;
  }

  function syncPct(st) {
    var a = xy(st.a), b = xy(st.b);
    var dx = Math.abs(mirrorX(a[0]) - b[0]), dy = Math.abs(a[1] - b[1]);
    return Math.max(0, 100 - (dx + dy) * 9);
  }

  var api = {
    COLS: COLS, ROWS: ROWS, DIRS: DIRS, idx: idx, xy: xy, mirrorX: mirrorX,
    bfsDist: bfsDist, layout: layout, step: step, startState: startState,
    solve: solve, makeLevel: makeLevel, syncPct: syncPct
  };
  root.MirrorMaze = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
