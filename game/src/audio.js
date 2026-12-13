// Procedural WebAudio: twin blips (cyan high, pink low), key chime, door
// thud, pad shimmer, win arpeggio. No audio files, no network.
(function (root) {
  'use strict';
  var ctx = null, muted = false;
  function ensure() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  root.MirrorAudio = {
    unlock: ensure,
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    step: function () { tone(660, 0.05, 'triangle', 0.03); tone(440, 0.05, 'triangle', 0.03); },
    bump: function () { tone(140, 0.09, 'square', 0.05, 90); },
    key: function (pink) { tone(pink ? 880 : 1175, 0.16, 'sine', 0.1); tone(pink ? 1320 : 1760, 0.2, 'sine', 0.07); },
    lock: function () { tone(523, 0.14, 'triangle', 0.1); tone(784, 0.22, 'triangle', 0.1); },
    pad: function () { tone(392, 0.25, 'sine', 0.09, 1047); },
    desync: function () { tone(220, 0.18, 'sawtooth', 0.04, 165); },
    win: function () {
      [523, 659, 784, 1047, 1319].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.28, 'triangle', 0.11); }, i * 95);
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
