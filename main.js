/* ==========================================================================
   THE TIME MACHINE — 26 Years, One Journey
   Vanilla JavaScript. No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Settings ---------- */
  var CONFIG = {
    weddingDate: new Date(2000, 11, 13, 0, 0, 0), // 13 December 2000 (months are 0-based)
    // To use your own song instead of the generated ambient score, put an
    // .mp3 in assets/audio/ and write its path here, e.g. 'assets/audio/our-song.mp3'
    musicFile: ''
  };

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ==========================================================================
     1. VINTAGE CLOCK
     ========================================================================== */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  var clockSvg = $('.clock');
  var face = $('.clock__face');
  var hands = {
    h: $('.clock__hand--hour'),
    m: $('.clock__hand--minute'),
    s: $('.clock__hand--second')
  };

  (function buildFace() {
    el('circle', { cx: 200, cy: 200, r: 196, 'stroke-width': .6 }, face);
    el('circle', { cx: 200, cy: 200, r: 188, 'stroke-width': 1 }, face);
    el('circle', { cx: 200, cy: 200, r: 124, 'stroke-width': .4, 'stroke-dasharray': '1 5' }, face);
    el('circle', { cx: 200, cy: 200, r: 30, 'stroke-width': .5 }, face);
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, major = i % 5 === 0;
      var r1 = 184, r2 = major ? 168 : 177;
      el('line', {
        class: 'tick',
        x1: 200 + Math.sin(a) * r1, y1: 200 - Math.cos(a) * r1,
        x2: 200 + Math.sin(a) * r2, y2: 200 - Math.cos(a) * r2,
        'stroke-width': major ? 1.4 : .6
      }, face);
    }
    var numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    numerals.forEach(function (n, i) {
      var a = i * 30 * Math.PI / 180;
      var t = el('text', { x: 200 + Math.sin(a) * 146, y: 200 - Math.cos(a) * 146 }, face);
      t.textContent = n;
    });
  })();

  var rewindState = null; // { start, duration }
  var openingVisible = true;

  function drawClock(now) {
    var d = new Date();
    var ms = d.getMilliseconds(), s = d.getSeconds() + ms / 1000;
    var m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
    var aS = s * 6, aM = m * 6, aH = h * 30;
    if (rewindState) {
      var t = clamp((now - rewindState.start) / rewindState.duration, 0, 1);
      var e = easeInOut(t);
      aS -= e * 360 * 7; aM -= e * 360 * 4; aH -= e * 360 * 1.25;
    }
    if (reduceMotion && !rewindState) aS = Math.floor(s) * 6;
    hands.h.setAttribute('transform', 'rotate(' + aH.toFixed(3) + ' 200 200)');
    hands.m.setAttribute('transform', 'rotate(' + aM.toFixed(3) + ' 200 200)');
    hands.s.setAttribute('transform', 'rotate(' + aS.toFixed(3) + ' 200 200)');
  }

  /* ==========================================================================
     2. GOLDEN DUST
     ========================================================================== */
  function Dust(canvas, opts) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.parts = [];
    this.running = false;
    this.visible = false;
    this.resize();
    var self = this;
    window.addEventListener('resize', function () { self.resize(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        self.visible = entries[0].isIntersecting;
        if (self.visible) self.play(); else self.running = false;
      }).observe(canvas);
    } else { this.visible = true; this.play(); }
  }
  Dust.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.c.width = w * dpr; this.c.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(clamp(w * h / 16000, 24, this.opts.max || 70));
    this.parts = [];
    for (var i = 0; i < count; i++) this.parts.push(this.spawn(true));
    if (reduceMotion) this.frame(0, true);
  };
  Dust.prototype.spawn = function (anywhere) {
    var bokeh = Math.random() < .12;
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : this.h + 10,
      r: bokeh ? 2 + Math.random() * 3.5 : .4 + Math.random() * 1.3,
      vy: -(.05 + Math.random() * .18),
      sway: Math.random() * Math.PI * 2,
      swaySpeed: .0003 + Math.random() * .0006,
      a: bokeh ? .05 + Math.random() * .08 : .25 + Math.random() * .5,
      tw: Math.random() * Math.PI * 2,
      bokeh: bokeh
    };
  };
  Dust.prototype.play = function () {
    if (this.running || reduceMotion) return;
    this.running = true;
    var self = this, last = performance.now();
    (function loop(now) {
      if (!self.running) return;
      var dt = Math.min(now - last, 50); last = now;
      self.frame(dt, false, now);
      requestAnimationFrame(loop);
    })(last);
  };
  Dust.prototype.frame = function (dt, still, now) {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    now = now || 0;
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      if (!still) {
        p.y += p.vy * dt * .06;
        p.x += Math.sin(now * p.swaySpeed + p.sway) * .12;
        if (p.y < -12) this.parts[i] = p = this.spawn(false);
      }
      var tw = still ? 1 : .6 + .4 * Math.sin(now * .0012 + p.tw);
      var alpha = p.a * tw;
      if (p.bokeh) {
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        g.addColorStop(0, 'rgba(214,188,132,' + alpha + ')');
        g.addColorStop(1, 'rgba(214,188,132,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(222,196,140,' + alpha + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  $$('canvas.dust').forEach(function (c) {
    new Dust(c, { max: c.classList.contains('dust--fin') ? 50 : 80 });
  });

  /* ==========================================================================
     3. ENTER THE JOURNEY — the rewind
     ========================================================================== */
  var curtain = $('.curtain');
  var yearEl = $('.rewind__year');
  var enterBtn = $('.enter');
  var busy = false;

  function jumpTo(target) {
    var top = target.getBoundingClientRect().top + window.pageYOffset;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, top);
    root.style.scrollBehavior = '';
  }

  function enterJourney() {
    if (busy) return;
    var target = $('#beginning');
    if (reduceMotion) {
      root.classList.remove('is-locked');
      root.classList.add('has-entered');
      jumpTo(target);
      return;
    }
    busy = true;
    root.classList.add('is-locked', 'is-rewinding');
    var duration = 2800, start = performance.now() + 500;
    rewindState = { start: start, duration: duration };
    (function countYears(now) {
      var t = clamp((now - start) / duration, 0, 1);
      yearEl.textContent = String(Math.round(2026 - 26 * easeInOut(t)));
      if (t < 1) requestAnimationFrame(countYears);
    })(performance.now());

    setTimeout(function () { curtain.classList.add('is-down'); }, 500 + duration + 300);
    setTimeout(function () {
      root.classList.remove('is-locked', 'is-rewinding');
      rewindState = null;
      yearEl.textContent = '2026';
      jumpTo(target);
      root.classList.add('has-entered');
      requestAnimationFrame(function () {
        curtain.classList.remove('is-down');
        onScroll();
        busy = false;
      });
    }, 500 + duration + 1300);
  }
  enterBtn.addEventListener('click', enterJourney);

  $('.replay').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ==========================================================================
     4. SCROLL REVEALS
     ========================================================================== */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
    revealEls.forEach(function (n) { io.observe(n); });

    // Letter lines appear one after another
    $$('.paper__body [data-reveal="line"]').forEach(function (n, i) {
      n.style.setProperty('--d', (i % 2 ? .25 : 0) + 's');
    });
  } else {
    revealEls.forEach(function (n) { n.classList.add('is-visible'); });
  }

  /* ==========================================================================
     5. SCROLL: parallax, progress, chapter title
     ========================================================================== */
  var parallaxEls = $$('[data-parallax]');
  var zoomEls = $$('[data-parallax-zoom]');
  var progressBar = $('.progress span');
  var chapterNum = $('.chrome__num');
  var chapterTitle = $('.chrome__title');
  var scenes = $$('.scene');
  var currentScene = null;
  var ticking = false;

  function setChapter(scene) {
    if (scene === currentScene) return;
    currentScene = scene;
    chapterTitle.classList.add('is-swapping');
    setTimeout(function () {
      chapterNum.textContent = scene.getAttribute('data-chapter');
      chapterTitle.textContent = scene.getAttribute('data-title');
      chapterTitle.classList.remove('is-swapping');
    }, 300);
  }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - vh;
    progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';

    if (y > vh * .5 && !busy) root.classList.add('has-entered');
    else if (y < vh * .2 && !busy) root.classList.remove('has-entered');

    var active = scenes[0];
    for (var i = 0; i < scenes.length; i++) {
      if (scenes[i].getBoundingClientRect().top <= vh * .45) active = scenes[i];
    }
    setChapter(active);

    if (reduceMotion) return;
    var narrow = window.innerWidth <= 700;
    for (var j = 0; j < parallaxEls.length; j++) {
      var p = parallaxEls[j], r = p.parentNode.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var f = parseFloat(p.getAttribute('data-parallax')) * (narrow ? .5 : 1);
      var off = (r.top + r.height / 2 - vh / 2) * f;
      p.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    }
    for (var k = 0; k < zoomEls.length; k++) {
      var z = zoomEls[k], zr = z.parentNode.getBoundingClientRect();
      if (narrow) { z.style.transform = ''; continue; }
      if (zr.bottom < 0 || zr.top > vh) continue;
      var prog = clamp((vh - zr.top) / (vh + zr.height), 0, 1);
      z.style.transform = 'translate3d(0,' + (-prog * 14).toFixed(2) + '%,0) scale(' + (1.06 - prog * .06).toFixed(4) + ')';
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ==========================================================================
     6. THE ANNIVERSARY COUNTER (calculated live)
     ========================================================================== */
  var units = {};
  $$('.counter__num').forEach(function (n) { units[n.getAttribute('data-unit')] = n; });
  var totalDaysEl = $('[data-total-days]');
  var W = CONFIG.weddingDate;

  function monthAnchor(year, month) {
    // Same day-of-month as the wedding, clamped to the month's length
    var last = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(W.getDate(), last), W.getHours(), W.getMinutes(), W.getSeconds());
  }
  function elapsed(now) {
    var years = now.getFullYear() - W.getFullYear();
    if (monthAnchor(W.getFullYear() + years, W.getMonth()) > now) years--;
    var base = monthAnchor(W.getFullYear() + years, W.getMonth());
    var months = 0;
    while (monthAnchor(base.getFullYear(), base.getMonth() + months + 1) <= now) months++;
    var anchor = monthAnchor(base.getFullYear(), base.getMonth() + months);
    var days = 0;
    while (new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + days + 1,
      anchor.getHours(), anchor.getMinutes(), anchor.getSeconds()) <= now) days++;
    var dayStart = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + days,
      anchor.getHours(), anchor.getMinutes(), anchor.getSeconds());
    var rest = Math.max(0, Math.floor((now - dayStart) / 1000));
    return {
      years: years, months: months, days: days,
      hours: Math.floor(rest / 3600), minutes: Math.floor(rest % 3600 / 60), seconds: rest % 60
    };
  }
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };
  function renderCounter() {
    var now = new Date();
    var e = elapsed(now);
    Object.keys(units).forEach(function (k) {
      var v = k === 'years' ? String(e[k]) : pad(e[k]);
      if (units[k].textContent !== v) {
        units[k].textContent = v;
        if (!reduceMotion && k === 'seconds') {
          units[k].classList.add('tick');
          setTimeout(function () { units.seconds.classList.remove('tick'); }, 120);
        }
      }
    });
    var days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(W.getFullYear(), W.getMonth(), W.getDate())) / 86400000);
    totalDaysEl.textContent = days.toLocaleString('en-IN');
  }
  renderCounter();
  setInterval(renderCounter, 1000);

  /* ---------- background dial for Scene 05 ---------- */
  var dial = $('.later__dial');
  var sweep;
  (function buildDial() {
    [196, 172, 120, 64].forEach(function (r, i) {
      el('circle', { cx: 200, cy: 200, r: r, 'stroke-width': i === 1 ? 1 : .5 }, dial);
    });
    for (var i = 0; i < 120; i++) {
      var a = i * 3 * Math.PI / 180, major = i % 10 === 0;
      el('line', {
        x1: 200 + Math.sin(a) * 172, y1: 200 - Math.cos(a) * 172,
        x2: 200 + Math.sin(a) * (major ? 156 : 166), y2: 200 - Math.cos(a) * (major ? 156 : 166),
        'stroke-width': major ? 1 : .5
      }, dial);
    }
    sweep = el('g', { class: 'dial-sweep' }, dial);
    el('line', { x1: 200, y1: 200, x2: 200, y2: 24, 'stroke-width': .8 }, sweep);
  })();
  var dialVisible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { dialVisible = en[0].isIntersecting; }).observe(dial);
  }
  new IntersectionObserver(function (en) { openingVisible = en[0].isIntersecting; }).observe($('#opening'));

  (function frame(now) {
    if (openingVisible || rewindState) drawClock(now);
    if (dialVisible && !reduceMotion) {
      var d = new Date();
      sweep.setAttribute('transform', 'rotate(' + ((d.getSeconds() + d.getMilliseconds() / 1000) * 6).toFixed(2) + ' 200 200)');
    }
    requestAnimationFrame(frame);
  })(performance.now());

  /* ==========================================================================
     7. PHOTOGRAPH VIEWER
     ========================================================================== */
  var viewer = $('.viewer');
  var viewerImg = $('img', viewer);
  var lastFocus = null;

  function largest(img) {
    var set = img.getAttribute('srcset');
    if (!set) return img.currentSrc || img.src;
    var parts = set.split(',').map(function (s) { return s.trim().split(/\s+/)[0]; });
    return parts[parts.length - 1];
  }
  function openViewer(img) {
    lastFocus = document.activeElement;
    viewerImg.src = largest(img);
    viewerImg.alt = img.alt;
    viewer.hidden = false;
    requestAnimationFrame(function () { viewer.classList.add('is-open'); });
    $('.viewer__close').focus();
  }
  function closeViewer() {
    viewer.classList.remove('is-open');
    setTimeout(function () { viewer.hidden = true; viewerImg.removeAttribute('src'); }, 500);
    if (lastFocus) lastFocus.focus();
  }
  $$('img[data-zoom]').forEach(function (img) {
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.addEventListener('click', function () { openViewer(img); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(img); }
    });
  });
  viewer.addEventListener('click', closeViewer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !viewer.hidden) closeViewer();
  });

  /* ==========================================================================
     8. OPTIONAL MUSIC — never autoplays
     A soft ambient score generated live with the Web Audio API,
     or your own track if CONFIG.musicFile is set.
     ========================================================================== */
  function AmbientScore() { this.ctx = null; this.playing = false; }
  AmbientScore.prototype.init = function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    var ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 1500; this.filter.Q.value = .3;
    this.reverb = ctx.createConvolver(); this.reverb.buffer = this.impulse(5.5, 2.6);
    var wet = ctx.createGain(); wet.gain.value = .75;
    var dry = ctx.createGain(); dry.gain.value = .45;
    this.filter.connect(dry); this.filter.connect(this.reverb); this.reverb.connect(wet);
    dry.connect(this.master); wet.connect(this.master); this.master.connect(ctx.destination);
    // D major colours: Dmaj9 · Bm7 · Gmaj7 · Asus
    var n = function (semi) { return 146.83 * Math.pow(2, semi / 12); }; // D3 = 0
    this.chords = [
      [0, 7, 11, 16, 19].map(n),
      [-3, 4, 7, 12, 14].map(n),
      [-7, 2, 7, 11, 14].map(n),
      [-5, 2, 7, 9, 14].map(n)
    ];
    this.bells = [24, 26, 28, 31, 33, 36].map(n);
    this.step = 0; this.nextAt = 0;
    return true;
  };
  AmbientScore.prototype.impulse = function (seconds, decay) {
    var rate = this.ctx.sampleRate, len = Math.floor(rate * seconds);
    var buf = this.ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  };
  AmbientScore.prototype.voice = function (freq, t, len, level) {
    var ctx = this.ctx;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 3.2);
    g.gain.setValueAtTime(level, t + len - 1);
    g.gain.linearRampToValueAtTime(0, t + len + 3.5);
    g.connect(this.filter);
    [['sine', 0, 1], ['triangle', 5, .35], ['sine', -6, .5]].forEach(function (o) {
      var osc = ctx.createOscillator(), og = ctx.createGain();
      osc.type = o[0]; osc.frequency.value = freq; osc.detune.value = o[1]; og.gain.value = o[2];
      osc.connect(og); og.connect(g);
      osc.start(t); osc.stop(t + len + 4);
    });
  };
  AmbientScore.prototype.bell = function (freq, t) {
    var ctx = this.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.045, t + .02);
    g.gain.exponentialRampToValueAtTime(.0001, t + 4.5);
    osc.connect(g); g.connect(this.reverb); g.connect(this.filter);
    osc.start(t); osc.stop(t + 5);
  };
  AmbientScore.prototype.schedule = function () {
    var ctx = this.ctx, len = 9;
    while (this.nextAt < ctx.currentTime + 1) {
      var chord = this.chords[this.step % this.chords.length], t = this.nextAt;
      for (var i = 0; i < chord.length; i++) this.voice(chord[i], t, len, i === 0 ? .06 : .035);
      var bells = 1 + Math.floor(Math.random() * 3);
      for (var b = 0; b < bells; b++) {
        this.bell(this.bells[Math.floor(Math.random() * this.bells.length)], t + 1.5 + Math.random() * 6);
      }
      this.step++; this.nextAt += len;
    }
  };
  AmbientScore.prototype.play = function () {
    if (!this.ctx && !this.init()) return false;
    var ctx = this.ctx, self = this;
    ctx.resume();
    clearTimeout(this.suspendTimer);
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + .1;
    this.schedule();
    this.timer = setInterval(function () { self.schedule(); }, 400);
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(.55, ctx.currentTime + 3);
    return true;
  };
  AmbientScore.prototype.pause = function () {
    if (!this.ctx) return;
    var ctx = this.ctx, self = this;
    clearInterval(this.timer);
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.4);
    this.suspendTimer = setTimeout(function () { ctx.suspend(); self.nextAt = 0; }, 1600);
  };

  function FileTrack(src) {
    this.audio = new Audio(src);
    this.audio.loop = true;
    this.audio.preload = 'none';
    this.audio.volume = 0;
  }
  FileTrack.prototype.fade = function (to, ms, done) {
    var a = this.audio, from = a.volume, start = performance.now();
    cancelAnimationFrame(this.raf);
    var self = this;
    (function step(now) {
      var t = clamp((now - start) / ms, 0, 1);
      a.volume = from + (to - from) * t;
      if (t < 1) self.raf = requestAnimationFrame(step); else if (done) done();
    })(start);
  };
  FileTrack.prototype.play = function () {
    var self = this;
    var p = this.audio.play();
    if (p && p.catch) p.catch(function () { setSound(false); });
    this.fade(.7, 2500);
    return true;
  };
  FileTrack.prototype.pause = function () {
    var a = this.audio;
    this.fade(0, 1200, function () { a.pause(); });
  };

  var soundBtn = $('.sound');
  var player = CONFIG.musicFile ? new FileTrack(CONFIG.musicFile) : new AmbientScore();
  if (!CONFIG.musicFile && !(window.AudioContext || window.webkitAudioContext)) soundBtn.hidden = true;

  function setSound(on) {
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? 'Pause background music' : 'Play background music');
  }
  soundBtn.addEventListener('click', function () {
    var on = soundBtn.getAttribute('aria-pressed') !== 'true';
    if (on) { if (player.play() !== false) setSound(true); }
    else { player.pause(); setSound(false); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && soundBtn.getAttribute('aria-pressed') === 'true') { player.pause(); setSound(false); }
  });

  onScroll();
})();
