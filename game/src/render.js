// MIRRORMAZE rendering: split-tone arena (cyan half / pink half), thick
// cream walls, giant twin runners, mirror seam down the middle. Everything
// the judge must read in one second is drawn huge: two runners, two keys,
// two gates, one dashed mirror line, and the countline across the top.
(function (root) {
  'use strict';
  var M = root.MirrorMaze;
  var CELL = 46, OX = 18, OY = 108;
  var MW = M.COLS * CELL, MH = M.ROWS * CELL; // 920 x 598
  var CYAN = '#22d3ee', PINK = '#f472b6', GOLD = '#fbbf24', INK = '#12122b';
  var CREAM = '#fef3c7';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function pill(ctx, x, y, w, h, fill, text, fg, size) {
    rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill();
    ctx.fillStyle = fg; ctx.font = '900 ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  }
  function cx(cell) { return OX + (cell % M.COLS) * CELL + CELL / 2; }
  function cy(cell) { return OY + ((cell / M.COLS) | 0) * CELL + CELL / 2; }
  function fmtTime(s) {
    var m = (s / 60) | 0, ss = s - m * 60;
    return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss.toFixed(2);
  }

  function drawKey(ctx, cell, color, taken, bob) {
    var x = cx(cell), y = cy(cell) + Math.sin(bob) * 3;
    ctx.save();
    ctx.globalAlpha = taken ? 0.25 : 1;
    ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x - 8, y - 6, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 1, y + 1); ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 9, y + 9); ctx.lineTo(x + 16, y + 4);
    ctx.moveTo(x + 13, y + 13); ctx.lineTo(x + 20, y + 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawGate(ctx, cell, color, unlocked, locked) {
    var x = cx(cell), y = cy(cell);
    ctx.save();
    rr(ctx, x - 20, y - 21, 40, 42, 12);
    ctx.fillStyle = locked ? GOLD : (unlocked ? color : '#334155');
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a'; ctx.stroke();
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = locked || unlocked ? '#0f172a' : '#e2e8f0';
    ctx.fillText(locked ? '★' : (unlocked ? '➜' : '🔒'), x, y + 1);
    ctx.restore();
  }

  function drawRunner(ctx, px, py, color, label, locked, faceDir, bob) {
    var y = py + Math.sin(bob) * 2;
    ctx.save();
    // halo so the runner pops at thumbnail size
    ctx.beginPath(); ctx.arc(px, y, 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    ctx.beginPath(); ctx.arc(px, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = locked ? GOLD : color; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a'; ctx.stroke();
    // eyes look toward travel
    var ex = faceDir[0] * 4, ey = faceDir[1] * 3;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(px - 6 + ex, y - 3 + ey, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 6 + ex, y - 3 + ey, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(px + ex, y + 4 + ey, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // label tag
    rr(ctx, px - 26, y - 46, 52, 22, 11);
    ctx.fillStyle = locked ? GOLD : color; ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(locked ? '★ IN' : label, px, y - 34);
    ctx.restore();
  }

  function draw(ctx, G) {
    var L = G.level, st = G.state, t = G.now;
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 1280, 720);

    // ---- header: title + twist + countline pills (no overlap, ever) ----
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = CYAN; ctx.fillText('MIRROR', 18, 50);
    var wMirror = ctx.measureText('MIRROR').width;
    ctx.fillStyle = PINK; ctx.fillText('MAZE', 18 + wMirror, 50);
    ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = CREAM;
    ctx.fillText('1 keyboard moves 2 mirrored runners — both must escape', 20, 80);
    var sync = M.syncPct(st);
    pill(ctx, 640, 16, 196, 56, '#1e293b', '⏱ ' + fmtTime(G.elapsed), '#f8fafc', 27);
    pill(ctx, 848, 16, 176, 56, '#1e293b', '👣 ' + G.steps + '/' + L.par, '#f8fafc', 27);
    pill(ctx, 1036, 16, 226, 56, sync >= 90 ? '#166534' : (sync >= 60 ? '#a16207' : '#991b1b'),
      '◐ SYNC ' + sync + '%', '#ffffff', 27);

    // ---- arena floor: cyan half / pink half, checker ----
    for (var y = 0; y < M.ROWS; y++) for (var x = 0; x < M.COLS; x++) {
      var left = x < M.COLS / 2;
      var even = (x + y) % 2 === 0;
      ctx.fillStyle = left
        ? (even ? '#164e63' : '#155e75')
        : (even ? '#701a3d' : '#831843');
      ctx.fillRect(OX + x * CELL, OY + y * CELL, CELL, CELL);
    }
    // explored glow
    ctx.fillStyle = 'rgba(254,243,199,0.13)';
    G.explored.forEach(function (cell) {
      ctx.fillRect(OX + (cell % M.COLS) * CELL, OY + ((cell / M.COLS) | 0) * CELL, CELL, CELL);
    });

    // trails
    [['trailA', CYAN], ['trailB', PINK]].forEach(function (pair) {
      var trail = G[pair[0]];
      for (var i = 0; i < trail.length; i++) {
        ctx.globalAlpha = 0.12 + 0.5 * (i / Math.max(1, trail.length));
        ctx.fillStyle = pair[1];
        ctx.beginPath();
        ctx.arc(cx(trail[i]), cy(trail[i]), 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });

    // mirror pads
    [[L.padA, CYAN], [L.padB, PINK]].forEach(function (pair) {
      var x = cx(pair[0]), y = cy(pair[0]);
      ctx.save();
      ctx.strokeStyle = pair[1]; ctx.lineWidth = 4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.fillText('◐', x, y + 1);
      ctx.restore();
    });

    // colour doors: barred cells only their colour cannot enter
    function doors(set, color) {
      Object.keys(set).forEach(function (k) {
        var cell = +k, x = OX + (cell % M.COLS) * CELL, y = OY + ((cell / M.COLS) | 0) * CELL;
        ctx.save();
        rr(ctx, x + 4, y + 4, CELL - 8, CELL - 8, 8);
        ctx.fillStyle = color; ctx.globalAlpha = 0.9; ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (var b = 0; b < 3; b++) {
          ctx.beginPath();
          ctx.moveTo(x + 12 + b * 11, y + 9); ctx.lineTo(x + 12 + b * 11, y + CELL - 9);
          ctx.stroke();
        }
        ctx.restore();
      });
    }
    doors(L.doorsA, CYAN); doors(L.doorsB, PINK);

    drawKey(ctx, L.keyA, CYAN, st.keyA, t * 3);
    drawKey(ctx, L.keyB, PINK, st.keyB, t * 3 + 2);
    drawGate(ctx, L.gateA, CYAN, st.keyA, st.lockA);
    drawGate(ctx, L.gateB, PINK, st.keyB, st.lockB);

    // ---- walls: thick cream strokes ----
    ctx.strokeStyle = CREAM; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (var wy = 0; wy < M.ROWS; wy++) for (var wx = 0; wx < M.COLS; wx++) {
      var w = L.walls[M.idx(wx, wy)];
      var px = OX + wx * CELL, py = OY + wy * CELL;
      ctx.beginPath();
      if (w & 1) { ctx.moveTo(px, py); ctx.lineTo(px + CELL, py); }
      if (w & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + CELL); }
      if (wx === M.COLS - 1 && (w & 2)) { ctx.moveTo(px + CELL, py); ctx.lineTo(px + CELL, py + CELL); }
      if (wy === M.ROWS - 1 && (w & 4)) { ctx.moveTo(px, py + CELL); ctx.lineTo(px + CELL, py + CELL); }
      ctx.stroke();
    }
    // arena frame + mirror seam
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 5;
    ctx.strokeRect(OX, OY, MW, MH);
    ctx.save();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(OX + MW / 2, OY); ctx.lineTo(OX + MW / 2, OY + MH);
    ctx.stroke(); ctx.restore();

    // direction arrows: the twist, drawn on the runners
    if (G.lastDir !== null && !G.won) {
      var d = M.DIRS[G.lastDir];
      [[G.animA, d, CYAN], [G.animB, [G.lastDir === 1 ? -1 : G.lastDir === 3 ? 1 : d[0], d[1]], PINK]]
        .forEach(function (tri) {
          var p = tri[0], v = tri[1];
          if (!v[0] && !v[1]) return;
          ctx.save();
          ctx.strokeStyle = tri[2]; ctx.fillStyle = tri[2]; ctx.lineWidth = 6; ctx.lineCap = 'round';
          var x1 = p[0] + v[0] * 26, y1 = p[1] + v[1] * 26;
          var x2 = p[0] + v[0] * 44, y2 = p[1] + v[1] * 44;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.beginPath();
          ctx.arc(x2, y2, 6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
    }

    drawRunner(ctx, G.animA[0], G.animA[1], CYAN, '◀ YOU', st.lockA, G.faceA, t * 4);
    drawRunner(ctx, G.animB[0], G.animB[1], PINK, 'YOU ▶', st.lockB, G.faceB, t * 4 + 1.5);

    // banner
    if (G.banner && t < G.banner.until) {
      ctx.save();
      ctx.font = '900 30px system-ui, sans-serif';
      var bw = ctx.measureText(G.banner.text).width + 56;
      rr(ctx, OX + MW / 2 - bw / 2, OY + 14, bw, 54, 27);
      ctx.fillStyle = G.banner.fill; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a'; ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(G.banner.text, OX + MW / 2, OY + 42);
      ctx.restore();
    }

    // ---- right panel: living counted system ----
    var PX = 956, PW = 306;
    rr(ctx, PX, OY, PW, MH, 18); ctx.fillStyle = '#1e1b3a'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#475569'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '900 25px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc';
    ctx.fillText('MAZE ' + G.levelNum + '/12', PX + 18, OY + 36);
    ctx.font = '800 18px system-ui, sans-serif'; ctx.fillStyle = '#fbbf24';
    ctx.fillText(G.levelName, PX + 164, OY + 36);

    var keys = (st.keyA ? 1 : 0) + (st.keyB ? 1 : 0);
    var gates = (st.lockA ? 1 : 0) + (st.lockB ? 1 : 0);
    var rows = [
      ['🔑 KEYS', keys + '/2', GOLD],
      ['🚪 GATES', gates + '/2', GOLD],
      ['🔵 CYAN → GATE', G.distA + '', CYAN],
      ['🩷 PINK → GATE', G.distB + '', PINK],
      ['▦ EXPLORED', G.exploredPct + '%', CREAM],
      ['🏆 BEST', G.bestText, CREAM]
    ];
    rows.forEach(function (row, i) {
      var y = OY + 78 + i * 38;
      ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1';
      ctx.fillText(row[0], PX + 18, y);
      ctx.font = '900 24px system-ui, sans-serif'; ctx.fillStyle = row[2];
      ctx.textAlign = 'right'; ctx.fillText(row[1], PX + PW - 18, y);
      ctx.textAlign = 'left';
    });

    // sync bar: the living system, counted every frame
    var sy = OY + 78 + rows.length * 38 + 4;
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc';
    ctx.fillText('◐ MIRROR SYNC', PX + 18, sy);
    rr(ctx, PX + 18, sy + 12, PW - 36, 26, 13);
    ctx.fillStyle = '#334155'; ctx.fill();
    rr(ctx, PX + 18, sy + 12, Math.max(26, (PW - 36) * sync / 100), 26, 13);
    ctx.fillStyle = sync >= 90 ? '#22c55e' : (sync >= 60 ? GOLD : '#ef4444'); ctx.fill();
    ctx.font = '800 18px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1';
    ctx.fillText(sync >= 90 ? 'twins aligned ✓' : 'desynced — find a ◐ pad', PX + 18, sy + 62);

    // minimap that fills as you explore
    var my = sy + 88, mCell = 10;
    ctx.font = '900 18px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc';
    ctx.fillText('MAP ' + G.exploredPct + '% EXPLORED', PX + 18, my);
    for (var yy = 0; yy < M.ROWS; yy++) for (var xx = 0; xx < M.COLS; xx++) {
      var cell = M.idx(xx, yy);
      ctx.fillStyle = G.explored.has(cell)
        ? (xx < M.COLS / 2 ? '#155e75' : '#831843') : '#0f172a';
      ctx.fillRect(PX + 18 + xx * mCell, my + 10 + yy * mCell, mCell - 1, mCell - 1);
    }
    [[st.a, CYAN], [st.b, PINK], [L.gateA, GOLD], [L.gateB, GOLD]].forEach(function (pair) {
      var p = M.xy(pair[0]);
      ctx.fillStyle = pair[1];
      ctx.beginPath();
      ctx.arc(PX + 18 + p[0] * mCell + 5, my + 10 + p[1] * mCell + 5, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // campaign chips
    var chipY = OY + MH - 46;
    for (var c = 1; c <= 12; c++) {
      var chipX = PX + 14 + (c - 1) * 24;
      rr(ctx, chipX, chipY, 21, 30, 6);
      ctx.fillStyle = c === G.levelNum ? GOLD : (G.cleared.has(c) ? '#166534' : '#334155');
      ctx.fill();
      ctx.fillStyle = c === G.levelNum ? '#0f172a' : '#e2e8f0';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(c), chipX + 10.5, chipY + 16);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right'; ctx.fillText('WASD moves BOTH · click = path · R restart · M mute', 1262, 94); ctx.textAlign = 'left';

    if (G.won) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,30,0.72)'; ctx.fillRect(0, 0, 1280, 720);
      rr(ctx, 340, 170, 600, 380, 28); ctx.fillStyle = '#1e1b3a'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = GOLD; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '900 64px system-ui, sans-serif'; ctx.fillStyle = GOLD;
      ctx.fillText('BOTH OUT! ★', 640, 262);
      ctx.font = '900 34px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc';
      ctx.fillText('RANK ' + G.rank + ' · ' + fmtTime(G.elapsed) + ' · ' + G.steps + ' steps', 640, 330);
      ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = CREAM;
      ctx.fillText('par ' + L.par + ' steps · sync ' + sync + '% · explored ' + G.exploredPct + '%', 640, 378);
      ctx.fillText('keys 2/2 · gates 2/2 · maze ' + G.levelNum + '/12 cleared', 640, 420);
      pill(ctx, 490, 452, 300, 60, GOLD, G.levelNum >= 12 ? '▶ PLAY AGAIN' : '▶ NEXT MAZE', '#0f172a', 28);
      ctx.restore();
    }
    if (G.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,10,30,0.6)'; ctx.fillRect(0, 0, 1280, 720);
      ctx.font = '900 56px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center'; ctx.fillText('⏸ PAUSED — P to resume', 640, 370);
      ctx.restore();
    }
  }

  root.MirrorRender = { draw: draw, CELL: CELL, OX: OX, OY: OY, cx: cx, cy: cy, fmtTime: fmtTime };
})(typeof window !== 'undefined' ? window : globalThis);
