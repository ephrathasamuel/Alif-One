// Runs before the page is drawn, so the right mode shows at once. The app keeps the same choice.
try { var k = 'flutter.alif_theme', t = JSON.parse(localStorage.getItem(k) || 'null') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); document.documentElement.dataset.theme = t; localStorage.setItem(k, JSON.stringify(t)); } catch (e) {}
