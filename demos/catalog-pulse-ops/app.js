const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const money = new Intl.NumberFormat("ru-RU");

const state = {
  onboardingStep: 0,
  team: 45,
  filter: "all",
  selectedTask: null,
  selectedStatus: "risk",
  channelChecks: 0,
  toastTimer: 0,
  appLoaded: false
};

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
}

function updateClock() {
  const value = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).format(new Date());
  $$('[data-clock], [data-app-clock]').forEach((node) => { node.textContent = value; });
}

function showToast(message) {
  const toast = $("[data-toast]");
  if (!toast) return;
  $("span", toast).textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function setupCanvas() {
  const canvas = $("[data-pulse-canvas]");
  if (!canvas || reduceMotion.matches) return;
  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let raf = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const pulse = (x, center, phase) => {
    const distance = (x - center) / Math.max(width, 1);
    const envelope = Math.exp(-Math.pow(distance * 12, 2));
    const wave = Math.sin(distance * 70 - phase) * envelope;
    return wave * Math.min(68, height * .09);
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    frame += .014;
    const movingCenter = ((frame * 105) % (width + 360)) - 180;
    const baseY = height * (width > 820 ? .72 : .58);

    context.lineWidth = 1.5;
    context.strokeStyle = "rgba(21,87,255,.84)";
    context.beginPath();
    for (let x = -8; x <= width + 8; x += 5) {
      const micro = Math.sin(x * .018 + frame * 1.8) * 2.5;
      const y = baseY + micro + pulse(x, movingCenter, frame * 6);
      if (x === -8) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.stroke();

    for (let index = 0; index < 5; index += 1) {
      const x = ((frame * (52 + index * 7) + index * 240) % (width + 80)) - 40;
      const y = baseY + Math.sin(x * .018 + frame * 1.8) * 2.5 + pulse(x, movingCenter, frame * 6);
      context.fillStyle = index === 2 ? "#ff5d52" : "#1557ff";
      context.beginPath();
      context.arc(x, y, index === 2 ? 4 : 2.5, 0, Math.PI * 2);
      context.fill();
    }
    raf = window.requestAnimationFrame(draw);
  };

  resize();
  draw();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.cancelAnimationFrame(raf);
    else draw();
  });
}

function setupEntranceMotion() {
  if (!window.gsap || reduceMotion.matches) return;
  window.gsap.from(".hero-copy > *", {
    y: 32, opacity: 0, duration: .8, stagger: .08, ease: "power3.out", delay: .12
  });
  window.gsap.from(".hero-stream", { x: 38, opacity: 0, duration: .9, ease: "power3.out", delay: .35 });
  window.gsap.from(".hero-status > div", { y: 18, opacity: 0, duration: .65, stagger: .08, ease: "power2.out", delay: .65 });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const targets = entry.target.matches(".signal-route") ? $$("article", entry.target) : [entry.target];
      window.gsap.fromTo(targets, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: .65, stagger: .11, ease: "power3.out" });
      observer.unobserve(entry.target);
    });
  }, { threshold: .18 });
  $$(".system-intro, .signal-route, .pricing-copy, .price-console, .closing-section h2").forEach((node) => observer.observe(node));
}

function setupPricing() {
  const team = $("#team-size");
  const locations = $("#location-size");
  const billing = $$('[name="billing"]');
  if (!team || !locations) return;

  const render = () => {
    const teamCount = Number(team.value);
    const locationCount = Number(locations.value);
    const annual = billing.find((input) => input.checked)?.value === "year";
    const monthly = 15900 + teamCount * 420 + locationCount * 1900;
    const price = Math.round((annual ? monthly * .82 : monthly) / 100) * 100;
    $("[data-team-output]").textContent = String(teamCount);
    $("[data-location-output]").textContent = String(locationCount);
    $("[data-price-output]").textContent = `${money.format(price)} ₽`;
    $("[data-price-note]").textContent = annual ? "в месяц при оплате за год · запуск включён" : "в месяц · запуск включён";
    team.style.setProperty("--range", `${(teamCount - 10) / 190 * 100}%`);
    locations.style.setProperty("--range", `${(locationCount - 1) / 39 * 100}%`);
  };
  [team, locations, ...billing].forEach((input) => input.addEventListener("input", render));
  render();
}

function renderOnboarding() {
  $$("[data-step]").forEach((step) => step.classList.toggle("is-active", Number(step.dataset.step) === state.onboardingStep));
  $("[data-onboarding-progress]").style.width = `${((state.onboardingStep + 1) / 3) * 100}%`;
  const back = $("[data-onboarding-back]");
  const next = $("[data-onboarding-next]");
  back.disabled = state.onboardingStep === 0;
  next.innerHTML = state.onboardingStep === 2
    ? 'Открыть кабинет <i data-lucide="arrow-up-right"></i>'
    : 'Дальше <i data-lucide="arrow-right"></i>';
  refreshIcons();
}

