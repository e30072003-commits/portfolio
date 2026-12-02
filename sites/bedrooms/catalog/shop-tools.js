'use strict';
window.BedroomsShop = (() => {
  const sections = {
    gomarco: { title: 'Матрасы Гомарко', intro: 'Матрасы из Испании' },
    vegas: { title: 'Матрасы Вегас', intro: 'Сравните конструкцию, нагрузку и размер' },
    protectors: { title: 'Защитные наматрасники', intro: 'Защита поверхности матраса в вашем размере' },
    'toppers-transform': { title: 'Топперы', intro: 'Тонкие матрасы VEGAS для изменения жёсткости спального места' },
    pillows: { title: 'Подушки', intro: 'Подушки GOMARCO и VEGAS' },
    blankets: { title: 'Одеяла', intro: 'Коллекции Bamboo, Sheep и SumWin от VEGAS' },
    'mattress-covers': {
      title: 'Чехлы',
      enquiry: 'Для замены чехла важны модель матраса, его ширина, длина и высота. По фотографии этикетки в салоне помогут уточнить совместимость и цену'
    },
    'upholstered-alanza': { title: 'Кровати мягкие Аланза', intro: 'Модели ALANZA Letti. Выберите изголовье, размер и обивку' },
    'upholstered-den-noch': { title: 'Кровати мягкие День Ночь', intro: 'Модели из коллекции «День Ночь». В карточке можно рассмотреть изголовье и варианты обивки' },
    'wooden-alanza': {
      title: 'Кровати деревянные Аланза',
      enquiry: 'Назовите размер матраса и ширину места у стены. В салоне можно уточнить модели ALANZA, внешний размер каркаса и варианты отделки'
    },
    'upholstered-nightstands': { title: 'Тумбы мягкие', intro: 'Прикроватные тумбы с обивкой' },
    'upholstered-dressers': { title: 'Комоды мягкие', intro: 'Комоды с обивкой для спальни' },
    'wooden-nightstands': {
      title: 'Тумбы из дерева',
      enquiry: 'Измерьте место между кроватью и стеной. В салоне можно уточнить ширину и высоту тумбы, породу дерева и оттенок отделки'
    },
    'wooden-dressers': {
      title: 'Комоды из дерева',
      enquiry: 'По ширине стены и свободному месту перед ящиками в салоне помогут подобрать габариты комода и уточнить варианты отделки'
    }
  };
  const sectionGroups = [
    { title: 'Матрасы и аксессуары', keys: ['gomarco','vegas','protectors','toppers-transform','pillows','blankets','mattress-covers'] },
    { title: 'Кровати и мебель', keys: ['upholstered-alanza','upholstered-den-noch','wooden-alanza','upholstered-nightstands','upholstered-dressers','wooden-nightstands','wooden-dressers'] }
  ];
  const cats = {
    all: 'Все товары', beds: 'Кровати', toppers: 'Топперы', alanza: 'Кровати ALANZA',
    mattresses: 'Другие матрасы', furniture: 'Мебель для спальни', other: 'Аксессуары',
    ...Object.fromEntries(Object.entries(sections).map(([key, item]) => [key, item.title]))
  };
  // These nine IDs are present in the salon inventory and in the manufacturer's Transform collection.
  const transformIds = new Set(['162054061452','730684581612','411357788412','556478872872','972086992872','280842381802','770722406322','991631787422','163737473712']);
  const bedSections = new Set(['beds','alanza','upholstered-alanza','upholstered-den-noch','wooden-alanza']);
  function belongs(p, category) {
    if (category === 'all' || p.category === category) return true;
    if (category === 'beds') return window.BedroomsRevision.isBed(p);
    if (category === 'alanza' || category === 'upholstered-alanza') return p.type === 'bed' && p.group === 'ALANZA Letti';
    // The salon calls its НиккоДом department «День Ночь». Raw product brands stay as recorded.
    if (category === 'upholstered-den-noch') return p.type === 'bed' && p.group === 'НиккоДом (Беларусь)';
    if (category === 'toppers-transform') return p.type === 'topper' && transformIds.has(p.id);
    if (category === 'upholstered-nightstands') return p.id === '463322014022';
    if (category === 'upholstered-dressers') return p.id === '811553886852';
    return false;
  }
  const enc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function sectionNav(activeKey, urlFor) {
    const link = key => `<a data-nav href="${urlFor('catalog',{category:key})}" ${key === activeKey ? 'aria-current="page"' : ''}>${enc(cats[key])}</a>`;
    const columns = sectionGroups.map(group => `<section><h3>${group.title}</h3>${group.keys.map(link).join('')}</section>`).join('');
    return `<nav class="category-nav" aria-label="Категории товаров"><details class="more-sections"><summary>Все разделы</summary>
      <div class="collection-menu">${columns}${link('all')}</div></details>
      <a class="all-sections-mobile" data-nav href="${urlFor('catalog',{category:'all'})}">Весь каталог</a>
      ${['gomarco','vegas','beds','pillows','toppers-transform'].map(link).join('')}</nav>`;
  }
  function enquiryPage(section, catalogURL) {
    return `<section class="catalog-page"><div class="catalog-heading"><div>
      <p class="breadcrumb"><a href="../index.html">Главная</a><span>/</span><a data-nav href="${enc(catalogURL)}">Каталог</a></p>
      <h1>${enc(section.title)}</h1></div></div>
      <section class="collection-enquiry"><h2>Подбор в салоне</h2><div><p>${enc(section.enquiry)}</p>
      <div class="collection-actions"><button class="button" data-info="salons">Связаться с салоном</button></div></div></section></section>`;
  }
  function filterNote(category, products) {
    if (bedSections.has(category)) return 'Размер спального места указан без учёта каркаса';
    return products.some(p => belongs(p,category) && p.sizes.length) ? 'Цена зависит от выбранного размера' : '';
  }
  document.addEventListener('keydown', event => {
    const menu = document.querySelector('.more-sections[open]');
    if (event.key === 'Escape' && menu) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    const menu = document.querySelector('.more-sections[open]');
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
  const rub=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(n)+' ₽';
  const choices=window.BEDROOMS_FABRICS||[];
  const fby=id=>{for (const collection of choices){const swatch=collection.swatches.find(s=>s.id===id); if(swatch)return {collection,swatch};}return null;};
  const sample=(p,chosen)=>window.BedroomsRevision.isSoft(p) ? (fby(chosen)||fby(choices[0]?.swatches[0]?.id)) : null;
  const price=(p,size='',category=2)=>{
    const missing={value:null,estimate:false,label:'Цена уточняется'};
    if(p.type==='bed' && Number(category)===3)return missing;
    const found=p.editions.filter(e=>!size||e.size===size).map(e=>e.price).filter(x=>typeof x==='number'&&x>0);
    const value=found.length?Math.min(...found):!size&&Number(p.priceMin)>0?Number(p.priceMin):null;
    if(!value)return missing;
    const estimate=!size&&(new Set(found).size>1||p.priceMin!==p.priceMax);
    return {value,estimate,label:(estimate?'от ':'')+rub(value)};
  };
  function stored(id){try{return JSON.parse(sessionStorage.getItem(BedroomsPaths.key('bedrooms-selection-21:'+id))||'{}')||{};}catch{return {};}}
  function persist(p,sel){try{const old=stored(p.id),picked=sel.photoPicked??old.photoPicked??false;sessionStorage.setItem(BedroomsPaths.key('bedrooms-selection-21:'+p.id),JSON.stringify({size:sel.size,photo:sel.photoPicked===undefined&&old.photoPicked?old.photo:sel.photo,photoPicked:picked,fabric:sel.fabric}));}catch{}}
  const defaultPhoto=(p,route)=>route.v==='2'&&p.id==='737327806462'&&p.images[10]?10:0;
  function initial(p,route){
    const saved=stored(p.id), query=new URLSearchParams(location.search);
    const size=[query.get('size'),saved.size,'160×200',...p.sizes].find(candidate=>p.sizes.includes(candidate))||'';
    const picked=Boolean(saved.photoPicked&&Number.isInteger(saved.photo)&&p.images[saved.photo]);
    const photo=picked?saved.photo:defaultPhoto(p,route);
    const swatch=sample(p,query.get('fabric')||saved.fabric);
    return {id:p.id,size,photo,photoPicked:picked,upholstery:null,fabric:swatch?.swatch.id||null};
  }
  function typeName(p) {
    if(window.BedroomsRevision.isWood(p))return {'wooden-alanza':'Кровать из дерева','wooden-nightstands':'Прикроватная тумба из дерева','wooden-dressers':'Комод из дерева'}[p.category];
    if(p.type==='cover')return 'Съёмный чехол для матраса';
    if(p.type==='bed')return p.lift==='optional'?'Подъёмный механизм как опция':p.filters.liftingMechanism===true?'С подъёмным механизмом':p.filters.liftingMechanism===false?'Без подъёмного механизма':'Кровать с мягкой обивкой';
    if(p.type==='mattress')return p.filters.construction==='springless'?'Беспружинный матрас':p.filters.construction==='independent-springs'?'Матрас с независимыми пружинами':p.filters.construction==='springs'?'Пружинный матрас':'Матрас';
    return ({pillow:'Подушка',topper:'Топпер',blanket:'Одеяло',protector:'Наматрасник',furniture:'Мебель для спальни'})[p.type]||cats[p.category]||'Модель BEDROOMS';
  }
  function swatches(p,selected,feedback=""){
    const active=sample(p,selected); if(!active)return '';
    const c=active.collection,s=active.swatch;
    const tabs=choices.map(x=>'<button type="button" data-action="set-collection" data-fabric-category="'+x.category+'" data-collection="'+enc(x.id)+'" aria-pressed="'+(c.id===x.id)+'"><strong>'+enc(x.name)+'</strong><small>Категория '+x.category+'</small></button>').join('');
    const colors=c.swatches.map(x=>'<button type="button" data-action="set-fabric" data-fabric-code="'+enc(x.code)+'" data-swatch="'+enc(x.id)+'" aria-label="'+enc(x.name)+'" title="'+enc(x.name)+'" aria-pressed="'+(s.id===x.id)+'"><img src="'+enc(x.thumb)+'" alt="" width="48" height="48" loading="lazy"><span>'+enc(x.code)+'</span></button>').join('');
    const specs=(c.characteristics||[]).map(x=>'<div><dt>'+enc(x.label)+'</dt><dd>'+enc(x.value)+'</dd></div>').join('');
    return '<section class="fabric-picker"><h2>Ткань обивки</h2><div class="fabric-tabs" aria-label="Коллекции обивки">'+tabs+'</div><div class="fabric-sample"><button type="button" data-action="zoom-fabric" aria-label="Увеличить образец '+enc(s.name)+'"><img data-selected-fabric src="'+enc(s.image)+'" alt="Фактура '+enc(s.name)+'" width="180" height="180"></button><div><span>Оттенок обивки</span><strong data-selected-code>'+enc(s.name)+'</strong><p>'+enc(c.description)+'</p></div></div><div class="palette-line"><span>Оттенки</span><button type="button" data-action="palette-layout" data-count="'+c.swatches.length+'" aria-expanded="false" aria-controls="shade-palette">Все оттенки ('+c.swatches.length+')</button></div><div class="fabric-colours" id="shade-palette" aria-label="Оттенки '+enc(c.name)+'">'+colors+'</div>'+feedback+'<details class="fabric-details"><summary>Характеристики ткани</summary><dl>'+specs+'</dl>'+(c.care?'<p>'+enc(c.care)+'</p>':'')+'</details><p class="fabric-salon-note">Другие варианты обивочной ткани вы можете выбрать в салоне Bedrooms</p></section>';
  }
  function assembly(p){
    const eligible=p.factoryLibrary&&!p.noLift;
    const guidance = eligible
      ? 'У фабрики «День Ночь (НиккоДом)» есть руководство для кроватей с механизмом 38 или 40 и бельевым ящиком. Перед сборкой сверьте обозначение на комплекте'
      : 'Для кровати «'+enc(p.name)+'» инструкцию к вашей комплектации можно уточнить в салоне';
    const guide = eligible ? '<a class="button secondary" data-factory-guide href="../instructions.html">Инструкция фабрики</a>' : '';
    return '<section class="assembly-note"><h2>Инструкция по сборке</h2><p>'+guidance+'</p><div class="collection-actions">'+guide+'<button type="button" class="button secondary" data-info="salons">Уточнить в салоне</button></div></section>';
  }
  function bedPassport(p){const rows=[...(p.specs||[])];const vals=rows.map(x=>'<div><dt>'+enc(x[0])+'</dt><dd>'+enc(x[1])+'</dd></div>').join('');
    return '<section class="passport"><h2>О конструкции</h2><dl><div><dt>Модель</dt><dd>'+enc(p.name)+'</dd></div><div><dt>Фабрика</dt><dd>'+enc(p.group||p.brand)+'</dd></div>'+vals+(p.lift?'<div><dt>Подъёмный механизм</dt><dd>'+enc(({included:'В комплекте',stated:'Предусмотрен',optional:'Доступен как опция',absent:'Без механизма'})[p.lift]||'Уточняется')+'</dd></div>':'')+'</dl></section>';}
  function accessoriesPassport(p){const chars=p.facts.rawCharacteristics||[];const list=Array.isArray(chars)?chars.filter(x=>x.title&&x.value).slice(0,12):[];
    return '<section class="passport"><h2>Характеристики</h2><dl><div><dt>Модель</dt><dd>'+enc(p.name)+'</dd></div><div><dt>Марка</dt><dd>'+enc(p.brand)+'</dd></div>'+list.map(x=>'<div><dt>'+enc(x.title)+'</dt><dd>'+enc(x.value)+'</dd></div>').join('')+'</dl></section>';}
  function cartPrice(p,item){const one=price(p,item.size,fby(item.fabric)?.collection.category||2);return one.value===null?one.label:(one.estimate?'от ':'')+rub(one.value*item.quantity);}
  function accessoryRow(p,link,img,cost){return '<article class="product-row"><a data-nav class="row-image" href="'+enc(link)+'">'+img+'</a><div class="row-title"><span class="brand">'+enc(p.brand)+'</span><a data-nav href="'+enc(link)+'"><h2>'+enc(p.name)+'</h2></a></div><div class="row-fact"><span>Раздел</span><strong>'+enc(cats[p.category])+'</strong></div><div class="row-fact">'+(p.sizes.length?'<span>Размеры</span><strong>'+enc(p.sizes.slice(0,3).join(', '))+(p.sizes.length>3?' и другие':'')+'</strong>':'')+'</div><div class="row-buy"><strong>'+enc(cost)+'</strong><a data-nav class="button secondary" href="'+enc(link)+'">Выбрать</a></div></article>';}
  return {cats,sections,bedSections,belongs,sectionNav,enquiryPage,filterNote,enc,rub,sample,fby,choices,price,initial,persist,defaultPhoto,typeName,swatches,assembly,bedPassport,accessoriesPassport,accessoryRow,cartPrice};
})();
