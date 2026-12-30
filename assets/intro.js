(function () {
  // The intro lives only on the feed page (index.html). Anywhere else — e.g. an
  // individual post — there's no #shell, so the script does nothing.
  var shell = document.getElementById('shell');
  if (!shell) return;

  // Prefix intro art with the site baseurl so the pieces resolve under
  // /<baseurl>/assets/img/ on a GitHub Pages project site.
  var BASE = (window.PHAGE_BASE || '') + '/assets/img/';

  // The intro plays on every load; we only remember whether it's been seen
  // before, to shorten the opening freeze on later loads.
  var KEY = 'phage_intro_seen';
  var firstVisit = true;
  try { firstVisit = !localStorage.getItem(KEY); localStorage.setItem(KEY, '1'); } catch (err) {}

  // Reveal the underlying blog and let it scroll.
  function revealPage() {
    document.documentElement.classList.add('revealed');
  }

  var ctx = shell.getContext('2d');
  var W, H, DPR;
  var shattered = false;

  // ---- Load the assets ----
  // PHAGE is five separate letter images, and the "neverend" line below
  // ("in all my fragmented theory") is five separate word images. Each
  // piece is a full-canvas transparent PNG holding one letter/word at its
  // original position, so drawing them at the old placement is unchanged.
  var LETTER_FILES = ['letter_P.png', 'letter_H.png', 'letter_A.png',
                      'letter_G.png', 'letter_E.png'];
  var WORD_FILES = ['word_in.png', 'word_all.png', 'word_my.png',
                    'word_fragmented.png', 'word_theory.png'];

  function makePieces(files, prefix) {
    return files.map(function (src) {
      return { img: new Image(), name: src.replace(prefix, '').replace('.png', '') };
    });
  }
  var letters = makePieces(LETTER_FILES, 'letter_');
  var words = makePieces(WORD_FILES, 'word_');
  var pieces = letters.concat(words);

  // Placement: PHAGE letters (0.231, 0.085); words (0.201, 0.572). The `left`
  // is re-centered per resize (see centerGroupHoriz); `top` is fixed.
  letters.forEach(function (l) { l.left = 0.231; l.top = 0.085; });
  words.forEach(function (w) { w.left = 0.201; w.top = 0.572; });

  var need = pieces.length, loaded = 0;
  function tick() { if (++loaded === need) start(); }
  pieces.forEach(function (p, i) {
    p.img.onload = p.img.onerror = tick;
    p.img.src = BASE + (i < letters.length ? LETTER_FILES[i]
                                           : WORD_FILES[i - letters.length]);
  });

  // Seeded PRNG (mulberry32) so the deconstruction looks randomly chosen but
  // is identical every load. Returns floats in [0, 1).
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ink bounding box as fractions of the image (computed once, downscaled).
  // Used to center each group on the true screen center.
  function computeBBox(img) {
    var maxd = 300;
    var s = Math.min(1, maxd / Math.max(img.naturalWidth, img.naturalHeight));
    var cw = Math.max(1, Math.round(img.naturalWidth * s));
    var ch = Math.max(1, Math.round(img.naturalHeight * s));
    var c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    var cc = c.getContext('2d');
    cc.drawImage(img, 0, 0, cw, ch);
    var d;
    try { d = cc.getImageData(0, 0, cw, ch).data; }
    catch (err) { return { fx: 0, fy: 0, fw: 1, fh: 1 }; }
    var minx = cw, miny = ch, maxx = 0, maxy = 0, found = false;
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        if (d[(y * cw + x) * 4 + 3] > 40) {
          found = true;
          if (x < minx) minx = x;
          if (x > maxx) maxx = x;
          if (y < miny) miny = y;
          if (y > maxy) maxy = y;
        }
      }
    }
    if (!found) return { fx: 0, fy: 0, fw: 1, fh: 1 };
    return { fx: minx / cw, fy: miny / ch,
             fw: (maxx - minx + 1) / cw, fh: (maxy - miny + 1) / ch };
  }

  // Horizontally center a group (PHAGE letters, or the phrase words) on the
  // true screen center. Each piece shares one wide art canvas, and the actual
  // ink sits off-center within it, so we center the union of the pieces' ink
  // bounding boxes rather than the canvas.
  function centerGroupHoriz(group) {
    if (!group.length || !group[0].bbox) return;
    var fx0 = Infinity, fx1 = -Infinity;
    for (var i = 0; i < group.length; i++) {
      var b = group[i].bbox;
      if (b.fx < fx0) fx0 = b.fx;
      if (b.fx + b.fw > fx1) fx1 = b.fx + b.fw;
    }
    var w = Math.min(W * 0.6, 1100);            // same art width as drawImg
    var mid = (fx0 + fx1) / 2;                  // ink center, as a fraction of the art width
    var left = 0.5 - mid * (w / W);             // land that ink center on the screen center
    for (var j = 0; j < group.length; j++) group[j].left = left;
  }

  function drawImg(img, leftPct, topPct) {
    if (!img.naturalWidth) return;
    var w = Math.min(W * 0.6, 1100);
    var h = w * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, W * leftPct, H * topPct, w, h);
  }

  // The finished PHAGE screen: white field with the letters and phrase on it.
  function paintShell() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    for (var w = 0; w < words.length; w++) drawImg(words[w].img, words[w].left, words[w].top);
    for (var i = 0; i < letters.length; i++) drawImg(letters[i].img, letters[i].left, letters[i].top);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    shell.width = W * DPR;
    shell.height = H * DPR;
    shell.style.width = W + 'px';
    shell.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    centerGroupHoriz(letters);
    centerGroupHoriz(words);
    if (!shattered) paintShell();
  }

  function start() {
    pieces.forEach(function (p) { p.bbox = computeBBox(p.img); });
    resize();                 // sizes canvas and paints the completed art
    window.addEventListener('resize', resize);

    // Hold the whole PHAGE on screen for a beat, then scribble it away.
    var HOLD_MS = 700;
    setTimeout(deconstruct, HOLD_MS);
  }

  // One irregular scribble stroke centered on (cx, cy): a short wandering
  // squiggle, randomly rotated, its length/amplitude/width all scaled by
  // `size`. Returns its points, total ink length, and its own line width.
  function makeStroke(cx, cy, size, rng) {
    var ang = rng() * Math.PI * 2;
    var humps = 2 + Math.floor(rng() * 3);          // 2..4 wiggles
    var amp = size * (0.3 + rng() * 0.35);
    var span = size * (0.8 + rng() * 0.8);
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var sub = humps * 2, pts = [], len = 0;
    for (var k = 0; k <= sub; k++) {
      var f = k / sub;
      var lx = (f - 0.5) * span;                    // along the stroke
      var ly = Math.sin(f * Math.PI * humps) * amp; // wiggle across it
      var px = cx + lx * ca - ly * sa;
      var py = cy + lx * sa + ly * ca;
      if (k > 0) len += Math.hypot(px - pts[k - 1][0], py - pts[k - 1][1]);
      pts.push([px, py]);
    }
    return { pts: pts, len: len, lw: size * 1.4 };
  }

  // ---- Deconstruct: scribble the finished screen away to reveal the page ----
  // Snapshot the completed PHAGE screen and lay it down as one opaque layer,
  // reveal the real page behind it, then run irregular scribble strokes over
  // the whole screen as erasers (destination-out). Each stroke punches a
  // transparent, scribble-shaped hole so the posts behind show through. Strokes
  // vary in size and sit on a jittered grid, so the holes look organic and
  // sparse rather than a tidy mesh. Seeded, so the pattern is the same every
  // load; time-based, so it lasts the same wall-clock time on any refresh.
  function deconstruct() {
    shattered = true;

    paintShell();
    var cap = document.createElement('canvas');
    cap.width = shell.width;
    cap.height = shell.height;
    cap.getContext('2d').drawImage(shell, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(cap, 0, 0, W, H);

    revealPage();   // page sits behind the shell, shown through each hole

    var rng = makeRng(0x9e3779b9);
    var G = 44;                      // base spacing of the jittered stroke grid
    var strokes = [];
    for (var y = -G; y < H + G; y += G) {
      for (var x = -G; x < W + G; x += G) {
        var cx = x + (rng() - 0.5) * G * 0.9;
        var cy = y + (rng() - 0.5) * G * 0.9;
        var size = G * (0.8 + rng() * 1.3);         // holes differ in size
        strokes.push(makeStroke(cx, cy, size, rng));
      }
    }
    // Seeded shuffle so the screen erases from scattered spots, not in rows.
    for (var i = strokes.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = strokes[i]; strokes[i] = strokes[j]; strokes[j] = tmp;
    }
    var cum = [], total = 0;
    for (var s = 0; s < strokes.length; s++) { total += strokes[s].len; cum[s] = total; }

    var FREEZE_MS = firstVisit ? 100 : 50;   // opening freeze; shorter on repeat loads
    var DECON_MS = 1800;             // how long the whole screen takes to erase
    var SPEED = total / DECON_MS;    // constant ink px/ms -> fixed wall-clock time
    var ptr = 0;
    var startT = performance.now();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function frame(now) {
      var drawn = SPEED * (now - startT - FREEZE_MS);   // negative during freeze -> no strokes
      ctx.globalCompositeOperation = 'destination-out';
      while (ptr < strokes.length && cum[ptr] <= drawn) {
        var st = strokes[ptr], pt = st.pts;
        ctx.lineWidth = st.lw;
        ctx.beginPath();
        ctx.moveTo(pt[0][0], pt[0][1]);
        for (var k = 1; k < pt.length; k++) ctx.lineTo(pt[k][0], pt[k][1]);
        ctx.stroke();
        ptr++;
      }
      ctx.globalCompositeOperation = 'source-over';
      if (ptr < strokes.length) requestAnimationFrame(frame);
      else { revealPage(); shell.remove(); }
    }
    requestAnimationFrame(frame);
  }
})();
