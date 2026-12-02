const models = {
  n40: {
    id: "n40", name: "N-40", label: "Компактная станция", image: "/portfolio/demos/catalog-kontur/assets/model-n40.webp",
    media: ["water", "glycol"], flow: 40, pressure: 6, power: 7.5, price: 486000,
    dimensions: "780 × 1640 × 920", material: "AISI 304", days: 16, pumps: 1
  },
  v90: {
    id: "v90", name: "V-90", label: "Вертикальная станция", image: "/portfolio/demos/catalog-kontur/assets/model-v90.webp",
    media: ["water", "glycol"], flow: 90, pressure: 12, power: 15, price: 860000,
    dimensions: "1880 × 1260 × 1140", material: "AISI 304", days: 19, pumps: 2
  },
  p160: {
    id: "p160", name: "P-160", label: "Процессная станция", image: "/portfolio/demos/catalog-kontur/assets/model-p160.webp",
    media: ["process", "water"], flow: 160, pressure: 16, power: 45, price: 1480000,
    dimensions: "1340 × 2780 × 1480", material: "Сталь / AISI 304", days: 26, pumps: 1
  },
  c24: {
    id: "c24", name: "C-24", label: "Дозирующий модуль", image: "/portfolio/demos/catalog-kontur/assets/model-c24.webp",
    media: ["chemical", "process"], flow: 24, pressure: 10, power: 5.5, price: 1120000,
    dimensions: "1720 × 1160 × 880", material: "AISI 316L / PTFE", days: 24, pumps: 2
  }
};

const mediumContent = {
  water: { label: "Чистая вода", result: "AISI 304 · SiC/SiC", recommended: 1 },
  glycol: { label: "Гликоль", result: "EPDM · частотное регулирование", recommended: 1 },
  process: { label: "Техжидкость", result: "AISI 316 · контроль состава", recommended: 3 },
  chemical: { label: "Агрессивная среда", result: "AISI 316L · PTFE · герметичный контур", recommended: 4 }
};

const money = new Intl.NumberFormat("ru-RU");
const track = document.querySelector("[data-track]");
const journey = document.querySelector("[data-journey]");
const panels = [...document.querySelectorAll("[data-panel]")];
const routeProgress = document.querySelector("[data-route-progress]");
const routeIndex = document.querySelector("[data-route-index]");
const dotsWrap = document.querySelector("[data-journey-dots]");
const selectedForCompare = [];
let activePanel = 0;
let currentMedium = "water";
let currentCalculation;
let horizontalTween;
let horizontalTrigger;
let toastTimer;

function formatPrice(value) {
  return `${money.format(Math.round(value / 1000) * 1000)} ₽`;
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function setActivePanel(index) {
  const next = Math.max(0, Math.min(panels.length - 1, index));
  activePanel = next;
  routeIndex.textContent = `${String(next + 1).padStart(2, "0")} / ${String(panels.length).padStart(2, "0")}`;
  routeProgress.style.transform = `scaleX(${next / (panels.length - 1)})`;
  [...dotsWrap.children].forEach((dot, dotIndex) => dot.classList.toggle("is-active", dotIndex === next));
  document.querySelector("[data-journey-prev]").disabled = next === 0;
  document.querySelector("[data-journey-next]").disabled = next === panels.length - 1;
}

function createJourneyDots() {
  dotsWrap.innerHTML = panels.map((_, index) => `<button type="button" aria-label="Экран ${index + 1}" data-dot="${index}"></button>`).join("");
  dotsWrap.addEventListener("click", (event) => {
    const button = event.target.closest("[data-dot]");
    if (button) scrollToPanel(Number(button.dataset.dot));
  });
}

function isMobileJourney() {
  return window.matchMedia("(max-width: 780px)").matches;
}

function scrollToPanel(index) {
  const target = panels[Math.max(0, Math.min(panels.length - 1, index))];
  if (isMobileJourney()) {
    const left = target.offsetLeft - (track.clientWidth - target.clientWidth) / 2;
    track.scrollTo({ left, behavior: "smooth" });
    if (journey.getBoundingClientRect().top > 80 || journey.getBoundingClientRect().bottom < 80) {
      journey.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }
  if (horizontalTrigger) {
    const distance = Math.max(1, track.scrollWidth - window.innerWidth);
    const ratio = target.offsetLeft / distance;
    const targetScroll = horizontalTrigger.start + (horizontalTrigger.end - horizontalTrigger.start) * ratio;
    window.scrollTo({ top: targetScroll, behavior: "smooth" });
  } else {
    journey.scrollIntoView({ behavior: "smooth" });
  }
}

document.querySelectorAll("[data-scroll-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    scrollToPanel(Number(button.dataset.scrollPanel));
    closeMenu();
  });
});
document.querySelector("[data-journey-prev]").addEventListener("click", () => scrollToPanel(activePanel - 1));
document.querySelector("[data-journey-next]").addEventListener("click", () => scrollToPanel(activePanel + 1));

