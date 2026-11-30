// Site motion (30 Nov 2026). Loaded in <head> so start states are set before first paint.
// Without this file everything simply shows, and scrolling is the browser's own.
// 1) slow smooth scrolling for mouse wheels, 2) the logo's chevrons drawn behind each hero, 3) sections that
// rise in as they come into view, 4) numbers that count up, 5) a pointer light on cards, 6) reading progress.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;
  root.classList.add('motion');
  window.addEventListener('beforeprint', function () { root.classList.remove('motion'); });

  // 1) Smooth, slightly slow wheel scrolling (fine pointers only; touch and keyboard stay native)
  var fine = matchMedia('(pointer: fine)').matches;
  var lerp = 0.075, target = 0, cur = 0, raf = 0, last = 0;
  function maxY() { return root.scrollHeight - innerHeight; }
  function loop(t) {
    var dt = last ? Math.min(64, t - last) : 16.7; last = t;
    var k = 1 - Math.pow(1 - lerp, dt / 16.7);
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < 0.4) { cur = target; window.scrollTo(0, cur); raf = 0; last = 0; return; }
    window.scrollTo(0, cur);
    raf = requestAnimationFrame(loop);
  }
  function glideTo(y) {
    if (!raf) { cur = window.scrollY; }
    target = Math.max(0, Math.min(maxY(), y));
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function scrollable(n) {
    for (; n && n !== document.body && n !== root; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) return true;
    }
    return false;
  }
  if (!reduce && fine) {
    root.style.scrollBehavior = 'auto';
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (scrollable(e.target)) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      if (!dy) return;
      e.preventDefault();
      if (!raf) target = window.scrollY;
      glideTo(target + dy);
    }, { passive: false });
    // keyboard, scrollbar drag, find-in-page: follow the browser
    window.addEventListener('scroll', function () { if (!raf) { target = cur = window.scrollY; } }, { passive: true });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.origin !== location.origin || a.pathname !== location.pathname || !a.hash) return;
      var el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      history.pushState(null, '', a.hash);
      glideTo(el.getBoundingClientRect().top + window.scrollY - 88);
      el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
    });
  }

  function ready() {
    // 2) Chevrons behind each hero (the logo's two strokes, drawn in light)
    document.querySelectorAll('.hero-c').forEach(function (h) {
      if (h.querySelector('.hero-art')) return;
      var d = document.createElement('div');
      d.className = 'hero-art'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<svg viewBox="0 0 48 30" preserveAspectRatio="xMidYMid meet">' +
        '<path class="c3" pathLength="1" d="M-6 33 24 6 54 33"/>' +
        '<path class="c2" pathLength="1" d="M4 29 24 11 44 29"/>' +
        '<path class="c1" pathLength="1" d="M4 19 24 1 44 19"/></svg>';
      h.insertBefore(d, h.firstChild);
    });

    // 3) Rise-in on scroll, staggered within each group
    var groups = [
      '.section .head', '.intro > *', '.proof-strip .stat', '.cards > .card', '.svc-intro', '.glow-head > *', '.screens > .screen',
      '.case-head > *', '.case-card', '.big-nums > div', '.steps > li', '.faq > details', '.stack > div', '.ve > .ve-cell',
      '.tool-cards > .tool-card', '.tools-band .head', '.closer-band .inner > *', '.split > div', '.who > *', '.tl > li',
      '.tool', '.pf-side', '.ticker'
    ];
    var items = [];
    groups.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (el.closest('.hero-c') || el.classList.contains('rv')) return;
        var sib = 0, p = el.previousElementSibling;
        while (p) { if (p.matches(sel)) sib++; p = p.previousElementSibling; }
        el.classList.add('rv'); el.style.setProperty('--i', Math.min(sib, 6));
        items.push(el);
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in'); io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });

    // Existing diagram sequences
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in'); io2.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.25 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io2.observe(el); });

    // 4) Count-up numbers ("4,940", "52 MB", "31%"); the final text is the real one
    var nums = document.querySelectorAll('.stat b.num, .big-nums b.num, [data-count]');
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io3.unobserve(e.target);
        var el = e.target, txt = el.textContent, m = txt.match(/[\d][\d,]*/);
        if (!m || reduce) return;
        var end = parseInt(m[0].replace(/,/g, ''), 10), comma = m[0].indexOf(',') > -1;
        if (end < 2) return;
        var pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length), t0 = 0, dur = 1600;
        el.setAttribute('aria-label', txt);
        function fmt(n) { var s = String(n); return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s; }
        function step(t) {
          if (!t0) t0 = t;
          var x = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(2, -10 * x);
          el.textContent = pre + fmt(Math.round(end * (x === 1 ? 1 : ease))) + post;
          if (x < 1) requestAnimationFrame(step); else el.textContent = txt;
        }
        el.textContent = pre + fmt(0) + post;
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io3.observe(el); });

    // 5) Pointer light on cards
    if (fine) {
      document.addEventListener('pointermove', function (e) {
        var c = e.target.closest && e.target.closest('.card, .tool-card');
        if (!c) return;
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }

    // 6) Reading progress and a slimmer header after the first screen
    var bar = document.createElement('div');
    bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var header = document.querySelector('.site-header'), ticking = false;
    function onScroll() {
      ticking = false;
      var m = maxY(), y = window.scrollY;
      bar.style.setProperty('--p', m > 0 ? (y / m).toFixed(4) : 0);
      if (header) header.classList.toggle('scrolled', y > 40);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
