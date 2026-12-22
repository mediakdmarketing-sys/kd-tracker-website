// ============================================================
//  Festival mode: shows a light seasonal touch between two dates, then switches itself off.
//  To add another festival, add one more entry to FESTIVALS. Dates are MM-DD and may wrap the year end.
//  Preview any festival at any time with  index.html?festival=christmas
// ============================================================
(() => {
  const FESTIVALS = [
    {
      id: 'christmas',
      start: '12-15',
      end: '01-03',
      greeting: 'Happy holidays from our team to yours.',
      snow: true,
    },
    // { id: 'pongal', start: '01-12', end: '01-17', greeting: 'Happy Pongal from our team to yours.', snow: false },
  ];

  const pad = (n) => String(n).padStart(2, '0');
  const today = (() => { const d = new Date(); return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
  const inRange = (f) => (f.start <= f.end ? today >= f.start && today <= f.end : today >= f.start || today <= f.end);

  const forced = new URLSearchParams(location.search).get('festival');
  const fest = forced ? FESTIVALS.find((f) => f.id === forced) : FESTIVALS.find(inRange);
  if (!fest) return;

  document.documentElement.classList.add('festival', `festival-${fest.id}`);

  // Snow and the greeting belong to the home page hero only; the cap on the logo shows on every page.
  const actions = document.querySelector('.hero-inner');
  const hero = actions && actions.closest('.hero');
  if (actions && fest.greeting) {
    const p = document.createElement('p');
    p.className = 'fest-greeting';
    p.textContent = fest.greeting;
    actions.appendChild(p);
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fest.snow || reduce || !hero) return;

  // ---- light snowfall, drawn only while the hero is on screen ----
  const canvas = document.createElement('canvas');
  canvas.className = 'fest-snow';
  canvas.setAttribute('aria-hidden', 'true');
  hero.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, flakes = [], raf = 0, visible = true;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, Math.max(30, w / 16)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.6, v: 0.35 + Math.random() * 0.9, d: Math.random() * Math.PI * 2,
    }));
  };

  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of flakes) {
      f.y += f.v; f.d += 0.012; f.x += Math.sin(f.d) * 0.35;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); };

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  start();
})();
