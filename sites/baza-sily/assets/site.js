(() => {
  const menu = document.getElementById("mobile-menu");
  const summary = menu.querySelector("summary");
  menu.querySelector("nav").addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link) menu.open = false;
  });
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });

  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const wide = window.matchMedia("(min-width: 901px)");
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const panorama = document.querySelector(".horizon-cover");
  const chapters = document.querySelectorAll(".school-top, .teacher-copy, .practice-notes section, .team-text, .outcomes-copy, .voice, .enroll-heading, .calendar-intro");
  const photos = document.querySelectorAll(".teacher-photo, .school-photo");
  let frameId = 0;
  let observer;

  function updatePhotographs() {
    frameId = 0;
    if (!motion.matches) return;
    const height = window.innerHeight;
    const chapterBox = panorama.getBoundingClientRect();
    if (chapterBox.bottom > 0 && chapterBox.top < height) {
      const entered = Math.min(1, Math.max(0, (height - chapterBox.top) / Math.min(height * .75, chapterBox.height * .95)));
      panorama.style.setProperty("--land-reveal", (35 + 105 * entered).toFixed(1) + "%");
    }
    if (!wide.matches) return;
    const heroBox = hero.getBoundingClientRect();
    if (heroBox.bottom > 0) {
      const progress = Math.min(1, Math.max(0, -heroBox.top / heroBox.height));
      hero.style.setProperty("--rim-angle", (progress * 16).toFixed(2) + "deg");
      hero.style.setProperty("--pan-scale", (1 + progress * .043).toFixed(3));
    }
    photos.forEach(photo => {
      const box = photo.getBoundingClientRect();
      if (box.bottom < 0 || box.top > height) return;
      const progress = Math.min(1, Math.max(0, (height - box.top) / (height + box.height)));
      photo.style.setProperty("--lift", ((progress - .5) * 14).toFixed(1) + "px");
    });
  }

  function schedule() {
    if (!frameId && motion.matches) {
      frameId = requestAnimationFrame(updatePhotographs);
    }
  }

  function syncMotion() {
    if (observer) observer.disconnect();
    window.removeEventListener("scroll", schedule);
    root.classList.toggle("motion-ready", motion.matches);
    hero.style.removeProperty("--rim-angle");
    hero.style.removeProperty("--pan-scale");
    panorama.style.removeProperty("--land-reveal");
    photos.forEach(photo => photo.style.removeProperty("--lift"));
    if (!motion.matches) return;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      }, {threshold:.12});
      chapters.forEach(chapter => {
        if (!chapter.classList.contains("in-view")) observer.observe(chapter);
      });
    }
    window.addEventListener("scroll", schedule, {passive:true});
    schedule();
  }

  motion.addEventListener("change", syncMotion);
  wide.addEventListener("change", syncMotion);
  syncMotion();
})();
