const products = {
  M01: { code: "Настольный / M01", name: "Точка", price: 18900, light: "Локальный, 2700 K", place: "Рабочий стол, тумба", text: "Полусфера на компактном основании. Свет для книги и небольшого рабочего стола; синий цилиндр остаётся выразительной деталью даже днём." },
  F02: { code: "Напольный / F02", name: "Ось", price: 42000, light: "Отражённый, 2700 K", place: "Рядом с креслом, у стены", text: "Тонкая вертикаль и открытый плафон. В концепте Ось работает с отражением от стены: для вечернего фона и отдельной зоны рядом с креслом." },
  P03: { code: "Подвесной / P03", name: "Диск", price: 27500, light: "Рассеянный, 3000 K", place: "Над обеденным столом", text: "Широкий плафон над столом. Горизонтальная линия подчёркивает обеденную зону, а свет объединяет место для встреч и разговоров." }
};
const scenes = {
  focus: { product: "M01", kicker: "Работа / локальный свет", title: "Свет на рабочем столе", copy: "Поставьте светильник сбоку от экрана и подберите положение, при котором на дисплее нет отражения. Для чтения направьте свет на страницу.", label: "Работа", temperature: "2700 K", spread: "Локально", alt: "Настольный светильник FORMA освещает рабочую поверхность" },
  pause: { product: "F02", kicker: "Отдых / отражённый свет", title: "Мягкий фон у кресла", copy: "В этой сцене свет отражается от стены. Торшер обозначает отдельный уголок для вечерней паузы, не занимая место на столике.", label: "Отдых", temperature: "2700 K", spread: "На стену", alt: "Напольный светильник FORMA создаёт отражённый свет на стене" },
  meet: { product: "P03", kicker: "Разговор / рассеянный свет", title: "Общий свет над столом", copy: "Подвес становится центром обеденной зоны. Высоту и положение в реальном проекте подбирают под размер стола и уровень глаз сидящего человека.", label: "Разговор", temperature: "3000 K", spread: "На стол", alt: "Подвесной светильник FORMA над обеденным столом" }
};
const CART_KEY = "forma.cart.v1", MAX_QTY = 20;
const $ = (selector) => document.querySelector(selector);
const rubles = (value) => `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
const state = { cart: [], scene: "focus", dialogProduct: "M01", step: "form", quote: "", storageAvailable: true };
const cartDrawer = $(".cart-drawer"), productDialog = $("[data-product-dialog]"), orderDialog = $("[data-order-dialog]"), form = $("[data-order-form]");
let toastTimer;

// Treat persisted data as untrusted, accepting only known articles and bounded integers.
function parseCart(raw) {
  try {
    const data = JSON.parse(raw), counts = new Map();
    if (data?.version !== 1 || !Array.isArray(data.items)) return [];
    data.items.slice(0, 100).forEach((item) => {
      if (!item || typeof item.id !== "string" || !Object.hasOwn(products, item.id) || !Number.isSafeInteger(item.qty) || item.qty < 1) return;
      counts.set(item.id, Math.min(MAX_QTY, (counts.get(item.id) || 0) + Math.min(item.qty, MAX_QTY)));
    });
    return [...counts].map(([id, qty]) => ({ id, qty }));
  } catch { return []; }
}
try { state.cart = parseCart(localStorage.getItem(CART_KEY)); } catch { state.storageAvailable = false; }
const subtotal = () => state.cart.reduce((sum, item) => sum + products[item.id].price * item.qty, 0);
const signature = () => JSON.stringify(state.cart);
const shipping = () => form.elements.delivery.value === "courier" ? 1500 : 0;
function showToast(message) {
  const toast = $("[data-toast]"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}
function syncModalState() {
  document.body.classList.toggle("modal-open", !!$("dialog[open]"));
  document.body.classList.toggle("drawer-open", cartDrawer.open);
  cartDrawer.setAttribute("aria-hidden", String(!cartDrawer.open));
}
function openModal(dialog) { if (!dialog.open) dialog.showModal(); syncModalState(); }
function closeModal(dialog) { dialog.close(); syncModalState(); }
function setDrawer(open) { open ? openModal(cartDrawer) : closeModal(cartDrawer); }
function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  $("[data-cart-count]").textContent = count;
  $("[data-cart-open]").setAttribute("aria-label", `Открыть корзину, товаров: ${count}`);
  $("[data-cart-total]").textContent = rubles(subtotal());
  $("[data-checkout]").disabled = !count;
  $("[data-storage-note]").hidden = state.storageAvailable;
  $("[data-storage-note]").textContent = "Браузер не разрешил сохранить корзину. Она доступна до обновления страницы.";
  $("[data-cart-list]").innerHTML = !count
    ? '<div class="cart-empty"><p>Выберите первый светильник</p><span>Три модели для разных мест в доме.</span><button class="text-button" type="button" data-cart-browse>Смотреть коллекцию →</button></div>'
    : state.cart.map(({ id, qty }) => {
      const p = products[id];
      return `<div class="cart-item"><button class="cart-thumb" data-product-view="${id}" aria-label="Рассмотреть ${p.name}"><span class="thumb-crop" data-crop="${id}"><img src="assets/forma-collection.png" alt=""></span></button><div class="cart-item-copy"><div class="cart-item-title"><strong>${p.name}</strong><strong>${rubles(p.price * qty)}</strong></div><p>${p.code}</p><p>${rubles(p.price)} / шт.</p><div class="cart-item-actions"><div class="quantity" aria-label="Количество: ${p.name}"><button type="button" data-qty="${id}" data-change="-1" aria-label="Уменьшить количество: ${p.name}" ${qty === 1 ? "disabled" : ""}>−</button><output aria-label="Количество ${p.name}">${qty}</output><button type="button" data-qty="${id}" data-change="1" aria-label="Увеличить количество: ${p.name}" ${qty === MAX_QTY ? "disabled" : ""}>+</button></div><button class="remove-item" type="button" data-remove="${id}" aria-label="Удалить ${p.name}">Удалить</button></div></div></div>`;
    }).join("");
}
function updateCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify({ version: 1, items: state.cart })); state.storageAvailable = true; }
  catch { state.storageAvailable = false; }
  renderCart();
}
function addProduct(id) {
  if (!Object.hasOwn(products, id)) return;
  const item = state.cart.find((line) => line.id === id);
  if (item?.qty === MAX_QTY) { showToast("В демо можно добавить до 20 экземпляров одной модели"); return; }
  if (item) item.qty += 1; else state.cart.push({ id, qty: 1 });
  updateCart(); showToast(`В корзине: «${products[id].name}» · ${rubles(subtotal())}`);
}
function setScene(id) {
  const scene = scenes[id]; if (!scene) return;
  state.scene = id;
  document.querySelectorAll("[data-scene]").forEach((button) => {
    const selected = button.dataset.scene === id;
    button.setAttribute("aria-selected", String(selected)); button.tabIndex = selected ? 0 : -1;
  });
  $("#scene-panel").setAttribute("aria-labelledby", `scene-${id}`);
  for (const key of ["kicker", "title", "copy", "label", "temperature", "spread"]) $(`[data-scene-${key}]`).textContent = scene[key];
  $("[data-scene-product]").textContent = `${products[scene.product].name} / ${scene.product} · ${rubles(products[scene.product].price)}`;
  $("[data-scene-add]").setAttribute("aria-label", `Добавить ${products[scene.product].name} в корзину`);
  $("[data-scene-visual]").dataset.sceneVisual = id; $("[data-scene-description]").setAttribute("aria-label", scene.alt);
}
function openProduct(id) {
  if (!Object.hasOwn(products, id)) return;
  const p = products[id]; state.dialogProduct = id;
  $(".dialog-image").dataset.crop = id; $("[data-dialog-image]").alt = `${p.name}, ${p.code}`;
  for (const [key, value] of Object.entries({ code: p.code, title: p.name, text: p.text, light: p.light, place: p.place, price: rubles(p.price) })) $(`[data-dialog-${key}]`).textContent = value;
  $("[data-dialog-add]").textContent = `В корзину · ${rubles(p.price)}`; openModal(productDialog);
}
function renderOrderCost() {
  $("[data-order-subtotal]").textContent = rubles(subtotal());
  $("[data-order-shipping]").textContent = shipping() ? rubles(shipping()) : "Бесплатно";
  $("[data-order-total]").textContent = rubles(subtotal() + shipping());
}
function clearError(input) { input.removeAttribute("aria-invalid"); $(`#${input.name}-error`).textContent = ""; }
function setDelivery() {
  const courier = form.elements.delivery.value === "courier";
  $("[data-address-field]").hidden = !courier; $("[data-pickup-note]").hidden = courier;
  form.elements.address.required = courier; form.elements.address.disabled = !courier;
  clearError(form.elements.address); renderOrderCost();
}
function validateOrder() {
  let firstInvalid;
  ["name", "email", "address"].forEach((name) => {
    const input = form.elements[name]; input.value = input.value.trim(); clearError(input);
    let message = "";
    if (!input.disabled && !input.value) message = { name: "Укажите имя или заполните примером", email: "Укажите электронную почту", address: "Укажите улицу и дом в Москве" }[name];
    else if (!input.disabled && !input.validity.valid) message = name === "email" ? "Проверьте адрес: например, name@example.com" : "Проверьте значение";
    else if (!input.disabled && name === "address" && input.value.length < 5) message = "Укажите улицу и номер дома";
    if (message) { input.setAttribute("aria-invalid", "true"); $(`#${name}-error`).textContent = message; firstInvalid ||= input; }
  });
  firstInvalid?.focus(); return !firstInvalid;
}
function orderStep(step) {
  state.step = step;
  ["form", "review", "success"].forEach((name) => {
    $(`[data-order-${name}-panel]`).hidden = name !== step;
    const indicator = $(`[data-step="${name}"]`);
    if (name === step) indicator.setAttribute("aria-current", "step"); else indicator.removeAttribute("aria-current");
  });
  $("#order-title").textContent = { form: "Оформление", review: "Проверьте заказ", success: "Демо-заказ готов" }[step];
  orderDialog.scrollTop = 0; $("#order-title").focus();
}
function renderLines(target, items) {
  target.innerHTML = items.map(({ id, qty }) => `<div class="order-line"><span><strong>${products[id].name}</strong><small>${id} · ${qty} шт. × ${rubles(products[id].price)}</small></span><strong>${rubles(products[id].price * qty)}</strong></div>`).join("");
}
function startOrder() {
  if (!state.cart.length) return;
  closeModal(cartDrawer); openModal(orderDialog); setDelivery(); orderStep("form");
}
function reviewOrder() {
  if (!state.cart.length || !validateOrder()) return;
  renderLines($("[data-review-lines]"), state.cart);
  $("[data-review-name]").textContent = form.elements.name.value;
  $("[data-review-email]").textContent = form.elements.email.value;
  $("[data-review-delivery]").textContent = shipping() ? `Курьер · Москва, ${form.elements.address.value}` : "Самовывоз · демонстрация";
  $("[data-review-subtotal]").textContent = rubles(subtotal());
  $("[data-review-shipping]").textContent = shipping() ? rubles(shipping()) : "Бесплатно";
  $("[data-review-total]").textContent = rubles(subtotal() + shipping());
  state.quote = signature(); orderStep("review");
}
function clearContacts() {
  form.reset();
  ["name", "email", "address"].forEach((name) => clearError(form.elements[name]));
  ["name", "email", "delivery"].forEach((key) => { $(`[data-review-${key}]`).textContent = ""; });
}
function cartChangedElsewhere() {
  state.quote = "";
  if (!orderDialog.open || state.step === "success") return;
  if (!state.cart.length) { closeModal(orderDialog); setDrawer(true); }
  else { setDelivery(); orderStep("form"); $("[data-order-alert]").hidden = false; }
}
function confirmOrder() {
  if (state.step !== "review" || !state.cart.length) return;
  // Recheck storage in case another tab changed it before its storage event arrived.
  try {
    const stored = parseCart(localStorage.getItem(CART_KEY));
    if (state.storageAvailable && JSON.stringify(stored) !== state.quote) { state.cart = stored; renderCart(); cartChangedElsewhere(); return; }
  } catch { /* Checkout can still use the in-memory selection. */ }
  if (signature() !== state.quote) { cartChangedElsewhere(); return; }
  renderLines($("[data-receipt-lines]"), state.cart);
  $("[data-receipt-total]").textContent = rubles(subtotal() + shipping());
  $("[data-receipt-shipping]").textContent = shipping() ? `Курьер · ${rubles(shipping())}` : "Самовывоз · бесплатно";
  $("[data-receipt-id]").textContent = `DEMO-${Date.now().toString(36).toUpperCase()}`;
  state.cart = []; updateCart(); clearContacts(); orderStep("success");
}
document.addEventListener("click", (event) => {
  const target = event.target;
  const add = target.closest("[data-add]"); if (add) addProduct(add.dataset.add);
  const view = target.closest("[data-product-view]"); if (view) openProduct(view.dataset.productView);
  const scene = target.closest("[data-scene]"); if (scene) setScene(scene.dataset.scene);
  if (target.closest("[data-scene-view]")) openProduct(scenes[state.scene].product);
  if (target.closest("[data-scene-add]")) addProduct(scenes[state.scene].product);
  if (target.closest("[data-dialog-add]")) { addProduct(state.dialogProduct); closeModal(productDialog); setDrawer(true); }
  if (target.closest("[data-dialog-close]")) closeModal(productDialog);
  if (target.closest("[data-cart-open]")) setDrawer(true);
  if (target.closest("[data-cart-close]")) setDrawer(false);
  if (target.closest("[data-cart-browse]")) { setDrawer(false); $("#collection").scrollIntoView(); }
  const quantity = target.closest("[data-qty]");
  if (quantity) {
    const { qty: id, change } = quantity.dataset, item = state.cart.find((line) => line.id === id);
    if (item) item.qty = Math.max(1, Math.min(MAX_QTY, item.qty + Number(change)));
    updateCart(); const replacement = $(`[data-qty="${id}"][data-change="${change}"]`);
    (replacement.disabled ? $(`[data-qty="${id}"][data-change="${-Number(change)}"]`) : replacement).focus();
  }
  const remove = target.closest("[data-remove]");
  if (remove) {
    const index = state.cart.findIndex((line) => line.id === remove.dataset.remove);
    state.cart = state.cart.filter((line) => line.id !== remove.dataset.remove); updateCart();
    const next = state.cart[Math.min(index, state.cart.length - 1)];
    (next ? $(`[data-remove="${next.id}"]`) : $("[data-cart-browse]")).focus();
  }
  if (target.closest("[data-checkout]")) startOrder();
  if (target.closest("[data-order-close]")) { closeModal(orderDialog); $("[data-cart-open]").focus(); }
  if (target.closest("[data-order-cart]")) { closeModal(orderDialog); setDrawer(true); }
  if (target.closest("[data-order-back]")) orderStep("form");
  if (target.closest("[data-demo-fill]")) {
    form.elements.name.value = "Алексей"; form.elements.email.value = "alex@example.com"; form.elements.address.value = "Примерная улица, дом 1, кв. 10";
    ["name", "email", "address"].forEach((name) => clearError(form.elements[name]));
  }
  if (target.closest("[data-order-confirm]")) confirmOrder();
  if (target.closest("[data-order-done]")) { closeModal(orderDialog); $("#collection").scrollIntoView(); $("[data-product-view]").focus({ preventScroll: true }); }
});
form.addEventListener("submit", (event) => { event.preventDefault(); reviewOrder(); });
form.addEventListener("change", (event) => { if (event.target.name === "delivery") setDelivery(); });
form.addEventListener("input", (event) => { if (["name", "email", "address"].includes(event.target.name)) clearError(event.target); });
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("close", syncModalState);
  let pressedOutside = false;
  const outside = (event) => { const box = dialog.getBoundingClientRect(); return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom; };
  dialog.addEventListener("pointerdown", (event) => { pressedOutside = event.target === dialog && outside(event); });
  dialog.addEventListener("click", (event) => { if (pressedOutside && event.target === dialog && outside(event)) closeModal(dialog); pressedOutside = false; });
});
orderDialog.addEventListener("close", () => { clearContacts(); $("[data-order-alert]").hidden = true; });
$(".segment").addEventListener("keydown", (event) => {
  if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const buttons = [...document.querySelectorAll("[data-scene]")], current = buttons.findIndex((button) => button.dataset.scene === state.scene);
  const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
  const index = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + direction + buttons.length) % buttons.length;
  buttons[index].focus(); setScene(buttons[index].dataset.scene); event.preventDefault();
});
window.addEventListener("storage", (event) => {
  if (event.key !== CART_KEY && event.key !== null) return;
  state.cart = parseCart(event.newValue); renderCart(); cartChangedElsewhere();
});
if (window.gsap && window.ScrollTrigger && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".hero-copy > *", { opacity: 0, y: 18, duration: .65, stagger: .07, ease: "power2.out" });
  gsap.utils.toArray(".reveal").forEach((element) => gsap.from(element, { opacity: 0, y: 24, duration: .65, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 92%", once: true } }));
}
renderCart(); setScene("focus");
if (window.lucide) window.lucide.createIcons();
