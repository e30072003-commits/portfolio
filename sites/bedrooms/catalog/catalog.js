'use strict';
(() => {
  const products = window.BEDROOMS_DATA.products;
  const shop = window.BedroomsShop;
  const revision = window.BedroomsRevision;
  const presentation = window.BedroomsProduct28;
  const categories = shop.cats;

  const storageKey = BedroomsPaths.key('bedrooms-preview-20261121');
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#modal');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n) + ' ₽';
  const sizeLabel = size => size ? esc(size) + ' см' : 'Размер уточняется';
  const norm = s => String(s || '').toLowerCase().replaceAll('ё', 'е').replaceAll('вегас', 'vegas').replaceAll('аланза', 'alanza').replaceAll('гомарко', 'gomarco').replaceAll('кровати', 'кровать').replaceAll('матрасы', 'матрас').trim();
  const product = id => products.find(p => p.id === String(id));
  let route = {};
  const clearFilters = { size: '', brand: '', mechanism: '', construction: '', load: '', minPrice: '', price: '' };
  let state = { ...clearFilters, sort: 'curated', search: '', selectedId: '' };
  let selection = { id: '', size: '', photo: 0, upholstery: null };
  let toastTimer;
  let activeSwipe = null;
  let suppressPhotoClickUntil = 0;
  let cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    cart = Array.isArray(saved) ? saved.filter(x => product(x.id) && Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 99).map(x => ({ ...x, photo: Math.max(0, Math.min(Number(x.photo) || 0, product(x.id).images.length - 1)) })) : [];
  } catch { cart = []; }

  const urlFor = (view = 'catalog', options = {}) => {
    const query = new URLSearchParams({rev:'2811'});
    if (!BedroomsPaths.fixedLayout) query.set('v', route.layout || 'auto');
    if (view !== 'catalog') query.set('view', view);
    Object.entries(options).forEach(([key, value]) => { if (value !== undefined && value !== '') query.set(key, value); });
    return 'app.html?' + query.toString();
  };
  const productUrl = (p,size=state.size,fabric=null,finish=null) => urlFor('product', {id:p.id,from:route.category || p.category,...(shop.fby(fabric)?{fabric}:{}), ...(finish?{finish}:{}), ...(route.query ? {q:route.query} : {}), ...(size && p.sizes.includes(size) ? {size} : {})});
  const priceFor = shop.price;
  const description = shop.typeName;
  const factsShort = p => p.type === 'bed' ? [p.sizes.length ? p.sizes.join(' / ') + ' см' : 'Размер уточняется', description(p)] : [p.filters.heightCm ? 'Высота ' + p.filters.heightCm + ' см' : description(p), p.filters.maxLoadPerBerthKg ? 'До ' + p.filters.maxLoadPerBerthKg + ' кг на место' : p.category === 'gomarco' ? description(p) : ''];
  const image = (p, index = 0, extra = '') => {
    const im = p.images[index] || p.images[0];
    if(!im) return '<span class="photo-missing">Фотография ожидается</span>';
    return `<img src="${esc(im.src)}" alt="${esc(p.brand + ' ' + p.name)}" ${im.width ? `width="${im.width}" height="${im.height}"` : ''} ${extra}>`;
  };

  function saveCart() {
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch { /* In-memory demo continues when storage is unavailable */ }
    const count = cart.reduce((n, item) => n + item.quantity, 0);
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = count; });
  }
  function toast(message) {
    const el = document.querySelector('#toast');
    el.textContent = message; el.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 3300);
  }
  function openDialog(html, className = '') {
    dialog.className = className;
    dialog.innerHTML = `<div class="dialog-top"><button class="plain-button" data-action="close-dialog">Закрыть</button></div>${html}`;
    if (!dialog.open) dialog.showModal();
  }
  function navigate(href) {
    if (dialog.open) dialog.close();
    history.pushState({}, '', href);
    render(true);
  }
  function readRoute() {
    const q = new URLSearchParams(location.search);
    const previousCategory = route.category;
    const layout = BedroomsPaths.fixedLayout || (['1','2','3'].includes(q.get('v')) ? q.get('v') : 'auto');
    const view = q.get('view') || 'catalog', chosen = product(q.get('id'));
    const v = layout === 'auto' ? (view === 'product' ? (chosen?.type === 'bed' ? '2':'3') : '1') : layout;
    route = { layout, v, view, category:q.get('category') || q.get('from') || chosen?.category || 'beds', id:q.get('id'), size:q.get('size'), query:q.get('q')||'' };
    if (previousCategory && previousCategory !== route.category) state = { ...clearFilters, sort: 'curated', search: '', selectedId: '' };
    if (route.view === 'catalog') state.search = route.query;
    document.body.className = 'variant-' + route.v + ' view-' + route.view;
  }

  function header() {
    const p = product(route.id);
    const productFolder = route.view === 'product' && p &&
      revision.folders.find(([key]) => shop.belongs(p,key))?.[0];
    const activeCategory = productFolder || route.category;

    document.querySelector('#shop-header').innerHTML = `<div class="shop-collection-bar">
      ${revision.shelf(activeCategory,urlFor)}
      <a class="cart-shelf cart-link" data-nav href="${urlFor('cart')}" aria-label="Корзина"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8ZM8 8V6a4 4 0 0 1 8 0v2"/></svg><span>Корзина</span><b data-cart-count>${cart.reduce((n,item)=>n+item.quantity,0)}</b></a></div>`;

    document.querySelector('#footer').innerHTML = `<div class="footer-inner"><div><strong>BEDROOMS</strong><span>Матрасы и кровати</span></div><a href="../index.html#salons">Салоны и контакты</a><button data-info="buyer">Помощь с выбором</button><span class="footer-demo">Демонстрация · ничего не отправляется</span></div>`;
    const categoryNav = document.querySelector('.category-nav');
    const activeCategoryLink = categoryNav.querySelector(':scope > a[aria-current]');
    if (activeCategoryLink) requestAnimationFrame(() => {
      if (!categoryNav.isConnected || categoryNav.scrollWidth <= categoryNav.clientWidth) return;
      const rail = categoryNav.getBoundingClientRect(), item = activeCategoryLink.getBoundingClientRect();
      categoryNav.scrollLeft += item.left + item.width / 2 - rail.left - rail.width / 2;
    });
  }

  function invalidPrice(values = state) {
    if ((values.minPrice !== '' && Number(values.minPrice) < 0) || (values.price !== '' && Number(values.price) < 0)) return 'Цена не может быть отрицательной';
    if (values.minPrice !== '' && values.price !== '' && Number(values.minPrice) > Number(values.price)) return 'Цена «от» должна быть меньше или равна цене «до»';
    return '';
  }
  function filteredProducts(values = state) {
    if (invalidPrice(values)) return [];
    let list = products.filter(p => shop.belongs(p,route.category));
    if (values.search) {
      const words = norm(values.search).split(/\s+/).filter(Boolean);
      list = list.filter(p => words.every(word => norm(`${p.name} ${p.brand} ${description(p)} ${categories[p.category]}`).includes(word)));
    }
    if (values.brand) list = list.filter(p => revision.brandKey(p) === values.brand);
    if (values.size) list = list.filter(p => p.sizes.includes(values.size));
    if (values.mechanism) list = list.filter(p => values.mechanism==='yes' ? (p.filters.liftingMechanism===true || p.lift==='optional') : (p.filters.liftingMechanism===false || p.lift==='optional'));
    if (values.construction) list = list.filter(p => values.construction === 'springless' ? p.filters.construction === 'springless' : ['springs', 'independent-springs'].includes(p.filters.construction));
    if (values.load) list = list.filter(p => Number(p.filters.maxLoadPerBerthKg || 0) >= Number(values.load));
    if (values.minPrice !== '') list = list.filter(p => priceFor(p, values.size).value !== null && priceFor(p, values.size).value >= Number(values.minPrice));
    if (values.price) list = list.filter(p => priceFor(p, values.size).value !== null && priceFor(p, values.size).value <= Number(values.price));
    if (values.sort === 'low') list.sort((a, b) => (priceFor(a,values.size).value ?? Infinity) - (priceFor(b,values.size).value ?? Infinity));
    if (values.sort === 'high') list.sort((a, b) => (priceFor(b,values.size).value ?? -1) - (priceFor(a,values.size).value ?? -1));
    return list;
  }
  function filterFields() {
    const base = products.filter(p => shop.belongs(p,route.category));
    const sizes = [...new Set(base.flatMap(p => p.sizes))].sort((a, b) => parseFloat(a) - parseFloat(b));
    const isBed = shop.bedSections.has(route.category);
    const isMattress = ['vegas','gomarco','mattresses','all'].includes(route.category);
    return `${revision.brandFilter(route.category,state.brand)}${sizes.length ? `<label class="field"><span>Размер, см</span><select data-filter="size"><option value="">Все размеры</option>${sizes.map(s => `<option ${state.size === s ? 'selected' : ''} value="${esc(s)}">${esc(s)}</option>`).join('')}</select></label>` : ''}
    ${isBed ? `<label class="field"><span>Подъёмный механизм</span><select data-filter="mechanism"><option value="">Любой</option><option value="yes" ${state.mechanism === 'yes' ? 'selected' : ''}>С механизмом</option><option value="no" ${state.mechanism === 'no' ? 'selected' : ''}>Без механизма</option></select></label>` : ''}
    ${isMattress ? `<label class="field"><span>Тип матраса</span><select data-filter="construction"><option value="">Любой тип</option><option value="springs" ${state.construction === 'springs' ? 'selected' : ''}>Пружинный</option><option value="springless" ${state.construction === 'springless' ? 'selected' : ''}>Беспружинный</option></select></label><label class="field"><span>Нагрузка на место</span><select data-filter="load"><option value="">Любая</option>${[100, 130, 150, 160].map(n => `<option value="${n}" ${Number(state.load) === n ? 'selected' : ''}>Не менее ${n} кг</option>`).join('')}</select></label>` : ''}
    <div class="field price-field"><span>Цена, ₽</span><div class="price-range"><label><span>От</span><input aria-label="Цена от, рублей" type="number" inputmode="numeric" min="0" step="1" data-filter="minPrice" value="${esc(state.minPrice)}" placeholder="0"></label><label><span>До</span><input aria-label="Цена до, рублей" type="number" inputmode="numeric" min="0" step="1" data-filter="price" value="${esc(state.price)}" placeholder="Любая"></label></div><p class="range-error" role="alert" tabindex="-1" ${invalidPrice() ? '' : 'hidden'}>${esc(invalidPrice())}</p></div>
    <button class="reset-button" data-action="reset-filters">Сбросить фильтры</button>`;
  }
  function filterPanel() {
    const note = shop.filterNote(route.category, products);
    return `<aside class="filters"><h2>Подобрать модель</h2>${filterFields()}${note ? `<p class="filter-note">${note}</p>` : ''}</aside>`;
  }
  function card(p) {
    return `<article class="product-card"><a data-nav class="card-image" href="${productUrl(p)}">${image(p, 0, 'loading="lazy"')}<span>Рассмотреть модель</span></a><div class="card-heading"><a data-nav href="${productUrl(p)}"><span class="brand">${esc(p.brand)}</span><h2>${esc(p.name)}</h2></a><strong class="card-price">${priceFor(p, state.size).label}</strong></div><p>${factsShort(p).filter(Boolean).map(esc).join('<span class="fact-separator">·</span>')}</p><a data-nav class="card-action" href="${productUrl(p)}">Выбрать ${revision.isWood(p)?'модель':p.type==='bed'?'размер и обивку':p.sizes.length?'размер':'модель'}</a></article>`;
  }
  function empty() { return `<div class="empty"><h2>${invalidPrice() ? 'Проверьте диапазон цены' : 'Нет моделей с такими параметрами'}</h2><p>${invalidPrice() ? esc(invalidPrice()) : 'Попробуйте другой размер или уберите ограничение цены'}</p><button class="button" data-action="reset-filters">Сбросить условия</button></div>`; }
  function stage(list) {
    const p = list.find(p => p.id === state.selectedId) || list[0];
    state.selectedId = p.id;
    const photoIndex = p.id === '737327806462' ? 10 : 0;
    return `<div class="model-gallery"><div class="active-model"><a data-nav href="${productUrl(p)}" class="model-scene ${photoIndex ? 'interior' : 'object'}">${image(p, photoIndex, 'fetchpriority="high"')}<span class="image-label">${photoIndex ? 'Модель в интерьере' : 'Фото модели'}</span></a><div class="stage-summary"><div><span class="brand">${esc(p.brand)}</span><h2>${esc(p.name)}</h2><p>${esc(description(p))}</p></div><div class="stage-price"><strong>${priceFor(p, state.size).label}</strong><a data-nav class="button" href="${productUrl(p)}">Выбрать модель</a></div></div></div><aside class="model-rail" aria-label="Выбор модели"><div class="rail-heading"><h2>Модели</h2><span>${list.length}</span></div>${list.map((item, i) => `<button class="model-option ${p.id === item.id ? 'selected' : ''}" data-action="select-model" data-id="${item.id}" aria-pressed="${p.id === item.id}">${image(item, 0, 'loading="lazy"')}<span><b>${esc(item.name)}</b><small>${priceFor(item, state.size).label}</small></span><span class="model-number">${String(i + 1).padStart(2, '0')}</span></button>`).join('')}</aside></div>`;
  }
  function productRow(p) {
    const isBed = p.type === 'bed';
    if(!isBed && p.type!=='mattress') return shop.accessoryRow(p,productUrl(p),image(p,0,'loading="lazy"'),priceFor(p,state.size).label);
    const typeFact = isBed && p.lift === 'optional' ? 'Как опция' : isBed ? (p.filters.liftingMechanism === true ? 'Есть' : p.filters.liftingMechanism === false ? 'Нет' : 'Уточняется') : p.filters.construction === 'springless' ? 'Беспружинный' : p.filters.construction ? 'Пружинный' : 'Уточняется';
    const secondFact = isBed ? (p.facts.bed?.headboardHeightExcludingLegsCm ? p.facts.bed.headboardHeightExcludingLegsCm + ' см + ножки' : 'Уточняется') : p.filters.maxLoadPerBerthKg ? 'до ' + p.filters.maxLoadPerBerthKg + ' кг' : 'Уточняется';
    return `<article class="product-row"><a data-nav class="row-image" href="${productUrl(p)}">${image(p, 0, 'loading="lazy"')}</a><div class="row-title"><span class="brand">${esc(p.brand)}</span><a data-nav href="${productUrl(p)}"><h2>${esc(p.name)}</h2></a><p>${p.filters.heightCm ? 'Высота ' + p.filters.heightCm + ' см' : isBed ? 'Мягкая кровать' : esc(description(p))}</p></div><div class="row-fact"><span>${isBed ? 'Механизм' : 'Тип'}</span><strong>${typeFact}</strong></div><div class="row-fact"><span>${isBed ? 'Изголовье' : 'На одно место'}</span><strong>${secondFact}</strong></div><div class="row-buy"><strong>${priceFor(p, state.size).label}</strong><a data-nav class="button secondary" href="${productUrl(p)}">Выбрать</a></div></article>`;
  }
  function catalog() {
    const list = filteredProducts();
    const title = state.search ? 'Результаты поиска' : categories[route.category] || 'Каталог';
    const section = shop.sections[route.category];
    const explanation = (route.category==='mattress-covers'?'Съёмные чехлы из каталога VEGAS':route.category==='wooden-alanza'?'Кровати из массива в разных отделках':route.category==='wooden-nightstands'?'Прикроватные тумбы с деревянным корпусом':route.category==='wooden-dressers'?'Комоды для спальни в отделке из дерева':'') || section?.intro || (shop.bedSections.has(route.category) ? 'Выберите форму изголовья, размер и обивку' : 'Модели из каталога BEDROOMS');
    if (section?.enquiry && !products.some(p => shop.belongs(p,route.category))) {
      main.innerHTML = shop.enquiryPage(section,urlFor('catalog',{category:'all'}));
      document.title = section.title + ', BEDROOMS';
      return;
    }
    main.innerHTML = `<section class="catalog-page"><div class="catalog-heading"><div><p class="breadcrumb"><a href="../index.html">Главная</a><span>/</span><span>Каталог</span></p><h1>${esc(title)}</h1>${route.category==='alanza'?'<a data-nav class="all-bed-models" href="'+urlFor('catalog',{category:'beds'})+'">Все кровати</a>':''}${revision.softSiblings(route.category,urlFor)}<p class="catalog-subtitle">${state.search ? 'По запросу «' + esc(state.search) + '»' : explanation}</p></div><div class="catalog-tools"><span class="results-count" role="status">Моделей: ${list.length}</span><label class="sort"><span class="sr-only">Сортировка</span><select data-filter="sort"><option value="curated" ${state.sort === 'curated' ? 'selected' : ''}>Порядок каталога</option><option value="low" ${state.sort === 'low' ? 'selected' : ''}>Сначала дешевле</option><option value="high" ${state.sort === 'high' ? 'selected' : ''}>Сначала дороже</option></select></label><button class="button secondary filter-toggle" data-action="open-filters">Фильтры${[state.brand, state.size, state.mechanism, state.construction, state.load, state.minPrice, state.price].filter(Boolean).length ? ' · ' + [state.brand, state.size, state.mechanism, state.construction, state.load, state.minPrice, state.price].filter(Boolean).length : ''}</button></div></div>
    ${route.v === '1' ? `<div class="catalog-workspace">${filterPanel()}<div class="product-grid">${list.length ? list.map(card).join('') : empty()}</div></div>` : route.v === '2' ? `<div class="inline-filters">${filterFields()}</div>${list.length ? stage(list) : empty()}<div class="gallery-footnote"><p>Рассмотрите модель с разных сторон в карточке товара</p><span>${state.size ? 'Спальное место ' + esc(state.size) + ' см' : 'Все доступные размеры'}</span></div>` : `<div class="compare-filters">${filterFields()}</div><div class="comparison-list">${list.length ? list.map(productRow).join('') : empty()}</div>`}
    <div class="catalog-end"><p>${shop.bedSections.has(route.category) ? 'Сравните форму изголовья по фотографиям, а обивку по образцам тканей' : (['gomarco','vegas','mattresses'].includes(route.category)?'В салоне можно сравнить жёсткость матрасов одного размера':'Модели и материалы можно рассмотреть в салонах BEDROOMS')}</p><button class="plain-button" data-info="salons">Найти салон BEDROOMS</button></div></section>`;
    document.title = title + ', BEDROOMS';
  }

  function initSelection(p) {
    if (selection.id !== p.id) {
      selection = shop.initial(p,route);
      if(p.by && !selection.photoPicked){const baseIndex=p.images.findIndex(im=>im.src===presentation.maskPhoto(p));if(baseIndex>=0){selection.photo=baseIndex;selection.photoPicked=true;}}
    }
    const query=new URLSearchParams(location.search);
    if(!['fabric','finish','photo','original'].some(key=>query.has(key))){
      try{
        const previous=JSON.parse(sessionStorage.getItem(BedroomsPaths.key('gallery-choice-102:'+p.id))||'null');
        if(previous?.finish||previous?.fabric){
          for(const key of ['finish','fabric','photo','original','tryon'])if(previous[key])query.set(key,previous[key]);
          if(!query.has('size')&&previous.size)query.set('size',previous.size);
          history.replaceState(history.state,'',location.pathname+'?'+query+location.hash);
        }
      }catch{/* The link alone is sufficient when session storage is unavailable */}
    }
    const size=query.get('size'),swatch=shop.fby(query.get('fabric'));
    if(size && p.sizes.includes(size))selection.size=size;
    const finish=query.get('finish');
    selection.finish=finish&&[...presentation.realFinishes(p),...presentation.woodFinishes(p)].some(c=>c.id===finish)?finish:'';
    selection.previewFabric=Boolean(swatch&&revision.isSoft(p)&&!selection.finish);
    if(selection.previewFabric)selection.fabric=swatch.swatch.id;
    selection.original=query.get('original')==='1';
    const frame=Number(query.get('photo'))-1;
    if(Number.isInteger(frame)&&p.images[frame]){selection.photo=frame;selection.photoPicked=true;}
    else if(presentation.getChoice(p,selection)){selection.photo=presentation.referenceIndex(p,selection);selection.photoPicked=true;}
    else if(!selection.photoPicked)selection.photo=shop.defaultPhoto(p,route);
    const mode=presentation.galleryMode(p,selection),last=Number(query.get('tryon'))-1;
    if(mode.virtual){
      if(mode.fitted.includes(last))selection.lastPreview=last;
      if(!mode.fitted.includes(selection.photo))selection.original=true;
      if(!selection.original)selection.lastPreview=selection.photo;
    }
  }
  function gallery(p) {
    return `<div class="product-gallery"><button class="main-photo ${selection.photo === 10 && p.id === '737327806462' ? 'interior' : ''}" data-action="zoom">${image(p, selection.photo, 'fetchpriority="high"')}<span class="zoom-label">Рассмотреть фото</span></button>${p.images.length > 1 ? `<div class="gallery-control"><span>${selection.photo + 1} / ${p.images.length}</span><div><button data-action="prev-photo" aria-label="Предыдущее фото">Назад</button><button data-action="next-photo" aria-label="Следующее фото">Далее</button></div></div><div class="thumbnails" aria-label="Фотографии модели">${p.images.map((im, i) => `<button data-action="photo" data-index="${i}" class="${selection.photo === i ? 'active' : ''}" aria-label="Фото ${i + 1}" aria-pressed="${selection.photo === i}">${image(p, i, 'loading="lazy"')}</button>`).join('')}</div>` : ''}</div>`;
  }
  const photoChoices = [{ index: 0, name: 'Светлая на фото' }, { index: 6, name: 'Тёмная на фото' }, { index: 7, name: 'Бежевая на фото' }];
  function configuration(p) {
    const price = priceFor(p, selection.size, shop.fby(selection.fabric)?.collection.category || 2);
    const bed = p.type === 'bed';
    const measures = bed && window.BedroomsBedSize.measurements(p, selection.size);
    const sizeChoices = p.sizes.map(size => {
      const selected = selection.size === size;
      return `<button type="button" data-action="size" data-size="${esc(size)}" aria-label="${esc(size)} см" aria-pressed="${selected}"${selected && measures?.value ? ' aria-describedby="bed-measured"' : ''} class="${selected ? 'active' : ''}">${esc(size.replace('×',' × '))}</button>`;
    }).join('');
    const fitNote = !bed ? '' : measures?.value
      ? `<div class="bed-footprint" id="bed-measured" aria-live="polite"><span>${esc(measures.label)}</span><strong>${esc(measures.value)}</strong><small>${measures.label === 'Кровать целиком' ? 'Ширина и длина вместе с каркасом' : 'Размер вместе с каркасом'}</small></div>`
      : '<div class="dimension-note">Для этого размера габариты каркаса уточняет салон'+dimensionAction(p,selection.size)+'</div>';
    return `<div class="configuration" id="configuration">${p.sizes.length ? `<section class="size-section"><div class="section-line"><h2>${bed ? 'Размер матраса' : 'Размер'} <small>см</small></h2><button type="button" class="plain-button" data-info="size">Как измерить</button></div><div class="size-options" role="group" aria-label="${bed ? 'Размер матраса' : 'Размер'}, см">${sizeChoices}</div>${fitNote}</section>` : ''}
    ${revision.isSaleFurniture(p) ? presentation.finishPicker(p,selection) : ''}
    <div class="buy-section"><div class="purchase-price"><strong>${price.label}</strong><span>${selection.size ? (bed ? 'Для матраса ' : 'Размер ') + esc(selection.size.replace('×',' × ')) + ' см' : 'Цена модели'}</span></div><p class="price-note">${p.by || p.type==='cover' ? 'Наличие и цену в Крыму уточнит салон' : bed ? (shop.fby(selection.fabric)?.collection.category === 3 ? 'Для ткани Tower салон уточнит цену выбранного размера' : price.value===null?'Цену этой модели в коллекции Hloya уточнит салон':'Цена выбранного размера в ткани Hloya, категория 2') : 'Цена ' + (selection.size ? 'выбранного размера' : 'модели') + '<br>Стоимость доставки уточняется'}</p><button class="button primary add-button" data-action="add-cart">Добавить в корзину</button><p class="local-note">Демонстрация, заказ не отправляется</p></div></div>`;
  }
  function passport(p) {
    if(p.type==='bed')return shop.bedPassport(p);
    if(p.type!=='mattress')return shop.accessoriesPassport(p);
    const bed = p.type === 'bed';
    const bf = p.facts.bed || {};
    const rows = bed ? [
      ['Подъёмный механизм', p.filters.liftingMechanism === true ? 'Есть' : p.filters.liftingMechanism === false ? 'Нет' : null],
      ['Высота изголовья', bf.headboardHeightExcludingLegsCm ? bf.headboardHeightExcludingLegsCm + ' см + ножки' : null],
      ['Каркас', bf.frameDescription],
      ['Основание', bf.baseIncludedClaim]
    ] : [
      ['Конструкция', p.filters.construction === 'springless' ? 'Беспружинная' : p.filters.construction === 'independent-springs' ? 'Независимые пружины' : p.filters.construction ? 'Пружинная' : null],
      ['Высота', p.filters.heightCm ? p.filters.heightCm + ' см' : null],
      ['Нагрузка на место', p.filters.maxLoadPerBerthKg ? 'До ' + p.filters.maxLoadPerBerthKg + ' кг' : null],
      ['Жёсткость', p.filters.firmnessRaw ? p.filters.firmnessRaw + (p.brand === 'GOMARCO' ? ' · шкала GOMARCO' : '') : null]
    ];
    return `<section class="passport"><h2>${bed ? 'О конструкции' : 'Характеристики'}</h2><dl>${rows.filter(r => r[1]).map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${!rows.some(r => r[1]) ? '<p>Подробные характеристики уточняются для выбранной модели</p>' : ''}${bed ? '<p class="passport-note">Матрас и текстиль на фото показаны для примера<br>Состав поставки уточните перед оформлением</p>' : '<p class="passport-note">Ощущения от жёсткости индивидуальны, сравните модели в салоне</p>'}</section>`;
  }
  function setPaletteLayout() {
    const toggle = main.querySelector('[data-action="palette-layout"]');
    if (!toggle) return;
    const rail = main.querySelector('#shade-palette');
    const expanded = Boolean(selection.allShades);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Свернуть палитру' : 'Все оттенки (' + toggle.dataset.count + ')';
    rail.classList.toggle('all-shades', expanded);
    const feedback=main.querySelector('.fabric-picker [data-finish-feedback]');
    if(feedback){
      const focusWithin=feedback.contains(document.activeElement)?document.activeElement:null;
      const selected=rail.querySelector('[aria-pressed="true"]');
      const swatches=[...rail.querySelectorAll('[data-swatch]')];
      const strip=!expanded && matchMedia('(max-width:700px)').matches;
      if(strip || !selected){
        if(selection.feedbackAbove)rail.before(feedback);else rail.after(feedback);
      } else {
        const columns=Math.max(1,getComputedStyle(rail).gridTemplateColumns.trim().split(/\s+/).length);
        const first=Math.floor(swatches.indexOf(selected)/columns)*columns;
        if(selection.feedbackAbove)swatches[first].before(feedback);
        else swatches[Math.min(first+columns-1,swatches.length-1)].after(feedback);
      }
      if(focusWithin && document.activeElement!==focusWithin)focusWithin.focus({preventScroll:true});
    }
    if (!expanded && matchMedia('(max-width:700px)').matches) {
      const swatch = rail.querySelector('[aria-pressed="true"]');
      if (swatch) rail.scrollLeft += swatch.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - swatch.offsetWidth)/2;
    }
  }
  let paletteWidth=document.documentElement.clientWidth;
  window.addEventListener('resize',()=>{
    const width=document.documentElement.clientWidth;
    if(width===paletteWidth)return;
    paletteWidth=width;
    if(route.view==='product')requestAnimationFrame(setPaletteLayout);
  },{passive:true});
  function pdp() {
    const p = product(route.id);
    if (!p) { main.innerHTML = '<div class="empty"><h1>Модель не найдена</h1><a data-nav class="button" href="' + urlFor('catalog', { category: 'beds' }) + '">Вернуться в каталог</a></div>'; return; }
    initSelection(p);
    shop.persist(p,selection);
    const price = priceFor(p, selection.size, shop.fby(selection.fabric)?.collection.category || 2);
    const title = `<div class="product-heading"><span class="brand">${esc(p.brand)}</span><h1>${esc(p.name)}</h1><p>${esc(description(p))}</p></div>`;
    const breadcrumb = `<p class="breadcrumb"><a href="../index.html">Главная</a><span>/</span><a data-nav href="${urlFor('catalog', { category: route.category || p.category, q:route.query })}">${esc(route.query?'Результаты поиска':categories[route.category]||categories[p.category])}</a><span>/</span><span>${esc(p.name)}</span></p>`;
    main.innerHTML = presentation.full(p,selection,route,{breadcrumb,title,configuration,image,urlFor,price});
    setPaletteLayout();
    presentation.paint(p,selection);
    document.title = p.brand + ' ' + p.name + ', BEDROOMS';
  }
  function cartTotals() {
    let sum=0,estimate=false,unknown=false;
    for(const item of cart){const quote=priceFor(product(item.id),item.size,shop.fby(item.fabric)?.collection.category||2);if(quote.value===null)unknown=true;else{sum+=quote.value*item.quantity;estimate ||= quote.estimate;}}
    return {sum,estimate:estimate||unknown,label:unknown?'Стоимость уточняется':(estimate?'от ':'')+money(sum)};
  }
  function chosenSize(p,size){
    if(size){
      const bed=p.type==='bed' && window.BedroomsBedSize.measurements(p,size);
      return bed?'Для матраса '+esc(bed.mattress):sizeLabel(size);
    }
    const dimensions=p.specs?.find(row=>/габариты/i.test(row[0]))?.[1];
    return dimensions?esc(dimensions):'';
  }
  function dimensionAction(p,size) {
    return '<button type="button" class="ask-dimensions" data-action="ask-footprint" data-model="'+esc(p.id)+'" data-mattress="'+esc(size)+'">Уточнить габариты</button>';
  }
  function cartDimensions(p,size){
    const facts=p.type==='bed' && window.BedroomsBedSize.measurements(p,size);
    if(!facts)return '<p>'+chosenSize(p,size)+'</p>';
    const outside=facts.value
      ? '<span>'+esc(facts.label)+'</span> <strong>'+esc(facts.value)+'</strong>'
      : dimensionAction(p,size);
    return '<div class="cart-dimensions"><div><span>Для матраса</span> <strong>'+esc(facts.mattress)+'</strong></div><div>'+outside+'</div></div>';
  }
  function askDimensions(p,size){
    const facts=p?.type==='bed' && window.BedroomsBedSize.measurements(p,size);
    if(!facts)return;
    const question='Подскажите, пожалуйста, какая ширина и длина у кровати «'+p.name+'» вместе с каркасом для матраса '+facts.mattress+'?';
    const phones=[...document.querySelectorAll('#bedrooms-v17-header .header-phones a[href^="tel:"]')];
    const salons=phones.map(phone=>'<a href="'+esc(phone.getAttribute('href'))+'"><span>'+esc(phone.querySelector('span')?.textContent)+'</span><strong>'+esc(phone.querySelector('b')?.textContent)+'</strong></a>').join('');
    openDialog('<h2>Уточнить габариты</h2><p class="measurement-question">'+esc(question)+'</p><div class="measurement-salons">'+(salons||'<a href="../index.html#salons">Салоны и контакты</a>')+'</div>','info-dialog dimension-dialog');
  }
  function cartPicture(p,item) {
    const thumb=item.previewThumb;
    return typeof thumb==='string' && (/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(thumb)||p.images.some(im=>im.src===thumb))
      ? '<img loading="lazy" src="'+esc(thumb)+'" alt="'+esc(p.name)+'">' : image(p,item.photo,'loading="lazy"');
  }
  function makeThumbnail(p) {
    const pView=presentation.appearance(p,selection);
    const target=pView.choice&&!pView.preview?main.querySelector('[data-live-appearance]')||main.querySelector('.main-photo img'):main.querySelector('.main-photo img');
    if(!target?.complete||!target.naturalWidth)return null;
    if(!target.dataset.finishRendered)return p.images.find(im=>target.src.endsWith('/'+im.src))?.src||null;
    const factor=Math.min(1,220/target.naturalWidth,160/target.naturalHeight);
    const c=document.createElement('canvas');c.width=Math.round(target.naturalWidth*factor);c.height=Math.round(target.naturalHeight*factor);
    c.getContext('2d').drawImage(target,0,0,c.width,c.height);return c.toDataURL('image/webp',.76);
  }
  function itemPreference(item) {
    if(item.finishLabel)return item.finishLabel;
    if(item.fabric && shop.fby(item.fabric)) return shop.fby(item.fabric).swatch.name + ' · категория ' + shop.fby(item.fabric).collection.category;
    const p = product(item.id);
    return p.type === 'bed' ? item.upholstery !== null && item.upholstery !== undefined ? (photoChoices.find(c => c.index === item.upholstery)?.name || 'Как на фото') + ' · ткань уточняется' : 'Обивку подберу в салоне' : description(p);
  }
  function renderCart() {
    const total = cartTotals();
    main.innerHTML = `<section class="cart-page"><p class="breadcrumb"><a data-nav href="${urlFor('catalog', { category: 'beds' })}">Каталог</a><span>/</span><span>Корзина</span></p><h1>Ваш выбор</h1><p class="cart-intro">Выбранные товары сохраняются в этом браузере</p>${cart.length ? `<div class="cart-workspace"><div class="cart-items">${cart.map((item, i) => { const p = product(item.id); return `<article class="cart-item"><a data-nav href="${productUrl(p, item.size, item.fabric, item.finish)}">${cartPicture(p,item)}</a><div class="cart-item-copy"><span class="brand">${esc(p.brand)}</span><a data-nav href="${productUrl(p, item.size, item.fabric, item.finish)}"><h2>${esc(p.name)}</h2></a>${cartDimensions(p,item.size)}<p class="cart-fabric">${esc(itemPreference(item))}</p><div class="quantity-control"><button data-action="decrease" data-index="${i}" aria-label="Уменьшить количество ${esc(p.name)}" ${item.quantity <= 1 ? 'disabled' : ''}>−</button><span aria-label="Количество">${item.quantity}</span><button data-action="increase" data-index="${i}" aria-label="Увеличить количество ${esc(p.name)}" ${item.quantity >= 99 ? 'disabled' : ''}>+</button></div></div><div class="cart-item-price"><strong>${shop.cartPrice(p,item)}</strong><button class="plain-button" data-action="remove-item" data-index="${i}">Убрать</button></div></article>`; }).join('')}</div><aside class="order-summary"><h2>Стоимость товаров</h2><strong class="summary-price">${total.label}</strong><p>${total.estimate ? 'Ткань и окончательную стоимость подтвердит салон' : 'Стоимость выбранных размеров из каталога'}</p><dl><div><dt>Доставка</dt><dd>Не рассчитана</dd></div><div><dt>Подъём и сборка</dt><dd>Уточняются</dd></div></dl><a data-nav class="button" href="${urlFor('checkout')}">Проверить оформление</a><small>Демонстрация без личных данных и оплаты</small></aside></div>` : `<div class="empty-cart"><h2>Здесь будут выбранные модели</h2><p>Откройте карточку товара, выберите размер и добавьте модель в корзину</p><a data-nav class="button" href="${urlFor('catalog', { category: 'beds' })}">К кроватям</a><a data-nav class="button secondary" href="${urlFor('catalog', { category: 'vegas' })}">К матрасам VEGAS</a></div>`}</section>`;
    document.title = 'Ваш выбор, BEDROOMS';
  }
  function checkout() {
    if (!cart.length) { renderCart(); return; }
    const total = cartTotals();
    main.innerHTML = `<section class="checkout-page"><p class="breadcrumb"><a data-nav href="${urlFor('cart')}">Корзина</a><span>/</span><span>Проверка оформления</span></p><h1>Проверим ваш выбор</h1><p class="checkout-intro">Это демонстрация оформления<br>Имя, телефон, адрес и оплата здесь не нужны</p><div class="checkout-workspace"><div class="checkout-details"><section><h2>Получение</h2><p>Выберите пожелание, условия и стоимость согласуются отдельно</p><label class="radio-line"><input type="radio" name="delivery" value="discuss" checked><span>Обсудить доставку</span></label><label class="radio-line"><input type="radio" name="delivery" value="salon"><span>Обсудить получение в салоне</span></label></section><section><h2>Перед заказом</h2><p>Нужно подтвердить ${cart.some(x => product(x.id).type === 'bed') ? 'ткань, состав комплекта, ' : ''}наличие, срок и стоимость доставки</p><p>Выбранные товары сохранятся в этом браузере</p></section></div><aside class="checkout-summary"><h2>Выбранные товары</h2>${cart.map(item => `<div class="checkout-item"><span>${esc(product(item.id).name)}<small>${[chosenSize(product(item.id),item.size),esc(item.finishLabel||''),item.quantity+' шт'].filter(Boolean).join(' · ')}</small></span><strong>${shop.cartPrice(product(item.id),item)}</strong></div>`).join('')}<div class="checkout-total"><span>Стоимость товаров</span><strong>${total.label}</strong></div><p class="price-note">Доставка, подъём и сборка пока не рассчитаны${total.estimate ? '<br>Итог зависит от выбранной ткани' : ''}</p><button class="button" data-action="complete-demo">Завершить демопроверку</button><small>Ничего не будет отправлено или оплачено</small></aside></div></section>`;
    document.title = 'Проверка оформления, BEDROOMS';
  }
  function completion() {
    main.innerHTML = `<section class="complete-page"><span class="completion-mark" aria-hidden="true">✓</span><h1>Демонстрация завершена</h1><p>Ничего не отправлено и не оплачено</p><p class="complete-secondary">Ваш выбор остался в локальной корзине<br>Это не заказ и не резерв товара</p><a data-nav class="button" href="${urlFor('cart')}">Вернуться к выбору</a><a class="button secondary" href="../index.html">На главную</a></section>`;
  }
  const infoContent = {
    certificates:'<h2>Сертификаты качества</h2><p>Сертификаты по моделям ожидаются от магазина</p>',
    warranty:'<h2>Гарантия</h2><p>Срок и условия зависят от производителя и модели. Гарантийные документы ожидаются от магазина</p>',
    care:'<h2>Уход за матрасом и кроватью</h2><p>Уход зависит от материалов и конструкции. Рекомендации производителя по конкретной модели ожидаются от магазина</p>',
    company: '<h2>BEDROOMS</h2><p>Матрасы GOMARCO и VEGAS, кровати ALANZA</p><p>Салоны в Севастополе и Симферополе</p><button class="button" data-info="salons">Адреса салонов</button>',
    delivery: '<h2>Доставка и оплата</h2><p>В расчёте корзины указана стоимость товаров</p><p>В демонстрационной корзине доставка, подъём и сборка не рассчитаны, до заказа уточните условия, стоимость, сроки и способы оплаты в салоне</p><button class="button" data-info="salons">Салоны и контакты</button>',
    buyer: '<h2>Информация для покупателя</h2><div class="info-links"><button data-info="certificates">Сертификаты качества</button><button data-info="warranty">Гарантия</button><button data-info="care">Рекомендации по уходу</button><a href="../instructions.html">Инструкции по сборке</a><button data-info="size">Как измерить спальное место</button><button data-info="fabric">Как выбрать обивку</button><button data-info="delivery">Что уточнить перед оформлением</button></div>',
    size: '<h2>Как выбрать размер</h2><p>Размер матраса должен совпадать с размером спального места</p><p>Сначала измерьте ширину, затем длину места для матраса по внутреннему краю кровати</p><p>Если выбираете новую кровать для комнаты, сравните свободное место с размером кровати целиком, вместе с каркасом</p>',
    fabric: '<h2>Как выбрать обивку</h2><p>В карточке кровати можно выбрать оттенок Hloya или Tower и рассмотреть настоящий образец</p><p>Стоимость ткани категории 3 уточняется в салоне</p><p>Перед заказом сравните реальный образец: оттенок на экране может отличаться</p>',
    salons: '<h2>Салоны BEDROOMS</h2><div class="salons"><section><h3>Севастополь</h3><p>ТЦ «Домино»<br>Бульвар Гидронавтов, 60 · 1 этаж</p><a href="tel:+79788128531">+7 978 812 85 31</a></section><section><h3>Симферополь</h3><p>МК «Sneha city»<br>Генерала Васильева, 43 · 1 этаж</p><a href="tel:+79785293826">+7 978 529 38 26</a></section></div><p class="muted">Перед поездкой уточните время работы</p>'
  };

  function render(scroll = false) {
    readRoute(); header();
    if (route.view === 'product') pdp(); else if (route.view === 'cart') renderCart(); else if (route.view === 'checkout') checkout(); else if (route.view === 'complete') completion(); else catalog();
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function updateProduct(keepScroll = true) {
    const y = scrollY;
    pdp();
    if (keepScroll) window.scrollTo({ top: y, behavior: 'instant' });
  }
  function saveGallery(p){
    const q=new URLSearchParams(location.search);
    q.set('photo',String(selection.photo+1));
    if(selection.original)q.set('original','1');else q.delete('original');
    const mode=presentation.galleryMode(p,selection);
    if(mode.virtual&&!selection.original)selection.lastPreview=selection.photo;
    if(selection.original&&mode.fitted.includes(selection.lastPreview))q.set('tryon',String(selection.lastPreview+1));else q.delete('tryon');
    if(selection.size)q.set('size',selection.size);
    if(selection.previewFabric)q.set('fabric',selection.fabric);else q.delete('fabric');
    if(selection.finish)q.set('finish',selection.finish);else q.delete('finish');
    history.replaceState(history.state,'',location.pathname+'?'+q+location.hash);
    selection.photoPicked=true;
    shop.persist(p,selection);
    try{
      const choice=Object.fromEntries(['finish','fabric','photo','original','tryon','size'].filter(key=>q.has(key)).map(key=>[key,q.get(key)]));
      sessionStorage.setItem(BedroomsPaths.key('gallery-choice-102:'+p.id),JSON.stringify(choice));
    }catch{/* Direct product links still retain the full selection */}
  }
  function updateGallery(original=selection.original) {
    const p = product(route.id);
    const gallery=main.querySelector('.revision-gallery');
    if(!p||!gallery)return;
    const previousPhoto=gallery.querySelector('.main-photo img'),preview=presentation.getChoice(p,selection);
    const painted=previousPhoto?.dataset.finishRendered===preview?.id&&preview?previousPhoto.src:null;
    selection.original=original;
    saveGallery(p);
    const rail=gallery.querySelector('.thumbnails');
    const previousLeft=rail?.scrollLeft||0,focused=document.activeElement?.closest('.revision-gallery button');
    const action=focused?.dataset.action;
    gallery.outerHTML=presentation.gallery(p,selection,route.v,image);
    const pending=main.querySelector('.revision-gallery .main-photo img');
    if(painted&&pending?.style.visibility==='hidden'){pending.src=painted;pending.style.visibility='';}
    const nextRail=main.querySelector('.thumbnails'),thumb=nextRail?.querySelector('[aria-pressed=true]');
    if(nextRail&&thumb){
      nextRail.scrollLeft=previousLeft;
      const limits=nextRail.getBoundingClientRect(),box=thumb.getBoundingClientRect();
      if(box.left<limits.left)nextRail.scrollLeft+=box.left-limits.left;
      else if(box.right>limits.right)nextRail.scrollLeft+=box.right-limits.right;
    }
    if(action){
      const nextAction=action==='original'?'return-preview':action==='return-preview'?'original':action;
      const target=action==='photo'?thumb:main.querySelector('.revision-gallery [data-action="'+nextAction+'"]');
      target?.focus({preventScroll:true});
    }
    presentation.paint(p,selection);
  }
  function dialogFilterValues() {
    const values = {...state};
    for (const input of dialog.querySelectorAll('[data-filter]')) values[input.dataset.filter] = input.value;
    return values;
  }
  function refreshFilterCount() {
    const values = dialogFilterValues();
    const message = invalidPrice(values);
    const error = dialog.querySelector('.range-error');
    error.textContent = message;
    error.hidden = !message;
    const apply = dialog.querySelector('[data-action="apply-filters"]');
    apply.textContent = message ? 'Проверить цену' : 'Показать модели (' + filteredProducts(values).length + ')';
  }
  document.addEventListener('input', event => {
    if (dialog.open && event.target.matches('.dialog-filters input[data-filter]')) refreshFilterCount();
  });
  document.addEventListener('change', event => {
    const filter = event.target.closest('[data-filter]');
    if (!filter) return;
    if (dialog.open && dialog.contains(filter)) {
      refreshFilterCount();
    } else {
      state[filter.dataset.filter] = filter.value;
      catalog();
    }
  });
  document.addEventListener('click', async event => {
    if (event.target.closest('.main-photo') && performance.now() < suppressPhotoClickUntil) { event.preventDefault(); return; }
    const configurationLink = event.target.closest('a[href="#configuration"]');
    if (configurationLink) {
      event.preventDefault();
      const section=main.querySelector('#configuration');
      section?.querySelector('[data-size][aria-pressed="true"]')?.focus({preventScroll:true});
      section?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
      return;
    }
    const nav = event.target.closest('a[data-nav]');
    if (nav && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) { event.preventDefault(); navigate(nav.getAttribute('href')); return; }
    if(event.target.closest('#bedrooms-v17-header,#shared-info')) return;
    const info = event.target.closest('[data-info]');
    if (info) { openDialog(infoContent[info.dataset.info] || infoContent.buyer, 'info-dialog'); return; }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const p = product(route.id);
    if(action==='ask-footprint'){
      askDimensions(product(button.dataset.model),button.dataset.mattress);
      return;
    }
    if (action === 'close-dialog') dialog.close();
    if(action==='detail-image'){
      const img=button.querySelector('img');if(img)openDialog('<div class="zoom-image"><img src="'+esc(img.src)+'" alt="'+esc(img.alt)+'"></div><p>'+esc(img.alt)+'</p>','photo-dialog');
    }
    if((action==='see-finish'||action==='return-preview')&&p){
      if(action==='see-finish' && !selection.finish && revision.isSoft(p))selection.previewFabric=true;
      selection.photo=presentation.bestFittingFrame(p,selection);
      updateGallery(false);
      if(action==='see-finish'){
        main.querySelector('.main-photo')?.focus({preventScroll:true});
        main.querySelector('.preview-window')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
      }
    }
    if (action === 'palette-layout') {
      selection.allShades = !selection.allShades;
      setPaletteLayout();
      return;
    }
    if(action==='detail-tab'){
      const parent=button.closest('.under-photo');
      const collapsible = parent.dataset.fold === 'true' && matchMedia('(max-width:700px)').matches;
      const active = collapsible && button.getAttribute('aria-expanded') === 'true' ? '' : button.dataset.tab;
      selection.detailTab = active;
      parent.querySelectorAll('[data-tab]').forEach(tab => {
        const expanded = tab.dataset.tab === active;
        tab.setAttribute('aria-pressed', String(expanded));
        tab.setAttribute('aria-expanded', String(expanded));
      });
      parent.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== active; });
    }
    if(action==='finish' && p){
      const id=button.dataset.finish;
      const factory=presentation.realFinishes(p).find(choice=>choice.id===id);
      if(factory && (selection.previewFabric||selection.finish?.startsWith('wood-'))){
        selection.photo=factory.index>=0?factory.index:0;
        updateGallery(true);
        return;
      }
      selection.finish=id;selection.previewFabric=false;selection.original=false;
      selection.photo=factory?presentation.referenceIndex(p,selection):presentation.bestFittingFrame(p,selection);
      saveGallery(p);
      updateProduct();document.querySelector('[data-finish="'+button.dataset.finish+'"]')?.focus({preventScroll:true});
    }
    if(action==='original' && p){
      updateGallery(true);
    }
    if (action === 'reset-filters') {
      Object.assign(state, clearFilters);
      if (dialog.open) dialog.close();
      catalog();
    }
    if (action === 'open-filters') {
      openDialog(`<h2>Фильтры</h2><div class="dialog-filters">${filterFields()}</div><button class="button full-width" data-action="apply-filters">Показать модели</button>`, 'filter-dialog');
      refreshFilterCount();
    }
    if (action === 'apply-filters') {
      const values = dialogFilterValues();
      if (invalidPrice(values)) dialog.querySelector('.range-error')?.focus();
      else {
        state = values;
        dialog.close();
        catalog();
      }
    }
    if (action === 'select-model') { state.selectedId = button.dataset.id; catalog(); }
    if(action==='set-collection' || action==='set-fabric'){
      const item=action==='set-collection'?shop.choices.find(c=>c.id===button.dataset.collection)?.swatches[0]:shop.fby(button.dataset.swatch)?.swatch;
      if(p && item){
        const originalTop=button.getBoundingClientRect().top;
        selection.feedbackAbove=action==='set-fabric' && originalTop>innerHeight*.5;
        selection.fabric=item.id;selection.previewFabric=true;selection.finish='';selection.original=false;
        selection.photo=presentation.bestFittingFrame(p,selection);
        saveGallery(p);updateProduct();
        const active=main.querySelector(action==='set-collection'?'[data-collection="'+button.dataset.collection+'"]':'[data-swatch="'+item.id+'"]');
        if(active){
          window.scrollBy({top:active.getBoundingClientRect().top-originalTop,behavior:'instant'});
          active.focus({preventScroll:true});
        }
      }
    }
    if(action==='zoom-fabric' && p){const active=shop.sample(p,selection.fabric);openDialog('<img class="sample-zoom" src="'+esc(active.swatch.image)+'" alt="'+esc(active.swatch.name)+'"><p>'+esc(active.swatch.name)+'</p>','photo-dialog');}
    if (action === 'photo') { selection.photo = Number(button.dataset.index); updateGallery(); }
    if ((action==='prev-photo'||action==='next-photo')&&p){selection.photo=presentation.galleryStep(p,selection,action==='next-photo'?1:-1);updateGallery();}
    if (action === 'upholstery') { selection.upholstery = Number(button.dataset.index); selection.photo = selection.upholstery; updateProduct(); toast('Фото изменено · пожелание к обивке сохранено'); }
    if (action === 'fabric-later') { selection.upholstery = null; updateProduct(); toast('Обивку подберёте в салоне'); }
    if (action === 'size') {
      selection.size = button.dataset.size;
      const query = new URLSearchParams(location.search);
      query.set('size', selection.size);
      history.replaceState(history.state, '', location.pathname + '?' + query + location.hash);
      route.size = selection.size;
      updateProduct();
      main.querySelector('[data-size][aria-pressed="true"]')?.focus({preventScroll:true});
    }
    if(action==='zoom'&&p){
      const node=main.querySelector('.main-photo img'),frames=presentation.galleryMode(p,selection).frames,position=frames.indexOf(selection.photo)+1;
      presentation.paint(p,selection).then(()=>{
        if(!node?.isConnected)return;
        const caption=main.querySelector('[data-material-caption]')?.textContent||'Фото модели';
        openDialog(`<div class="zoom-image"><img src="${esc(node.src)}" alt="${esc(node.alt)}"></div><p>${esc(p.name)} · фото ${position} из ${frames.length}<br>${esc(caption)}</p>`, 'photo-dialog');
      });
    }
    if (action === 'mobile-config') { document.querySelector('#configuration').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); }
    if (action === 'add-cart' && p) {
      if(button.disabled)return;
      button.disabled=true;
      try {
        await presentation.paint(p,selection);
        const preview=main.querySelector('[data-live-appearance]');
        if(preview)await preview.decode().catch(()=>{});
        if(!button.isConnected)return;
      } finally {button.disabled=false;}
      const previewThumb=makeThumbnail(p), finishLabel=presentation.getChoice(p,selection)?.label||'';
      const key = `${p.id}|${selection.size}|${selection.finish || selection.fabric || selection.upholstery || 'salon'}`;
      const existing = cart.find(item => item.key === key);
      if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
      else cart.push({ key, id: p.id, size: selection.size, fabric:selection.finish?null:selection.fabric, finish:selection.finish, finishLabel, previewThumb, upholstery: selection.upholstery, photo: selection.upholstery ?? selection.photo, quantity: 1 });
      saveCart();
      openDialog(`<div class="added-product">${cartPicture(p,{previewThumb,photo:selection.photo})}<div><h2>Добавлено в корзину</h2><p>${[esc(p.brand+' '+p.name),chosenSize(p,selection.size),esc(finishLabel)].filter(Boolean).join(' · ')}</p><strong>${priceFor(p,selection.size,shop.fby(selection.fabric)?.collection.category||2).label}</strong></div></div><p class="muted">Это локальный выбор, ничего не отправлено</p><div class="dialog-actions"><a data-nav class="button" href="${urlFor('cart')}">Открыть корзину</a><button class="button secondary" data-action="close-dialog">Продолжить выбор</button></div>`, 'added-dialog');
    }
    if (['increase', 'decrease', 'remove-item'].includes(action)) {
      const index = Number(button.dataset.index);
      if (!cart[index]) return;
      if (action === 'remove-item') cart.splice(index, 1); else cart[index].quantity = Math.max(1, Math.min(99, cart[index].quantity + (action === 'increase' ? 1 : -1)));
      saveCart(); renderCart();
    }
    if (action === 'complete-demo') navigate(urlFor('complete'));
  });
  function resetSwipe() {
    if (activeSwipe?.image) { activeSwipe.image.style.transform = ''; activeSwipe.image.style.opacity = ''; }
    activeSwipe = null;
  }
  document.addEventListener('pointerdown', event => {
    const button = event.target.closest('.main-photo');
    const p = product(route.id);
    if (!button || event.isPrimary === false || event.button !== 0 || !p || presentation.galleryMode(p,selection).frames.length<2) return;
    activeSwipe = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, locked: false, button, image: button.querySelector('img') };
  });
  document.addEventListener('pointermove', event => {
    if (!activeSwipe || activeSwipe.id !== event.pointerId) return;
    const dx = event.clientX - activeSwipe.startX;
    const dy = event.clientY - activeSwipe.startY;
    activeSwipe.x = event.clientX; activeSwipe.y = event.clientY;
    if (!activeSwipe.locked && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { resetSwipe(); return; }
    if (!activeSwipe.locked && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      activeSwipe.locked = true;
      try { activeSwipe.button.setPointerCapture(event.pointerId); } catch { /* A cancelled pointer leaves normal page scrolling available */ }
    }
    if (activeSwipe.locked) {
      if (event.cancelable) event.preventDefault();
      activeSwipe.image.style.transform = `translateX(${Math.max(-75, Math.min(75, dx * .45))}px)`;
      activeSwipe.image.style.opacity = String(1 - Math.min(.16, Math.abs(dx) / 1300));
    }
  }, { passive: false });
  document.addEventListener('pointerup', event => {
    if (!activeSwipe || activeSwipe.id !== event.pointerId) return;
    const dx = event.clientX - activeSwipe.startX;
    const dy = event.clientY - activeSwipe.startY;
    const p = product(route.id);
    const shouldChange = activeSwipe.locked && Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3;
    if (activeSwipe.locked) suppressPhotoClickUntil = performance.now() + 450;
    try { if (activeSwipe.button.hasPointerCapture(event.pointerId)) activeSwipe.button.releasePointerCapture(event.pointerId); } catch { /* Capture can already be released by the browser */ }
    resetSwipe();
    if (shouldChange && p) { selection.photo=presentation.galleryStep(p,selection,dx<0?1:-1);updateGallery(); }
  });
  document.addEventListener('pointercancel', resetSwipe);
  document.addEventListener('dragstart', event => { if (event.target.closest('.main-photo')) event.preventDefault(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  window.addEventListener('popstate', () => render(true));
  render();
})();

