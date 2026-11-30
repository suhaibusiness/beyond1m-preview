// Plays each diagram's sequence once, when it comes into view. Loaded in <head> so the start state is set before
// first paint. Without this file (or without IntersectionObserver), everything simply shows at once.
(function () {
  if (!('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  root.classList.add('motion');
  function start() {
    var items = document.querySelectorAll('[data-reveal]');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.25 });
    items.forEach(function (el) { io.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  // Safety net: never leave anything hidden if the observer does not fire (print, odd browsers).
  window.addEventListener('beforeprint', function () { root.classList.remove('motion'); });
})();
