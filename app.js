/* ════════════════════════════════════════
   liboqs website — app.js
   ════════════════════════════════════════ */

'use strict';

/* ── Generic tab switcher ──────────────────────────────────── */
function initTabGroup(barSelector) {
  const bars = document.querySelectorAll(barSelector);
  bars.forEach(bar => {
    const buttons = bar.querySelectorAll('[data-target]');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        /* deactivate all buttons in this bar */
        buttons.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        /* find sibling panels by looking at the parent's next siblings */
        const targetId = btn.dataset.target;
        const container = bar.closest('section, header') || document;

        container.querySelectorAll('.tab-panel').forEach(p => {
          p.classList.remove('active');
        });

        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');
      });
    });
  });
}

initTabGroup('.tab-bar');
initTabGroup('.qs-os-tabs');

/* ── Copy-to-clipboard ─────────────────────────────────────── */
document.querySelectorAll('.code-copy').forEach(btn => {
  btn.addEventListener('click', () => {
    const pre = btn.closest('.code-wrap').querySelector('.code-block');
    const text = pre ? pre.innerText : '';
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = 'copied ✓';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = 'copy';
        btn.classList.remove('copied');
      }, 2000);
    }).catch(() => {
      btn.textContent = 'failed';
      setTimeout(() => { btn.textContent = 'copy'; }, 2000);
    });
  });
});

/* ── Navbar: scroll shadow + mobile toggle ─────────────────── */
const navbar   = document.getElementById('navbar');
const navToggle = document.getElementById('nav-toggle');
const navLinks  = document.getElementById('nav-links');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  });
  navLinks.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    })
  );
}

/* ── Scroll-spy nav highlight ──────────────────────────────── */
(function () {
  const sections = document.querySelectorAll('[id]');
  const links    = document.querySelectorAll('.nav-links a[href^="#"]');

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.remove('active-link'));
        const a = document.querySelector(`.nav-links a[href="#${e.target.id}"]`);
        if (a) a.classList.add('active-link');
      }
    });
  }, { rootMargin: '-25% 0px -65% 0px' });

  sections.forEach(s => io.observe(s));
})();

/* ── Scroll-reveal ─────────────────────────────────────────── */
(function () {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();

/* ── Animated lattice canvas (hero background) ─────────────── */
(function () {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, nodes, raf = null;

  const NODE_COUNT  = 70;
  const CONNECT_DIST = 170;
  const SPEED        = 0.28;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function mkNode() {
    return {
      x:  Math.random() * W,
      y:  Math.random() * H,
      vx: (Math.random() - 0.5) * SPEED,
      vy: (Math.random() - 0.5) * SPEED,
      r:  Math.random() * 1.4 + 0.5,
    };
  }

  function init() { resize(); nodes = Array.from({ length: NODE_COUNT }, mkNode); }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const d  = Math.hypot(dx, dy);
        if (d < CONNECT_DIST) {
          const t = 1 - d / CONNECT_DIST;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(56,189,248,${t * 0.16})`;
          ctx.lineWidth = t * 0.9;
          ctx.stroke();
        }
      }
    }

    nodes.forEach(n => {
      /* glow */
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4);
      g.addColorStop(0, 'rgba(56,189,248,0.35)');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 4, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      /* core dot */
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56,189,248,0.6)';
      ctx.fill();
    });
  }

  function update() {
    nodes.forEach(n => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    });
  }

  function loop() { update(); draw(); raf = requestAnimationFrame(loop); }

  /* Pause canvas when scrolled out of view */
  const visObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { if (!raf) loop(); }
      else { cancelAnimationFrame(raf); raf = null; }
    });
  });

  window.addEventListener('resize', resize, { passive: true });
  init();
  visObs.observe(canvas);
  loop();
})();