function setMedium(medium) {
  currentMedium = medium;
  document.querySelectorAll("[data-medium]").forEach((button) => {
    const active = button.dataset.medium === medium;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.querySelector("[data-medium-result]").textContent = mediumContent[medium].result;
  document.querySelector("[data-calc-medium]").value = medium;
  document.querySelectorAll(".model-panel[data-media]").forEach((panel) => {
    panel.classList.toggle("is-muted", !panel.dataset.media.split(" ").includes(medium));
  });
  updateCalculation();
}

document.querySelectorAll("[data-medium]").forEach((button) => button.addEventListener("click", () => setMedium(button.dataset.medium)));
document.querySelector("[data-go-recommended]").addEventListener("click", () => scrollToPanel(mediumContent[currentMedium].recommended));

function optionMarkup(selected) {
  return Object.values(models).map((model) => `<option value="${model.id}"${model.id === selected ? " selected" : ""}>${model.name} · ${model.label}</option>`).join("");
}

const compareA = document.querySelector("[data-compare-a]");
const compareB = document.querySelector("[data-compare-b]");
compareA.innerHTML = optionMarkup("n40");
compareB.innerHTML = optionMarkup("p160");

function updateCompareButtons() {
  document.querySelectorAll("[data-toggle-compare]").forEach((button) => {
    const active = selectedForCompare.includes(button.dataset.toggleCompare);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    button.innerHTML = `<span aria-hidden="true">${active ? "✓" : "+"}</span> ${active ? "Выбрано" : "В сравнение"}`;
  });
}

function updateComparison() {
  if (compareA.value === compareB.value) {
    compareB.value = Object.keys(models).find((id) => id !== compareA.value) || compareB.value;
  }
  const a = models[compareA.value];
  const b = models[compareB.value];
  const imageA = document.querySelector("[data-compare-image-a]");
  const imageB = document.querySelector("[data-compare-image-b]");
  imageA.src = a.image;
  imageA.alt = `${a.label} ${a.name}`;
  imageB.src = b.image;
  imageB.alt = `${b.label} ${b.name}`;
  document.querySelector("[data-compare-name-a]").textContent = a.name;
  document.querySelector("[data-compare-name-b]").textContent = b.name;
  document.querySelector("[data-compare-facts]").innerHTML = [
    ["Подача", `${a.flow} м³/ч`, `${b.flow} м³/ч`],
    ["Давление", `${a.pressure} бар`, `${b.pressure} бар`],
    ["Габарит В×Д×Ш", a.dimensions, b.dimensions]
  ].map(([label, left, right]) => `<div><span>${label}</span><b>${left}</b><i>${right}</i></div>`).join("");
}

document.querySelectorAll("[data-toggle-compare]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.toggleCompare;
    const existing = selectedForCompare.indexOf(id);
    if (existing >= 0) selectedForCompare.splice(existing, 1);
    else if (selectedForCompare.length < 2) selectedForCompare.push(id);
    else {
      selectedForCompare.shift();
      selectedForCompare.push(id);
      showToast("Первая система заменена новой");
    }
    if (selectedForCompare[0]) compareA.value = selectedForCompare[0];
    if (selectedForCompare[1]) compareB.value = selectedForCompare[1];
    updateCompareButtons();
    updateComparison();
    if (selectedForCompare.length === 2) showToast("Две системы готовы к сравнению");
  });
});

[compareA, compareB].forEach((select) => select.addEventListener("change", updateComparison));
document.querySelector("[data-swap-compare]").addEventListener("click", () => {
  const previous = compareA.value;
  compareA.value = compareB.value;
  compareB.value = previous;
  updateComparison();
});