function openOnboarding() {
  const dialog = $("[data-onboarding]");
  state.onboardingStep = 0;
  renderOnboarding();
  if (!dialog.open) dialog.showModal();
}

function closeOnboarding() {
  const dialog = $("[data-onboarding]");
  if (dialog?.open) dialog.close();
}

function setupOnboarding() {
  $$('[data-open-onboarding]').forEach((button) => button.addEventListener("click", openOnboarding));
  $("[data-close-onboarding]")?.addEventListener("click", closeOnboarding);
  $("[data-onboarding]")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeOnboarding();
  });
  $("[data-onboarding-back]")?.addEventListener("click", () => {
    state.onboardingStep = Math.max(0, state.onboardingStep - 1);
    renderOnboarding();
  });
  $("[data-onboarding-next]")?.addEventListener("click", () => {
    if (state.onboardingStep < 2) {
      state.onboardingStep += 1;
      renderOnboarding();
      return;
    }
    const selected = $$('[name="priority"]:checked');
    if (!selected.length) {
      showToast("Выберите хотя бы один приоритет");
      return;
    }
    closeOnboarding();
    openApp();
  });
  $$('[data-team-change]').forEach((button) => button.addEventListener("click", () => {
    state.team = Math.max(10, Math.min(200, state.team + Number(button.dataset.teamChange)));
    $("[data-onboarding-team]").textContent = String(state.team);
  }));
}

