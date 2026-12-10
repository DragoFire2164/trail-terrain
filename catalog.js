(() => {
  'use strict';
  const grid = document.querySelector('#gear-grid');
  if (!grid) return;

  const search = document.querySelector('#gear-search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#result-count');
  const sortControl = document.querySelector('#gear-sort');
  const empty = document.querySelector('#no-results');
  const DEPARTMENTS = {
    camp: 'Camping & Backpacking',
    field: 'Hunting & Field',
    range: 'Shooting Sports Accessories',
    ready: 'Survival & Preparedness'
  };
  let products = [];
  let category = new URLSearchParams(location.search).get('category') || 'all';
  let loadError = '';
  if (!['all', ...Object.keys(DEPARTMENTS)].includes(category)) category = 'all';

  function validHttps(value) {
    try {
      const parsed = new URL(String(value));
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch { return ''; }
  }

  function validImage(value) {
    const text = String(value || '').trim();
    if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(text)) return text;
    const external = validHttps(text);
    if (external) return external;
    if (/^(?:assets|images)\/[a-z0-9._/-]+$/i.test(text) && !text.includes('..')) return text;
    return '';
  }

  function normalize(data) {
    const list = Array.isArray(data) ? data : data?.products;
    if (!Array.isArray(list)) throw new Error('products.json must be an array or an object with a products array.');
    const departmentAliases = {
      camp: 'camp', camping: 'camp', 'camping & backpacking': 'camp', 'camping and backpacking': 'camp',
      field: 'field', hunting: 'field', 'hunting & field': 'field', 'hunting and field': 'field',
      range: 'range', 'shooting sports': 'range', 'shooting sports accessories': 'range',
      ready: 'ready', survival: 'ready', preparedness: 'ready', 'survival & preparedness': 'ready'
    };
    return list.filter((item) => item && typeof item === 'object' && item.active !== false && item.active !== 'false' && item.active !== 0 && item.status !== 'draft' && String(item.name || item.title || '').trim())
      .map((item) => ({
        name: String(item.name || item.title).trim().slice(0, 100),
        department: departmentAliases[String(item.department || 'camp').trim().toLowerCase()],
        category: String(item.category || '').trim().slice(0, 60),
        model: String(item.model || item.sku || '').trim().slice(0, 80),
        description: String(item.description || '').trim().slice(0, 600),
        checklist: String(item.checklist || item.specs || '').trim().slice(0, 600),
        price: String(item.price || '').trim().slice(0, 40),
        brand: String(item.brand || item.seller || item.retailer || '').trim().slice(0, 80),
        url: validHttps(item.url || item.productUrl || ''),
        image: validImage(item.image || item.imageUrl || ''),
        featured: item.featured === true || item.featured === 'true' || item.featured === 1,
        active: item.active !== false && item.active !== 'false' && item.active !== 0,
        createdAt: String(item.createdAt || '')
      })).filter((item) => item.department);
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createProductCard(product) {
    const card = make('article', 'catalog-card');
    const imageWrap = make('div', 'catalog-image');
    const image = make('img');
    image.loading = 'lazy';
    image.alt = product.name;
    image.src = product.image || `assets/catalog-${product.department}.svg`;
    image.addEventListener('error', () => {
      image.onerror = null;
      image.src = `assets/catalog-${product.department}.svg`;
    }, { once: true });
    const label = make('span', 'catalog-type', product.featured ? 'Featured gear' : 'Selected product');
    imageWrap.append(image, label);

    const body = make('div', 'catalog-body');
    const meta = make('div', 'catalog-meta');
    meta.append(make('span', '', DEPARTMENTS[product.department]), make('span', '', product.category || 'Gear'));
    const title = make('h3', '', product.name);
    const description = make('p', '', product.description || 'See the product page for current details and specifications.');
    body.append(meta, title, description);

    if (product.checklist) {
      const details = make('div', 'catalog-check');
      details.append(make('b', '', 'Details: '), document.createTextNode(product.checklist));
      body.append(details);
    }
    body.append(make('div', 'catalog-price', product.price || 'Price not entered'));

    const actions = make('div', 'catalog-actions');
    if (product.url) {
      const link = make('a', '', 'View exact product ↗');
      link.href = product.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.append(link);
    } else {
      actions.append(make('span', 'catalog-no-link', 'Product page link not added'));
    }
    body.append(actions);
    if (product.brand) body.append(make('small', 'catalog-note', `Brand / seller: ${product.brand}`));
    if (product.model) body.append(make('small', 'catalog-note', `Model / SKU: ${product.model}`));
    card.append(imageWrap, body);
    return card;
  }

  function render() {
    const query = (search?.value || '').trim().toLowerCase();
    const shown = products.filter((product) => {
      const searchable = [product.name, product.category, product.description, product.brand, product.model, product.checklist, DEPARTMENTS[product.department]].join(' ').toLowerCase();
      return (category === 'all' || product.department === category) && (!query || searchable.includes(query));
    });
    const priceValue = (product) => {
      const match = String(product.price || '').replace(/,/g, '').match(/-?\d+(?:\.\d{1,2})?/);
      return match ? Number(match[0]) : null;
    };
    const sort = sortControl?.value || 'featured';
    shown.sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      if (sort === 'name-desc') return b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
      if (sort === 'price-asc' || sort === 'price-desc') {
        const av = priceValue(a), bv = priceValue(b);
        if (av === null && bv !== null) return 1;
        if (bv === null && av !== null) return -1;
        if (av === null && bv === null) return 0;
        return sort === 'price-asc' ? av - bv : bv - av;
      }
      if (sort === 'featured') return Number(b.featured) - Number(a.featured) || (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
      return 0;
    });
    grid.replaceChildren(...shown.map(createProductCard));
    grid.hidden = shown.length === 0;
    if (count) count.textContent = `${shown.length} ${shown.length === 1 ? 'product' : 'products'}`;
    filters.forEach((button) => button.classList.toggle('active', button.dataset.filter === category));

    if (empty) {
      empty.hidden = shown.length !== 0;
      empty.replaceChildren();
      const wrapper = make('div', 'empty-catalog');
      if (loadError) {
        wrapper.append(make('span', 'eyebrow', 'CATALOG ERROR'), make('h2', '', 'Could not load products.'), make('p', '', loadError));
      } else if (products.length === 0) {
        wrapper.append(make('span', 'eyebrow', 'YOUR PRODUCT CATALOG'), make('h2', '', 'Your catalog is ready for your products.'), make('p', '', 'Open the product manager to add exact items, photos, prices and direct product links.' ));
        const add = make('a', 'button', 'Open product manager ↗');
        add.href = 'manage.html';
        wrapper.append(add);
      } else {
        wrapper.append(make('span', 'eyebrow', 'NO MATCHES'), make('h2', '', 'No products match that search.'), make('p', '', 'Try another search term or choose a different department.'));
        const clear = make('button', 'button', 'Clear filters'); clear.type = 'button'; clear.addEventListener('click', () => { if (search) search.value = ''; category = 'all'; if (sortControl) sortControl.value = 'featured'; render(); }); wrapper.append(clear);
      }
      empty.append(wrapper);
    }
  }

  filters.forEach((button) => button.addEventListener('click', () => {
    category = button.dataset.filter;
    const url = new URL(location.href);
    if (category === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', category);
    history.replaceState({}, '', url);
    render();
  }));
  search?.addEventListener('input', render);
  sortControl?.addEventListener('change', render);

  fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' })
    .then((response) => { if (!response.ok) throw new Error(`Server returned ${response.status}.`); return response.json(); })
    .then((data) => { products = normalize(data); render(); })
    .catch((error) => { loadError = `${error.message} Make sure products.json is in the website root and contains valid JSON.`; render(); if (count) count.textContent = 'Catalog unavailable'; });
})();
