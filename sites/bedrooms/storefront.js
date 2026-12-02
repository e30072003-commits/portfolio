'use strict';
window.BedroomsPaths = (() => {
  const page = new URL(location.href);
  const fixedLayout = document.documentElement.dataset.clientLayout || '';
  const clientRevision = document.documentElement.dataset.clientRevision || '';
  const requested = page.searchParams.get('v');
  const layout = fixedLayout || (['1','2','3'].includes(requested) ? requested : 'auto');
  if (fixedLayout && page.searchParams.has('v')) {
    page.searchParams.delete('v');
    // This also handles links the owner may have shared before the client review.
    try { history.replaceState(history.state, '', page.href); } catch { /* Restricted file previews still use the fixed layout */ }
  }
  document.documentElement.dataset.storefront = layout;
  const prefix = document.documentElement.dataset.storeRoot || '';
  const key = base => layout === 'auto' ? base : base + ':v' + layout;
  const entryScript = document.currentScript?.getAttribute('src');
  const scriptURL = entryScript ? new URL(entryScript,page) : null;
  // The shared script is at the mount root. The portable, inline copy uses the known page depth.
  const storefront = scriptURL && scriptURL.origin===page.origin
    ? new URL('./',scriptURL) : new URL(prefix || './',page);
  const mount = storefront.pathname;
  const retailPaths = new Set(['','index','index.html','catalog/app','catalog/app.html',
    'catalog/experiments','catalog/experiments/index','catalog/experiments/index.html','instructions','instructions.html']);
  const isRetailPath = value => retailPaths.has(value.replace(/\/+$/,''));
  function link(raw) {
    if(typeof raw!=='string' || !raw || raw.startsWith('#'))return raw;
    let target;
    try { target=new URL(raw,location.href); } catch { return raw; }
    if(!['http:','https:','file:'].includes(target.protocol) || target.origin!==page.origin ||
        target.protocol!==page.protocol || target.host!==page.host || target.username || target.password)return raw;
    const scopeRoot=mount!=='/' && target.pathname===mount.slice(0,-1);
    const mounted=target.pathname.startsWith(mount) && isRetailPath(target.pathname.slice(mount.length));
    // A publisher may turn an internal link into /catalog/app even when this copy lives in a subfolder.
    const stripped=mount!=='/' && /^(?:\/|https?:\/\/)/i.test(raw) && isRetailPath(target.pathname.slice(1));
    if(!scopeRoot && !mounted && !stripped)return raw;
    let result=raw;
    if(stripped && !mounted && !scopeRoot){
      const absolute=raw.startsWith('//')?'//'+target.host:/^https?:\/\//i.test(raw)?target.origin:'';
      const firstSuffix=raw.search(/[?#]/);
      result=absolute+mount+target.pathname.slice(1)+(firstSuffix<0?'':raw.slice(firstSuffix));
    }
    if (fixedLayout) {
      if (!target.searchParams.has('v') && (!clientRevision || target.searchParams.get('rev') === clientRevision)) return result;
      const clientURL = new URL(result, page);
      clientURL.searchParams.delete('v');
      if (clientRevision) clientURL.searchParams.set('rev',clientRevision);
      return clientURL.href;
    }
    if(layout==='auto' || target.searchParams.has('v'))return result;
    const at=result.indexOf('#'),address=at<0?result:result.slice(0,at),fragment=at<0?'':result.slice(at);
    const separator=address.includes('?')?(/[?&]$/.test(address)?'':'&'):'?';
    return address+separator+'v='+layout+fragment;
  }
  function linkAnchor(anchor) {
    const current=anchor.getAttribute('href'), next=link(current);
    if(current!==next) anchor.setAttribute('href',next);
  }
  function scan(node) {
    if(node.nodeType!==1)return;
    if(node.matches('a[href]'))linkAnchor(node);
    for(const anchor of node.querySelectorAll('a[href]'))linkAnchor(anchor);
  }
  if(layout!=='auto' || mount!=='/'){
    new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='attributes'){if(record.target.matches('a[href]'))linkAnchor(record.target);}
        else for(const node of record.addedNodes)scan(node);
      }
    }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
    document.addEventListener('DOMContentLoaded',()=>scan(document.documentElement),{once:true});
    document.addEventListener('click',event=>{const a=event.target.closest?.('a[href]');if(a)linkAnchor(a);},true);
  }
  return {layout,fixedLayout,prefix,key,link};
})();

