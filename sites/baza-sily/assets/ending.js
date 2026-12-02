(() => {
  const offer = document.getElementById('bs-fee-offer');
  if (!offer) return;
  const now = Date.now();
  const finalDate = Date.parse('2026-12-04T00:00:00+03:00');
  const nextDate = Date.parse('2026-12-05T00:00:00+03:00');
  if (now < finalDate) {
    offer.textContent = 'Для декабрьской группы при регистрации до 4 декабря 2026 года стоимость составляет 75 000 ₽';
  } else if (now < nextDate) {
    offer.textContent = 'Акция для декабрьской группы объявлена до 4 декабря. Стоимость на сегодня уточните в офисе';
  } else {
    return;
  }
  offer.hidden = false;
})();
