'use strict';
window.BedroomsRevision = (function revisionData(){
  // The client supplied a different arrangement for the pinned catalogue and for the homepage.
  const folders = [
    ['gomarco', 'Матрасы Гомарко', 'gomarco'],
    ['vegas', 'Матрасы Вегас', 'vegas'],
    ['protectors', 'Защитные наматрасники', 'protectors'],
    ['toppers-transform', 'Топперы', 'toppers'],
    ['pillows', 'Подушки', 'pillows'],
    ['blankets', 'Одеяла', 'duvets'],
    ['mattress-covers', 'Чехлы для матрасов', 'covers'],
    ['upholstered-alanza', 'Кровати мягкие Аланза', 'alanza-soft'],
    ['upholstered-den-noch', 'Кровати мягкие День Ночь', 'day-night'],
    ['wooden-alanza', 'Кровати деревянные Аланза', 'alanza-wood'],
    ['upholstered-nightstands', 'Тумбы мягкие', 'soft-nightstands'],
    ['upholstered-dressers', 'Комоды мягкие', 'soft-dressers'],
    ['wooden-nightstands', 'Тумбы из дерева', 'wood-nightstands'],
    ['wooden-dressers', 'Комоды из дерева', 'wood-dressers']
  ];
  const title=Object.fromEntries(folders.map(([key,text])=>[key,text]));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isWood=p=>p.category.startsWith('wooden-');
  const isBed=p=>p.type==='bed'||p.category==='wooden-alanza';
  const isSoft=p=>(p.type==='bed'&&!isWood(p))||p.category.startsWith('upholstered-')||p.category==='furniture';
  const isSaleFurniture=p=>isWood(p)||isSoft(p);
  const isVegas=p=>/vegas|вегас/i.test(p.brand);
  const noEnd=s=>String(s||'').replace(/[.!;,\s]+$/u,'').replace(/(\d)\s*[–—]\s*(?=\d)/g,'$1-').replace(/[–—]/g,', ');
  const imgObj=x=>typeof x==='string'?{src:x}:x;
  function serialiseBy(m) {
    const specs=(m.facts||[]).map(x=>Array.isArray(x)?x:[x.label||x.title,x.value]).filter(x=>x[0]&&x[1]);
    return {id:String(m.id),name:m.name,brand:m.brand||'',category:m.category,type:m.category==='wooden-alanza'?'bed':'furniture',group:m.brand||'',sizes:m.sizes||[],specs,priceMin:null,priceMax:null,editions:[],filters:typeof m.lift==='boolean'?{liftingMechanism:m.lift}:{},noLift:m.lift===false,lift:m.lift===true?'included':'',images:m.images.map(imgObj),materialOptions:m.options||[],photoVariants:m.photoVariants||[],sourceUrl:m.sourceUrl,by:true,facts:{description:m.description||'',rawCharacteristics:specs.map(([title,value])=>({title,value}))}};
  }
  const newcomers=[...(window.BEDROOMS_BY_28||[]).map(serialiseBy),...(window.BEDROOMS_COVERS_28||[])];
  if(window.BEDROOMS_DATA){const seen=new Set(window.BEDROOMS_DATA.products.map(p=>p.id));for(const p of newcomers){if(!seen.has(p.id))window.BEDROOMS_DATA.products.push(p);}}
  if(window.BEDROOMS_SEARCH){
    const seen=new Set(window.BEDROOMS_SEARCH.map(p=>p.url));
    for(const p of newcomers){const url='catalog/app.html?view=product&id='+encodeURIComponent(p.id);if(!seen.has(url))window.BEDROOMS_SEARCH.push({name:p.name,brand:p.brand,description:title[p.category]||p.category,image:'catalog/'+p.images[0].src,url,priceFrom:null,priceKind:'request'});}
  }
  function shelf(active,makeUrl){
    const anchors=folders.map(([key,name,asset])=>`<a data-nav href="${esc(makeUrl('catalog',{category:key}))}" ${key===active?'aria-current="page"':''}><img src="../assets/categories/${asset}.webp" width="84" height="45" alt=""><span>${esc(name)}</span></a>`).join('');
    return `<nav class="category-nav shelf28" aria-label="Каталог с фотографиями">${anchors}</nav>`;
  }
  function brandKey(p){
    if(/alanza|аланза/i.test(p.brand))return 'Аланза';
    if(/никкодом|день.?ночь|giorno/i.test(p.brand))return 'День Ночь';
    if(isVegas(p))return 'Вегас';
    if(/gomarco|гомарко/i.test(p.brand))return 'Гомарко';
    return p.brand;
  }
  function brandFilter(category,selected){
    const choices=category==='pillows'?['Вегас','Гомарко']:category==='upholstered-nightstands'?['День Ночь','Аланза']:[];
    if(!choices.length)return '';
    return `<label class="field"><span>Бренд</span><select data-filter="brand"><option value="">Все бренды</option>${choices.map(k=>`<option ${k===selected?'selected':''} value="${esc(k)}">${esc(k)}</option>`).join('')}</select></label>`;
  }
  function softSiblings(category,makeUrl){
    if(!['upholstered-alanza','upholstered-den-noch','beds','alanza'].includes(category))return '';
    return `<nav class="subcollections28" aria-label="Коллекции мягких кроватей">${[['upholstered-alanza','Аланза'],['upholstered-den-noch','День Ночь']].map(([key,label])=>`<a data-nav ${category===key?'aria-current="page"':''} href="${esc(makeUrl('catalog',{category:key}))}">${label}</a>`).join('')}</nav>`;
  }
  return {folders,title,esc,noEnd,isWood,isBed,isSoft,isSaleFurniture,isVegas,shelf,brandKey,brandFilter,softSiblings};
})();
