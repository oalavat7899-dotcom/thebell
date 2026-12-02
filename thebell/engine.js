/* engine.js: pixel stage, walking, hotspots, dialogue, inventory, save. */
var G = (function () {
  var W = 320, H = 200;
  var G = { W: W, H: H, scenes: {}, items: {}, S: null, t: 0 };
  var cv, ctx, el = {}, bgCache = {}, hover = null, lastT = 0;
  var SAVE_KEY = 'rakhang-save-v1', END_KEY = 'rakhang-endings-v1';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small helpers ---------- */
  function store(op, key, val) {
    try {
      if (op === 'get') return window.localStorage.getItem(key);
      if (op === 'set') window.localStorage.setItem(key, val);
      if (op === 'del') window.localStorage.removeItem(key);
    } catch (e) { /* storage may be blocked */ }
    return null;
  }
  G.rect = function (c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  G.disc = function (c, cx, cy, r, col) {
    c.fillStyle = col;
    for (var y = -r; y <= r; y++) {
      var w = Math.floor(Math.sqrt(r * r - y * y));
      c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
    }
  };
  G.makeCanvas = function (w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    return c;
  };
  G.makeSprite = function (rows, pal) {
    var c = G.makeCanvas(rows[0].length, rows.length), x = c.getContext('2d');
    for (var y = 0; y < rows.length; y++) {
      for (var i = 0; i < rows[y].length; i++) {
        var ch = rows[y].charAt(i);
        if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); }
      }
    }
    return c;
  };
  G.has = function (id) { return G.S.inv.indexOf(id) >= 0; };
  G.flag = function (k, v) { if (v === undefined) return G.S.flags[k]; G.S.flags[k] = v; return v; };
  G.sfx = function (name) { if (G.audio && G.audio.sfx) G.audio.sfx(name); };

  /* ---------- state ---------- */
  function fresh() {
    return { scene: 'courtyard', px: 150, py: 168, dir: 1, target: null, pending: null, walking: false,
             phase: 0, inv: [], sel: null, flags: {}, visited: {}, talk: false, fade: null };
  }

  /* ---------- dialogue ---------- */
  var dq = [], dcb = null, dFull = '', dShown = 0, dWho = '', dDone = true, dChoices = null;

  function setDlg() {
    el.who.textContent = dWho;
    el.txt.textContent = dFull.slice(0, dShown);
  }
  function nextLine() {
    el.choices.innerHTML = '';
    if (!dq.length) {
      G.S.talk = false; el.more.hidden = true;
      var cb = dcb; dcb = null;
      if (cb) cb();
      return;
    }
    var l = dq.shift(), i = l.indexOf('|');
    dWho = i > 0 && i < 14 ? l.slice(0, i) : '';
    dFull = i > 0 && i < 14 ? l.slice(i + 1) : l;
    dShown = 0; dDone = false; el.more.hidden = true;
    G.sfx(dWho ? 'blip' : 'none');
    setDlg();
  }
  G.say = function (lines, cb) {
    dq = (typeof lines === 'string' ? [lines] : lines).slice();
    dcb = cb || null; G.S.talk = true; G.S.target = null; G.S.pending = null;
    nextLine();
  };
  G.ask = function (prompt, opts) {
    G.S.talk = true; G.S.target = null; G.S.pending = null;
    dq = []; dcb = null; dWho = ''; dFull = prompt || ''; dShown = dFull.length; dDone = true;
    setDlg(); el.more.hidden = true; el.choices.innerHTML = '';
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = o.t;
      b.addEventListener('click', function (e) {
        e.stopPropagation(); el.choices.innerHTML = ''; G.S.talk = false;
        G.sfx('click'); if (o.fn) o.fn();
      });
      el.choices.appendChild(b);
    });
  };
  function advance() {
    if (!G.S.talk || el.choices.children.length) return;
    if (!dDone) { dShown = dFull.length; dDone = true; setDlg(); el.more.hidden = false; return; }
    nextLine();
  }
  function tickDlg(dt) {
    if (dDone || !G.S.talk) return;
    dShown += dt * 48;
    if (dShown >= dFull.length) { dShown = dFull.length; dDone = true; el.more.hidden = false; }
    var n = Math.floor(dShown);
    el.txt.textContent = dFull.slice(0, n);
    if (dWho && n % 3 === 0 && n !== tickDlg.last) { tickDlg.last = n; G.sfx('blip'); }
  }

  /* ---------- inventory ---------- */
  function renderInv() {
    el.inv.innerHTML = '';
    for (var i = 0; i < 6; i++) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'slot';
      var id = G.S.inv[i];
      if (id && G.items[id]) {
        var cc = document.createElement('canvas'); cc.width = 16; cc.height = 16;
        var x = cc.getContext('2d'); x.imageSmoothingEnabled = false;
        if (G.items[id].icon) x.drawImage(G.items[id].icon, 0, 0);
        b.appendChild(cc);
        var s = document.createElement('span'); s.textContent = G.items[id].name; b.appendChild(s);
        if (G.S.sel === id) b.classList.add('on');
        b.setAttribute('aria-pressed', G.S.sel === id ? 'true' : 'false');
        (function (iid) {
          b.addEventListener('click', function () {
            if (G.S.talk || G.S.fade) return;
            if (G.S.sel === iid) { G.S.sel = null; }
            else {
              G.S.sel = iid; G.sfx('click');
              if (G.items[iid].examine) { /* first tap selects; hint in label */ }
            }
            renderInv(); label();
          });
        })(id);
      } else { b.disabled = true; b.textContent = '-'; }
      el.inv.appendChild(b);
    }
  }
  G.give = function (id, msg, cb) {
    if (!G.has(id)) G.S.inv.push(id);
    G.sfx('pickup'); renderInv();
    G.say(msg || ('ได้ ' + G.items[id].name + ' มาแล้ว'), cb);
  };
  G.take = function (id) {
    G.S.inv = G.S.inv.filter(function (x) { return x !== id; });
    if (G.S.sel === id) G.S.sel = null;
    renderInv(); label();
  };

  /* ---------- scenes ---------- */
  function scene() { return G.scenes[G.S.scene]; }
  function hotspots() {
    return scene().hotspots.filter(function (h) { return !h.show || h.show(G.S); });
  }
  function hitTest(p) {
    var hs = hotspots();
    for (var i = hs.length - 1; i >= 0; i--) {
      var r = hs[i].r;
      if (p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3]) return hs[i];
    }
    return null;
  }
  function bg() {
    var sc = scene(), key = G.S.scene + ':' + (sc.bgKey ? sc.bgKey(G.S) : '');
    if (!bgCache[key]) {
      var c = G.makeCanvas(W, H);
      sc.paint(c.getContext('2d'), G.S);
      bgCache[key] = c;
    }
    return bgCache[key];
  }
  G.go = function (id, x, y, dir) {
    if (G.S.fade) return;
    G.S.fade = { a: 0, dir: 1, id: id, x: x, y: y, face: dir };
    G.S.target = null; G.S.pending = null; G.sfx('door');
  };
  function enterScene(id, x, y, face) {
    G.S.scene = id; G.S.px = x; G.S.py = y; if (face) G.S.dir = face;
    G.S.target = null; G.S.pending = null; hover = null;
    var first = !G.S.visited[id]; G.S.visited[id] = true;
    var sc = scene();
    if (G.audio && G.audio.mood) G.audio.mood(sc.mood || 'night');
    if (sc.enter) sc.enter(first);
    store('set', SAVE_KEY, JSON.stringify(pack()));
  }

  /* ---------- player ---------- */
  var SPEED = 62;
  function updatePlayer(dt) {
    var S = G.S;
    if (S.talk || S.fade) { S.walking = false; return; }
    if (!S.target) { S.walking = false; return; }
    var dx = S.target.x - S.px, dy = S.target.y - S.py, d = Math.sqrt(dx * dx + dy * dy), st = SPEED * dt;
    if (d <= st) {
      S.px = S.target.x; S.py = S.target.y; S.target = null; S.walking = false;
      var h = S.pending; S.pending = null;
      if (h) interact(h);
    } else {
      var before = Math.floor(S.phase);
      S.px += dx / d * st; S.py += dy / d * st; S.walking = true;
      if (Math.abs(dx) > 0.5) S.dir = dx > 0 ? 1 : -1;
      S.phase += st * 0.11;
      if (Math.floor(S.phase) !== before) G.sfx('step');
    }
  }
  function drawPlayer(c) {
    var S = G.S, fr = G.sprites ? G.sprites.player : null;
    if (!fr) return;
    var f = fr.idle;
    if (S.walking) f = (Math.floor(S.phase) % 2) ? fr.walkA : fr.walkB;
    var bob = S.walking ? (Math.floor(S.phase * 2) % 2) : (Math.floor(G.t * 1.6) % 2 && 0);
    var w = f.width, h = f.height;
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fillRect(Math.round(S.px - 8), Math.round(S.py - 1), 16, 2);
    c.save(); c.translate(Math.round(S.px), Math.round(S.py - h - bob));
    if (S.dir < 0) { c.scale(-1, 1); c.drawImage(f, -w / 2, 0); } else { c.drawImage(f, -w / 2, 0); }
    c.restore();
  }

  /* ---------- interaction ---------- */
  function interact(h) {
    var sel = G.S.sel;
    if (sel) {
      var u = h.use && h.use[sel];
      if (u) { u(); return; }
      G.say('ใช้' + G.items[sel].name + 'กับ' + h.name + 'ไม่ได้ผล');
      return;
    }
    if (h.go) { G.go(h.go[0], h.go[1], h.go[2], h.go[3]); return; }
    if (h.look) h.look();
  }
  function pt(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function label() {
    var S = G.S;
    if (hover) el.lab.textContent = (S.sel ? 'ใช้' + G.items[S.sel].name + 'กับ' : '') + hover.name;
    else el.lab.textContent = S.sel ? 'ถือ' + G.items[S.sel].name + ' คลิกวัตถุเพื่อใช้' : 'คลิกพื้นเพื่อเดิน คลิกวัตถุเพื่อสำรวจ';
  }
  function onMove(e) {
    if (G.S.talk || G.S.fade) { hover = null; return; }
    hover = hitTest(pt(e));
    cv.style.cursor = hover ? 'pointer' : 'default';
    label();
  }
  function onClick(e) {
    if (G.S.talk) { advance(); return; }
    if (G.S.fade || el.title.style.display !== 'none') return;
    var p = pt(e), h = hitTest(p), w = scene().walk;
    if (h) {
      G.S.pending = h;
      var st = h.stand || [p.x, p.y];
      G.S.target = { x: Math.max(w.x0, Math.min(w.x1, st[0])), y: Math.max(w.y0, Math.min(w.y1, st[1])) };
    } else {
      G.S.pending = null;
      G.S.target = { x: Math.max(w.x0, Math.min(w.x1, p.x)), y: Math.max(w.y0, Math.min(w.y1, p.y)) };
    }
  }

  /* ---------- darkness (stepped, pixel-crisp) ---------- */
  var lightC = null;
  function drawDark(c, sc) {
    var L = sc.light ? sc.light(G.S) : null;
    if (!L) return;
    if (!lightC) lightC = G.makeCanvas(W, H);
    var l = lightC.getContext('2d');
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
    l.fillStyle = 'rgba(2,3,8,' + (L.dark === undefined ? 0.94 : L.dark) + ')'; l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out';
    var srcs = L.sources || [];
    var flick = reduce ? 0 : (Math.floor(G.t * 9) % 3) - 1;
    srcs.forEach(function (s) {
      var r = s.r + (s.flicker ? flick : 0);
      [1, 0.72, 0.46].forEach(function (k, i) {
        G.disc(l, s.x, s.y, Math.round(r * k), 'rgba(0,0,0,' + (i === 0 ? 0.3 : 0.4) + ')');
      });
    });
    c.drawImage(lightC, 0, 0);
  }

  /* ---------- frame ---------- */
  function frame(now) {
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    G.t = reduce ? 0 : now / 1000;
    var S = G.S;
    if (S) {
      if (S.fade) {
        var f = S.fade;
        f.a += dt * 4 * f.dir;
        if (f.dir > 0 && f.a >= 1) { f.a = 1; f.dir = -1; enterScene(f.id, f.x, f.y, f.face); }
        else if (f.dir < 0 && f.a <= 0) S.fade = null;
      }
      updatePlayer(dt); tickDlg(dt);
      var sc = scene();
      ctx.drawImage(bg(), 0, 0);
      if (sc.fx) sc.fx(ctx, G.t, S);
      if (sc.props) sc.props(ctx, G.t, S);
      drawPlayer(ctx);
      if (sc.over) sc.over(ctx, G.t, S);
      drawDark(ctx, sc);
      if (hover && !S.talk && !S.fade) {
        var r = hover.r; ctx.fillStyle = 'rgba(226,168,75,.95)';
        [[r[0], r[1]], [r[0] + r[2] - 3, r[1]], [r[0], r[1] + r[2 + 1] - 1], [r[0] + r[2] - 3, r[1] + r[3] - 1]].forEach(function (q) {
          ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 3, 1);
        });
        var xs = [r[0], r[0] + r[2] - 1], ys = [r[1], r[1] + r[3] - 3];
        xs.forEach(function (x) { ys.forEach(function (y) { ctx.fillRect(Math.round(x), Math.round(y), 1, 3); }); });
      }
      if (S.fade) { ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0, Math.min(1, S.fade.a)) + ')'; ctx.fillRect(0, 0, W, H); }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- save / load / overlays ---------- */
  function pack() {
    var S = G.S;
    return { scene: S.scene, px: S.px, py: S.py, dir: S.dir, inv: S.inv, flags: S.flags, visited: S.visited };
  }
  G.save = function (quiet) {
    store('set', SAVE_KEY, JSON.stringify(pack()));
    if (!quiet) { G.sfx('click'); el.lab.textContent = 'เซฟเกมแล้ว'; setTimeout(label, 1600); }
    refreshTitle();
  };
  function load() {
    var raw = store('get', SAVE_KEY); if (!raw) return false;
    try {
      var d = JSON.parse(raw), S = fresh();
      S.scene = G.scenes[d.scene] ? d.scene : 'courtyard';
      S.px = d.px; S.py = d.py; S.dir = d.dir || 1; S.inv = d.inv || []; S.flags = d.flags || {}; S.visited = d.visited || {};
      G.S = S; return true;
    } catch (e) { return false; }
  }
  function refreshTitle() {
    var b = document.getElementById('btnLoad');
    if (b) b.disabled = !store('get', SAVE_KEY);
  }
  function startGame(useSave) {
    if (G.audio && G.audio.start) G.audio.start();
    bgCache = {};
    if (useSave && load()) { /* loaded */ } else { G.S = fresh(); store('del', SAVE_KEY); }
    el.title.style.display = 'none';
    renderInv(); label();
    var S = G.S, sc = scene();
    if (G.audio && G.audio.mood) G.audio.mood(sc.mood || 'night');
    if (!S.visited[S.scene]) { S.visited[S.scene] = true; if (sc.enter) sc.enter(true); }
    else if (sc.resume) sc.resume();
  }
  G.ending = function (title, text, tag) {
    var seen = {};
    try { seen = JSON.parse(store('get', END_KEY) || '{}'); } catch (e) { seen = {}; }
    if (tag) { seen[tag] = true; store('set', END_KEY, JSON.stringify(seen)); }
    var n = Object.keys(seen).length;
    G.S.talk = true;
    el.title.style.display = 'flex';
    el.title.innerHTML = '<h1></h1><p></p><p class="note"></p>';
    el.title.children[0].textContent = title;
    el.title.children[1].textContent = text;
    el.title.children[2].textContent = 'ตอนจบที่พบแล้ว ' + n + ' แบบ';
    var b = document.createElement('button'); b.className = 'btn main'; b.type = 'button'; b.textContent = 'กลับหน้าหลัก';
    b.addEventListener('click', function () { location.reload(); });
    el.title.appendChild(b);
    if (G.audio && G.audio.mood) G.audio.mood('ending');
  };

  G.boot = function () {
    cv = document.getElementById('cv'); ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ['lab', 'who', 'txt', 'choices', 'more', 'inv', 'title'].forEach(function (k) { el[k] = document.getElementById(k); });
    G.S = fresh();
    if (G.buildArt) G.buildArt();
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', function () { hover = null; label(); });
    cv.addEventListener('click', onClick);
    document.getElementById('dlg').addEventListener('click', advance);
    document.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { if (G.S && G.S.talk) { e.preventDefault(); advance(); } }
      if (e.key === 'Escape' && G.S && G.S.sel) { G.S.sel = null; renderInv(); label(); }
    });
    document.getElementById('btnNew').addEventListener('click', function () { startGame(false); });
    document.getElementById('btnLoad').addEventListener('click', function () { startGame(true); });
    document.getElementById('btnSave').addEventListener('click', function () { if (el.title.style.display === 'none') G.save(); });
    var sb = document.getElementById('btnSound');
    sb.addEventListener('click', function () {
      var on = G.audio && G.audio.toggle ? G.audio.toggle() : false;
      sb.textContent = 'เสียง: ' + (on ? 'เปิด' : 'ปิด'); sb.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    refreshTitle();
    requestAnimationFrame(function (n) { lastT = n; frame(n); });
  };
  return G;
})();