function startStoreNavigation() {
  const root = document.querySelector('#bedrooms-v17-header');
  if (!root || root.dataset.storeNavigation) return;
  const main = root.querySelector('.main-bar');
  const menu = root.querySelector('.service-bar');
  const search = root.querySelector('.search-wrap');
  const input = search?.querySelector('input');
  if (!main || !menu || !input) return;

  const {prefix, link, key} = window.BedroomsPaths;
  const narrow = matchMedia('(max-width: 760px)');
  const store = !!document.getElementById('shop-header');
  const searchSlot = document.createElement('div');
  searchSlot.className = 'retail-search-slot';
  search.before(searchSlot);
  searchSlot.append(search);
  const destination = query => link(prefix + 'catalog/app.html?' + query);
  const shapes = {
    catalog: '<rect x="3.5" y="3.5" width="6.6" height="6.6" rx="1.2"/><rect x="13.9" y="3.5" width="6.6" height="6.6" rx="1.2"/><rect x="3.5" y="13.9" width="6.6" height="6.6" rx="1.2"/><rect x="13.9" y="13.9" width="6.6" height="6.6" rx="1.2"/>',
    cart: '<path d="M5 8.5h14l1 12H4l1-12ZM8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>',
    menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const icon = shape => '<svg width="21" height="21" viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + shapes[shape] + '</svg>';
  const actions = document.createElement('nav');
  actions.className = 'retail-actions';
  actions.setAttribute('aria-label', 'Основная навигация');
  menu.id = 'retail-service-menu';
  search.id = 'retail-search';
  actions.innerHTML = `
    <a class="retail-catalog" href="${destination('category=all')}">${icon('catalog')}<span>Каталог</span></a>
    <a class="retail-bag" href="${destination('view=cart')}">${icon('cart')}<span>Корзина</span><b data-cart-count hidden></b></a>
    <button type="button" data-retail-panel="menu" aria-expanded="false" aria-controls="retail-service-menu">${icon('menu')}<span>Меню</span></button>`;
  if (store) actions.querySelectorAll('a').forEach(anchor => anchor.setAttribute('data-nav',''));
  main.append(actions);
  const salon = main.querySelector('.salons-link');
  if (salon) {
    const address = document.createElement('a');
    address.href = salon.href;
    address.className = 'retail-address';
    address.textContent = salon.textContent;
    menu.querySelector('nav').append(address);
  }
  const bag = actions.querySelector('.retail-bag');
  const badge = bag.querySelector('b');
  const cartKey = key('bedrooms-preview-20261121');
  function labelCart() {
    const count = Number(badge.textContent) || 0;
    badge.hidden = !count;
    bag.setAttribute('aria-label', count ? 'Корзина, количество товаров ' + count : 'Корзина');
  }
  function readCount() {
    try {
      const items = JSON.parse(localStorage.getItem(cartKey) || '[]');
      const count = Array.isArray(items) ? items.reduce((total,item) => total + (Number.isInteger(item?.quantity) && item.quantity > 0 ? item.quantity : 0), 0) : 0;
      badge.textContent = String(count);
    } catch { badge.textContent = '0'; }
    labelCart();
  }
  readCount();
  new MutationObserver(labelCart).observe(badge,{childList:true,characterData:true,subtree:true});
  window.addEventListener('storage',event => { if (event.key === cartKey) readCount(); });

  let opener = null;
  function showDisclosureState(button,expanded) {
    button.setAttribute('aria-expanded',String(expanded));
    button.querySelector('svg').innerHTML = shapes[expanded ? 'close' : 'menu'];
    button.querySelector('span').textContent = expanded ? 'Закрыть' : 'Меню';
    if (expanded) button.setAttribute('aria-label','Закрыть меню');
    else button.removeAttribute('aria-label');
  }
  function closePanel(restoreFocus = false) {
    if (!opener) return;
    const previous = opener;
    opener = null;
    delete root.dataset.openPanel;
    showDisclosureState(previous,false);
    const buyer = menu.querySelector('details');
    if (buyer) buyer.open = false;
    if (restoreFocus) previous.focus({preventScroll:true});
  }
  actions.addEventListener('click',event => {
    const button = event.target.closest('[data-retail-panel]');
    const repeated = button && button === opener;
    closePanel(!!repeated);
    if (!button || repeated || !narrow.matches) return;
    opener = button;
    root.dataset.openPanel = 'menu';
    showDisclosureState(button,true);
    const first = menu.querySelector('nav a');
    requestAnimationFrame(() => { if (opener === button) first?.focus({preventScroll:true}); });
  });
  menu.addEventListener('click',event => {
    const choice = event.target.closest('a,button[data-info]');
    if (!choice || !narrow.matches) return;
    const returnTo = opener;
    closePanel(false);
    if (choice.matches('[data-info]') && returnTo) requestAnimationFrame(() => {
      const dialog = document.querySelector('.bedrooms-v17-info[open]');
      dialog?.addEventListener('close',() => returnTo.focus({preventScroll:true}),{once:true});
    });
  });
  document.addEventListener('pointerdown',event => {
    if (opener && !actions.contains(event.target) && !menu.contains(event.target)) closePanel(false);
  });
  document.addEventListener('focusin',event => {
    if (opener && !actions.contains(event.target) && !menu.contains(event.target)) closePanel(false);
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && opener) { event.preventDefault(); closePanel(true); }
  });
  window.addEventListener('popstate',() => closePanel(false));
  window.addEventListener('pageshow',() => { closePanel(false); readCount(); });
  narrow.addEventListener('change',() => closePanel(false));
  root.dataset.storeNavigation = store ? 'catalog' : root.closest('[data-shared-store]') ? 'interior' : 'home';
  document.documentElement.dataset.storeNavigation = 'ready';
  // Keep the original input, including its current query, focus and result listeners, in both positions.
  function dockSearch() {
    const docked = searchSlot.getBoundingClientRect().top <= 0;
    if (root.hasAttribute('data-search-docked') === docked) return;
    root.toggleAttribute('data-search-docked',docked);
    if (docked) closePanel(false);
  }
  let frame = 0;
  function onScroll() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; dockSearch(); });
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  window.addEventListener('pageshow',onScroll);
  dockSearch();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',startStoreNavigation,{once:true});
else startStoreNavigation();
