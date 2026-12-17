(() => {
  const scene = document.querySelector('.protein-scene');
  if (!scene) return;
  const banner = scene.closest('.research-banner');
  const image = scene.querySelector('img');
  const canvas = scene.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = banner.querySelector('.protein-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, motes;
  let targetX = 0, targetY = 0, x = 0, y = 0;
  let frame, last, time = 0, visible = false, paused = false;

  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    motes = Array.from({length: width < 760 ? 52 : 100}, (_, i) => ({
      phase: Math.random() * Math.PI * 2,
      speed: .13 + Math.random() * .18,
      radius: .13 + Math.random() * .37,
      tilt: [-.48, .22, -.18][i % 3],
      offset: (Math.random() - .5) * height * .4,
      color: ['#9efff4', '#cee0ff', '#c3a3ff'][i % 3]
    }));
  }

  function draw(now) {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    time += dt;
    const ease = 1 - Math.exp(-5 * dt);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    const dx = 4 * Math.sin(time * .55) + x * 10;
    const dy = Math.min(8, height * .023) * Math.sin(time * .8) + y * Math.min(6, height * .02);
    image.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';

    ctx.clearRect(0, 0, width, height);
    // Project three tilted particle streams around the ligand, with depth-dependent parallax.
    for (const p of motes) {
      const angle = p.phase + time * p.speed;
      const z = Math.sin(angle);
      const depth = (z + 1) / 2;
      const u = width * p.radius * Math.cos(angle);
      const v = height * p.radius * z;
      const px = width * .57 + u + dx * (1 + depth * 2);
      const py = height * .5 + v + u * p.tilt + p.offset + dy * (1 + depth);
      if (px < 0 || px > width || py < 0 || py > height) continue;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = .3 + depth * .6;
      ctx.beginPath();
      ctx.arc(px, py, .65 + 1.35 * depth, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha *= .16;
      ctx.beginPath();
      ctx.arc(px, py, 2 + 3 * depth, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  function update() {
    cancelAnimationFrame(frame);
    toggle.hidden = reduced.matches;
    if (reduced.matches) {
      ctx.clearRect(0, 0, width, height);
      image.style.transform = '';
    } else if (visible && !paused && !document.hidden && !banner.querySelector('dialog[open]')) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  const motion = scene.querySelector('.protein-motion');
  let drag = null;
  scene.classList.add('draggable');
  scene.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    scene.setPointerCapture(event.pointerId);
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    scene.classList.add('dragging');
  });

  scene.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    // Ease into the bounds and zoom just enough to keep the edges covered.
    const dx = width * .12 * Math.tanh((event.clientX - drag.x) / (width * .12));
    const dy = height * .12 * Math.tanh((event.clientY - drag.y) / (height * .12));
    const scale = 1 + 2 * Math.max(Math.abs(dx) / width, Math.abs(dy) / height);
    motion.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale + ')';
  });

  function release(event) {
    if (!drag || (event.pointerId != null && drag.id !== event.pointerId)) return;
    drag = null;
    scene.classList.remove('dragging');
    motion.style.transform = '';
    targetX = targetY = 0;
  }

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    scene.addEventListener(type, release);
  }
  window.addEventListener('blur', release);
  banner.addEventListener('pointermove', event => {
    if (drag) return;
    if (event.pointerType !== 'mouse' || paused || reduced.matches) return;
    const rect = banner.getBoundingClientRect();
    targetX = 2 * (event.clientX - rect.left) / rect.width - 1;
    targetY = 2 * (event.clientY - rect.top) / rect.height - 1;
  });
  banner.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    update();
  });
  resize();
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(banner);
  document.addEventListener('visibilitychange', update);
  banner.querySelector('dialog')?.addEventListener('close', update);
  banner.addEventListener('vieweropen', update);
  reduced.addEventListener('change', update);
})();
