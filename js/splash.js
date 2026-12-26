/* Willkommensbildschirm beim Öffnen (und nach längerer Pause). Tippen überspringt. */
(function () {
  var open = null;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function show() {
    if (open) return;
    var st = window.WizApp && window.WizApp._state(), c = st && st.CHAR;
    var box = el('div', 'splash'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Willkommen in der Heldenschmiede'); box.tabIndex = 0;
    var art = el('div', 'splash-art');
    art.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle class="ring" cx="100" cy="100" r="98"/><circle class="ring dots" cx="100" cy="100" r="89"/>' +
      '<path class="anvil" d="M28 126H152V135Q150 144 128 146H122V153Q124 163 142 167V178H62V167Q80 163 82 153V146Q52 144 28 126Z"/>' +
      '<g class="jolt"><path class="die" pathLength="1" d="M100 34L138 56V100L100 122L62 100V56ZM100 54L124 95H76ZM100 34V54M138 56L124 95M138 100L124 95M100 122L124 95M100 122L76 95M62 100L76 95M62 56L76 95M62 56L100 54L138 56"/></g>' +
      '<g class="sparks"><path d="M58 118L38 108M60 104L46 86M142 118L164 110M140 102L156 84M70 126L52 126M132 126L154 128"/></g>' +
      '<circle class="flash" cx="100" cy="36" r="20"/>' +
      '<g class="hammer"><rect x="108" y="10" width="76" height="10" rx="4" class="haft"/><rect x="86" y="-6" width="28" height="40" rx="5" class="head"/></g></svg>';
    box.appendChild(art);
    box.appendChild(el('p', 'splash-brand', 'Heldenschmiede'));
    box.appendChild(el('p', 'splash-hi', c ? 'Willkommen zurück' : 'Willkommen'));
    box.appendChild(el('h1', 'splash-name', c ? c.name : 'Dein Abenteuer beginnt'));
    if (c) box.appendChild(el('p', 'splash-sub', [c.race, c.klass, 'Stufe ' + c.level].filter(Boolean).join(', ')));
    box.appendChild(el('p', 'splash-tap', 'Tippen zum Starten'));
    var crew = el('div', 'splash-crew');
    window.WIZ_CREDITS.forEach(function (m) { var d = el('div'); d.appendChild(el('b', '', m[0])); d.appendChild(el('span', '', m[1])); crew.appendChild(d); });
    box.appendChild(crew);
    box.appendChild(el('p', 'splash-version', 'Version ' + window.WIZ_VERSION + ' · ' + window.WIZ_DATE));
    var timer = setTimeout(close, 4500);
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
