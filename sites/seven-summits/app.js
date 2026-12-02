(function () {
  "use strict";

  const data = window.SevenPeaksData || { trips: [], elbrusDates: [] };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function setYear() {
    $$("[data-current-year]").forEach((node) => {
      node.textContent = new Date().getFullYear();
    });
  }

  function initMobileMenu() {
    const trigger = $("[data-menu-toggle]");
    const menu = $("[data-mobile-menu]");
    if (!trigger || !menu) return;

    const close = () => {
      trigger.setAttribute("aria-expanded", "false");
      menu.hidden = true;
      document.body.classList.remove("menu-open");
    };

    trigger.addEventListener("click", () => {
      const willOpen = trigger.getAttribute("aria-expanded") !== "true";
      trigger.setAttribute("aria-expanded", String(willOpen));
      menu.hidden = !willOpen;
      document.body.classList.toggle("menu-open", willOpen);
    });

    $$('a', menu).forEach((link) => link.addEventListener("click", close));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
        close();
        trigger.focus();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 960) close();
    });
  }

  function initFinder() {
    const finder = $("[data-trip-finder]");
    if (!finder) return;

    const selections = {
      experience: "none",
      goal: "summit",
      month: "august",
      maxdays: "10"
    };

    const countMatches = () => {
      return data.trips.filter((trip) => {
        const experience = selections.experience === "none" ? ["none", "first"] : [selections.experience];
        const goal = selections.goal === "summit" ? ["summit"] : [selections.goal];
        const month = selections.month === "any" ? true : trip.month === selections.month || trip.month === "any";
        return experience.includes(trip.experience) && goal.includes(trip.goal) && month && trip.days <= Number(selections.maxdays);
      }).length;
    };

    const update = () => {
      const count = countMatches();
      const output = $("[data-finder-count]", finder);
      if (output) output.textContent = count || "3 ближайшие";
    };

    $$("[data-choice]", finder).forEach((button) => {
      button.addEventListener("click", () => {
        const group = button.dataset.group;
        selections[group] = button.dataset.value;
        $$(`[data-choice][data-group="${group}"]`, finder).forEach((peer) => {
          const selected = peer === button;
          peer.classList.toggle("is-selected", selected);
          peer.setAttribute("aria-pressed", String(selected));
        });
        update();
      });
    });

    const submit = $("[data-finder-submit]", finder);
    if (submit) {
      submit.addEventListener("click", () => {
        const query = new URLSearchParams(selections);
        window.location.href = `catalog.html?${query.toString()}`;
      });
    }
    update();
  }

  function difficulty(value, label) {
    return `
      <span class="difficulty" aria-label="${label}: ${value} из 5">
        <span class="difficulty__label">${label}</span>
        <span class="difficulty__dots" aria-hidden="true">
          ${[1, 2, 3, 4, 5].map((step) => `<i class="${step <= value ? "is-on" : ""}"></i>`).join("")}
        </span>
      </span>`;
  }

  function tripCard(trip, headingLevel = 3) {
    const heading = `h${headingLevel}`;
    const link = trip.featured || trip.id.startsWith("elbrus-") ? "elbrus.html" : "#";
    return `
      <article class="trip-card" data-trip-id="${trip.id}">
        <a class="trip-card__media" href="${link}" aria-label="Открыть программу: ${trip.name}">
          <img src="${trip.photo}" alt="${trip.alt}" loading="lazy" width="1024" height="768">
          <span class="trip-card__tag">${trip.tag}</span>
        </a>
        <div class="trip-card__body">
          <p class="eyebrow">${trip.type} · ${trip.region}</p>
          <${heading} class="trip-card__title"><a href="${link}">${trip.name}</a></${heading}>
          <div class="trip-card__facts" aria-label="Основные параметры">
            <span><b>${trip.altitude}</b><small>высота</small></span>
            <span><b>${trip.days} ${trip.days === 1 ? "день" : "дней"}</b><small>длительность</small></span>
          </div>
          <div class="trip-card__difficulty">
            ${difficulty(trip.physical, "Физически")}
            ${difficulty(trip.technical, "Технически")}
          </div>
          <div class="trip-card__date">
            <span><small>Ближайшая дата</small><strong>${trip.date}</strong></span>
            <span class="trip-card__price"><small>за участника</small><strong>${trip.price}</strong></span>
          </div>
          <div class="trip-card__guide">
            <span><small>Гид</small><strong>${trip.guide}</strong></span>
            <span class="availability-dot">${trip.availability}</span>
          </div>
          <a class="text-link" href="${link}">Смотреть программу <span aria-hidden="true">→</span></a>
        </div>
      </article>`;
  }

  function initFeaturedTrips() {
    const container = $("[data-featured-trips]");
    if (!container) return;
    container.innerHTML = data.trips.slice(0, 3).map((trip) => tripCard(trip, 3)).join("");
  }

  function initCalendarView(params) {
    const grid = $("[data-month-calendar]");
    const agenda = $("[data-calendar-agenda]");
    const label = $("[data-calendar-label]");
    const buttons = $$("[data-calendar-month]");
    if (!grid || !agenda || !buttons.length) return;

    const monthNames = { "2026-07": "Июль 2026", "2026-08": "Август 2026" };
    const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
    let activeMonth = ["2026-07", "2026-08"].includes(params.get("month")) ? params.get("month") : "2026-07";

    function monthDepartures(month) {
      return data.elbrusDates.filter((item) => item.id.startsWith(month));
    }

    function renderMonth(month) {
      activeMonth = month;
      const [year, monthNumber] = month.split("-").map(Number);
      const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
      const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
      const offset = (firstDay.getUTCDay() + 6) % 7;
      const departures = monthDepartures(month);
      const byDay = new Map(departures.map((item) => [Number(item.id.slice(-2)), item]));

      grid.innerHTML = `
        <div class="month-calendar__weekdays">${weekdays.map((day) => `<span>${day}</span>`).join("")}</div>
        <div class="month-calendar__days">
          ${Array.from({ length: offset }, () => '<span class="calendar-day calendar-day--empty" aria-hidden="true"></span>').join("")}
          ${Array.from({ length: dayCount }, (_, index) => {
            const day = index + 1;
            const item = byDay.get(day);
            return item
              ? `<button class="calendar-day calendar-day--departure" type="button" data-calendar-date="${item.id}" aria-label="${item.date}, ${item.price}"><b>${day}</b><span>Эльбрус</span><i aria-hidden="true"></i></button>`
              : `<span class="calendar-day"><b>${day}</b></span>`;
          }).join("")}
        </div>`;

      agenda.innerHTML = departures.map((item) => `
        <article class="departure-row" id="departure-${item.id}">
          <div class="departure-row__date"><strong>${item.date.split(" ")[0]}</strong><small>${item.date.replace(item.date.split(" ")[0], "").trim()}</small></div>
          <div class="departure-row__program"><span>Россия · Кавказ</span><h3>Эльбрус с юга · Комфорт</h3><small>8 дней · ${item.guide}</small></div>
          <div class="departure-row__price"><strong>${item.price}</strong><small>Публичный счётчик: ${item.count}</small></div>
          <a class="btn btn--small" href="elbrus.html?date=${item.id}#dates">Открыть заезд</a>
        </article>`).join("");

      if (label) label.textContent = monthNames[month];
      buttons.forEach((button) => {
        const current = button.dataset.calendarMonth === month;
        button.classList.toggle("is-active", current);
        button.setAttribute("aria-pressed", String(current));
      });
      const next = new URLSearchParams(window.location.search);
      next.set("mode", "calendar");
      next.set("month", month);
      history.replaceState(null, "", `?${next.toString()}`);
    }

    buttons.forEach((button) => button.addEventListener("click", () => renderMonth(button.dataset.calendarMonth)));
    grid.addEventListener("click", (event) => {
      const date = event.target.closest("[data-calendar-date]")?.dataset.calendarDate;
      const target = date && $(`#departure-${date}`);
      if (target) {
        target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        target.classList.add("is-highlighted");
        setTimeout(() => target.classList.remove("is-highlighted"), 1200);
      }
    });
    renderMonth(activeMonth);
  }

  let globeLibraryPromise = null;
  let globeCountriesPromise = null;

  function loadGlobeLibrary() {
    if (window.Globe) return Promise.resolve(window.Globe);
    if (globeLibraryPromise) return globeLibraryPromise;
    globeLibraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/vendor/globe.gl.min.js";
      script.async = true;
      script.onload = () => window.Globe ? resolve(window.Globe) : reject(new Error("Globe.GL не инициализирован"));
      script.onerror = () => reject(new Error("Не удалось загрузить Globe.GL"));
      document.head.append(script);
    });
    return globeLibraryPromise;
  }

  function loadGlobeCountries() {
    if (!globeCountriesPromise) {
      globeCountriesPromise = fetch("assets/data/world-countries.geojson")
        .then((response) => {
          if (!response.ok) throw new Error(`GeoJSON: ${response.status}`);
          return response.json();
        });
    }
    return globeCountriesPromise;
  }

  const globeDestinations = [
    { name: "Эльбрус", lat: 43.35, lng: 42.45, regionId: "russia" },
    { name: "Эверест", lat: 27.99, lng: 86.93, regionId: "asia" },
    { name: "Килиманджаро", lat: -3.07, lng: 37.35, regionId: "africa" },
    { name: "Аконкагуа", lat: -32.65, lng: -70.01, regionId: "south-america" },
    { name: "Денали", lat: 63.07, lng: -151, regionId: "north-america" },
    { name: "Карстенс", lat: -4.08, lng: 137.18, regionId: "oceania" },
    { name: "Массив Винсон", lat: -78.53, lng: -85.62, regionId: "antarctica" }
  ];

  const mapRegions = [
    {
      id: "north-america",
      name: "Северная Америка",
      locationIds: ["alaska"],
      image: "assets/region-north-america.jpg",
      focus: [20, 34],
      globe: [48, -108],
      copy: "Аляска и Денали — серьёзное продолжение проекта «7 Вершин».",
      codes: "CAN USA MEX GRL BLZ GTM HND SLV NIC CRI PAN BHS CUB HTI DOM JAM TTO BRB DMA GRD ATG KNA LCA VCT".split(" ")
    },
    {
      id: "south-america",
      name: "Южная Америка",
      locationIds: ["argentina"],
      image: "assets/region-south-america.jpg",
      focus: [32, 67],
      globe: [-20, -62],
      copy: "Анды и Аконкагуа — высшая точка Южной Америки.",
      codes: "ARG BOL BRA CHL COL ECU GUY PRY PER SUR URY VEN FLK GUF".split(" ")
    },
    {
      id: "africa",
      name: "Африка",
      locationIds: ["tanzania"],
      image: "assets/region-africa.jpg",
      focus: [53, 58],
      globe: [3, 22],
      copy: "Килиманджаро соединяет большое восхождение и путешествие по Танзании.",
      codes: "DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE ESH".split(" ")
    },
    {
      id: "asia",
      name: "Азия",
      locationIds: ["nepal"],
      image: "assets/region-asia.jpg",
      focus: [70, 40],
      globe: [32, 85],
      copy: "Гималаи, Эверест и треккинги к великим вершинам Непала.",
      codes: "AFG ARM AZE BHR BGD BTN BRN KHM CHN CYP GEO IND IRN IRQ ISR JPN JOR KAZ KWT KGZ LAO LBN MYS MDV MNG MMR NPL PRK OMN PAK PHL QAT SAU SGP KOR LKA SYR TWN TJK THA TLS TUR TKM ARE UZB VNM YEM PSE".split(" ")
    },
    {
      id: "europe",
      name: "Европа",
      locationIds: [],
      image: "assets/elbrus-120904.jpg",
      focus: [49, 32],
      globe: [51, 14],
      copy: "Раздел сохранён в знакомой структуре карты; активные программы появятся после подключения полной базы.",
      codes: "ALB AND AUT BEL BIH BGR BLR CHE CZE DEU DNK ESP EST FIN FRA GBR GRC HRV HUN IRL ISL ITA LIE LTU LUX LVA MCO MDA MKD MNE NLD NOR POL PRT ROU SRB SVK SVN SWE UKR VAT KOS".split(" ")
    },
    {
      id: "oceania",
      name: "Австралия и Океания",
      locationIds: ["indonesia"],
      image: "assets/region-oceania.jpg",
      focus: [82, 67],
      globe: [-21, 134],
      copy: "Пирамида Карстенса — самая необычная по рельефу вершина классической семёрки.",
      codes: "AUS NZL PNG IDN FJI SLB VUT NCL WSM TON KIR PLW FSM MHL NRU TUV".split(" ")
    },
    {
      id: "antarctica",
      name: "Антарктида",
      locationIds: ["antarctica"],
      image: "assets/region-antarctica.jpg",
      focus: [50, 90],
      // Oblique polar view keeps Antarctica readable as a continent instead
      // of turning the south pole into a flat white circle during the flight.
      globe: [-58, -42],
      copy: "Массив Винсон и Южный полюс — отдельная полярная линия клуба.",
      codes: ["ATA"]
    },
    {
      id: "russia",
      name: "Россия",
      locationIds: ["russia"],
      image: "assets/elbrus-120905.jpg",
      focus: [62, 25],
      globe: [60, 82],
      copy: "Кавказ, Эльбрус и горная школа — знакомая точка входа в большие горы.",
      codes: ["RUS"]
    }
  ];

  function initRegionMap(map, params) {
    const object = $("[data-world-map-object]", map);
    const globeCanvas = $("[data-globe-canvas]", map);
    const plane = $("[data-map-plane]", map);
    const scene = $("[data-region-scene]", map);
    const status = $("[data-map-hover-label]", map);
    const explorer = map.closest("[data-map-explorer]");
    const host = explorer || map;
    const back = explorer && $("[data-map-back]", explorer);
    const list = explorer && $("[data-map-destination-list]", explorer);
    const title = explorer && $("[data-map-title]", explorer);
    const kicker = explorer && $("[data-map-kicker]", explorer);
    const copy = explorer && $("[data-map-copy]", explorer);
    if ((!object && !globeCanvas) || !plane || !scene || !status) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const codeToRegion = new Map();
    mapRegions.forEach((region) => region.codes.forEach((code) => codeToRegion.set(code, region.id)));
    let svgRoot = null;
    let globe = null;
    let globePolygons = [];
    let hoveredRegion = null;
    let hoveredCountryCode = null;
    let hoveredPoint = null;
    let globeDragging = false;
    let selectedRegion = null;
    let transitionTimer = null;
    let resizeObserver = null;

    const requestedCountry = params.get("country");
    const requestedRegion = params.get("region") || mapRegions.find((region) => region.locationIds.includes(requestedCountry))?.id;

    function regionFromFeature(feature) {
      const code = codeFromFeature(feature);
      return codeToRegion.get(code) || null;
    }

    function codeFromFeature(feature) {
      const properties = feature?.properties || {};
      return [properties.ISO_A3, properties.ADM0_A3, properties.SOV_A3]
        .find((code) => code && code !== "-99") || null;
    }

    const countryDisplayNames = typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(["ru"], { type: "region" })
      : null;

    function nameFromFeature(feature) {
      const iso2 = feature?.properties?.ISO_A2;
      if (countryDisplayNames && iso2 && iso2 !== "-99") {
        try {
          return countryDisplayNames.of(iso2) || feature?.properties?.ADMIN || "";
        } catch (_) {
          // Fall through to the GeoJSON name for non-standard region codes.
        }
      }
      return feature?.properties?.ADMIN || feature?.properties?.NAME || "";
    }

    function escapeGlobeLabel(value) {
      return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]);
    }

    function stopGlobeAutoRotate() {
      const controls = globe?.controls();
      if (controls) controls.autoRotate = false;
    }

    function buildGlobeTexture(countries) {
      // A continuous land texture keeps the idle globe clean: country meshes
      // stay invisible until hover, so shared borders cannot shimmer in motion.
      const width = 2048;
      const height = 1024;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = "#d8e6ec";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#f8fafb";
      context.strokeStyle = "rgba(55, 111, 138, .58)";
      context.lineWidth = 0.72;
      context.lineJoin = "round";
      context.lineCap = "round";

      const drawPolygon = (rings) => {
        context.beginPath();
        rings.forEach((ring) => {
          if (!ring.length) return;
          const points = [];
          let previousX = null;
          let wrapOffset = 0;
          ring.forEach(([lng, lat]) => {
            const baseX = ((lng + 180) / 360) * width;
            if (previousX !== null && baseX + wrapOffset - previousX > width / 2) wrapOffset -= width;
            if (previousX !== null && previousX - (baseX + wrapOffset) > width / 2) wrapOffset += width;
            const x = baseX + wrapOffset;
            points.push([x, ((90 - lat) / 180) * height]);
            previousX = x;
          });
          [-width, 0, width].forEach((shift) => {
            points.forEach(([x, y], index) => {
              if (index === 0) context.moveTo(x + shift, y);
              else context.lineTo(x + shift, y);
            });
            context.closePath();
          });
        });
        context.fill("evenodd");
        context.stroke();
      };

      countries.forEach((feature) => {
        const geometry = feature?.geometry;
        if (!geometry) return;
        if (geometry.type === "Polygon") drawPolygon(geometry.coordinates);
        if (geometry.type === "MultiPolygon") geometry.coordinates.forEach(drawPolygon);
      });
      return canvas.toDataURL("image/png");
    }

    function refreshGlobe() {
      if (!globe) return;
      globe
        .polygonCapColor((feature) => {
          if (hoveredCountryCode && hoveredCountryCode === codeFromFeature(feature)) return "rgba(10, 91, 134, .82)";
          return "rgba(255, 255, 255, 0)";
        })
        .polygonSideColor(() => "rgba(255, 255, 255, 0)")
        .polygonStrokeColor((feature) => (
          hoveredCountryCode && hoveredCountryCode === codeFromFeature(feature)
            ? "rgba(3, 56, 86, .9)"
            : "rgba(255, 255, 255, 0)"
        ))
        .polygonAltitude((feature) => {
          if (hoveredCountryCode && hoveredCountryCode === codeFromFeature(feature)) return 0.003;
          // Invisible hit areas stay just above the land texture.
          return 0.0005;
        });
    }

    const regionPrograms = (region) => region.locationIds
      .map((id) => data.mapLocations.find((location) => location.id === id))
      .filter(Boolean)
      .flatMap((location) => location.programs.map((program) => ({ ...program, country: location.country })));

    function setShapeState(regionId, selected = false, countryCode = null) {
      hoveredRegion = selected ? null : regionId;
      hoveredCountryCode = selected ? null : countryCode;
      if (svgRoot) {
        svgRoot.querySelectorAll("[data-region-id]").forEach((group) => {
          group.classList.toggle("is-region-hovered", Boolean(regionId) && group.dataset.regionId === regionId);
          group.classList.toggle("is-region-selected", selected && group.dataset.regionId === regionId);
        });
      }
      refreshGlobe();
    }

    function renderDefaultPanel() {
      if (!list) return;
      kicker.textContent = "Интерактивный глобус";
      title.textContent = "Выберите регион";
      copy.textContent = "Вращайте мир мышью или пальцем. При наведении подсвечивается одна страна; нажмите, чтобы перейти к направлениям и программам региона.";
      list.innerHTML = mapRegions.map((region) => {
        const count = regionPrograms(region).length;
        return `<button class="map-region-link" type="button" data-map-region="${region.id}"><span>Регион</span><strong>${region.name}</strong><small>${count ? `${count} ${count === 1 ? "программа" : "программы"}` : "раздел сохранён"}</small></button>`;
      }).join("");
    }

    function renderScene(region) {
      const programs = regionPrograms(region);
      const programMarkup = programs.length
        ? programs.map((program) => {
          const external = program.url.startsWith("http");
          return `<a class="region-program" href="${program.url}" ${external ? 'target="_blank" rel="noreferrer"' : ""}><span>${program.country} · ${program.meta}</span><strong>${program.name}</strong><small>Открыть программу ↗</small></a>`;
        }).join("")
        : `<div class="region-scene__empty"><strong>Сейчас нет активных программ</strong><p>Раздел остаётся на карте, чтобы привычная структура сайта не ломалась.</p></div>`;

      scene.innerHTML = `
        <img class="region-scene__image" src="${region.image}" alt="" aria-hidden="true">
        <div class="region-scene__shade" aria-hidden="true"></div>
        <button class="region-scene__close" type="button" data-region-close aria-label="Вернуться к карте">← Весь мир</button>
        <div class="region-scene__content">
          <p class="eyebrow eyebrow--light">Мир → ${region.name}</p>
          <h3>${region.name}</h3>
          <p>${region.copy}</p>
          <div class="region-scene__programs">${programMarkup}</div>
        </div>`;
    }

    function updateUrl(regionId) {
      if (!explorer) return;
      const next = new URLSearchParams(window.location.search);
      next.set("mode", "map");
      if (regionId) next.set("region", regionId);
      else next.delete("region");
      next.delete("country");
      history.replaceState(null, "", `?${next.toString()}`);
    }

    function openRegion(regionId, shouldUpdateUrl = true) {
      const region = mapRegions.find((item) => item.id === regionId);
      if (!region || selectedRegion === regionId) return;
      window.clearTimeout(transitionTimer);
      selectedRegion = regionId;
      hoveredPoint = null;
      renderScene(region);
      scene.hidden = false;
      if (globe) {
        stopGlobeAutoRotate();
        globe.pointOfView({ lat: region.globe[0], lng: region.globe[1], altitude: 1.18 }, reducedMotion ? 0 : 620);
      } else {
        host.style.setProperty("--map-focus-x", `${region.focus[0]}%`);
        host.style.setProperty("--map-focus-y", `${region.focus[1]}%`);
        const mapRect = map.getBoundingClientRect();
        const flightScale = explorer ? 2.45 : 2.7;
        const focusX = mapRect.width * region.focus[0] / 100;
        const focusY = mapRect.height * region.focus[1] / 100;
        host.style.setProperty("--map-flight-scale", String(flightScale));
        host.style.setProperty("--map-flight-x", `${mapRect.width / 2 - flightScale * focusX}px`);
        host.style.setProperty("--map-flight-y", `${mapRect.height / 2 - flightScale * focusY}px`);
      }
      host.classList.remove("is-returning");
      host.classList.add("is-flying");
      setShapeState(regionId, true);
      status.textContent = `Летим: ${region.name}`;
      if (back) back.hidden = true;
      if (shouldUpdateUrl) updateUrl(regionId);

      transitionTimer = window.setTimeout(() => {
        host.classList.add("is-region-open");
        host.classList.remove("is-flying");
        if (back) back.hidden = false;
        const closeButton = $("[data-region-close]", scene);
        if (closeButton) closeButton.focus({ preventScroll: true });
      }, reducedMotion ? 0 : (globe ? 760 : 680));
    }

    function closeRegion() {
      if (!selectedRegion) return;
      window.clearTimeout(transitionTimer);
      selectedRegion = null;
      host.classList.remove("is-region-open", "is-flying");
      host.classList.add("is-returning");
      setShapeState(null);
      status.textContent = globe ? "Вращайте глобус" : "Наведите на регион";
      if (globe) {
        globe.pointOfView({ lat: 28, lng: 32, altitude: 2.05 }, reducedMotion ? 0 : 520);
        stopGlobeAutoRotate();
      }
      if (back) back.hidden = true;
      updateUrl(null);
      transitionTimer = window.setTimeout(() => {
        scene.hidden = true;
        host.classList.remove("is-returning");
      }, reducedMotion ? 0 : 500);
    }

    function activateRegion(regionId) {
      if (selectedRegion) return;
      const region = mapRegions.find((item) => item.id === regionId);
      setShapeState(regionId);
      status.textContent = region ? `${region.name} · нажмите, чтобы открыть` : (globe ? "Вращайте глобус" : "Наведите на регион");
    }

    function activateCountry(feature) {
      if (selectedRegion) return;
      const countryCode = codeFromFeature(feature);
      if (countryCode === hoveredCountryCode) return;
      const regionId = regionFromFeature(feature);
      const countryName = feature ? nameFromFeature(feature) : "";
      setShapeState(regionId, false, countryCode);
      status.textContent = countryName || "Вращайте глобус";
      globeCanvas.style.cursor = regionId ? "pointer" : "grab";
      stopGlobeAutoRotate();
    }

    async function initGlobe() {
      if (!globeCanvas) return;
      status.textContent = "Глобус загружается…";
      try {
        const [, countries] = await Promise.all([loadGlobeLibrary(), loadGlobeCountries()]);
        globePolygons = countries.features || [];
        const globeTexture = buildGlobeTexture(globePolygons);
        const globeHtmlLabels = [
          { name: "Северный полюс", lat: 86.4, lng: 5, kind: "pole" }
        ];
        globe = new window.Globe(globeCanvas, {
          animateIn: false,
          rendererConfig: { antialias: true, alpha: true, powerPreference: "high-performance" }
        })
          .backgroundColor("rgba(0,0,0,0)")
          .globeImageUrl(globeTexture)
          .showAtmosphere(true)
          .atmosphereColor("#79aabd")
          .atmosphereAltitude(0.075)
          .polygonsData(globePolygons)
          .polygonsTransitionDuration(0)
          .polygonCapCurvatureResolution(5)
          .polygonCapColor(() => "rgba(255, 255, 255, 0)")
          .polygonSideColor(() => "rgba(255, 255, 255, 0)")
          .polygonStrokeColor(() => "rgba(255, 255, 255, 0)")
          .polygonLabel((feature) => `<div class="globe-tooltip globe-tooltip--country"><strong>${escapeGlobeLabel(nameFromFeature(feature))}</strong></div>`)
          .onPolygonHover((feature) => {
            if (globeDragging) return;
            activateCountry(feature);
          })
          .onPolygonClick((feature) => {
            const regionId = regionFromFeature(feature);
            if (regionId) openRegion(regionId);
          })
          .pointsData(globeDestinations)
          .pointLat("lat")
          .pointLng("lng")
          .pointColor(() => "#d62d20")
          .pointAltitude(0.018)
          .pointRadius(0.2)
          .pointResolution(12)
          .pointLabel((point) => `<div class="globe-tooltip globe-tooltip--point"><span>Направление клуба</span><strong>${point.name}</strong><small>Нажмите, чтобы открыть регион</small></div>`)
          .onPointHover((point) => {
            if (globeDragging) return;
            if (hoveredPoint === point) return;
            hoveredPoint = point || null;
            stopGlobeAutoRotate();
          })
          .onPointClick((point) => openRegion(point.regionId))
          .htmlElementsData(globeHtmlLabels)
          .htmlLat("lat")
          .htmlLng("lng")
          .htmlAltitude(() => 0.13)
          .htmlElement((item) => {
            const element = document.createElement("div");
            element.className = `globe-html-label globe-html-label--${item.kind}`;
            element.innerHTML = `<span class="globe-html-label__content"><i aria-hidden="true"></i><b>${item.name}</b></span>`;
            return element;
          })
          .htmlElementVisibilityModifier((element, visible) => {
            element.classList.toggle("is-visible", visible);
            element.setAttribute("aria-hidden", String(!visible));
          });

        const renderer = globe.renderer();
        if (renderer?.setPixelRatio) {
          const deviceRatio = window.devicePixelRatio || 1;
          renderer.setPixelRatio(Math.min(deviceRatio, window.innerWidth < 700 ? 1.1 : 1.5));
        }

        let lastGlobeWidth = 0;
        let lastGlobeHeight = 0;
        let resizeFrame = 0;
        const resizeGlobe = (contentRect) => {
          const rect = contentRect || globeCanvas.getBoundingClientRect();
          const width = Math.round(rect.width);
          const height = Math.round(rect.height);
          if (!width || !height || (width === lastGlobeWidth && height === lastGlobeHeight)) return;
          lastGlobeWidth = width;
          lastGlobeHeight = height;
          window.cancelAnimationFrame(resizeFrame);
          resizeFrame = window.requestAnimationFrame(() => globe.width(width).height(height));
        };
        resizeGlobe();
        if (window.ResizeObserver) {
          resizeObserver = new ResizeObserver((entries) => resizeGlobe(entries[0]?.contentRect));
          resizeObserver.observe(globeCanvas);
        } else {
          window.addEventListener("resize", () => resizeGlobe());
        }

        const controls = globe.controls();
        if (controls) {
          // Direct manipulation stops exactly on release; residual camera drift used
          // to keep thin geometry moving and made the globe look as if it flickered.
          controls.enableDamping = false;
          controls.enablePan = false;
          controls.autoRotate = false;
          controls.minDistance = 145;
          controls.maxDistance = 330;
          controls.addEventListener("start", () => {
            globeDragging = true;
            map.classList.add("is-globe-dragging");
            activateCountry(null);
          });
          controls.addEventListener("end", () => {
            window.setTimeout(() => {
              globeDragging = false;
              map.classList.remove("is-globe-dragging");
            }, 80);
          });
        }
        globeCanvas.addEventListener("pointerleave", () => {
          if (selectedRegion) return;
          hoveredPoint = null;
          activateCountry(null);
        });
        globe.pointOfView({ lat: 28, lng: 32, altitude: 2.05 }, 0);
        setShapeState(null);
        stopGlobeAutoRotate();
        map.dataset.globeMotion = "manual";
        map.classList.add("is-globe-ready");
        host.classList.add("has-globe");
        status.textContent = "Вращайте глобус";
        if (explorer && requestedRegion) window.setTimeout(() => openRegion(requestedRegion, false), 420);
      } catch (error) {
        map.classList.add("is-globe-fallback");
        status.textContent = "Наведите на регион";
        console.warn("3D globe fallback:", error);
      }
    }

    function prepareSvg() {
      if (!object) return false;
      const doc = object.contentDocument;
      if (!doc) return false;
      svgRoot = doc.querySelector("svg");
      if (!svgRoot) return false;
      const style = doc.createElementNS("http://www.w3.org/2000/svg", "style");
      style.textContent = `
        .country > g { cursor: pointer; outline: none; }
        .country > g path { fill: #ffffff !important; stroke: #79abc3 !important; stroke-width: .16 !important; opacity: 1; transition: fill .18s ease, opacity .18s ease, stroke .18s ease; }
        .country > g:not([data-region-id]) { cursor: default; }
        .country > g:not([data-region-id]) path { fill: #e7f0f4 !important; stroke: #bdd5e0 !important; }
        .country > g[data-region-id]:hover path,
        .country > g[data-region-id]:focus path,
        .country > g.is-region-hovered path { fill: #3c7baf !important; stroke: #ffffff !important; stroke-width: .22 !important; opacity: 1; }
        .country > g.is-region-selected path { fill: #075f8e !important; stroke: #ffffff !important; stroke-width: .22 !important; opacity: 1; }
      `;
      svgRoot.prepend(style);

      svgRoot.querySelectorAll(".country > g").forEach((group) => {
        const code = Array.from(group.classList).find((token) => /^[A-Z]{3}$/.test(token));
        const regionId = code && codeToRegion.get(code);
        if (!regionId) return;
        const region = mapRegions.find((item) => item.id === regionId);
        group.dataset.regionId = regionId;
        group.setAttribute("tabindex", "0");
        group.setAttribute("role", "button");
        group.setAttribute("aria-label", `Открыть регион: ${region.name}`);
      });

      svgRoot.addEventListener("pointerover", (event) => {
        const group = event.target.closest(".country > g[data-region-id]");
        if (group) activateRegion(group.dataset.regionId);
      });
      svgRoot.addEventListener("pointerleave", () => {
        if (!selectedRegion) {
          setShapeState(null);
          status.textContent = "Наведите на регион";
        }
      });
      svgRoot.addEventListener("focusin", (event) => {
        const group = event.target.closest(".country > g[data-region-id]");
        if (group) activateRegion(group.dataset.regionId);
      });
      svgRoot.addEventListener("click", (event) => {
        const group = event.target.closest(".country > g[data-region-id]");
        if (group) openRegion(group.dataset.regionId);
      });
      svgRoot.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const group = event.target.closest(".country > g[data-region-id]");
        if (!group) return;
        event.preventDefault();
        openRegion(group.dataset.regionId);
      });

      if (!globeCanvas && explorer && requestedRegion) window.setTimeout(() => openRegion(requestedRegion, false), 120);
      return true;
    }

    if (object) {
      object.addEventListener("load", prepareSvg, { once: true });
      if (object.contentDocument?.querySelector("svg")) prepareSvg();
    }
    initGlobe();
    scene.addEventListener("click", (event) => {
      if (event.target.closest("[data-region-close]")) closeRegion();
    });
    if (back) back.addEventListener("click", closeRegion);
    host.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-map-region]");
      if (trigger) openRegion(trigger.dataset.mapRegion);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && selectedRegion) closeRegion();
    });
    renderDefaultPanel();
  }

  function initMapView(params) {
    const map = $("[data-map-explorer] [data-region-map]");
    if (map) initRegionMap(map, params);
  }

  function initCatalog() {
    const results = $("[data-catalog-results]");
    if (!results) return;

    const count = $("[data-result-count]");
    const live = $("[data-result-live]");
    const empty = $("[data-empty-state]");
    const chips = $("[data-active-chips]");
    const form = $("[data-catalog-filters]");
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode") || "all";

    const modeCopy = {
      all: {
        kicker: "73 программы на действующем сайте",
        title: "Найдите поездку, к которой готовы сейчас",
        lead: "По опыту, цели и времени — а не по внутренней структуре каталога."
      },
      calendar: {
        kicker: "Календарь поездок",
        title: "Выберите ближайшую подходящую дату",
        lead: "Цена, гид и статус относятся к конкретному заезду."
      },
      map: {
        kicker: "География клуба",
        title: "Выберите направление на глобусе",
        lead: "Глобус дополняется доступным списком регионов и программ."
      },
      guides: {
        kicker: "Люди клуба",
        title: "Выберите гида и посмотрите его поездки",
        lead: "Команда, опыт и ближайшие даты — в одном месте."
      },
      projects: {
        kicker: "Проекты клуба",
        title: "Выберите большой проект",
        lead: "Семь вершин, вулканы, полюса и треккинги."
      }
    };
    const copy = modeCopy[mode] || modeCopy.all;
    const titleNode = $("[data-catalog-title]");
    const kickerNode = $("[data-catalog-kicker]");
    const leadNode = $("[data-catalog-lead]");
    const noteNode = $("[data-mode-note]");
    if (titleNode) titleNode.textContent = copy.title;
    if (kickerNode) kickerNode.textContent = copy.kicker;
    if (leadNode) leadNode.textContent = copy.lead;
    if (noteNode) {
      const modeNotes = {
        all: "Фильтры показывают все доступные программы и сохраняют выбор в URL.",
        calendar: "Каждая строка — конкретный заезд со своей датой, ценой и гидом.",
        map: "Вращайте глобус, выберите регион и откройте доступную программу.",
        guides: "У каждого гида показана ближайшая программа; полный список открывается отдельно.",
        projects: "Проекты объединяют несколько маршрутов в одну большую цель."
      };
      noteNode.textContent = modeNotes[mode] || modeNotes.all;
    }
    $$(".mode-tab").forEach((tab) => {
      const tabUrl = new URL(tab.href, window.location.href);
      const tabMode = tabUrl.searchParams.get("mode") || (tabUrl.pathname.endsWith("catalog.html") ? "all" : "finder");
      const current = tabMode === mode;
      tab.classList.toggle("is-active", current);
      if (current) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });

    const dedicatedModes = ["calendar", "map", "guides", "projects"];
    const activeView = dedicatedModes.includes(mode) ? mode : "list";
    $$("[data-mode-view]").forEach((view) => {
      view.hidden = view.dataset.modeView !== activeView;
    });
    const listOnly = $("[data-list-only]");
    if (listOnly) listOnly.hidden = activeView !== "list";
    if (mode === "calendar") {
      initCalendarView(params);
      return;
    }
    if (mode === "map") {
      initMapView(params);
      return;
    }
    if (mode === "guides" || mode === "projects") return;

    const initial = {
      experience: params.get("experience") || "all",
      goal: params.get("goal") || "all",
      month: params.get("month") || "all",
      maxdays: params.get("maxdays") || "all",
      guide: params.get("guide") || "all"
    };

    Object.entries(initial).forEach(([name, value]) => {
      const control = form && form.elements[name];
      if (control && value) control.value = value;
    });

    const labels = {
      experience: { none: "Без опыта", first: "Первая вершина" },
      goal: { summit: "Восхождение", prepare: "Подготовка" },
      month: { july: "Июль 2026", august: "Август 2026", any: "Любой месяц" },
      maxdays: { "1": "1 день", "7": "До 7 дней", "10": "До 10 дней" }
    };

    function currentFilters() {
      const fields = new FormData(form);
      return Object.fromEntries(fields.entries());
    }

    function filterTrips(filters) {
      return data.trips.filter((trip) => {
        const matchesExperience =
          filters.experience === "all" ||
          (filters.experience === "none" && ["none", "first"].includes(trip.experience)) ||
          trip.experience === filters.experience;
        const matchesGoal = filters.goal === "all" || trip.goal === filters.goal;
        const matchesMonth = filters.month === "all" || trip.month === filters.month || trip.month === "any";
        const matchesDays = filters.maxdays === "all" || trip.days <= Number(filters.maxdays);
        const matchesGuide = filters.guide === "all" || trip.guide.includes(filters.guide);
        return matchesExperience && matchesGoal && matchesMonth && matchesDays && matchesGuide;
      });
    }

    function rankNearestTrips(filters) {
      const weights = { experience: 4, goal: 5, month: 3, maxdays: 2, guide: 4 };
      return data.trips
        .map((trip) => {
          const checks = {
            experience:
              filters.experience === "all" ||
              (filters.experience === "none" && ["none", "first"].includes(trip.experience)) ||
              trip.experience === filters.experience,
            goal: filters.goal === "all" || trip.goal === filters.goal,
            month: filters.month === "all" || trip.month === filters.month || trip.month === "any",
            maxdays: filters.maxdays === "all" || trip.days <= Number(filters.maxdays),
            guide: filters.guide === "all" || trip.guide.includes(filters.guide)
          };
          const score = Object.entries(checks).reduce((total, [key, matches]) => total + (matches ? weights[key] : 0), 0);
          return { trip, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ trip }) => trip);
    }

    function renderChips(filters) {
      const active = Object.entries(filters).filter(([, value]) => value !== "all");
      chips.innerHTML = active
        .map(([name, value]) => {
          const text = labels[name]?.[value] || value;
          return `<button class="filter-chip" type="button" data-clear-filter="${name}">${text}<span aria-hidden="true">×</span><span class="sr-only">Убрать фильтр</span></button>`;
        })
        .join("");
      $("[data-filter-total]").textContent = active.length;
    }

    function updateUrl(filters) {
      const query = new URLSearchParams();
      if (mode !== "all") query.set("mode", mode);
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "all") query.set(key, value);
      });
      const suffix = query.toString() ? `?${query.toString()}` : window.location.pathname;
      history.replaceState(null, "", suffix);
    }

    function render() {
      const filters = currentFilters();
      const filtered = filterTrips(filters);
      const nearest = filtered.length === 0 ? rankNearestTrips(filters) : [];
      const displayed = filtered.length ? filtered : nearest;
      const hint = $("[data-result-hint]");
      results.innerHTML = displayed.map((trip) => tripCard(trip, 2)).join("");
      count.textContent = filtered.length
        ? `${filtered.length} ${filtered.length === 1 ? "поездка" : filtered.length > 1 && filtered.length < 5 ? "поездки" : "поездок"}`
        : `0 точных · ${nearest.length} ближайших`;
      live.textContent = filtered.length
        ? `Каталог обновлён. Найдено: ${filtered.length}.`
        : `Точных совпадений нет. Показано ближайших вариантов: ${nearest.length}.`;
      if (hint) hint.hidden = filtered.length !== 0;
      empty.hidden = displayed.length !== 0;
      results.hidden = displayed.length === 0;
      renderChips(filters);
      updateUrl(filters);
    }

    form.addEventListener("change", render);
    form.addEventListener("reset", () => setTimeout(render, 0));
    chips.addEventListener("click", (event) => {
      const button = event.target.closest("[data-clear-filter]");
      if (!button) return;
      const control = form.elements[button.dataset.clearFilter];
      if (control) control.value = "all";
      render();
    });

    $$("[data-reset-catalog]").forEach((button) => {
      button.addEventListener("click", () => {
        form.reset();
        $$("select", form).forEach((select) => (select.value = "all"));
        render();
      });
    });

    const open = $("[data-open-filters]");
    const closes = $$("[data-close-filters]");
    if (open && closes.length) {
      const closeDrawer = () => {
        form.classList.remove("is-open");
        document.body.classList.remove("drawer-open");
        open.setAttribute("aria-expanded", "false");
        open.focus();
      };
      open.addEventListener("click", () => {
        form.classList.add("is-open");
        document.body.classList.add("drawer-open");
        open.setAttribute("aria-expanded", "true");
        closes[0].focus();
      });
      closes.forEach((button) => button.addEventListener("click", closeDrawer));
    }

    render();
  }

  function initDates() {
    const list = $("[data-date-options]");
    if (!list) return;

    const requestedDate = new URLSearchParams(window.location.search).get("date");
    const selectedDateId = data.elbrusDates.some((item) => item.id === requestedDate)
      ? requestedDate
      : data.elbrusDates[2]?.id;

    list.innerHTML = data.elbrusDates
      .map(
        (item) => `
          <label class="date-option">
            <input type="radio" name="trip-date" value="${item.id}" ${item.id === selectedDateId ? "checked" : ""}>
            <span class="date-option__main">
              <span class="date-option__state">${item.state}</span>
              <strong>${item.date}</strong>
              <small>${item.guide}</small>
            </span>
            <span class="date-option__meta">
              <strong>${item.price}</strong>
              <small>${item.count} <button type="button" class="info-tip" data-count-explainer aria-label="Почему мы не пишем количество свободных мест">?</button></small>
            </span>
            <span class="date-option__check" aria-hidden="true">✓</span>
          </label>`
      )
      .join("");

    function selectDate(id) {
      const item = data.elbrusDates.find((date) => date.id === id);
      if (!item) return;
      $$("[data-selected-date]").forEach((node) => (node.textContent = item.date));
      $$("[data-selected-price]").forEach((node) => (node.textContent = item.price));
      $$("[data-selected-guide]").forEach((node) => (node.textContent = item.guide));
      $$("[data-selected-count]").forEach((node) => (node.textContent = `По данным сайта: ${item.count}`));
      $$('[data-booking-date-field]').forEach((field) => (field.value = item.date));
      $$("[data-selected-guide-photo]").forEach((photo) => {
        photo.src = item.guidePhoto;
        photo.alt = item.guideAlt;
      });
      $$("[data-selected-guide-link]").forEach((link) => (link.href = item.guideProfile));
    }

    list.addEventListener("change", (event) => selectDate(event.target.value));
    const checked = $('input:checked', list);
    if (checked) selectDate(checked.value);

    list.addEventListener("click", (event) => {
      if (!event.target.matches("[data-count-explainer]")) return;
      event.preventDefault();
      const note = $("[data-count-note]");
      if (note) {
        note.hidden = false;
        note.focus();
      }
    });
  }

  function initBookingDialog() {
    const dialog = $("[data-booking-dialog]");
    if (!dialog) return;
    const form = $("form", dialog);
    const close = $("[data-close-booking]", dialog);
    const success = $("[data-booking-success]", dialog);
    const formView = $("[data-booking-form-view]", dialog);
    let lastTrigger = null;

    function openDialog(trigger) {
      lastTrigger = trigger;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      document.body.classList.add("dialog-open");
      const first = $("input", dialog);
      if (first) first.focus();
    }

    function closeDialog() {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      document.body.classList.remove("dialog-open");
      if (lastTrigger) lastTrigger.focus();
    }

    $$("[data-open-booking]").forEach((button) => {
      button.addEventListener("click", () => openDialog(button));
    });
    close.addEventListener("click", closeDialog);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const errors = [];
      $$("[data-error]", form).forEach((node) => (node.textContent = ""));
      $$("[aria-invalid]", form).forEach((node) => node.removeAttribute("aria-invalid"));

      const name = form.elements.name;
      const phone = form.elements.phone;
      const consent = form.elements.consent;
      if (name.value.trim().length < 2) errors.push([name, "Укажите имя — хотя бы 2 символа."]);
      if (phone.value.replace(/\D/g, "").length < 10) errors.push([phone, "Проверьте номер телефона или мессенджера."]);
      if (!consent.checked) errors.push([consent, "Нужно согласие на обработку данных."]);

      errors.forEach(([field, message]) => {
        field.setAttribute("aria-invalid", "true");
        const error = $(`[data-error-for="${field.name}"]`, form);
        if (error) error.textContent = message;
      });

      if (errors.length) {
        const summary = $("[data-form-summary]", form);
        summary.textContent = `Проверьте поля: ${errors.length}.`;
        summary.hidden = false;
        errors[0][0].focus();
        return;
      }

      $("[data-form-summary]", form).hidden = true;
      formView.hidden = true;
      success.hidden = false;
      $("[data-success-name]", success).textContent = name.value.trim();
      $("[data-success-date]", success).textContent = form.elements.date.value || "дата ещё не выбрана";
      $("button", success).focus();
    });

    $("[data-success-close]", success).addEventListener("click", closeDialog);
  }

  function initLocalNav() {
    const links = $$("[data-local-nav] a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    const sections = links.map((link) => $(link.getAttribute("href"))).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        links.forEach((link) => {
          const current = link.getAttribute("href") === `#${visible.target.id}`;
          link.classList.toggle("is-current", current);
          if (current) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-25% 0px -65%", threshold: [0.05, 0.2, 0.5] }
    );
    sections.forEach((section) => observer.observe(section));
  }

  function initScrollLinks() {
    $$("[data-scroll-to]").forEach((button) => {
      button.addEventListener("click", () => {
        const target = $(button.dataset.scrollTo);
        if (target) {
          target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          const focusable = $("button, input, a", target);
          if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 350);
        }
      });
    });
  }

  function initStoryFilters() {
    const filter = $("[data-story-filter]");
    if (!filter) return;
    const buttons = $$("button", filter);
    const note = $("[data-story-filter-note]");
    const cards = $$("[data-story-types]");
    const grid = $(".media-grid");

    const labels = {
      all: "все материалы",
      news: "новости",
      photo: "фотографии",
      video: "видео",
      reviews: "отзывы"
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const type = button.dataset.storyType || "all";
        buttons.forEach((peer) => {
          const selected = peer === button;
          peer.classList.toggle("is-active", selected);
          peer.setAttribute("aria-pressed", String(selected));
        });
        let visibleCount = 0;
        cards.forEach((card) => {
          const visible = type === "all" || card.dataset.storyTypes.split(" ").includes(type);
          card.hidden = !visible;
          if (visible) visibleCount += 1;
        });
        if (grid) grid.classList.toggle("is-filtered", type !== "all");
        if (note) note.textContent = type === "all"
          ? `Показаны все материалы: ${visibleCount}.`
          : `Раздел «${labels[type]}»: ${visibleCount} материал.`;
      });
    });
  }

  setYear();
  initMobileMenu();
  initFinder();
  initFeaturedTrips();
  initCatalog();
  $$("[data-home-region-map]").forEach((map) => initRegionMap(map, new URLSearchParams()));
  initDates();
  initBookingDialog();
  initLocalNav();
  initScrollLinks();
  initStoryFilters();
})();
