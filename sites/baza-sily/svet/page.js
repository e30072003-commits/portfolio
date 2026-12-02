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
  function revealAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      const parent = target.closest('details');
      if (parent) parent.open = true;
    }
  }
  window.addEventListener('hashchange', revealAnchor);
  revealAnchor();

  const fee = document.getElementById('december-fee');
  const terms = document.getElementById('december-terms');
  const lastDate = Date.parse('2026-12-04T00:00:00+03:00');
  const dayAfter = Date.parse('2026-12-05T00:00:00+03:00');
  function showDecemberFee() {
    const now = Date.now();
    fee.hidden = false;
    fee.textContent = now < lastDate ? '75 000 ₽' : '80 000 ₽';
    terms.classList.remove('static-prices');
    terms.hidden = now >= dayAfter;
    if (now < lastDate) {
      terms.textContent = 'Для декабрьского потока при регистрации до 4 декабря 2026 года. Обычная стоимость 80 000 ₽';
    } else if (now < dayAfter) {
      terms.textContent = 'Обычная стоимость. Условия декабрьской акции на 4 декабря уточните в офисе';
    }
  }
  showDecemberFee();
  window.addEventListener('pageshow', showDecemberFee);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) showDecemberFee();
  });
})();
