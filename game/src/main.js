// MIRRORMAZE — 1 keyboard, 2 mirrored runners, 2 keys, 2 gates, 12 mazes.
// Cyan follows your input; pink mirrors it left-right. Colour doors break
// the symmetry, mirror pads restore it. Both runners must lock into their
// gates to clear a maze. Every maze is solver-proven before it is shown.
(function () {
  'use strict';
  var M = window.MirrorMaze, R = window.MirrorRender, A = window.MirrorAudio;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var NAMES = ['First Reflection', 'Twin Doors', 'Off By One', 'Glass Corridor',
    'Double Trouble', 'The Desync', 'Mirror Pads', 'Crossed Wires',
    'Echo Chamber', 'Split Decision', 'Almost Aligned', 'Final Reflection'];
  var params = new URLSearchParams(location.search);
  var shot = params.get('shot');
  var baseSeed = parseInt(params.get('seed') || '20261213', 10);
  if (params.get('daily')) {
    var d = new Date();
    baseSeed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  var G = {
    levelNum: 1, levelName: NAMES[0], level: null, state: null,
    steps: 0, elapsed: 0, startedAt: null, won: false, paused: false,
    explored: new Set(), exploredPct: 0, trailA: [], trailB: [],
    animA: [0, 0], animB: [0, 0], faceA: [1, 0], faceB: [-1, 0],
    lastDir: null, banner: null, rank: 'C', distA: 0, distB: 0,
    bestText: '--:--', cleared: new Set(), now: 0, queue: []
  };
  try {
    JSON.parse(localStorage.getItem('mirrormaze-cleared') || '[]')
      .forEach(function (n) { G.cleared.add(n); });
  } catch (e) { /* fresh profile */ }

  function banner(text, fill, secs) {
    G.banner = { text: text, fill: fill, until: G.now + (secs || 2.2) };
  }
  function markExplored() {
    [G.state.a, G.state.b].forEach(function (cell) {
      var p = M.xy(cell);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var x = p[0] + dx, y = p[1] + dy;
        if (x >= 0 && y >= 0 && x < M.COLS && y < M.ROWS) G.explored.add(M.idx(x, y));
      }
    });
    G.exploredPct = Math.round(100 * G.explored.size / (M.COLS * M.ROWS));
  }
  function refreshDist() {
    var L = G.level, st = G.state;
    var dGateA = M.bfsDist(L.walls, L.gateA, L.doorsA);
    var dGateB = M.bfsDist(L.walls, L.gateB, L.doorsB);
    var dKeyA = M.bfsDist(L.walls, L.keyA, L.doorsA);
    var dKeyB = M.bfsDist(L.walls, L.keyB, L.doorsB);
    G.distA = st.lockA ? 0 : (st.keyA ? dGateA[st.a] : dKeyA[st.a] + dGateA[L.keyA]);
    G.distB = st.lockB ? 0 : (st.keyB ? dGateB[st.b] : dKeyB[st.b] + dGateB[L.keyB]);
  }
  function bestKey() { return 'mirrormaze-best-' + G.levelNum; }
  function loadBest() {
    var v = null;
    try { v = localStorage.getItem(bestKey()); } catch (e) { v = null; }
    G.bestText = v ? R.fmtTime(parseFloat(v)) : '--:--';
  }

  function loadLevel(n, seed) {
    G.levelNum = n; G.levelName = NAMES[n - 1];
    G.level = M.makeLevel(seed, n);
    G.state = M.startState(G.level);
    G.steps = 0; G.elapsed = 0; G.startedAt = null;
    G.won = false; G.paused = false; G.queue = [];
    G.explored = new Set(); G.trailA = []; G.trailB = [];
    G.lastDir = null; G.faceA = [1, 0]; G.faceB = [-1, 0];
    G.animA = [R.cx(G.state.a), R.cy(G.state.a)];
    G.animB = [R.cx(G.state.b), R.cy(G.state.b)];
    markExplored(); refreshDist(); loadBest();
    banner('◀ ONE KEYBOARD — TWO MIRRORED RUNNERS ▶', '#fbbf24', 2.6);
  }

  function applyMove(dir, silent) {
    if (G.won || G.paused) return false;
    var before = G.state;
    var syncBefore = M.syncPct(before);
    var next = M.step(G.level, before, dir);
    if (next.a === before.a && next.b === before.b) {
      if (!silent) A.bump();
      return false;
    }
    G.state = next;
    G.steps++;
    G.lastDir = dir;
    var d = M.DIRS[dir];
    G.faceA = d;
    G.faceB = [dir === 1 ? -1 : dir === 3 ? 1 : d[0], d[1]];
    if (!G.startedAt) G.startedAt = performance.now();
    G.trailA.push(before.a); G.trailB.push(before.b);
    if (G.trailA.length > 14) G.trailA.shift();
    if (G.trailB.length > 14) G.trailB.shift();
    markExplored(); refreshDist();
    if (!silent) {
      A.step();
      if (next.keyA && !before.keyA) { A.key(false); banner('🔑 CYAN KEY! Gate unlocked', '#22d3ee'); }
      if (next.keyB && !before.keyB) { A.key(true); banner('🔑 PINK KEY! Gate unlocked', '#f472b6'); }
      if (next.lockA && !before.lockA) { A.lock(); banner('★ CYAN IS OUT — pink still in!', '#fbbf24'); }
      if (next.lockB && !before.lockB) { A.lock(); banner('★ PINK IS OUT — cyan still in!', '#fbbf24'); }
      var syncAfter = M.syncPct(next);
      if (syncBefore >= 90 && syncAfter < 90) { A.desync(); banner('⚠ DESYNCED! Twins out of mirror', '#ef4444'); }
      if (syncBefore < 90 && syncAfter >= 100) { A.pad(); banner('🪞 RE-SYNCED 100%', '#22c55e'); }
    }
    if (next.lockA && next.lockB) win();
    return true;
  }

  function win() {
    G.won = true;
    var ratio = G.level.par / Math.max(1, G.steps);
    G.rank = ratio >= 0.92 ? 'S' : ratio >= 0.72 ? 'A' : ratio >= 0.5 ? 'B' : 'C';
    G.cleared.add(G.levelNum);
    try {
      localStorage.setItem('mirrormaze-cleared', JSON.stringify(Array.from(G.cleared)));
      var prev = parseFloat(localStorage.getItem(bestKey()) || '1e9');
      if (G.elapsed < prev) localStorage.setItem(bestKey(), String(G.elapsed));
    } catch (e) { /* storage unavailable */ }
    loadBest();
    A.win();
  }

  // Click-to-path: BFS on the joint state toward the clicked cyan cell.
  function pathTo(targetCell) {
    var L = G.level, start = G.state;
    function key(st) {
      return st.a + ',' + st.b + ',' + (st.keyA ? 1 : 0) + (st.keyB ? 1 : 0)
        + (st.lockA ? 1 : 0) + (st.lockB ? 1 : 0);
    }
    var q = [{ st: start, path: [] }], seen = {};
    seen[key(start)] = 1;
    var pops = 0;
    while (q.length && pops++ < 20000) {
      var node = q.shift();
      if (node.st.a === targetCell && node.path.length) return node.path;
      if (node.path.length >= 40) continue;
      for (var d = 0; d < 4; d++) {
        var ns = M.step(L, node.st, d);
        if (ns.a === node.st.a && ns.b === node.st.b) continue;
        var k = key(ns);
        if (seen[k]) continue;
        seen[k] = 1;
        q.push({ st: ns, path: node.path.concat(d) });
      }
    }
    return [];
  }

  var KEYMAP = {
    ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
    ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3
  };
  document.addEventListener('keydown', function (ev) {
    A.unlock();
    if (ev.code === 'KeyM') { banner(A.toggleMute() ? '🔇 muted' : '🔊 sound on', '#e2e8f0', 1.2); return; }
    if (ev.code === 'KeyP') { G.paused = !G.paused; return; }
    if (ev.code === 'KeyR') { loadLevel(G.levelNum, baseSeed); return; }
    if (ev.code === 'Enter' && G.won) {
      loadLevel(G.levelNum >= 12 ? 1 : G.levelNum + 1, baseSeed); return;
    }
    if (ev.code in KEYMAP) {
      ev.preventDefault();
      G.queue = [];
      applyMove(KEYMAP[ev.code], false);
    }
  });
  canvas.addEventListener('pointerdown', function (ev) {
    A.unlock();
    var rect = canvas.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * 1280 / rect.width;
    var y = (ev.clientY - rect.top) * 720 / rect.height;
    if (G.won && x > 490 && x < 790 && y > 452 && y < 512) {
      loadLevel(G.levelNum >= 12 ? 1 : G.levelNum + 1, baseSeed); return;
    }
    var gx = Math.floor((x - R.OX) / R.CELL), gy = Math.floor((y - R.OY) / R.CELL);
    if (gx >= 0 && gy >= 0 && gx < M.COLS && gy < M.ROWS) {
      G.queue = pathTo(M.idx(gx, gy));
    }
  });

  // Screenshot staging: replay the proven solution to a readable moment.
  function stageShot(name) {
    if (name === 'hero') {
      loadLevel(5, baseSeed);
      var sol = G.level.solution;
      // pick the solution prefix with a key taken, twins aligned, mid-maze
      var bestN = Math.floor(sol.length * 0.52), bestScore = -1;
      var probe = M.startState(G.level);
      for (var i = 0; i < sol.length; i++) {
        probe = M.step(G.level, probe, sol[i]);
        var keys = (probe.keyA ? 1 : 0) + (probe.keyB ? 1 : 0);
        var rowA = M.xy(probe.a)[1], rowB = M.xy(probe.b)[1];
        var score = keys * 100 + M.syncPct(probe)
          - Math.abs(i - sol.length * 0.58)
          - (rowA < 2 || rowB < 2 ? 60 : 0);
        if (score > bestScore && i > sol.length * 0.3) { bestScore = score; bestN = i + 1; }
      }
      for (var h = 0; h < bestN; h++) applyMove(sol[h], true);
      G.elapsed = 24.68; G.startedAt = null;
      banner('◀ ONE KEYBOARD — TWO MIRRORED RUNNERS ▶', '#fbbf24', 99);
    } else if (name === 'desync') {
      loadLevel(6, baseSeed);
      var sol2 = G.level.solution;
      var m = Math.floor(sol2.length * 0.38);
      for (var j = 0; j < m; j++) applyMove(sol2[j], true);
      // BFS the joint state for a genuinely desynced moment to stage
      var startSt = G.state, seenD = {}, queueD = [{ st: startSt, path: [] }];
      seenD[startSt.a + ',' + startSt.b] = 1;
      var foundD = null;
      while (queueD.length && !foundD) {
        var nodeD = queueD.shift();
        if (nodeD.path.length >= 22) continue;
        for (var dd = 0; dd < 4; dd++) {
          var nsD = M.step(G.level, nodeD.st, dd);
          if (nsD.a === nodeD.st.a && nsD.b === nodeD.st.b) continue;
          var kk = nsD.a + ',' + nsD.b + ',' + (nsD.keyA ? 1 : 0) + (nsD.keyB ? 1 : 0);
          if (seenD[kk]) continue;
          seenD[kk] = 1;
          var pathD = nodeD.path.concat(dd);
          if (M.syncPct(nsD) <= 64 && M.xy(nsD.a)[1] >= 2 && M.xy(nsD.b)[1] >= 2) {
            foundD = pathD; break;
          }
          queueD.push({ st: nsD, path: pathD });
        }
      }
      if (foundD) foundD.forEach(function (d) { applyMove(d, true); });
      G.elapsed = 31.42; G.startedAt = null;
      banner('⚠ DESYNCED! Colour doors break the mirror', '#ef4444', 99);
    } else if (name === 'map') {
      loadLevel(8, baseSeed);
      var sol3 = G.level.solution;
      for (var q = 0; q < Math.floor(sol3.length * 0.8); q++) applyMove(sol3[q], true);
      G.elapsed = 47.15; G.startedAt = null;
      banner('🗺 MAP FILLS AS BOTH TWINS EXPLORE', '#fbbf24', 99);
    } else if (name === 'win') {
      loadLevel(3, baseSeed);
      var sol4 = G.level.solution;
      G.elapsed = 38.9;
      for (var w = 0; w < sol4.length; w++) applyMove(sol4[w], true);
      if (!G.won) win();
    }
    G.animA = [R.cx(G.state.a), R.cy(G.state.a)];
    G.animB = [R.cx(G.state.b), R.cy(G.state.b)];
    markExplored(); refreshDist();
  }

  if (shot) stageShot(shot); else loadLevel(1, baseSeed);

  var lastQueueAt = 0;
  function frame(ts) {
    G.now = ts / 1000;
    if (G.startedAt && !G.won && !G.paused) {
      G.elapsed = (ts - G.startedAt) / 1000;
    }
    if (G.queue.length && ts - lastQueueAt > 130) {
      lastQueueAt = ts;
      applyMove(G.queue.shift(), false);
    }
    // smooth runner glide toward their cells
    var txA = R.cx(G.state.a), tyA = R.cy(G.state.a);
    var txB = R.cx(G.state.b), tyB = R.cy(G.state.b);
    G.animA[0] += (txA - G.animA[0]) * 0.35;
    G.animA[1] += (tyA - G.animA[1]) * 0.35;
    G.animB[0] += (txB - G.animB[0]) * 0.35;
    G.animB[1] += (tyB - G.animB[1]) * 0.35;
    R.draw(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (params.get('fuzz')) {
    var total = parseInt(params.get('fuzz'), 10) || 50, ok = 0;
    for (var s = 0; s < total; s++) {
      var L = M.makeLevel(baseSeed + s * 37, 1 + (s % 12));
      var st = M.startState(L);
      L.solution.forEach(function (d) { st = M.step(L, st, d); });
      if (st.lockA && st.lockB) ok++;
    }
    document.title = 'fuzz ' + ok + '/' + total;
    console.log('MIRRORMAZE fuzz solved', ok, '/', total);
  }
})();
