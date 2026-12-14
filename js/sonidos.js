(function () {
  'use strict';
  var ctx = null;
  var activo = localStorage.getItem('nv-sfx') !== '0';

  function getCtx() {
    if (!activo) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
    return ctx;
  }

  function nota(c, freq, dur, tipo, vol, delay) {
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = tipo || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  var api = {
    isEnabled: function () { return activo; },
    setEnabled: function (v) {
      activo = !!v;
      try { localStorage.setItem('nv-sfx', activo ? '1' : '0'); } catch (e) {}
      if (activo) api.campana();
    },
    campana: function () {
      var c = getCtx(); if (!c) return;
      var base = 1046.5 + Math.random() * 260;
      nota(c, base, 0.45, 'sine', 0.07, 0);
      nota(c, base * 2, 0.35, 'triangle', 0.03, 0.02);
    },
    destello: function () {
      var c = getCtx(); if (!c) return;
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach(function (f, i) {
        nota(c, f, 0.55, 'sine', 0.055, i * 0.065);
      });
    },
    confeti: function () {
      var c = getCtx(); if (!c) return;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        nota(c, f, 0.5, 'triangle', 0.065, i * 0.07);
      });
      nota(c, 1318.5, 0.8, 'sine', 0.07, 0.3);
    },
    clic: function () {
      var c = getCtx(); if (!c) return;
      nota(c, 740, 0.14, 'sine', 0.04, 0);
    }
  };

  window.NavidadSonidos = api;
})();
