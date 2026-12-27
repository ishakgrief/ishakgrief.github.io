// Strona jest po polsku. Rosyjski włącza się przyciskiem RU albo adresem z #ru na końcu.
function i18n(ru, onChange) {
  const src = new WeakMap(), attrs = ['aria-label', 'placeholder'];
  let cur = location.hash === '#ru' ? 'ru' : 'pl';
  const t = s => cur === 'ru' && ru[s] ? ru[s] : s;
  function apply() {
    document.documentElement.lang = cur;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, k = src.get(n) || n.data.trim();
      if (!ru[k] || n.parentNode.tagName === 'SCRIPT') continue;
      if (!src.has(n)) src.set(n, k);
      n.data = t(k);
    }
    for (const a of attrs) for (const e of document.querySelectorAll('[' + a + ']')) {
      const d = 'src' + a.replace('-', ''), k = e.dataset[d] || e.getAttribute(a);
      if (ru[k]) { e.dataset[d] = k; e.setAttribute(a, t(k)); }
    }
    for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === cur);
  }
  const set = l => { cur = l; if (onChange) onChange(); apply(); };
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => set(b.dataset.lang));
  return { t, start: () => set(cur) };
}