const calcMedium = document.querySelector("[data-calc-medium]");
const calcFlow = document.querySelector("[data-calc-flow]");
const calcPressure = document.querySelector("[data-calc-pressure]");
const calcReserve = document.querySelector("[data-calc-reserve]");

function chooseConfiguration(medium, flow, pressure, reserve) {
  const matching = Object.values(models).filter((model) => model.media.includes(medium));
  const pressureReady = matching.filter((model) => model.pressure >= pressure);
  const pool = pressureReady.length ? pressureReady : matching;
  const ranked = pool.map((model) => {
    const working = Math.max(1, Math.ceil(flow / model.flow));
    return { model, working, score: model.price * working + Math.abs(model.pressure - pressure) * 9000 };
  }).sort((a, b) => a.score - b.score);
  const selected = ranked[0] || { model: models.v90, working: 1 };
  const reserveUnits = reserve ? 1 : 0;
  const totalPumps = selected.working * selected.model.pumps + reserveUnits;
  const pressureFactor = pressure > selected.model.pressure ? 1.18 : 1;
  const reserveCost = reserve ? selected.model.price * .58 : 0;
  const price = (selected.model.price * selected.working + reserveCost) * pressureFactor;
  const days = selected.model.days + (selected.working - 1) * 4 + reserveUnits * 3;
  return {
    model: selected.model, working: selected.working, totalPumps, medium, flow, pressure, reserve,
    material: medium === "chemical" ? "AISI 316L / PTFE" : medium === "process" ? "AISI 316" : selected.model.material,
    power: selected.model.power * selected.working + reserveUnits * selected.model.power,
    price, days
  };
}

function updateCalculation() {
  const flow = Number(calcFlow.value);
  const pressure = Number(calcPressure.value);
  currentCalculation = chooseConfiguration(calcMedium.value, flow, pressure, calcReserve.checked);
  document.querySelector("[data-flow-output]").textContent = `${flow} м³/ч`;
  document.querySelector("[data-pressure-output]").textContent = `${pressure} бар`;
  document.querySelector("[data-result-series]").textContent = currentCalculation.working > 1 ? `${currentCalculation.model.name} × ${currentCalculation.working}` : currentCalculation.model.name;
  document.querySelector("[data-result-pumps]").textContent = `${currentCalculation.totalPumps} ${currentCalculation.totalPumps === 1 ? "насос" : currentCalculation.totalPumps < 5 ? "насоса" : "насосов"}`;
  document.querySelector("[data-result-power]").textContent = `${String(currentCalculation.power).replace(".", ",")} кВт`;
  document.querySelector("[data-result-material]").textContent = currentCalculation.material;
  document.querySelector("[data-result-time]").textContent = `${currentCalculation.days}–${currentCalculation.days + 5} дней`;
  document.querySelector("[data-result-price]").textContent = formatPrice(currentCalculation.price);
}

[calcMedium, calcFlow, calcPressure, calcReserve].forEach((control) => {
  control.addEventListener("input", updateCalculation);
  control.addEventListener("change", updateCalculation);
});

document.querySelector("[data-use-comparison]").addEventListener("click", () => {
  const model = models[compareA.value];
  calcMedium.value = model.media[0];
  calcFlow.value = Math.min(250, Math.max(12, Math.round(model.flow * .8)));
  calcPressure.value = Math.min(16, model.pressure);
  updateCalculation();
  scrollToPanel(6);
});

function specificationText() {
  const calc = currentCalculation;
  return [
    "КОНТУР — ПРЕДВАРИТЕЛЬНАЯ СПЕЦИФИКАЦИЯ", "",
    `Рабочая среда: ${mediumContent[calc.medium].label}`,
    `Расчётная подача: ${calc.flow} м³/ч`,
    `Расчётное давление: ${calc.pressure} бар`,
    `Система: ${calc.model.name}${calc.working > 1 ? ` × ${calc.working}` : ""}`,
    `Насосов в конфигурации: ${calc.totalPumps}`,
    `Материал: ${calc.material}`,
    `Суммарная мощность: ${String(calc.power).replace(".", ",")} кВт`,
    `Резерв N+1: ${calc.reserve ? "да" : "нет"}`,
    `Ориентировочный срок: ${calc.days}–${calc.days + 5} дней`,
    `Ориентировочная стоимость: от ${formatPrice(calc.price)}`, "",
    "Финальный подбор требует проверки исходных данных инженером."
  ].join("\n");
}

