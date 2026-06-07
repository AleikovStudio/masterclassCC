/**
 * Chase AI — Particle Network
 * Canvas-based animated particle system with connecting lines.
 * Accent color: #BEFF00 (electric lime)
 */
(function () {
  'use strict';

  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // Config
  const CONFIG = {
    count: 90,
    maxDist: 145,
    speed: 0.28,
    minRadius: 1.2,
    maxRadius: 2.8,
    accent: [190, 255, 0],     // #BEFF00
    dotOpacityMin: 0.15,
    dotOpacityMax: 0.45,
    lineOpacityMax: 0.14,
  };

  let particles = [];
  let W = 0;
  let H = 0;
  let raf;
  let mouseX = -9999;
  let mouseY = -9999;

  // ── Resize ──────────────────────────────────────────────────
  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  // ── Particle factory ─────────────────────────────────────────
  function createParticle() {
    const angle = Math.random() * Math.PI * 2;
    const speed = (Math.random() * 0.6 + 0.4) * CONFIG.speed;
    return {
      x:  Math.random() * W,
      y:  Math.random() * H,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r:  CONFIG.minRadius + Math.random() * (CONFIG.maxRadius - CONFIG.minRadius),
      op: CONFIG.dotOpacityMin + Math.random() * (CONFIG.dotOpacityMax - CONFIG.dotOpacityMin),
    };
  }

  function initParticles() {
    particles = [];
    for (let i = 0; i < CONFIG.count; i++) {
      particles.push(createParticle());
    }
  }

  // ── Update ───────────────────────────────────────────────────
  function update() {
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      // Bounce off walls
      if (p.x < 0)  { p.x = 0;  p.vx = Math.abs(p.vx); }
      if (p.x > W)  { p.x = W;  p.vx = -Math.abs(p.vx); }
      if (p.y < 0)  { p.y = 0;  p.vy = Math.abs(p.vy); }
      if (p.y > H)  { p.y = H;  p.vy = -Math.abs(p.vy); }
    }
  }

  // ── Draw ─────────────────────────────────────────────────────
  function draw() {
    ctx.clearRect(0, 0, W, H);

    const [r, g, b] = CONFIG.accent;

    // Connections
    for (let i = 0; i < particles.length - 1; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const bP = particles[j];
        const dx = a.x - bP.x;
        const dy = a.y - bP.y;
        const distSq = dx * dx + dy * dy;
        const maxSq = CONFIG.maxDist * CONFIG.maxDist;

        if (distSq < maxSq) {
          const alpha = (1 - distSq / maxSq) * CONFIG.lineOpacityMax;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(bP.x, bP.y);
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    // Dots
    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${p.op})`;
      ctx.fill();
    }

    // Subtle mouse glow — faint radial at cursor
    if (mouseX > 0 && mouseY > 0) {
      const grd = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, 160);
      grd.addColorStop(0,   `rgba(${r},${g},${b},0.03)`);
      grd.addColorStop(1,   `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ── Loop ─────────────────────────────────────────────────────
  function loop() {
    update();
    draw();
    raf = requestAnimationFrame(loop);
  }

  // ── Mouse tracking for glow ──────────────────────────────────
  document.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  });

  document.addEventListener('mouseleave', () => {
    mouseX = -9999;
    mouseY = -9999;
  });

  // ── Visibility — pause when tab hidden ───────────────────────
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(loop);
    }
  });

  // ── Init ─────────────────────────────────────────────────────
  function init() {
    resize();
    initParticles();
    loop();
  }

  window.addEventListener('resize', () => {
    resize();
    initParticles();
  });

  init();
})();
