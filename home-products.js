(() => {
  'use strict';
  const root = document.querySelector('#home-products');
  if (!root) return;
  const status = document.querySelector('#home-products-status');
  const departments = { camp: 'Camping & Backpacking', field: 'Hunting & Field', range: 'Shooting Sports Accessories', ready: 'Survival & Preparedness' };
  const departmentAliases = { camp: 'camp', camping: 'camp', 'camping & backpacking': 'camp', 'camping and backpacking': 'camp', field: 'field', hunting: 'field', 'hunting & field': 'field', 'hunting and field': 'field', range: 'range', 'shooting sports': 'range', 'shooting sports accessories': 'range', ready: 'ready', survival: 'ready', preparedness: 'ready', 'survival & preparedness': 'ready' };
  const normalizeDepartment = (value) => departmentAliases[String(value || 'camp').trim().toLowerCase()] || ''; 
  const safeURL = (value) => {
    try { const url = new URL(String(value || '')); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const safeImage = (value) => {
    const text = String(value || '').trim();
    if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(text)) return text;
    const external = safeURL(text);
    if (external) return external;
    if (/^(?:assets|images)\/[a-z0-9._/-]+$/i.test(text) && !text.includes('..')) return text;
    return '';
  };
  const node = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
  function card(product) {
    const item = node('article', 'catalog-card');
    const imageWrap = node('div', 'catalog-image');
    const img = node('img');
    img.loading = 'lazy'; img.alt = product.name;
    img.src = safeImage(product.image) || `assets/catalog-${product.department}.svg`;
    img.addEventListener('error', () => { img.onerror = null; img.src = `assets/catalog-${product.department}.svg`; }, { once: true });
    imageWrap.append(img, node('span', 'catalog-type', product.featured ? 'Featured gear' : 'Recently added'));
    const body = node('div', 'catalog-body');
    const meta = node('div', 'catalog-meta');
    meta.append(node('span', '', departments[product.department]), node('span', '', product.category || 'Gear'));
    body.append(meta, node('h3', '', product.name), node('p', '', product.description || 'See the product page for the item’s current details and specifications.'), node('div', 'catalog-price', product.price || 'Price not entered'));
    const actions = node('div', 'catalog-actions');
    const url = safeURL(product.url);
    if (url) {
      const link = node('a', '', 'View exact product ↗'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; actions.append(link);
    } else actions.append(node('span', 'catalog-no-link', 'Product page link not added'));
    body.append(actions);
    item.append(imageWrap, body);
    return item;
  }
  fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' })
    .then((response) => { if (!response.ok) throw new Error(`Catalog could not be loaded (${response.status}).`); return response.json(); })
    .then((data) => {
      const list = Array.isArray(data) ? data : data?.products;
      if (!Array.isArray(list)) throw new Error('Catalog file format is invalid.');
      const active = list
        .filter((p) => p && typeof p === 'object' && p.active !== false && p.active !== 'false' && p.active !== 0 && p.status !== 'draft' && String(p.name || p.title || '').trim())
        .map((p) => ({ ...p, name: String(p.name || p.title || '').trim(), department: normalizeDepartment(p.department) }))
        .filter((p) => departments[p.department]);
      const featured = active.filter((p) => p.featured === true || p.featured === 'true' || p.featured === 1);
      const recent = active.map((product, index) => ({ product, index, created: Date.parse(product.createdAt || '') || 0 }))
        .sort((a, b) => b.created - a.created || a.index - b.index)
        .map((entry) => entry.product);
      const chosen = (featured.length ? featured : recent).slice(0, 3);
      if (chosen.length) {
        root.replaceChildren(...chosen.map(card));
        status.textContent = featured.length ? 'Products marked as featured in the product manager.' : 'Recently added products from the catalog.';
      } else {
        const placeholder = node('div', 'empty-catalog');
        placeholder.append(node('span', 'eyebrow', 'YOUR PRODUCT CATALOG'), node('h2', '', 'Your selected gear will appear here.'), node('p', '', 'Add your first specific product in the product manager. It will appear in the Gear Index and can be featured here.'));
        const link = node('a', 'button', 'Open product manager ↗'); link.href = 'manage.html'; placeholder.append(link);
        root.replaceChildren(placeholder);
        status.textContent = 'The homepage updates from the products you publish in the catalog.';
      }
    })
    .catch((error) => { status.textContent = error.message; });
})();
