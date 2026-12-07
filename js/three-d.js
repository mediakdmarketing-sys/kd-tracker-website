// ============================================================
//  three-d.js — 3D tilt effects for the site
//  Applies a smooth pointer-driven 3D tilt to cards, pricing
//  plans, platform tiles, trust cards, brand cards, and add-on
//  items. Each element tracks its own state independently.
//  Completely skipped if prefers-reduced-motion is active.
// ============================================================

(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Max tilt in degrees for each group
  const CONFIGS = [
    { selector: '.card',       maxTilt: 14, maxLift: 32, gloss: true  },
    { selector: '.plan',       maxTilt: 10, maxLift: 24, gloss: true  },
    { selector: '.plat',       maxTilt: 16, maxLift: 20, gloss: false },
    { selector: '.trust li',   maxTilt: 12, maxLift: 18, gloss: false },
    { selector: '.brandcard',  maxTilt: 10, maxLift: 20, gloss: true  },
    { selector: '.addons li',  maxTilt: 8,  maxLift: 10, gloss: false },
  ];

  // ---- Helper: build a gloss overlay element ----
  function makeGloss(el) {
    const g = document.createElement('div');
    g.className = 'tilt3d-gloss';
    g.style.cssText = [
      'position:absolute',
      'inset:0',
      'border-radius:inherit',
      'pointer-events:none',
      'z-index:9',
      'opacity:0',
      'transition:opacity 0.25s, background-position 0.08s linear',
      'background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 65%)',
      'background-size:200% 200%',
    ].join(';');
    // ensure the parent can contain absolute children
    const pos = getComputedStyle(el).position;
    if (pos === 'static') el.style.position = 'relative';
    el.appendChild(g);
    return g;
  }

  // ---- Bind tilt to a single element ----
  function bindTilt(el, maxTilt, maxLift, withGloss) {
    const gloss = withGloss ? makeGloss(el) : null;
    let raf = null;
    let targetRx = 0, targetRy = 0;
    let currentRx = 0, currentRy = 0;
    let lerpActive = false;

    function lerp(a, b, t) { return a + (b - a) * t; }

    function step() {
      raf = null;
      currentRx = lerp(currentRx, targetRx, 0.14);
      currentRy = lerp(currentRy, targetRy, 0.14);

      const dist = Math.sqrt(currentRx * currentRx + currentRy * currentRy);
      const liftZ = (dist / maxTilt) * maxLift;

      el.style.transform =
        `perspective(900px) rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg) translateZ(${liftZ.toFixed(1)}px)`;

      el.style.boxShadow = dist > 0.5
        ? `0 ${(14 + liftZ * 0.6).toFixed(0)}px ${(30 + liftZ * 1.2).toFixed(0)}px rgba(37,99,176,${(0.12 + dist / maxTilt * 0.26).toFixed(3)})`
        : '';

      if (gloss) {
        const gx = ((-targetRy / maxTilt) * 50 + 50).toFixed(1);
        const gy = ((targetRx / maxTilt) * 50 + 50).toFixed(1);
        gloss.style.backgroundPosition = `${gx}% ${gy}%`;
        gloss.style.opacity = (dist / maxTilt * 0.9).toFixed(3);
      }

      const stillMoving =
        Math.abs(currentRx - targetRx) > 0.03 ||
        Math.abs(currentRy - targetRy) > 0.03;

      if (stillMoving || lerpActive) {
        raf = requestAnimationFrame(step);
      }
    }

    function request() {
      if (!raf) raf = requestAnimationFrame(step);
    }

    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      el.setAttribute('data-tilting', '');
      lerpActive = true;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const nx = (e.clientX - cx) / (rect.width  / 2);  // –1 … 1
      const ny = (e.clientY - cy) / (rect.height / 2);  // –1 … 1
      // rotateX: positive = top toward viewer when cursor is below center
      targetRx = -ny * maxTilt;
      targetRy =  nx * maxTilt;
      request();
    });

    el.addEventListener('pointerleave', () => {
      lerpActive = false;
      targetRx = 0;
      targetRy = 0;
      el.removeAttribute('data-tilting');
      request();
    });

    el.addEventListener('pointercancel', () => {
      lerpActive = false;
      targetRx = 0;
      targetRy = 0;
      el.removeAttribute('data-tilting');
      el.style.transform = '';
      el.style.boxShadow = '';
      if (gloss) gloss.style.opacity = '0';
    });
  }

  // ---- Bind all configured groups ----
  CONFIGS.forEach(({ selector, maxTilt, maxLift, gloss }) => {
    document.querySelectorAll(selector).forEach((el) => {
      bindTilt(el, maxTilt, maxLift, gloss);
    });
  });

  // ---- Hero: 3D parallax depth on the hero headline ----
  // The existing main.js already drives the aurora/orb layers;
  // here we drive the headline itself with mild XY perspective.
  const heroInner = document.querySelector('.hero-inner');
  if (heroInner) {
    const hero = document.querySelector('.hero');
    let hx = 0, hy = 0, shx = 0, shy = 0, hraf = null;

    function heroStep() {
      hraf = null;
      shx += (hx - shx) * 0.07;
      shy += (hy - shy) * 0.07;
      heroInner.style.transform =
        `perspective(1000px) rotateX(${(-shy * 2.5).toFixed(2)}deg) rotateY(${(shx * 2.5).toFixed(2)}deg)`;
      if (Math.abs(shx - hx) > 0.002 || Math.abs(shy - hy) > 0.002) {
        hraf = requestAnimationFrame(heroStep);
      }
    }

    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      hx = (e.clientX - r.left) / r.width  - 0.5;   // –0.5 … 0.5
      hy = (e.clientY - r.top)  / r.height - 0.5;
      if (!hraf) hraf = requestAnimationFrame(heroStep);
    });
    hero.addEventListener('pointerleave', () => {
      hx = 0; hy = 0;
      if (!hraf) hraf = requestAnimationFrame(heroStep);
    });
  }

  // ---- Product mock: 3D sway that complements the scroll-reveal ----
  // Adds a gentle yaw rotation to the sticky mock card when the
  // user moves the pointer over the showcase section.
  const showcaseEl = document.getElementById('showcase');
  const mockEl = document.getElementById('stage-mock');
  if (showcaseEl && mockEl) {
    let mx = 0, my = 0, smx = 0, smy = 0, mraf = null;

    function mockStep() {
      mraf = null;
      smx += (mx - smx) * 0.06;
      smy += (my - smy) * 0.06;

      // Blend into the existing CSS animation by using a CSS variable
      // the CSS animation is replaced when we set an inline transform.
      // We tack a rotateY on top of the scroll-driven rotateX via a custom property.
      mockEl.style.setProperty('--mock-ry', `${(smx * 7).toFixed(2)}deg`);
      mockEl.style.setProperty('--mock-rx-extra', `${(-smy * 4).toFixed(2)}deg`);

      if (Math.abs(smx - mx) > 0.001 || Math.abs(smy - my) > 0.001) {
        mraf = requestAnimationFrame(mockStep);
      }
    }

    showcaseEl.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = showcaseEl.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width  - 0.5;
      my = (e.clientY - r.top)  / r.height - 0.5;
      if (!mraf) mraf = requestAnimationFrame(mockStep);
    });
    showcaseEl.addEventListener('pointerleave', () => {
      mx = 0; my = 0;
      if (!mraf) mraf = requestAnimationFrame(mockStep);
    });
  }

  // ---- Particle sparkle on CTA button click ----
  document.querySelectorAll('.btn-primary').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const rect = btn.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      for (let i = 0; i < 10; i++) {
        const spark = document.createElement('span');
        const angle = (Math.PI * 2 * i) / 10;
        const dist  = 28 + Math.random() * 22;
        const size  = 3 + Math.random() * 4;
        spark.style.cssText = [
          'position:absolute',
          `left:${cx}px`,
          `top:${cy}px`,
          `width:${size}px`,
          `height:${size}px`,
          'border-radius:50%',
          'background:rgba(108,180,238,0.9)',
          'pointer-events:none',
          'z-index:200',
          'transform:translate(-50%,-50%)',
          'animation:spark3d 0.55s cubic-bezier(0.2,0.8,0.2,1) forwards',
          `--sx:${(Math.cos(angle) * dist).toFixed(1)}px`,
          `--sy:${(Math.sin(angle) * dist).toFixed(1)}px`,
        ].join(';');
        btn.style.position = 'relative';
        btn.style.overflow = 'hidden';
        btn.appendChild(spark);
        spark.addEventListener('animationend', () => spark.remove());
      }
    });
  });

  // Inject the spark keyframe once
  if (!document.getElementById('spark3d-style')) {
    const st = document.createElement('style');
    st.id = 'spark3d-style';
    st.textContent = `
      @keyframes spark3d {
        0%   { opacity:1; transform:translate(-50%,-50%) translate(0,0) scale(1); }
        100% { opacity:0; transform:translate(-50%,-50%) translate(var(--sx),var(--sy)) scale(0.2); }
      }
    `;
    document.head.appendChild(st);
  }

  // ---- Scroll-triggered counter enhance: 3D flip the digits ----
  // Adds a CSS class 'flipped' when a count-up element finishes,
  // triggering a half-flip Y animation to draw attention.
  const stripNums = document.querySelectorAll('.strip b[data-count]');
  if (stripNums.length) {
    const flipStyle = document.createElement('style');
    flipStyle.textContent = `
      .strip b[data-count] { display:inline-block; transition: transform 0.5s cubic-bezier(0.2,0.8,0.2,1); }
      .strip b[data-count].flip { animation: countflip 0.45s cubic-bezier(0.2,0.8,0.2,1); }
      @keyframes countflip {
        0%   { transform: rotateY(0deg) scale(1); }
        40%  { transform: rotateY(90deg) scale(1.1); }
        60%  { transform: rotateY(-90deg) scale(1.1); }
        100% { transform: rotateY(0deg) scale(1); }
      }
    `;
    document.head.appendChild(flipStyle);

    // Watch for the .in class being added (from the main reveal observer)
    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        if (m.type === 'attributes' && m.attributeName === 'class') {
          const wrapper = m.target;
          if (wrapper.classList.contains('in')) {
            const b = wrapper.querySelector('[data-count]');
            if (b) {
              setTimeout(() => {
                b.classList.add('flip');
                b.addEventListener('animationend', () => b.classList.remove('flip'), { once: true });
              }, 1200); // after count-up finishes
            }
          }
        }
      });
    });

    document.querySelectorAll('.strip-grid .reveal').forEach((el) => {
      mo.observe(el, { attributes: true });
    });
  }

})();
