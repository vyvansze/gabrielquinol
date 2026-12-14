(() => {
  const stage = document.querySelector('[data-motion-stage]');
  const artwork = stage?.querySelector('[data-motion-art]');
  const canvas = stage?.querySelector('[data-motion-particles]');
  const isProjectCover = stage?.classList.contains('case-visual');
  const strength = isProjectCover ? 0.65 : 1;
  const projectVisuals = [...document.querySelectorAll('.project-grid .project-visual')];
  const buttons = document.querySelectorAll('.motion-toggle');
  const context = canvas?.getContext('2d');
  const ambientCanvas = document.querySelector('.site-particles');
  const ambientContext = ambientCanvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const preferenceKey = 'gabriel-quinol-portfolio-motion';

  let preference = null;
  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The button still works when storage is unavailable.
  }

  let motionEnabled = false;
  let inView = false;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let width = 0;
  let height = 0;
  let particles = [];
  let pointer = null;
  let stageTop = 0;
  let stageLeft = 0;
  let scrollPosition = window.scrollY;
  let projectScrollPosition = null;
  let scrollWind = 0;
  let artX = 0;
  let artY = 0;
  let ambientWidth = 0;
  let ambientHeight = 0;
  let ambientParticles = [];
  let ambientTime = 0;
  let ambientPaintTime = 0;

  function sizeCanvas(surface, drawing, width, height) {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    surface.width = Math.round(width * ratio);
    surface.height = Math.round(height * ratio);
    drawing.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function resizeAmbient() {
    if (!ambientContext) return;
    ambientWidth = ambientCanvas.clientWidth;
    ambientHeight = ambientCanvas.clientHeight;
    sizeCanvas(ambientCanvas, ambientContext, ambientWidth, ambientHeight);

    const count = Math.min(105, Math.max(32, Math.round(ambientWidth * ambientHeight / 11400)));
    ambientParticles = Array.from({ length: count }, () => {
      const depth = Math.random();
      const nearEdge = Math.random() < 0.58;
      let x = Math.random() * ambientWidth;
      if (nearEdge) x = x * 0.2 + (Math.random() < 0.5 ? 0 : ambientWidth * 0.8);
      return {
        x,
        y: Math.random() * (ambientHeight + 48),
        speed: 1.2 + depth * 2.5,
        phase: Math.random() * Math.PI * 2,
        opacity: (0.19 + 0.27 * depth) * (nearEdge ? 1 : 0.6),
        size: depth > 0.92 ? 1.6 : 1
      };
    });
    drawAmbient(window.scrollY);
  }

  function drawAmbient(scrollY) {
    ambientContext.clearRect(0, 0, ambientWidth, ambientHeight);
    ambientContext.fillStyle = '#fff';
    const cycle = ambientHeight + 48;
    const stageViewTop = stageTop - scrollY;
    const stageViewBottom = stageViewTop + height;

    for (const particle of ambientParticles) {
      const shift = (ambientTime * particle.speed - scrollY) % cycle;
      const y = (particle.y + shift + cycle) % cycle - 24;
      const edgeFade = Math.min(y / 24, (ambientHeight - y) / 24, 1);
      if (edgeFade <= 0) continue;

      const x = particle.x + Math.sin(ambientTime * 0.14 + particle.phase) * 7;
      if (context && y >= stageViewTop && y < stageViewBottom && x >= stageLeft && x < stageLeft + width) continue;
      ambientContext.globalAlpha = particle.opacity * edgeFade;
      ambientContext.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, particle.size, particle.size);
    }
  }

  function drawStage(delta, ease, localPointer) {
    if (!context || width === 0 || height === 0) return;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#fff';
    elapsed += delta;

    for (const particle of particles) {
      const wave = Math.sin(particle.y * 0.013 + elapsed * 0.72 + particle.phase);
      const wind = scrollWind * (0.15 + particle.depth * 0.85);
      particle.x += (12 + particle.depth * 30 + wave * 12) * strength * delta;
      particle.y += ((wave * 16 - 6 - particle.depth * 15) * strength + wind) * delta;

      if (particle.x > width + 4) particle.x = -4;
      if (particle.y < -4) particle.y = height + 4;
      if (particle.y > height + 4) particle.y = -4;

      let emphasis = 0;
      let pushX = 0;
      let pushY = 0;
      if (localPointer) {
        const dx = particle.x - localPointer.x;
        const dy = particle.y - localPointer.y;
        emphasis = Math.max(0, 1 - Math.hypot(dx, dy) / 180);
        const pressure = emphasis * (0.9 + particle.depth * 0.95) * strength;
        pushX = (dx - dy * 0.48) * pressure;
        pushY = (dy + dx * 0.48) * pressure;
      }
      particle.offsetX += (pushX - particle.offsetX) * ease;
      particle.offsetY += (pushY - particle.offsetY) * ease;

      const x = Math.round(particle.x + particle.offsetX);
      const y = Math.round(particle.y + particle.offsetY);
      const fade = 0.48 + 0.52 * particle.x / width;
      const flicker = 0.8 + 0.2 * Math.sin(elapsed * 1.2 + particle.phase);
      const size = particle.depth > 0.82 ? 2 : 1;
      context.globalAlpha = Math.min(1, (0.25 + particle.depth * 0.68) * fade * flicker + emphasis * 0.52) * strength;
      context.fillRect(x, y, size, size);
      if (particle.depth > 0.88) {
        const streak = Math.min(12, Math.round(Math.abs(wind) * 0.035 + emphasis * 6));
        context.globalAlpha *= 0.34;
        context.fillRect(x, wind > 0 ? y - streak : y, 1, streak + 1);
        context.fillRect(x - 2, y + 1, 2, 1);
      }
    }
  }

  function resizeStage() {
    const bounds = stage.getBoundingClientRect();
    stageTop = bounds.top + window.scrollY;
    stageLeft = bounds.left;
    width = bounds.width;
    height = bounds.height;
    if (context) {
      sizeCanvas(canvas, context, width, height);
      const count = isProjectCover
        ? Math.min(220, Math.max(52, Math.round(width * height / 3000)))
        : Math.min(1200, Math.max(300, Math.round(width * height / 950)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        depth: Math.random(),
        phase: Math.random() * Math.PI * 2,
        offsetX: 0,
        offsetY: 0
      }));
      drawStage(0, 0, null);
    }
    queueFrame();
  }

  function moveProjectArt(scrollY) {
    projectScrollPosition = scrollY;
    const viewportHeight = window.innerHeight;
    const offsets = projectVisuals.map((visual) => {
      const { top, height } = visual.getBoundingClientRect();
      const progress = (viewportHeight - 2 * top - height) / (viewportHeight + height);
      return Math.max(-1, Math.min(1, progress)) * Math.min(height * 0.055, 20);
    });
    projectVisuals.forEach((visual, index) => {
      visual.firstElementChild.style.translate = `0 ${offsets[index].toFixed(2)}px`;
    });
  }

  function queueFrame() {
    if (!frame && !document.hidden && (ambientContext || motionEnabled)) {
      frame = requestAnimationFrame(animate);
    }
  }

  function animate(now) {
    frame = 0;
    const scrollY = window.scrollY;
    const scrollDelta = scrollY - scrollPosition;
    scrollPosition = scrollY;
    const delta = motionEnabled && previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
    previousTime = motionEnabled ? now : 0;

    ambientTime += delta;
    if (ambientContext && (scrollDelta || !motionEnabled || now - ambientPaintTime >= 42)) {
      drawAmbient(scrollY);
      ambientPaintTime = now;
    }
    if (!motionEnabled) return;

    if (scrollY !== projectScrollPosition) moveProjectArt(scrollY);
    if (inView && width && height) moveStage(delta, scrollY, scrollDelta);
    if (ambientContext || inView) queueFrame();
  }

  function moveStage(delta, scrollY, scrollDelta) {
    const ease = 1 - Math.exp(-delta * 8);
    scrollWind = Math.max(-680, Math.min(680, scrollWind * (1 - ease) - scrollDelta * 7 * strength));

    let localPointer = null;
    if (pointer) {
      const x = pointer.x - stageLeft;
      const y = pointer.y + scrollY - stageTop;
      if (x >= 0 && x <= width && y >= 0 && y <= height) localPointer = { x, y };
    }

    const cursorX = localPointer ? (localPointer.x / width - 0.5) * 52 : 0;
    const cursorY = localPointer ? (localPointer.y / height - 0.5) * 28 : 0;
    const stageScroll = scrollY - stageTop;
    const scrollDepth = isProjectCover
      ? Math.max(-1, Math.min(1, (2 * stageScroll + window.innerHeight - height) / (window.innerHeight + height)))
      : Math.max(0, Math.min(1, stageScroll / height));
    artX += (cursorX * strength - artX) * ease;
    artY += ((cursorY + scrollDepth * Math.min(54, height * 0.075)) * strength - artY) * ease;
    artwork.style.translate = `${artX.toFixed(2)}px ${artY.toFixed(2)}px`;

    drawStage(delta, ease, localPointer);
  }

  function syncAnimation() {
    const visible = inView && !document.hidden;
    if (stage) stage.dataset.visible = String(visible);
    if (!motionEnabled || document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
      scrollPosition = window.scrollY;
    }
    if (!motionEnabled || !visible) {
      scrollWind = 0;
      pointer = null;
    }
    queueFrame();
  }

  function applyPreference() {
    motionEnabled = preference ? preference === 'on' : !reducedMotion.matches;
    document.body.dataset.motion = motionEnabled ? 'on' : 'off';
    buttons.forEach((button) => {
      button.querySelector('.motion-label').textContent = motionEnabled ? 'Pause motion' : 'Play motion';
    });
    syncAnimation();
  }

  function toggleMotion() {
    preference = motionEnabled ? 'off' : 'on';
    try {
      localStorage.setItem(preferenceKey, preference);
    } catch {
      // Retain the setting for the current page.
    }
    applyPreference();
  }

  stage?.addEventListener('pointermove', (event) => {
    if (!motionEnabled || event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
  });
  stage?.addEventListener('pointerleave', () => { pointer = null; });
  window.addEventListener('scroll', queueFrame, { passive: true });
  window.addEventListener('resize', () => {
    resizeAmbient();
    projectScrollPosition = null;
    queueFrame();
  });
  reducedMotion.addEventListener('change', applyPreference);
  document.addEventListener('visibilitychange', syncAnimation);

  if (stage) {
    new ResizeObserver(resizeStage).observe(stage);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncAnimation();
    }).observe(stage);
    resizeStage();
  }

  resizeAmbient();
  applyPreference();
  buttons.forEach((button) => {
    button.addEventListener('click', toggleMotion);
    button.hidden = false;
  });
})();

const copyEmailButton = document.querySelector('.copy-email');
if (copyEmailButton && navigator.clipboard?.writeText) {
  const address = document.querySelector('#contact-address');
  const status = document.querySelector('.copy-status');

  copyEmailButton.hidden = false;
  copyEmailButton.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      status.textContent = 'Email address copied.';
    } catch {
      status.textContent = 'Copy unavailable. You can select and copy the address above.';
    }
  });
}
