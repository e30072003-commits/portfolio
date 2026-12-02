(() => {
  const paragraph = document.querySelector('.permission > p');
  const lines = paragraph.innerHTML.split(/<br\s*\/?\s*>/i);
  paragraph.innerHTML = lines.map(line => '<span class="phrase-line">' + line + '</span>').join('');
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('.first-copy,.aero-benefits-head,.aero-benefits-list article,.question-intro,.final-cta').forEach(element => {
      gsap.from(element, {y:22,opacity:.25,duration:.8,ease:'power2.out',scrollTrigger:{trigger:element,start:'top 88%',once:true}});
    });
    gsap.utils.toArray('.detail-photo,.aero-benefits-photo,.editorial-frame').forEach(element => {
      gsap.from(element,{y:36,opacity:.35,duration:1.1,ease:'power2.out',scrollTrigger:{trigger:element,start:'top 85%',once:true}});
    });
    gsap.from('.phrase-line',{y:20,opacity:.18,stagger:.22,duration:.8,ease:'power2.out',scrollTrigger:{trigger:'.permission',start:'top 65%',once:true}});
    gsap.from('.permission-note',{y:12,opacity:.25,duration:.8,delay:.6,scrollTrigger:{trigger:'.permission',start:'top 65%',once:true}});
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
