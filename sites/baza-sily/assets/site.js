const album = document.querySelector('.album');
const figures = Array.from(album.querySelectorAll('figure'));
const picks = album.querySelector('.album-picks');
const buttons = Array.from(picks.querySelectorAll('button'));
let current = 0;

function showPhoto(index) {
  current = (index + figures.length) % figures.length;
  figures.forEach((figure, i) => { figure.hidden = i !== current; });
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
  picks.querySelector('[aria-live]').textContent = 'Фото ' + (current + 1) + ' из ' + figures.length;
}

picks.hidden = false;
buttons.forEach((button, i) => button.addEventListener('click', () => showPhoto(i)));
showPhoto(0);
let touchStart;
album.addEventListener('touchstart', event => { touchStart = event.changedTouches[0]; }, { passive: true });
album.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.4 * Math.abs(end.clientY - touchStart.clientY)) {
    showPhoto(current + (dx < 0 ? 1 : -1));
  }
  touchStart = null;
}, { passive: true });
album.addEventListener('touchcancel', () => { touchStart = null; });

const menu = document.querySelector('.small-nav');
document.addEventListener('click', event => {
  if (!menu.open) return;
  if (!menu.contains(event.target) || event.target.closest('nav a')) menu.open = false;
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

const panorama = document.querySelector('#panorama');
const opening = document.querySelector('.cover');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let scheduled = false;
function draw() {
  scheduled = false;
  if (reduced.matches) return;
  const view = window.innerHeight;
  const image = panorama.getBoundingClientRect();
  if (image.top < view && image.bottom >= 0) {
    const progress = Math.min(1, Math.max(0, (view - image.top) / (view * .66 + image.height * .25)));
    panorama.style.setProperty('--aperture', (1 - progress) * 17 + '%');
    panorama.style.setProperty('--round', (1 - progress) * 125 + 'px');
    panorama.style.setProperty('--pan', (progress - .5) * 14 + 'px');
  }
  const cover = opening.getBoundingClientRect();
  if (cover.bottom >= 0) opening.style.setProperty('--drift', Math.min(8, Math.max(0, -cover.top / 38)) + 'px');
}
function scheduleDraw() {
  if (scheduled || reduced.matches) return;
  scheduled = true;
  window.requestAnimationFrame(draw);
}
window.addEventListener('scroll', scheduleDraw, { passive: true });
window.addEventListener('resize', scheduleDraw);
reduced.addEventListener('change', scheduleDraw);
draw();
