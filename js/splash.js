/* Willkommensbildschirm beim Öffnen (und nach längerer Pause). Tippen überspringt. */
(function () {
  var open = null;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function show() {
    if (open) return;
    var st = window.WizApp && window.WizApp._state(), c = st && st.CHAR;
    var box = el('div', 'splash'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Willkommen'); box.tabIndex = 0;
    var art = el('div', 'splash-art');
    art.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle class="ring" cx="100" cy="100" r="94"/><circle class="ring dots" cx="100" cy="100" r="84"/>' +
      '<path class="die" pathLength="1" d="M100 24L166 62V138L100 176L34 138V62ZM100 52L142 124H58ZM100 24V52M166 62L142 124M166 138L142 124M100 176L142 124M100 176L58 124M34 138L58 124M34 62L58 124M34 62L100 52L166 62"/>' +
      '<path class="bolt" d="M112 46L74 108h22l-10 48 42-68h-24z"/></svg>';
    box.appendChild(art);
    box.appendChild(el('p', 'splash-hi', c ? 'Willkommen zurück' : 'Willkommen bei Wizbolt'));
    box.appendChild(el('h1', 'splash-name', c ? c.name : 'Dein Abenteuer beginnt'));
    if (c) box.appendChild(el('p', 'splash-sub', [c.race, c.klass, 'Stufe ' + c.level].filter(Boolean).join(', ')));
    box.appendChild(el('p', 'splash-tap', 'Tippen zum Starten'));
    var timer = setTimeout(close, 3600);
    function close() {
      if (!open) return; clearTimeout(timer); open = null; box.classList.add('out');
      setTimeout(function () { box.remove(); }, 450);
    }
    box.addEventListener('click', close);
    box.addEventListener('keydown', close);
    open = box; document.body.appendChild(box); box.focus({ preventScroll: true });
  }
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 30 * 60 * 1000) show();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
