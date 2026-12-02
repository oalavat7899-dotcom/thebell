/* audio.js: everything is synthesized with WebAudio, so there are no sound files. */
(function () {
  var ac = null, master = null, noiseBuf = null, on = true, cur = null, layer = null, timers = [];

  function ensure() {
    if (ac) return true;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    try { ac = new C(); } catch (e) { return false; }
    master = ac.createGain(); master.gain.value = on ? 0.55 : 0; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function noise(dest, loop) {
    var s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; s.connect(dest); return s;
  }
  function env(g, t, a, peak, d) {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(type, f, t, a, peak, d, dest) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(dest || master);
    env(g, t, a, peak, d); o.start(t); o.stop(t + a + d + 0.05);
    return o;
  }
  function burst(freq, q, kind, t, a, peak, d) {
    var f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = kind; f.frequency.value = freq; f.Q.value = q;
    f.connect(g); g.connect(master);
    var s = noise(f, false); env(g, t, a, peak, d); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
  }

  var MOODS = {
    night:  { drone: [55, 82.4], wind: 500, windGain: 0.07, crickets: true },
    inside: { drone: [49, 73.4], wind: 260, windGain: 0.04, creaks: true },
    dark:   { drone: [46.2, 49.0, 98.6], wind: 180, windGain: 0.05, heart: true },
    ending: { drone: [65.4, 98.0], wind: 700, windGain: 0.03 }
  };

  function stopLayer(l) {
    if (!l) return;
    var t = ac.currentTime;
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setValueAtTime(l.gain.gain.value, t);
    l.gain.gain.linearRampToValueAtTime(0.0001, t + 1.2);
    setTimeout(function () { l.nodes.forEach(function (n) { try { n.stop(); } catch (e) { /* already stopped */ } }); }, 1400);
  }

  function mood(name) {
    if (!ensure() || name === cur) return;
    cur = name;
    timers.forEach(clearInterval); timers = [];
    stopLayer(layer);
    var m = MOODS[name] || MOODS.night, t = ac.currentTime;
    var g = ac.createGain(); g.gain.value = 0.0001; g.connect(master);
    g.gain.linearRampToValueAtTime(1, t + 2);
    var nodes = [];
    m.drone.forEach(function (f, i) {
      var o = ac.createOscillator(), og = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      og.gain.value = 0.11;
      lfo.frequency.value = 0.07 + i * 0.05; lg.gain.value = 0.06;
      lfo.connect(lg); lg.connect(og.gain);
      o.connect(og); og.connect(g); o.start(); lfo.start(); nodes.push(o, lfo);
    });
    var wf = ac.createBiquadFilter(), wg = ac.createGain(), wl = ac.createOscillator(), wlg = ac.createGain();
    wf.type = 'bandpass'; wf.frequency.value = m.wind; wf.Q.value = 0.6;
    wg.gain.value = m.windGain; wl.frequency.value = 0.12; wlg.gain.value = m.windGain * 0.7;
    wl.connect(wlg); wlg.connect(wg.gain);
    var ns = noise(wf, true); wf.connect(wg); wg.connect(g); ns.start(); wl.start(); nodes.push(ns, wl);
    layer = { gain: g, nodes: nodes };

    if (m.crickets) timers.push(setInterval(function () {
      if (!on) return;
      var t0 = ac.currentTime, base = 4200 + Math.random() * 500;
      for (var i = 0; i < 3; i++) tone('sine', base, t0 + i * 0.09, 0.005, 0.012, 0.05);
    }, 1700));
    if (m.heart) timers.push(setInterval(function () {
      if (!on) return;
      var t0 = ac.currentTime;
      tone('sine', 52, t0, 0.01, 0.22, 0.16); tone('sine', 46, t0 + 0.24, 0.01, 0.16, 0.18);
    }, 1500));
    if (m.creaks) timers.push(setInterval(function () {
      if (on && Math.random() < 0.5) sfx('creak');
    }, 7000));
  }

  function sfx(name) {
    if (!ensure() || !on) return;
    var t = ac.currentTime;
    switch (name) {
      case 'blip':   tone('square', 520 + Math.random() * 120, t, 0.002, 0.018, 0.03); break;
      case 'step':   burst(380, 0.8, 'lowpass', t, 0.003, 0.09, 0.07); break;
      case 'click':  tone('square', 340, t, 0.002, 0.04, 0.04); break;
      case 'pickup': tone('triangle', 660, t, 0.005, 0.1, 0.18); tone('triangle', 990, t + 0.11, 0.005, 0.1, 0.3); break;
      case 'door':   burst(220, 1.2, 'lowpass', t, 0.02, 0.18, 0.3); tone('sawtooth', 95, t, 0.05, 0.05, 0.4); break;
      case 'creak': {
        var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(70, t + 0.9);
        f.type = 'lowpass'; f.frequency.value = 500; o.connect(f); f.connect(g); g.connect(master);
        env(g, t, 0.1, 0.05, 0.9); o.start(t); o.stop(t + 1.1); break;
      }
      case 'bell':
        [1, 2.4, 3.1, 4.2, 5.4].forEach(function (k, i) { tone('sine', 196 * k, t, 0.004, 0.2 / (i + 1), 3.5 - i * 0.4); });
        break;
      case 'whisper': burst(2600, 3, 'bandpass', t, 0.8, 0.07, 1.6); burst(1800, 4, 'bandpass', t + 0.4, 0.6, 0.05, 1.4); break;
      case 'scare':
        burst(900, 0.5, 'bandpass', t, 0.01, 0.3, 0.7); tone('sawtooth', 58, t, 0.01, 0.2, 0.9); tone('sawtooth', 61.5, t, 0.01, 0.2, 0.9);
        break;
      case 'match': burst(3200, 0.8, 'highpass', t, 0.01, 0.1, 0.35); break;
      case 'unlock': tone('square', 300, t, 0.003, 0.06, 0.06); tone('square', 460, t + 0.1, 0.003, 0.06, 0.12); break;
    }
  }

  window.G.audio = {
    start: function () { if (ensure() && ac.state === 'suspended') ac.resume(); },
    toggle: function () {
      on = !on; if (ensure()) master.gain.setTargetAtTime(on ? 0.55 : 0, ac.currentTime, 0.05);
      return on;
    },
    mood: mood,
    sfx: sfx
  };
})();
