(() => {
  const menu = document.querySelector('.navsmall');
  document.addEventListener('click', event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest('nav a'))) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const view = document.querySelector('.view');
  let queued = false;
  function draw() {
    queued = false;
    if (motion.matches) return;
    const distance = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * .85)));
    view.style.setProperty('--cover-scale', (1.01 + distance * .065).toFixed(3));
  }
  window.addEventListener('scroll', () => {
    if (motion.matches || queued || window.scrollY > window.innerHeight * 1.15) return;
    queued = true;
    requestAnimationFrame(draw);
  }, { passive: true });
  draw();
})();
