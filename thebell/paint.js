/* paint.js: static backgrounds and animated effects for the three temple scenes (320x200 pixels). */
var P = (function () {
  var R = function (c, x, y, w, h, col) { G.rect(c, x, y, w, h, col); };
  var D = function (c, x, y, r, col) { G.disc(c, x, y, r, col); };
  var P = {};

  /* deterministic pseudo random so the pixels never change between repaints */
  function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  function sky(c) {
    var bands = ['#060914', '#080d1a', '#0b1222', '#0e182c', '#122038', '#172845', '#1d3050'];
    bands.forEach(function (b, i) { R(c, 0, i * 16, 320, 16, b); });
    /* dither between bands */
    for (var i = 1; i < bands.length; i++) {
      for (var x = 0; x < 320; x += 2) R(c, x + (i % 2), i * 16 - 1, 1, 1, bands[i]);
    }
    var r = rng(7);
    for (var s = 0; s < 70; s++) {
      var sx = Math.floor(r() * 320), sy = Math.floor(r() * 80);
      R(c, sx, sy, 1, 1, s % 7 === 0 ? '#ffffff' : '#9fb0d0');
    }
    D(c, 262, 30, 12, '#1d2c4c'); D(c, 262, 30, 10, '#d9d6b8'); D(c, 266, 27, 2, '#bdb998'); D(c, 258, 35, 3, '#c7c3a2');
  }
  function treeline(c, color, base, amp, seed) {
    var r = rng(seed);
    for (var x = 0; x < 320; x += 4) {
      var h = Math.round(amp * (0.5 + 0.5 * Math.sin(x / 23 + seed)) + r() * 4);
      R(c, x, base - h, 4, h + 40, color);
    }
  }
  function stoneFloor(c, y0, base, dark, seed) {
    R(c, 0, y0, 320, 200 - y0, base);
    var r = rng(seed);
    for (var y = y0; y < 200; y += 12) {
      R(c, 0, y, 320, 1, dark);
      for (var x = ((y / 12) % 2) * 20; x < 320; x += 40) R(c, x, y, 1, 12, dark);
    }
    for (var i = 0; i < 90; i++) R(c, Math.floor(r() * 320), y0 + Math.floor(r() * (200 - y0)), 2, 1, dark);
  }
  function thaiRoof(c, x, y, w, col, edge) {
    /* stepped gable roof with a curled tip, the way a sala or bell tower looks in silhouette */
    for (var i = 0; i < 12; i++) {
      var inset = i * 2;
      R(c, x + inset, y + i * 2, w - inset * 2, 2, i % 3 === 0 ? edge : col);
    }
    R(c, x + w / 2 - 1, y - 8, 2, 8, edge);
  }

  /* ---------------- courtyard ---------------- */
  P.courtyard = function (c, S) {
    sky(c);
    treeline(c, '#09131a', 112, 14, 3);
    treeline(c, '#0b1a20', 124, 9, 11);
    stoneFloor(c, 128, '#222f33', '#172226', 5);

    /* banyan tree, left */
    R(c, 22, 88, 20, 66, '#1c130f'); R(c, 18, 140, 28, 14, '#1c130f'); R(c, 26, 92, 4, 50, '#2a1c14');
    [[32, 60, 34], [14, 72, 22], [52, 70, 22], [34, 40, 22], [8, 54, 14]].forEach(function (d) { D(c, d[0], d[1], d[2], '#0e2220'); });
    [[28, 52, 14], [44, 66, 10], [18, 70, 9]].forEach(function (d) { D(c, d[0], d[1], d[2], '#143230'); });
    for (var i = 0; i < 9; i++) R(c, 8 + i * 6, 88 + (i % 3) * 4, 1, 22 + (i % 4) * 5, '#0b1b19');

    /* stupa (chedi) */
    var sx = 112;
    R(c, sx - 34, 118, 68, 10, '#5d5e55'); R(c, sx - 28, 110, 56, 8, '#74756a'); R(c, sx - 22, 103, 44, 7, '#8a8b7e');
    for (var y = 0; y < 38; y++) {
      var w = Math.round(20 * Math.sin((y / 38) * Math.PI * 0.62 + 0.55));
      R(c, sx - w, 104 - y, w * 2, 1, y % 2 ? '#9c9d8c' : '#a8a998');
      R(c, sx + Math.round(w * 0.35), 104 - y, Math.round(w * 0.65), 1, '#6e6f62');
    }
    R(c, sx - 8, 62, 16, 4, '#8a8b7e'); R(c, sx - 6, 58, 12, 4, '#9c9d8c'); R(c, sx - 4, 54, 8, 4, '#8a8b7e');
    R(c, sx - 2, 38, 4, 16, '#b8a35a'); R(c, sx - 1, 30, 2, 8, '#b8a35a'); R(c, sx, 24, 1, 6, '#d8c46e');
    R(c, sx - 3, 104, 6, 12, '#2a2a2a');

    /* temple gate (locked) */
    R(c, 152, 100, 10, 40, '#4a4a46'); R(c, 188, 100, 10, 40, '#4a4a46');
    R(c, 150, 96, 14, 6, '#5c5c56'); R(c, 186, 96, 14, 6, '#5c5c56');
    R(c, 162, 100, 26, 3, '#38382f');
    if (!(S.flags && S.flags.gateOpen)) {
      R(c, 162, 108, 26, 28, '#15140f');
      for (var g = 0; g < 7; g++) R(c, 164 + g * 4, 108, 2, 28, '#3b3a30');
      R(c, 162, 120, 26, 2, '#6a6558'); R(c, 162, 126, 26, 2, '#6a6558');
      R(c, 172, 122, 6, 8, '#8c6d2f'); R(c, 173, 119, 4, 3, '#8c6d2f'); R(c, 174, 125, 2, 3, '#1a1206');
    } else {
      R(c, 162, 104, 26, 36, '#1d2c4c');
      R(c, 150, 100, 4, 42, '#2a2a28');
    }

    /* bell tower, right */
    R(c, 222, 98, 4, 42, '#3b2a1e'); R(c, 250, 98, 4, 42, '#3b2a1e'); R(c, 222, 92, 32, 5, '#4b3626');
    thaiRoof(c, 214, 70, 48, '#2b2029', '#463247');
    R(c, 236, 97, 2, 6, '#7a6a3a'); R(c, 233, 103, 8, 2, '#7a6a3a');
    R(c, 232, 105, 12, 14, '#8c7a3c'); R(c, 230, 117, 16, 4, '#a89448'); R(c, 234, 107, 3, 9, '#b8a458');

    /* offering table */
    R(c, 150, 143, 40, 4, '#5a3d27'); R(c, 152, 147, 3, 12, '#3f2a1b'); R(c, 185, 147, 3, 12, '#3f2a1b');
    R(c, 156, 138, 6, 5, '#b9422f'); R(c, 170, 136, 3, 7, '#7e6a3a'); R(c, 177, 138, 4, 5, '#d9a441');
    if (!(S.flags && S.flags.candleTaken)) { R(c, 164, 135, 3, 8, '#ece4d0'); R(c, 164, 133, 3, 2, '#e8782e'); }

    /* path, foreground stones */
    var r = rng(21);
    for (var k = 0; k < 14; k++) R(c, 10 + Math.floor(r() * 300), 170 + Math.floor(r() * 26), 8, 2, '#161f23');
  };
  P.courtyardFx = function (c, t, S) {
    /* drifting ground fog */
    for (var i = 0; i < 5; i++) {
      var x = ((t * (4 + i * 2) + i * 70) % 400) - 60;
      c.fillStyle = 'rgba(170,190,210,' + (0.05 + 0.02 * (i % 2)) + ')';
      c.fillRect(Math.round(x), 150 + i * 9, 90, 4);
    }
    /* swaying bell */
    var sw = Math.round(Math.sin(t * 1.4) * (S.flags && S.flags.bellRang ? 2 : 1));
    c.fillStyle = '#8c7a3c'; c.fillRect(236 + sw, 105, 1, 1);
  };

  /* ---------------- sala ---------------- */
  P.sala = function (c, S) {
    R(c, 0, 0, 320, 200, '#1a1210');
    for (var x = 0; x < 320; x += 10) R(c, x, 0, 1, 124, '#120c0a');
    for (var y = 0; y < 124; y += 20) R(c, 0, y, 320, 1, '#120c0a');
    R(c, 0, 118, 320, 8, '#2b1d14');
    /* floor planks */
    R(c, 0, 126, 320, 74, '#3a2819');
    for (var f = 0; f < 74; f += 9) R(c, 0, 126 + f, 320, 1, '#2a1c11');
    var r = rng(4);
    for (var j = 0; j < 40; j++) R(c, Math.floor(r() * 320), 128 + Math.floor(r() * 70), 12, 1, '#2f2014');
    /* window with moon */
    R(c, 214, 28, 62, 64, '#2b1d14'); R(c, 218, 32, 54, 56, '#0e1830');
    for (var s = 0; s < 14; s++) R(c, 220 + ((s * 17) % 50), 34 + ((s * 11) % 50), 1, 1, '#9fb0d0');
    D(c, 256, 48, 6, '#d9d6b8'); R(c, 243, 32, 2, 56, '#2b1d14'); R(c, 218, 58, 54, 2, '#2b1d14');
    /* monk's seat platform */
    R(c, 30, 98, 78, 28, '#4a3220'); R(c, 30, 98, 78, 3, '#6b4a30'); R(c, 40, 78, 58, 22, '#7a2f26'); R(c, 40, 78, 58, 3, '#a8442f');
    R(c, 48, 86, 42, 12, '#8a3a2d');
    /* cabinet */
    R(c, 128, 54, 56, 72, '#4a3220'); R(c, 132, 58, 22, 64, '#35241a'); R(c, 158, 58, 22, 64, '#35241a');
    R(c, 150, 88, 3, 6, '#b8a35a'); R(c, 158, 88, 3, 6, '#b8a35a');
    R(c, 124, 50, 64, 5, '#5a3d27');
    /* old radio on low table */
    R(c, 270, 108, 36, 5, '#5a3d27'); R(c, 274, 113, 4, 14, '#3f2a1b'); R(c, 298, 113, 4, 14, '#3f2a1b');
    R(c, 274, 90, 26, 18, '#6b4a30'); R(c, 277, 93, 12, 12, '#2b2118'); R(c, 292, 94, 5, 5, '#c9a24a'); R(c, 292, 101, 5, 3, '#9a8a50');
    for (var g = 0; g < 4; g++) R(c, 279, 95 + g * 3, 8, 1, '#4a3d2a');
    /* framed photo on the wall */
    if (!(S.flags && S.flags.photoTaken)) {
      R(c, 100, 36, 20, 24, '#6b4a30'); R(c, 103, 39, 14, 18, '#bdb59f'); R(c, 106, 44, 3, 5, '#3a3a44'); R(c, 111, 44, 3, 5, '#3a3a44');
      R(c, 106, 50, 3, 5, '#e8e2d0'); R(c, 111, 50, 3, 5, '#e8e2d0');
    }
    /* doorway to courtyard, left side */
    R(c, 0, 40, 22, 86, '#0b1120'); R(c, 0, 40, 4, 86, '#2b1d14'); R(c, 20, 40, 3, 86, '#2b1d14');
  };
  P.salaFx = function (c, t, S) {
    c.fillStyle = 'rgba(180,200,230,0.06)';
    c.fillRect(218, 88, 54, 8); c.fillRect(200, 96, 70, 6); c.fillRect(180, 104, 86, 6);
  };

  /* ---------------- ubosot (ordination hall) ---------------- */
  P.ubosot = function (c, S) {
    R(c, 0, 0, 320, 200, '#241817');
    for (var x = 0; x < 320; x += 16) R(c, x, 0, 1, 130, '#1a100f');
    /* murals */
    [[20, 40, '#5b3a2a'], [64, 44, '#2f4a4a'], [236, 40, '#5b3a2a'], [276, 44, '#2f4a4a']].forEach(function (m) {
      R(c, m[0], m[1], 30, 54, '#161010'); R(c, m[0] + 2, m[1] + 2, 26, 50, m[2]);
      D(c, m[0] + 15, m[1] + 16, 5, '#d4b27a'); R(c, m[0] + 9, m[1] + 22, 12, 22, '#a8762a');
    });
    /* pillars */
    R(c, 2, 0, 12, 130, '#7a2f26'); R(c, 306, 0, 12, 130, '#7a2f26'); R(c, 2, 0, 3, 130, '#a8442f'); R(c, 306, 0, 3, 130, '#a8442f');
    /* floor */
    R(c, 0, 130, 320, 70, '#3a2a22');
    for (var y = 130; y < 200; y += 14) R(c, 0, y, 320, 1, '#2a1c16');
    R(c, 70, 138, 180, 50, '#6e1f24'); R(c, 74, 142, 172, 42, '#8a2a2d');
    for (var i = 0; i < 17; i++) R(c, 78 + i * 10, 146, 2, 34, '#6e1f24');
    /* altar and the Buddha statue */
    R(c, 118, 100, 84, 30, '#5a3d27'); R(c, 114, 96, 92, 6, '#b8a35a'); R(c, 122, 108, 76, 3, '#b8a35a');
    R(c, 128, 114, 64, 16, '#35241a');
    R(c, 128, 82, 64, 14, '#b8a35a'); R(c, 136, 62, 48, 22, '#c9b36a'); R(c, 146, 40, 28, 24, '#d8c46e');
    D(c, 160, 36, 11, '#d8c46e'); R(c, 158, 20, 4, 8, '#d8c46e'); R(c, 156, 24, 8, 3, '#b8a35a');
    R(c, 155, 34, 3, 2, '#1a1206'); R(c, 162, 34, 3, 2, '#1a1206'); R(c, 157, 40, 6, 1, '#7a5a20');
    R(c, 140, 70, 12, 14, '#b8a35a'); R(c, 168, 70, 12, 14, '#b8a35a');
    /* holder where the candle goes */
    R(c, 106, 118, 8, 12, '#8c6d2f'); R(c, 104, 128, 12, 3, '#a89448');
    if (S.flags && S.flags.candleLit) { R(c, 108, 106, 4, 12, '#ece4d0'); }
    else if (S.flags && S.flags.candlePlaced) { R(c, 108, 108, 4, 10, '#ece4d0'); }
    /* back door to courtyard */
    R(c, 296, 56, 22, 74, '#0b1120'); R(c, 292, 52, 4, 78, '#4a3220');
  };
  P.ubosotFx = function (c, t, S) {
    if (S.flags && S.flags.candleLit) {
      var f = Math.floor(t * 8) % 3;
      c.fillStyle = '#f0cf5a'; c.fillRect(109, 102 - (f === 1 ? 1 : 0), 2, 4);
      c.fillStyle = '#e8782e'; c.fillRect(109, 105, 2, 2);
    }
  };

  P.hotspots = {};
  return P;
})();
