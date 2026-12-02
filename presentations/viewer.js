(() => {
  const el = (id) => document.getElementById(id);
  const lightbox = el('lightbox');
  const archive = el('works');
  let selected = works[0];
  let slide = 0;
  let theme = 'Все';
  let opener = null;
  const groupNames = ['Все', ...new Set(works.map(work => work.group))];
  const slideNoun = count => count === 1 ? 'слайд' : count >= 2 && count <= 4 ? 'слайда' : 'слайдов';
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value) node.textContent = value;
    return node;
  };
  const button = (cls, label) => {
    const node = make('button', cls, label);
    node.type = 'button';
    return node;
  };
  function showSlide(index) {
    slide = Math.min(Math.max(0, index), selected.images.length - 1);
    const src = selected.images[slide];
    el('plate').src = src;
    el('plate').alt = selected.title + ', слайд ' + (slide + 1);
    el('counter').textContent = 'Слайд ' + (slide + 1) + ' из ' + selected.images.length;
    Array.from(el('thumbs').children).forEach((thumb, i) => {
      thumb.setAttribute('aria-pressed', String(i === slide));
      if (i !== slide) return;
      const scroller = el('thumbs');
      const inset = thumb.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
      if (inset < 0 || inset + thumb.offsetWidth > scroller.clientWidth) scroller.scrollLeft += inset;
    });
    for (const id of ['prev', 'light-prev']) el(id).disabled = slide === 0;
    for (const id of ['next', 'light-next']) el(id).disabled = slide + 1 === selected.images.length;
    if (lightbox.open) {
      el('large').src = src;
      el('large').alt = el('plate').alt;
      el('light-title').textContent = selected.title;
      el('light-counter').textContent = el('counter').textContent;
    }
  }
  function showWork(work, focusReader = false) {
    selected = work;
    el('role').textContent = work.role;
    el('work-title').textContent = work.title;
    el('description').textContent = work.description;
    el('thumbs').replaceChildren(...work.images.map((image, i) => {
      const thumb = button('thumb');
      thumb.setAttribute('aria-label', 'Слайд ' + (i + 1));
      const mini = new Image();
      mini.alt = '';
      mini.src = i ? image.replace('.webp','-s.webp') : work.thumb;
      thumb.append(mini);
      thumb.onclick = () => showSlide(i);
      return thumb;
    }));
    showSlide(0);
    if (focusReader) {
      el('work-title').focus({preventScroll:true});
      el('reader').scrollIntoView({block:'start'});
    }
  }
  function showArchive() {
    const choices = theme === 'Все' ? works : works.filter(w => w.group === theme);
    for (const filter of el('filters').children) filter.setAttribute('aria-pressed',String(filter.textContent === theme));
    archive.replaceChildren(...choices.map(work => {
      const row = make('a','work');
      row.href = '#' + work.id;
      const cover = new Image();
      cover.loading = 'lazy';
      cover.src = work.thumb;
      cover.alt = '';
      const text = make('span');
      text.append(make('strong','',work.title),make('small','',work.role));
      row.append(cover, text, make('span','qty', work.images.length + ' ' + slideNoun(work.images.length)));
      row.addEventListener('click', event => {
        if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        if (location.hash !== row.hash) history.pushState(null,'',row.hash);
        showWork(work,true);
      });
      return row;
    }));
  }
  function followHash() {
    const item = works.find(work => '#' + work.id === location.hash);
    if (item) showWork(item);
    else if (!location.hash) showWork(works[0]);
  }
  for (const name of groupNames) {
    const filter = button('filter', name);
    filter.onclick = () => {theme = name; showArchive()};
    el('filters').append(filter);
  }
  showArchive();
  showWork(works.find(work => '#' + work.id === location.hash) || works[0]);
  window.addEventListener('hashchange',followHash);
  for (const id of ['prev','light-prev']) el(id).onclick = () => showSlide(slide - 1);
  for (const id of ['next','light-next']) el(id).onclick = () => showSlide(slide + 1);
  for (const id of ['opener','expand']) {
    el(id).onclick = () => {
      opener = el(id);
      lightbox.showModal();
      showSlide(slide);
      document.body.style.overflow = 'hidden';
    };
  }
  el('close').onclick = () => lightbox.close();
  lightbox.addEventListener('close', () => {document.body.style.overflow = ''; opener?.focus({preventScroll:true})});
  document.addEventListener('keydown', event => {
    if (!lightbox.open && !el('reader').contains(event.target)) return;
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showSlide(slide + (event.key === 'ArrowRight' ? 1 : -1));
  });
  for (const area of [el('opener'), document.querySelector('.large-frame')]) {
    let start = null;
    let suppressClickUntil = 0;
    area.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    area.addEventListener('touchcancel', () => {start = null});
    area.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 48 || Math.abs(dy) > Math.abs(dx) * .6) return;
      suppressClickUntil = performance.now() + 450;
      showSlide(slide + (dx < 0 ? 1 : -1));
    }, {passive:true});
    area.addEventListener('click', event => {
      if (performance.now() < suppressClickUntil) {event.preventDefault();event.stopImmediatePropagation()}
    }, true);
  }
})();