function openApp(options = {}) {
  const shell = $("[data-app-shell]");
  document.body.dataset.view = "app";
  shell.setAttribute("aria-hidden", "false");
  const loading = $("[data-loading-state]");
  loading.classList.remove("is-hidden");
  if (window.gsap && !reduceMotion.matches) {
    window.gsap.fromTo(shell, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(145% at 50% 50%)", duration: .75, ease: "power3.inOut", clearProps: "clipPath" });
  }
  window.setTimeout(() => {
    loading.classList.add("is-hidden");
    state.appLoaded = true;
  }, options.instant ? 40 : 720);
}

function exitApp() {
  closeRisk();
  document.body.dataset.view = "site";
  $("[data-app-shell]").setAttribute("aria-hidden", "true");
  $("#top")?.scrollIntoView({ block: "start" });
}

function setupAppNavigation() {
  $$('[data-open-demo]').forEach((button) => button.addEventListener("click", () => openApp()));
  $$('[data-exit-app]').forEach((button) => button.addEventListener("click", exitApp));
  $$('[data-app-view]').forEach((button) => button.addEventListener("click", () => {
    $$('[data-app-view]').forEach((item) => item.classList.toggle("is-active", item === button));
    const view = button.dataset.appView;
    if (view === "overview") {
      setFilter("all");
      $("[data-dashboard]").scrollIntoView({ block: "start" });
      $("[data-workspace-title]").textContent = "Операционная смена";
    }
    if (view === "queue") {
      setFilter("all");
      $(".task-panel").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      $("[data-workspace-title]").textContent = "Очередь задач";
    }
    if (view === "risks") {
      setFilter("risk");
      $(".task-panel").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      $("[data-workspace-title]").textContent = "Риски смены";
    }
    if (view === "activity") {
      $(".activity-panel").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      $("[data-workspace-title]").textContent = "Журнал смены";
    }
  }));
}

function taskMatches(row) {
  const query = $("[data-task-search]").value.trim().toLocaleLowerCase("ru");
  const filterMatches = state.filter === "all" || row.dataset.kind === state.filter;
  const queryMatches = !query || row.textContent.toLocaleLowerCase("ru").includes(query);
  return filterMatches && queryMatches;
}

function renderTasks() {
  const rows = $$("button.task-row");
  let visible = 0;
  rows.forEach((row) => {
    const matches = taskMatches(row);
    row.hidden = !matches;
    if (matches) visible += 1;
  });
  $("[data-empty-state]").hidden = visible > 0;
}

function setFilter(filter) {
  state.filter = filter;
  $$('[data-filter]').forEach((button) => button.classList.toggle("is-active", button.dataset.filter === filter));
  renderTasks();
}

function setupTaskFilters() {
  $$('[data-filter]').forEach((button) => button.addEventListener("click", () => setFilter(button.dataset.filter)));
  $("[data-task-search]")?.addEventListener("input", renderTasks);
  $("[data-reset-filters]")?.addEventListener("click", () => {
    $("[data-task-search]").value = "";
    setFilter("all");
  });
}

function taskDetails(row) {
  const values = {
    temperature: { location: "Южная", owner: "Антон Л.", code: "OPS-1842 · высокий приоритет", description: "Датчик витрины №4 передал 12°C вместо допустимых 2–6°C. Товар перенесён в резервную зону." },
    delivery: { location: "Речной", owner: "Мария К.", code: "OPS-1839 · средний приоритет", description: "Поставка задерживается на 38 минут. Команда перестроила порядок приёмки и предупредила зал." },
    shift: { location: "Сокол", owner: "Елена С.", code: "OPS-1834 · средний приоритет", description: "В вечерней смене не закрыта одна позиция. Требуется подтвердить замену до 11:00." },
    checklist: { location: "Центр", owner: "Денис В.", code: "OPS-1828 · обычный приоритет", description: "Чек-лист открытия заполнен. Осталось проверить фотографии и подтвердить готовность площадки." }
  };
  return values[row.dataset.task] || values.temperature;
}

function openRisk(row) {
  state.selectedTask = row;
  state.channelChecks = 0;
  state.selectedStatus = row.dataset.kind === "risk" ? "risk" : row.dataset.kind === "normal" ? "work" : "work";
  const details = taskDetails(row);
  $("[data-risk-title]").textContent = row.dataset.title;
  $(".risk-drawer header p").textContent = details.code;
  $("[data-risk-location]").textContent = details.location;
  $("[data-risk-owner]").textContent = details.owner;
  $(".risk-drawer > section > p:last-child").textContent = details.description;
  $$('[data-risk-status]').forEach((button) => button.classList.toggle("is-active", button.dataset.riskStatus === state.selectedStatus));
  const message = $("[data-channel-message]");
  message.hidden = true;
  message.className = "inline-message";
  $("[data-check-channel]").textContent = "Проверить";
  const drawer = $("[data-risk-drawer]");
  const backdrop = $(".drawer-backdrop");
  backdrop.hidden = false;
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  window.setTimeout(() => $("[data-close-risk]", drawer)?.focus(), 80);
}

function closeRisk() {
  const drawer = $("[data-risk-drawer]");
  if (!drawer) return;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  window.setTimeout(() => { $(".drawer-backdrop").hidden = true; }, 280);
}

function setupRiskDrawer() {
  $$("button.task-row").forEach((row) => row.addEventListener("click", () => openRisk(row)));
  $$('[data-close-risk]').forEach((button) => button.addEventListener("click", closeRisk));
  $$('[data-risk-status]').forEach((button) => button.addEventListener("click", () => {
    state.selectedStatus = button.dataset.riskStatus;
    $$('[data-risk-status]').forEach((item) => item.classList.toggle("is-active", item === button));
  }));
  $("[data-check-channel]")?.addEventListener("click", () => {
    state.channelChecks += 1;
    const message = $("[data-channel-message]");
    message.hidden = false;
    if (state.channelChecks === 1) {
      message.textContent = "Свежего ответа пока нет. Канал доступен — повторите запрос.";
      message.classList.remove("is-success");
      $("[data-check-channel]").textContent = "Повторить";
    } else {
      message.textContent = "Сигнал получен: 4°C, состояние в норме.";
      message.classList.add("is-success");
      $("[data-check-channel]").textContent = "Проверено";
    }
  });
  $("[data-save-risk]")?.addEventListener("click", () => {
    const row = state.selectedTask;
    if (!row) return;
    const status = $(".status", row);
    const labels = { risk: "Риск", work: "В работе", resolved: "Решено" };
    status.textContent = labels[state.selectedStatus];
    status.className = `status status-${state.selectedStatus}`;
    const wasRisk = row.dataset.kind === "risk";
    if (state.selectedStatus === "resolved") row.dataset.kind = "resolved";
    else if (state.selectedStatus === "risk") row.dataset.kind = "risk";
    else row.dataset.kind = "normal";
    if (wasRisk && state.selectedStatus === "resolved") {
      const riskCount = $("[data-risk-count]");
      const badge = $("[data-risk-badge]");
      const next = Math.max(0, Number(riskCount.textContent) - 1);
      riskCount.textContent = String(next);
      badge.textContent = String(next);
    }
    const activity = $("[data-activity-log]");
    const item = document.createElement("li");
    item.innerHTML = `<i class="is-green"></i><div><b>${state.selectedStatus === "resolved" ? "Риск решён" : "Статус обновлён"}</b><p>${taskDetails(row).location} · ${row.dataset.title}</p><time>${new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date())}</time></div>`;
    activity.prepend(item);
    renderTasks();
    closeRisk();
    showToast("Решение сохранено в журнале");
  });
}

function setupSecondaryControls() {
  const bell = $(".app-header .icon-button");
  bell?.addEventListener("click", () => showToast("Новых уведомлений нет"));
  $(".sidebar-user")?.addEventListener("click", () => showToast("Профиль: Егор Арлачев · администратор"));
  $(".activity-panel .icon-button")?.addEventListener("click", () => showToast("Журнал показывает все типы событий"));
}

function setupKeyboard() {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if ($('[data-risk-drawer]').classList.contains("is-open")) closeRisk();
  });
}

refreshIcons();
updateClock();
window.setInterval(updateClock, 1000);
setupCanvas();
setupEntranceMotion();
setupPricing();
setupOnboarding();
setupAppNavigation();
setupTaskFilters();
setupRiskDrawer();
setupSecondaryControls();
setupKeyboard();
