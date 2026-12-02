const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add("is-visible");
  observer.unobserve(entry.target);
}), { threshold: 0.08 });

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

document.querySelectorAll("video").forEach((video) => {
  video.play().catch(() => {});
});