document.querySelector("[data-download-spec]").addEventListener("click", () => {
  const blob = new Blob([specificationText()], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `kontur-${currentCalculation.model.name.toLowerCase()}-spec.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Спецификация скачана");
});

const requestModal = document.querySelector("[data-request-modal]");
function openRequest() {
  document.querySelector("[data-request-summary]").textContent = specificationText();
  document.querySelector("[data-request-note]").textContent = "Демо не отправляет данные: сообщение останется в буфере обмена.";
  requestModal.showModal();
}
document.querySelectorAll("[data-open-request]").forEach((button) => button.addEventListener("click", openRequest));
document.querySelector("[data-close-modal]").addEventListener("click", () => requestModal.close());
requestModal.addEventListener("click", (event) => { if (event.target === requestModal) requestModal.close(); });
document.querySelector("[data-copy-request]").addEventListener("click", async () => {
  const name = document.querySelector("[data-request-name]").value.trim();
  const contact = document.querySelector("[data-request-contact]").value.trim();
  const text = `${specificationText()}\n\nКонтакт: ${name || "не указан"}\nТелефон или e-mail: ${contact || "не указан"}`;
  try {
    await navigator.clipboard.writeText(text);
    document.querySelector("[data-request-note]").textContent = "Заявка скопирована. Её можно отправить инженеру удобным способом.";
    showToast("Заявка скопирована");
  } catch {
    document.querySelector("[data-request-note]").textContent = "Буфер недоступен. Скачайте спецификацию из расчёта.";
  }
});

const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
function closeMenu() {
  header.classList.remove("is-menu-open");
  document.body.classList.remove("is-menu-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Открыть меню");
}
menuButton.addEventListener("click", () => {
  const open = !header.classList.contains("is-menu-open");
  header.classList.toggle("is-menu-open", open);
  document.body.classList.toggle("is-menu-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
});
document.querySelectorAll(".main-nav a").forEach((link) => link.addEventListener("click", closeMenu));

let mobileScrollFrame;
track.addEventListener("scroll", () => {
  if (!isMobileJourney()) return;
  window.cancelAnimationFrame(mobileScrollFrame);
  mobileScrollFrame = window.requestAnimationFrame(() => {
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;
    panels.forEach((panel, index) => {
      const panelCenter = panel.offsetLeft + panel.clientWidth / 2;
      const nextDistance = Math.abs(panelCenter - center);
      if (nextDistance < distance) { distance = nextDistance; closest = index; }
    });
    setActivePanel(closest);
  });
}, { passive: true });

window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  document.querySelector("[data-header-progress]").style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
}, { passive: true });

function initMotion() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.gsap || !window.ScrollTrigger || reduced) return;
  window.gsap.registerPlugin(window.ScrollTrigger);
  window.gsap.from(".hero-content > *", { autoAlpha: 0, y: 24, duration: .72, stagger: .09, ease: "power3.out", delay: .12 });
  window.gsap.from(".hero-image", { scale: 1.035, duration: 1.35, ease: "power2.out" });
  if (isMobileJourney()) return;

  const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
  horizontalTween = window.gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: {
      trigger: journey,
      start: "top top",
      end: () => `+=${distance()}`,
      pin: document.querySelector("[data-pin]"),
      scrub: .8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => setActivePanel(Math.round(self.progress * (panels.length - 1)))
    }
  });
  horizontalTrigger = horizontalTween.scrollTrigger;

  document.querySelectorAll(".model-panel").forEach((panel) => {
    const visual = panel.querySelector(".model-visual");
    window.gsap.fromTo(visual, { xPercent: 26, rotate: 1.2 }, {
      xPercent: -10,
      rotate: -1,
      ease: "none",
      scrollTrigger: { trigger: panel, containerAnimation: horizontalTween, start: "left right", end: "right left", scrub: true }
    });
    window.gsap.from(panel.querySelector(".model-copy"), {
      autoAlpha: 0,
      x: 70,
      duration: .65,
      ease: "power2.out",
      scrollTrigger: { trigger: panel, containerAnimation: horizontalTween, start: "left 70%", once: true }
    });
  });
}

createJourneyDots();
setActivePanel(0);
setMedium("water");
updateCompareButtons();
updateComparison();
updateCalculation();
initMotion();
