// Free tools on /tools/ (30 Nov 2026). Everything runs in the visitor's browser; nothing is sent anywhere.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tween(el, to, fmt, dur) {
    var from = parseFloat(el.getAttribute('data-v') || '0') || 0, t0 = 0;
    el.setAttribute('data-v', to);
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    function step(t) {
      if (!t0) t0 = t;
      var x = Math.min(1, (t - t0) / (dur || 700)), e = 1 - Math.pow(1 - x, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (x < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function int(n) { return Math.round(n).toLocaleString('en-US'); }
  function one(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US'); }

  // 1) Scorecard
  var sc = document.querySelector('[data-scorecard]');
  if (sc) {
    var rows = sc.querySelectorAll('.qrow'), total = rows.length;
    var ring = sc.querySelector('.ring-fg'), scoreEl = sc.querySelector('[data-score]');
    var answeredEl = sc.querySelector('[data-answered]'), prog = sc.querySelector('[data-prog]');
    var verdict = sc.querySelector('[data-verdict]'), fixes = sc.querySelector('[data-fixes]');
    var list = sc.querySelector('[data-fixlist]'), cta = sc.querySelector('[data-cta]');
    function update() {
      var yes = 0, answered = 0, per = {}, gaps = [];
      rows.forEach(function (r) {
        var a = r.getAttribute('data-area');
        per[a] = per[a] || { y: 0, n: 0 };
        per[a].n++;
        var c = r.querySelector('input:checked');
        r.classList.toggle('done', !!c);
        if (!c) return;
        answered++;
        if (c.value === '1') { yes++; per[a].y++; }
        else gaps.push({ fix: r.getAttribute('data-fix'), unsure: c.value === 'ns' });
      });
      var score = answered ? Math.round((yes / total) * 100) : 0;
      tween(scoreEl, score, int, 900);
      ring.style.strokeDashoffset = String(100 - score);
      ring.classList.toggle('mid', score >= 50 && score < 85);
      ring.classList.toggle('low', score < 50 && answered > 0);
      answeredEl.textContent = answered;
      prog.style.transform = 'scaleX(' + (answered / total) + ')';
      Object.keys(per).forEach(function (k) {
        var b = sc.querySelector('[data-bar="' + k + '"] b');
        if (b) b.style.transform = 'scaleX(' + (per[k].y / per[k].n) + ')';
      });
      if (answered < total) {
        verdict.textContent = answered ? 'Keep going: ' + (total - answered) + ' to go. Your score so far counts only the yes answers.' : 'Answer the questions to see your score.';
      } else if (score >= 85) {
        verdict.textContent = 'Strong. A few things to keep an eye on.';
      } else if (score >= 50) {
        verdict.textContent = 'Some gaps that buyers, Google or attackers may notice. Start with the list below.';
      } else {
        verdict.textContent = 'Real risks. Start with the top three fixes below.';
      }
      list.innerHTML = '';
      gaps.slice(0, 3).forEach(function (g) {
        var li = document.createElement('li');
        var s = document.createElement('strong');
        s.textContent = g.unsure ? 'Check first: ' : 'Fix: ';
        li.appendChild(s);
        li.appendChild(document.createTextNode(g.fix));
        list.appendChild(li);
      });
      if (gaps.length > 3) {
        var more = document.createElement('li');
        more.className = 'more-fixes';
        more.textContent = 'Plus ' + (gaps.length - 3) + ' more: the questions you marked No or Not sure.';
        list.appendChild(more);
      }
      fixes.hidden = gaps.length === 0;
      cta.hidden = answered < 4;
    }
    sc.addEventListener('change', update);
    update();
  }

  // 2) Outside check: build links to public checkers
  var oc = document.querySelector('[data-outside]');
  if (oc) {
    var input = oc.querySelector('input'), err = oc.querySelector('[data-err]');
    var items = document.querySelectorAll('.oc-item');
    oc.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = (input.value || '').trim().toLowerCase()
        .replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[\/?#\s]/)[0].replace(/:\d+$/, '');
      var ok = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d);
      err.hidden = ok;
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) { input.focus(); return; }
      input.value = d;
      items.forEach(function (li, i) {
        var a = li.querySelector('a');
        a.href = li.getAttribute('data-url').replace(/\{d\}/g, encodeURIComponent(d));
        a.removeAttribute('aria-disabled');
        a.setAttribute('aria-label', 'Open ' + li.querySelector('h3').textContent + ' for ' + d + ' (new tab)');
        li.style.setProperty('--i', i);
        li.classList.remove('ready'); void li.offsetWidth; li.classList.add('ready');
      });
    });
  }

  // 3) Enquiry cost calculator
  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var f = {
      enq: calc.querySelector('#ec-enq'), slow: calc.querySelector('#ec-slow'), gone: calc.querySelector('#ec-gone'),
      close: calc.querySelector('#ec-close'), val: calc.querySelector('#ec-val')
    };
    function out(k, v) { var o = calc.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = v; }
    function fill(r) { var p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--fill', p + '%'); }
    function run() {
      var enq = +f.enq.value, slow = +f.slow.value / 100, gone = +f.gone.value / 100, close = +f.close.value / 100;
      var val = parseFloat((f.val.value || '0').replace(/[^\d.]/g, '')) || 0;
      out('enq', enq); out('slow', f.slow.value + '%'); out('gone', f.gone.value + '%'); out('close', f.close.value + '%');
      [f.enq, f.slow, f.gone, f.close].forEach(fill);
      var slowN = enq * 12 * slow, goneN = slowN * gone, lost = goneN * close;
      tween(calc.querySelector('[data-r="slowN"]'), slowN, int);
      tween(calc.querySelector('[data-r="goneN"]'), goneN, int);
      tween(calc.querySelector('[data-r="lost"]'), lost, one);
      tween(calc.querySelector('[data-r="value"]'), lost * val, int, 900);
    }
    calc.addEventListener('input', run);
    f.val.addEventListener('blur', function () {
      var v = parseFloat((f.val.value || '0').replace(/[^\d.]/g, '')) || 0;
      f.val.value = Math.round(v).toLocaleString('en-US');
    });
    run();
  }
})();
