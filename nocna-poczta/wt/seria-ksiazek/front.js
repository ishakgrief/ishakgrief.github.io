(() => {
	const f = document.querySelector('.np-form');
	if (f) f.addEventListener('submit', async e => {
		e.preventDefault();
		const o = f.querySelector('output'), b = f.querySelector('button'), d = Object.fromEntries(new FormData(f));
		o.className = ''; o.textContent = '';
		if (!f.dataset.url) { o.textContent = 'To przykład, adres nigdzie nie został wysłany. Na prawdziwej stronie przyjdzie e-mail z potwierdzeniem.'; return; }
		b.disabled = true;
		try {
			const r = await fetch(f.dataset.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }), j = await r.json();
			o.textContent = j.tekst; o.className = j.ok ? '' : 'zle'; if (j.ok) f.reset();
		} catch { o.className = 'zle'; o.textContent = 'Nie ma połączenia. Spróbuj jeszcze raz.'; }
		b.disabled = false;
	});
	const id = window.seriaGA; if (!id) return;
	const start = () => { if (id === 'G-DEMO') return; // tryb pokazowy, nic nie wysyłamy
		 const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.append(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', id); };
	let z; try { z = localStorage.getItem('zgoda'); } catch { }
	if (z === 'tak') return start(); if (z === 'nie') return;
	const k = document.createElement('section'); k.className = 'np-ck'; k.setAttribute('aria-label', 'Zgoda na statystyki');
	k.innerHTML = '<p>Chcemy liczyć odwiedziny, żeby wiedzieć, co poprawić. Zgadzasz się na statystyki?</p><div><button type="button" data-z="tak">Zgadzam się</button><button type="button" data-z="nie">Nie, dziękuję</button></div>';
	k.onclick = e => { const v = e.target.dataset.z; if (!v) return; try { localStorage.setItem('zgoda', v); } catch { } k.remove(); if (v === 'tak') start(); };
	document.body.append(k);
})();
