const glow = document.querySelector('.cursor-glow');
let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let currentX = targetX;
let currentY = targetY;

window.addEventListener('pointermove', (event) => {
  targetX = event.clientX;
  targetY = event.clientY;
});

function animateAtmosphere() {
  currentX += (targetX - currentX) * 0.075;
  currentY += (targetY - currentY) * 0.075;
  document.documentElement.style.setProperty('--mouse-x', `${currentX}px`);
  document.documentElement.style.setProperty('--mouse-y', `${currentY}px`);
  document.documentElement.style.setProperty('--particle-x', `${(currentX - window.innerWidth / 2) * 0.035}px`);
  document.documentElement.style.setProperty('--particle-y', `${(currentY - window.innerHeight / 2) * 0.035}px`);
  if (glow) {
    glow.style.left = `${currentX}px`;
    glow.style.top = `${currentY}px`;
  }
  requestAnimationFrame(animateAtmosphere);
}

animateAtmosphere();

const revealTargets = document.querySelectorAll('.project, .about-layout, .contact h2');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
revealTargets.forEach((target) => revealObserver.observe(target));
