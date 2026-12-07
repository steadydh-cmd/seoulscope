(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- reveal on scroll */
  var nodes = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduce) {
    nodes.forEach(function (n) { n.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---- fullscreen preview */
  var overlay = document.getElementById('overlay');
  var frame = document.getElementById('ovl-frame');
  var title = document.getElementById('ovl-title');
  var closeBtn = document.getElementById('ovl-close');
  var lastFocus = null;

  function open(src, label) {
    lastFocus = document.activeElement;
    title.textContent = label || '시안 전체 화면';
    frame.src = src;
    overlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function close() {
    overlay.hidden = true;
    frame.src = 'about:blank';
    document.documentElement.style.overflow = '';
    if (lastFocus) { lastFocus.focus(); }
  }

  document.querySelectorAll('.js-expand').forEach(function (btn) {
    btn.addEventListener('click', function () {
      open(btn.getAttribute('data-src'), btn.getAttribute('data-title'));
    });
  });

  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.hidden) { close(); }
  });
})();
