(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SITE_NAMESPACE = location.pathname.split('/').filter(Boolean)[0] || 'root';
  const DB_NAME = `trail-terrain-catalog-${SITE_NAMESPACE}`;
  const FALLBACK_KEY = `tt-products-fallback-v1-${SITE_NAMESPACE}`;
  const DB_VERSION = 1;
  const STORE_NAME = 'state';
  const RECORD_KEY = 'products';
  const LEGACY_KEYS = ['tt-my-products-draft-v3'];
  const MAX_PRODUCTS = 500;
  const MAX_IMAGE_UPLOAD = 12 * 1024 * 1024;
  const MAX_EMBEDDED_IMAGE = 480 * 1024;
  const MAX_CATALOG_BYTES = 15 * 1024 * 1024;
  const DEPARTMENTS = {
    camp: 'Camping & Backpacking',
    field: 'Hunting & Field',
    range: 'Shooting Sports Accessories',
    ready: 'Survival & Preparedness'
  };

  let products = [];
  let departmentFilter = 'all';
  const selectedIds = new Set();
  let selectedImage = '';
  let originalImage = '';
  let dbPromise;
  let saveChain = Promise.resolve();
  let statusTimer;
  let formDirty = false;
  let metadataSourceUrl = '';
  let metadataImportedAt = '';

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const makeId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `product-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  };

  function setStatus(message, type = 'success', persistent = false) {
    const status = $('status');
    $('status-text').textContent = message;
    status.className = `manager-alert ${type}`;
    status.hidden = false;
    const icon = status.querySelector('.alert-icon');
    if (icon) icon.textContent = type === 'error' ? '!' : type === 'warning' ? 'i' : '✓';
    clearTimeout(statusTimer);
    if (!persistent) statusTimer = setTimeout(() => { status.hidden = true; }, 9000);
  }

  function openDatabase() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Could not open local catalog storage'));
        request.onblocked = () => reject(new Error('Catalog storage is blocked by another browser tab'));
      });
    }
    return dbPromise;
  }

  async function readDatabaseDraft() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(RECORD_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Could not read local catalog'));
    });
  }

  async function writeDatabaseDraft(snapshot) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(snapshot, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Could not save local catalog'));
      tx.onabort = () => reject(tx.error || new Error('Catalog save was interrupted'));
    });
  }

  async function deleteDatabaseDraft() {
    try {
      const db = await openDatabase();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(RECORD_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch { /* The fallback store is cleared below. */ }
    try { localStorage.removeItem(FALLBACK_KEY); } catch { /* ignore */ }
    LEGACY_KEYS.forEach((key) => { try { localStorage.removeItem(key); } catch { /* ignore */ } });
  }

  function safeExternalURL(value) {
    const text = String(value ?? '').trim();
    if (!text || text.length > 2048) return '';
    try {
      const url = new URL(text);
      return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function safeImageValue(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(text)) return text;
    const external = safeExternalURL(text);
    if (external) return external;
    if (/^(?:assets|images)\/[a-z0-9._/-]+$/i.test(text) && !text.includes('..')) return text;
    return '';
  }

  function tidyText(value, max = 500) {
    return String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
  }

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function hostnameLabel(value) {
    try {
      const host = new URL(value).hostname.toLowerCase().replace(/^www\./i, '').replace(/^shop\./i, '');
      const known = {
        'amazon.com':'Amazon', 'amazon.ca':'Amazon Canada', 'amazon.co.uk':'Amazon UK', 'amazon.com.au':'Amazon Australia', 'amazon.com.mx':'Amazon Mexico', 'amzn.to':'Amazon',
        'walmart.com':'Walmart', 'rei.com':'REI', 'basspro.com':'Bass Pro Shops', 'cabelas.com':'Cabela’s',
        'backcountry.com':'Backcountry', 'campingworld.com':'Camping World', 'target.com':'Target', 'ebay.com':'eBay',
        'etsy.com':'Etsy', 'homedepot.com':'The Home Depot', 'lowes.com':'Lowe’s',
        'dickssportinggoods.com':'DICK’S Sporting Goods', 'academy.com':'Academy Sports + Outdoors',
        'scheels.com':'Scheels', 'sportsmans.com':'Sportsman’s Warehouse', 'opticsplanet.com':'OpticsPlanet',
        'campsaver.com':'CampSaver', 'backcountrygear.com':'Backcountry Gear', 'aliexpress.com':'AliExpress',
        'temu.com':'Temu', 'bhphotovideo.com':'B&H Photo', 'moosejaw.com':'Moosejaw'
      };
      if (known[host]) return known[host];
      const matched = Object.keys(known).find((domain) => host.endsWith(`.${domain}`));
      return matched ? known[matched] : host;
    } catch { return 'Retailer'; }
  }

  function normalizeOffers(rawOffers, legacyURL = '', legacySeller = '') {
    const list = Array.isArray(rawOffers) ? rawOffers : [];
    const offers = list.slice(0, 12).map((raw, index) => {
      const item = raw && typeof raw === 'object' ? raw : {};
      const url = safeExternalURL(item.url || item.href || item.link || '');
      if (!url) return null;
      return {
        id: tidyText(item.id, 100) || makeId(),
        retailer: tidyText(item.retailer || item.seller || item.source || item.label, 100) || hostnameLabel(url),
        sourceUrl: safeExternalURL(item.sourceUrl || item.source_url || item.productPageUrl || ''),
        url,
        price: tidyText(item.price, 40),
        availability: ['check','in-stock','out-of-stock','preorder','discontinued'].includes(item.availability) ? item.availability : 'check',
        priceCheckedAt: /^\d{4}-\d{2}-\d{2}$/.test(String(item.priceCheckedAt || item.checkedAt || item.price_checked_at || '')) && String(item.priceCheckedAt || item.checkedAt || item.price_checked_at) <= localDateString() ? String(item.priceCheckedAt || item.checkedAt || item.price_checked_at) : '',
        affiliate: item.affiliate === true || ['true','1','yes','on'].includes(String(item.affiliate || '').toLowerCase()),
        primary: item.primary === true || ['true','1','yes','on'].includes(String(item.primary || '').toLowerCase())
      };
    }).filter(Boolean);
    const legacy = safeExternalURL(legacyURL);
    if (!offers.length && legacy) offers.push({
      id: makeId(), retailer: tidyText(legacySeller, 100) || hostnameLabel(legacy), url: legacy,
      price: '', availability: 'check', priceCheckedAt: '', affiliate: false, primary: true
    });
    if (offers.length && !offers.some((offer) => offer.primary)) offers[0].primary = true;
    let primaryChosen = false;
    offers.forEach((offer) => { offer.primary = Boolean(offer.primary && !primaryChosen); if (offer.primary) primaryChosen = true; });
    return offers;
  }

  function normalizeProduct(raw, index, usedIds) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const name = tidyText(source.name || source.title, 120);
    if (!name) return { error: `Row ${index + 1}: product name is required.` };
    const departmentText = tidyText(source.department || 'camp', 80).toLowerCase();
    const departmentAliases = {
      camp: 'camp', camping: 'camp', 'camping & backpacking': 'camp', 'camping and backpacking': 'camp',
      field: 'field', hunting: 'field', 'hunting & field': 'field', 'hunting and field': 'field',
      range: 'range', 'shooting sports': 'range', 'shooting sports accessories': 'range',
      ready: 'ready', survival: 'ready', preparedness: 'ready', 'survival & preparedness': 'ready'
    };
    const department = departmentAliases[departmentText];
    if (!department) return { error: `Row ${index + 1}: unknown department “${departmentText}”.` };
    let id = tidyText(source.id, 100) || makeId();
    if (usedIds.has(id)) id = makeId();
    usedIds.add(id);
    const rawURL = String(source.url || source.productUrl || source.product_url || '').trim();
    const rawOffers = source.offers || source.affiliateLinks || source.affiliate_links || source.retailerLinks || source.retailer_links || [];
    const offers = normalizeOffers(rawOffers, rawURL, source.seller || source.retailer || '');
    const primaryOffer = offers.find((offer) => offer.primary) || offers[0];
    const url = primaryOffer?.url || safeExternalURL(rawURL);
    const rawImage = String(source.image || source.imageUrl || source.image_url || '').trim();
    const image = safeImageValue(rawImage);
    const warnings = [];
    if ((rawURL || rawOffers.length) && !url) warnings.push(`Row ${index + 1}: non-HTTPS or invalid product links were cleared.`);
    if (rawImage && !image) warnings.push(`Row ${index + 1}: unsupported or invalid image value was cleared.`);
    const availabilityValues = ['check', 'in-stock', 'out-of-stock', 'preorder', 'discontinued'];
    const conditionValues = ['new', 'used', 'refurbished', 'unspecified'];
    const availabilityRaw = String(source.availability || 'check').trim().toLowerCase();
    const conditionRaw = String(source.condition || 'unspecified').trim().toLowerCase();
    const availability = availabilityValues.includes(availabilityRaw) ? availabilityRaw : 'check';
    const condition = conditionValues.includes(conditionRaw) ? conditionRaw : 'unspecified';
    const tags = Array.isArray(source.tags) ? source.tags.map((tag) => tidyText(tag, 32)).filter(Boolean).slice(0, 12) : tidyText(source.tags || '', 240).split(',').map((tag) => tidyText(tag, 32)).filter(Boolean).slice(0, 12);
    const activeRaw = String(source.active ?? '').trim().toLowerCase();
    const statusRaw = String(source.status || '').trim().toLowerCase();
    let active = !(source.active === false || source.active === 0 || ['false', '0', 'no', 'off'].includes(activeRaw) || statusRaw === 'draft');
    if (active && !url) {
      active = false;
      warnings.push(`Row ${index + 1}: saved as a draft because an active listing needs an HTTPS product page link.`);
    }
    const checkedDateRaw = tidyText(source.priceCheckedAt || source.price_checked_at || source.pricecheckedat, 10);
    const checkedParts = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(checkedDateRaw);
    const checkedDateObj = checkedParts ? new Date(Number(checkedParts[1]), Number(checkedParts[2]) - 1, Number(checkedParts[3])) : null;
    const checkedDateValid = checkedDateObj && checkedDateObj.getFullYear() === Number(checkedParts[1]) && checkedDateObj.getMonth() === Number(checkedParts[2]) - 1 && checkedDateObj.getDate() === Number(checkedParts[3]);
    const checkedDate = checkedDateValid && checkedDateRaw <= localDateString() ? checkedDateRaw : '';
    if (checkedDateRaw && !checkedDate) warnings.push(`Row ${index + 1}: invalid or future price-check date was cleared.`);
    const researchRaw = source.productResearch && typeof source.productResearch === 'object' && !Array.isArray(source.productResearch) ? source.productResearch : null;
    const researchStatuses = ['manufacturer-reference-found', 'manual-listing-check-needed', 'link-invalid-hidden'];
    const productResearch = researchRaw ? {
      checkedAt: tidyText(researchRaw.checkedAt, 10),
      status: researchStatuses.includes(researchRaw.status) ? researchRaw.status : 'manual-listing-check-needed',
      sourceUrl: safeExternalURL(researchRaw.sourceUrl || ''),
      note: tidyText(researchRaw.note, 700)
    } : undefined;
    const lastCatalogAudit = tidyText(source.lastCatalogAudit, 10);
    return {
      providedFields: Object.keys(source).map((key) => key.toLowerCase()),
      product: {
        id, name, department,
        category: tidyText(source.category, 60),
        model: tidyText(source.model || source.sku, 80),
        brand: tidyText(source.brand || source.manufacturer, 80),
        seller: tidyText(source.seller || source.retailer, 100),
        description: tidyText(source.description, 900),
        checklist: tidyText(source.checklist || source.specs || source.details, 1200),
        tags,
        price: tidyText(source.price, 40),
        availability,
        condition,
        priceCheckedAt: checkedDate,
        shippingNote: tidyText(source.shippingNote || source.shipping_note || source.shippingnote, 180),
        url,
        offers,
        sourceUrl: safeExternalURL(source.sourceUrl || source.source_url || ''),
        scrapedAt: tidyText(source.scrapedAt || source.scraped_at || '', 40),
        image,
        imageAlt: tidyText(source.imageAlt || source.image_alt || source.imagealt, 160),
        active,
        featured: source.featured === true || ['true', '1', 'yes', 'on'].includes(String(source.featured || '').trim().toLowerCase()),
        productResearch,
        lastCatalogAudit,
        createdAt: tidyText(source.createdAt || source.createdat, 40) || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      warnings
    };
  }

  function normalizeList(input) {
    const list = Array.isArray(input) ? input : input?.products;
    if (!Array.isArray(list)) throw new Error('This file does not contain a product list. Import a products.json file or the CSV exported by this manager.');
    if (list.length > MAX_PRODUCTS) throw new Error(`The catalog contains more than ${MAX_PRODUCTS} items. Split it into smaller imports.`);
    const usedIds = new Set();
    const normalized = [];
    const errors = [];
    const warnings = [];
    const providedFields = [];
    list.forEach((item, index) => {
      const result = normalizeProduct(item, index, usedIds);
      if (result.error) errors.push(result.error);
      else {
        normalized.push(result.product);
        providedFields.push(result.providedFields);
        warnings.push(...result.warnings);
      }
    });
    if (list.length && normalized.length === 0) throw new Error(`No valid products found. ${errors[0] || ''}`);
    return { products: normalized, providedFields, skipped: errors.length, warnings };
  }

  function getFilteredProducts() {
    const query = $('search-products').value.trim().toLowerCase();
    const status = $('status-filter').value;
    const sort = $('sort-products')?.value || 'newest';
    const filtered = products.filter((product) => {
      const searchFields = [product.name, product.description, product.category, product.brand, product.seller, product.department, product.model, product.id, product.checklist, product.price, ...(product.tags || []), ...(product.offers || []).map((offer) => offer.retailer)].join(' ').toLowerCase();
      const departmentMatches = departmentFilter === 'all' || product.department === departmentFilter;
      const statusMatches = status === 'all'
        || (status === 'active' && product.active)
        || (status === 'hidden' && !product.active)
        || (status === 'review' && product.active && (!product.url || isProductPriceCheckStale(product)));
      return departmentMatches && statusMatches && (!query || searchFields.includes(query));
    });
    const priceValue = (product) => {
      const fallbackOfferPrice = product.offers?.find((offer) => offer.primary && offer.price)?.price || product.offers?.find((offer) => offer.price)?.price || '';
      const match = String(product.price || fallbackOfferPrice).replace(/,/g, '').match(/(?:^|[^\d])([0-9]+(?:\.[0-9]{1,2})?)(?:$|[^\d])/);
      return match ? Number(match[1]) : null;
    };
    filtered.sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      if (sort === 'name-desc') return b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
      if (sort === 'oldest') return (Date.parse(a.createdAt || '') || 0) - (Date.parse(b.createdAt || '') || 0);
      if (sort === 'price-asc' || sort === 'price-desc') {
        const av = priceValue(a), bv = priceValue(b);
        if (av === null && bv !== null) return 1;
        if (bv === null && av !== null) return -1;
        if (av === null && bv === null) return 0;
        return sort === 'price-asc' ? av - bv : bv - av;
      }
      return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
    });
    return filtered;
  }

  function isPriceCheckStale(value) {
    if (!value) return true;
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime()) || date.getTime() > Date.now()) return true;
    return (Date.now() - date.getTime()) > 30 * 24 * 60 * 60 * 1000;
  }

  function isProductPriceCheckStale(product) {
    const pricedOffers = (product.offers || []).filter((offer) => String(offer.price || '').trim());
    const hasProductPrice = Boolean(String(product.price || '').trim());
    // No price entered means there is nothing to price-check.
    if (!hasProductPrice && pricedOffers.length === 0) return false;
    if (pricedOffers.length) return pricedOffers.some((offer) => isPriceCheckStale(offer.priceCheckedAt || product.priceCheckedAt));
    return isPriceCheckStale(product.priceCheckedAt);
  }

  function updateStats() {
    $('stat-total').textContent = String(products.length);
    $('stat-published').textContent = String(products.filter((product) => product.active).length);
    $('stat-hidden').textContent = String(products.filter((product) => !product.active).length);
    $('count-all').textContent = String(products.length);
    $('stat-depts').textContent = String(new Set(products.map((product) => product.department)).size);
    $('stat-review').textContent = String(products.filter((product) => product.active && (!product.url || isProductPriceCheckStale(product))).length);
    const visible = products.filter((product) => product.active).length;
    $('store-count').textContent = `${visible} active · local draft`;
  }

  function productImage(product) {
    return product.image || `assets/catalog-${product.department || 'camp'}.svg`;
  }

  function updateBulkToolbar(filtered) {
    const toolbar = $('bulk-toolbar');
    const validIds = new Set(products.map((product) => product.id));
    [...selectedIds].forEach((id) => { if (!validIds.has(id)) selectedIds.delete(id); });
    const selectedVisible = filtered.filter((product) => selectedIds.has(product.id)).length;
    toolbar.hidden = selectedIds.size === 0;
    $('selected-count').textContent = `${selectedIds.size} selected`;
    $('select-visible').checked = filtered.length > 0 && selectedVisible === filtered.length;
    $('select-visible').indeterminate = selectedVisible > 0 && selectedVisible < filtered.length;
  }

  const AVAILABILITY_LABELS = { check: 'Check seller', 'in-stock': 'Listed in stock', 'out-of-stock': 'Listed out of stock', preorder: 'Pre-order', discontinued: 'Discontinued' };
  function renderProducts() {
    const filtered = getFilteredProducts();
    const body = $('product-list');
    body.innerHTML = filtered.map((product) => {
      const statusClass = product.active ? 'published' : 'hidden';
      const statusText = product.active ? 'Active' : 'Draft';
      const image = escapeHTML(productImage(product));
      const id = escapeHTML(product.id);
      const sellerBrand = [product.brand, product.seller].filter(Boolean).map(escapeHTML).join(' / ') || '—';
      const sourceCount = Array.isArray(product.offers) ? product.offers.length : (product.url ? 1 : 0);
      const priceReview = isProductPriceCheckStale(product);
      const reviewFlags = [!product.url ? 'Missing product link' : '', priceReview ? 'Retailer price needs a recent check' : ''].filter(Boolean).join(' · ');
      const researchLabel = product.productResearch?.status === 'manufacturer-reference-found' ? 'Manufacturer reference found · confirm exact retailer variant' : product.productResearch?.status === 'link-invalid-hidden' ? 'Hidden · repair product link' : product.productResearch?.status === 'manual-listing-check-needed' ? 'Exact seller / ASIN match needed' : '';
      return `<tr>
        <td data-label="Select" class="select-col"><input class="row-select" data-select="${id}" type="checkbox" aria-label="Select ${escapeHTML(product.name)}" ${selectedIds.has(product.id) ? 'checked' : ''}></td>
        <td data-label="Product"><div class="table-product"><img src="${image}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/catalog-${product.department}.svg'"><div><b>${escapeHTML(product.name)}</b><small>${escapeHTML(product.category || 'Uncategorized')}${product.model ? ` · ${escapeHTML(product.model)}` : ''}${product.featured ? ' · Featured' : ''}</small></div></div></td>
        <td data-label="Department"><span class="department-pill ${product.department}">${escapeHTML(DEPARTMENTS[product.department])}</span></td>
        <td data-label="Price" class="price-cell">${product.price ? escapeHTML(product.price) : '<span class="price-empty">Not set</span>'}${product.priceCheckedAt ? `<small class="needs-link">Checked ${escapeHTML(product.priceCheckedAt)}</small>` : (product.offers || []).some((offer) => offer.priceCheckedAt) ? `<small class="needs-link">Retailer dates recorded</small>` : ''}</td>
        <td data-label="Brand / seller" class="retailer-cell">${sellerBrand}<small class="needs-link">${sourceCount} retailer/source link${sourceCount === 1 ? '' : 's'}</small></td>
        <td data-label="Availability"><span class="availability-pill ${escapeHTML(product.availability)}">${escapeHTML(AVAILABILITY_LABELS[product.availability] || 'Check seller')}</span></td>
        <td data-label="Status"><span class="status-pill ${statusClass}"><i></i>${statusText}</span>${reviewFlags ? `<small class="needs-link">${escapeHTML(reviewFlags)}</small>` : ''}${researchLabel ? `<small class="needs-link">${escapeHTML(researchLabel)}</small>` : ''}</td>
        <td data-label="Actions"><div class="row-actions"><button class="row-action edit" data-edit="${id}" type="button">Edit</button><button class="row-action" data-duplicate="${id}" type="button">Copy</button><button class="row-action" data-toggle="${id}" type="button">${product.active ? 'Hide' : 'Show'}</button><button class="row-action delete" data-delete="${id}" type="button" aria-label="Delete ${escapeHTML(product.name)}">Delete</button></div></td>
      </tr>`;
    }).join('');
    $('empty-state').hidden = filtered.length !== 0;
    $('results-label').textContent = `Showing ${filtered.length} of ${products.length} products`;
    body.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => editProduct(button.dataset.edit)));
    body.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', () => deleteProduct(button.dataset.delete)));
    body.querySelectorAll('[data-duplicate]').forEach((button) => button.addEventListener('click', () => duplicateProduct(button.dataset.duplicate)));
    body.querySelectorAll('[data-toggle]').forEach((button) => button.addEventListener('click', () => toggleProductVisibility(button.dataset.toggle)));
    body.querySelectorAll('[data-select]').forEach((checkbox) => checkbox.addEventListener('change', () => {
      if (checkbox.checked) selectedIds.add(checkbox.dataset.select); else selectedIds.delete(checkbox.dataset.select);
      updateBulkToolbar(filtered);
    }));
    updateBulkToolbar(filtered);
    updateStats();
  }

  async function duplicateProduct(id) {
    const source = products.find((item) => item.id === id);
    if (!source) return;
    if (products.length >= MAX_PRODUCTS) { setStatus(`The catalog is limited to ${MAX_PRODUCTS} products.`, 'error'); return; }
    const copy = { ...source, id: makeId(), name: `${source.name} (Copy)`.slice(0, 120), active: false, featured: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    products.unshift(copy);
    renderProducts();
    await saveDraft();
    setStatus('A hidden copy was created. Edit it, then make it visible when ready.', 'success', true);
    editProduct(copy.id);
  }

  async function toggleProductVisibility(id) {
    const product = products.find((item) => item.id === id);
    if (!product) return;
    if (!product.active && !safeExternalURL(product.url)) { setStatus('Add a valid HTTPS product page link before making this listing visible.', 'error', true); editProduct(id); return; }
    product.active = !product.active;
    product.updatedAt = new Date().toISOString();
    renderProducts();
    await saveDraft();
    setStatus(`${product.name} is now ${product.active ? 'visible' : 'hidden'} in the draft. Export JSON to publish.`, 'success');
  }

  async function runBulkAction(action) {
    const targets = products.filter((product) => selectedIds.has(product.id));
    if (!targets.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${targets.length} selected product(s) from this browser draft?`)) return;
    if (action === 'delete') {
      const removing = new Set(targets.map((product) => product.id));
      products = products.filter((product) => !removing.has(product.id));
    } else {
      targets.forEach((product) => {
        if (action === 'show' && !safeExternalURL(product.url)) return;
        product.active = action === 'show'; product.updatedAt = new Date().toISOString();
      });
    }
    const skipped = action === 'show' ? targets.filter((product) => !safeExternalURL(product.url)).length : 0;
    selectedIds.clear();
    renderProducts();
    await saveDraft();
    const message = action === 'delete' ? `${targets.length} product(s) deleted from the draft.` : `${targets.length - skipped} product(s) updated.${skipped ? ` ${skipped} item(s) stayed hidden because they have no valid HTTPS product link.` : ''} Export JSON to publish.`;
    setStatus(message, skipped ? 'warning' : 'success', true);
  }

  function saveDraft() {
    updateStats();
    const snapshot = { products, savedAt: new Date().toISOString() };
    saveChain = saveChain.then(async () => {
      try {
        await writeDatabaseDraft(snapshot);
        setStatus('Draft saved in this browser. Export products.json and upload it to GitHub to publish.', 'success');
      } catch (idbError) {
        try {
          localStorage.setItem(FALLBACK_KEY, JSON.stringify(snapshot));
          setStatus('Draft saved in browser storage. Export products.json to publish.', 'success');
        } catch {
          setStatus('Could not save this draft in the browser. Export products.json now to protect your changes.', 'error', true);
        }
      }
    });
    return saveChain;
  }

  function showPlaceholder() {
    const preview = $('image-preview');
    preview.innerHTML = '<div class="preview-placeholder"><span>▧</span><b>Product photo</b><small>Upload a photo or paste an image URL</small></div>';
  }

  function setImagePreview(src) {
    const preview = $('image-preview');
    preview.replaceChildren();
    if (!src) return showPlaceholder();
    const image = document.createElement('img');
    image.alt = 'Product photo preview';
    image.onload = () => { image.dataset.loaded = 'true'; };
    image.onerror = () => {
      preview.innerHTML = '<div class="preview-placeholder"><span>!</span><b>Image could not load</b><small>Check the image URL or upload a photo</small></div>';
    };
    image.src = src;
    preview.append(image);
  }

  function addOfferRow(offer = {}) {
    const host = $('affiliate-offers-list');
    const row = document.createElement('div');
    row.className = 'affiliate-offer-row';
    const rowId = tidyText(offer.id, 100) || makeId();
    row.dataset.offerId = rowId;
    row.innerHTML = `
      <div class="offer-row-head"><b>Retailer link</b><button class="offer-remove" type="button" data-offer-remove aria-label="Remove retailer link">Remove</button></div>
      <div class="offer-row-grid">
        <label><span>Retailer / source name</span><input type="text" data-offer-field="retailer" maxlength="100" placeholder="Retailer name" /></label>
        <label><span>Original product page (for import)</span><input type="url" inputmode="url" data-offer-field="sourceUrl" placeholder="https://retailer.com/product" /></label>
        <label class="offer-url-field"><span>Customer / affiliate link</span><input type="url" inputmode="url" data-offer-field="url" placeholder="https://retailer.com/product?tag=yourtag" /></label>
        <label><span>Price at this retailer (optional)</span><input type="text" data-offer-field="price" maxlength="40" placeholder="$29.99" /></label>
        <label><span>Price checked</span><input type="date" data-offer-field="priceCheckedAt" /></label>
        <label><span>Availability</span><select data-offer-field="availability"><option value="check">Check seller</option><option value="in-stock">Listed in stock</option><option value="out-of-stock">Listed out of stock</option><option value="preorder">Pre-order</option><option value="discontinued">Discontinued</option></select></label>
      </div>
      <div class="offer-row-foot">
        <label class="offer-check"><input type="checkbox" data-offer-field="affiliate" /> Affiliate / tracking link</label>
        <label class="offer-check offer-primary"><input type="radio" name="primary-affiliate-offer" data-offer-field="primary" value="${escapeHTML(rowId)}" /> Main link</label>
      </div>`;
    row.querySelector('[data-offer-field="retailer"]').value = tidyText(offer.retailer || offer.label || '', 100);
    row.querySelector('[data-offer-field="sourceUrl"]').value = safeExternalURL(offer.sourceUrl || offer.source_url || offer.productPageUrl || '');
    row.querySelector('[data-offer-field="url"]').value = safeExternalURL(offer.url || '');
    row.querySelector('[data-offer-field="price"]').value = tidyText(offer.price || '', 40);
    row.querySelector('[data-offer-field="priceCheckedAt"]').max = localDateString();
    row.querySelector('[data-offer-field="priceCheckedAt"]').value = /^\d{4}-\d{2}-\d{2}$/.test(String(offer.priceCheckedAt || '')) ? String(offer.priceCheckedAt) : '';
    row.querySelector('[data-offer-field="availability"]').value = ['check','in-stock','out-of-stock','preorder','discontinued'].includes(offer.availability) ? offer.availability : 'check';
    row.querySelector('[data-offer-field="affiliate"]').checked = offer.affiliate === true;
    row.querySelector('[data-offer-field="primary"]').checked = offer.primary === true || host.children.length === 0;
    row.querySelector('[data-offer-field="url"]').addEventListener('change', () => {
      const retailer = row.querySelector('[data-offer-field="retailer"]');
      const customerURL = row.querySelector('[data-offer-field="url"]').value;
      if (!retailer.value.trim()) retailer.value = hostnameLabel(customerURL);
      const sourceField = row.querySelector('[data-offer-field="sourceUrl"]');
      if (!sourceField.value.trim()) sourceField.value = customerURL;
      formDirty = true;
    });
    row.querySelectorAll('input').forEach((input) => input.addEventListener('input', () => { formDirty = true; }));
    row.querySelectorAll('input[type="radio"],input[type="checkbox"]').forEach((input) => input.addEventListener('change', () => { formDirty = true; }));
    row.querySelector('[data-offer-remove]').addEventListener('click', () => {
      if (host.children.length === 1) {
        row.querySelectorAll('input').forEach((input) => { if (input.type === 'checkbox' || input.type === 'radio') input.checked = false; else input.value = ''; });
        row.querySelector('[data-offer-field="primary"]').checked = true;
      } else {
        const wasPrimary = row.querySelector('[data-offer-field="primary"]').checked;
        row.remove();
        if (wasPrimary) host.querySelector('[data-offer-field="primary"]')?.click();
      }
      formDirty = true;
    });
    host.append(row);
    return row;
  }

  function renderOfferRows(offers) {
    const host = $('affiliate-offers-list');
    host.replaceChildren();
    const valid = Array.isArray(offers) ? offers : [];
    if (!valid.length) addOfferRow({ primary: true });
    else valid.slice(0, 12).forEach((offer, index) => addOfferRow({ ...offer, primary: offer.primary || index === 0 }));
  }

  function readOffersFromForm() {
    const rows = [...$('affiliate-offers-list').querySelectorAll('.affiliate-offer-row')];
    if (rows.length > 12) throw new Error('A product can have up to 12 retailer/source links. Remove extras before saving.');
    const offers = [];
    rows.forEach((row) => {
      const urlInput = row.querySelector('[data-offer-field="url"]');
      const rawURL = urlInput.value.trim();
      if (!rawURL) return;
      const url = safeExternalURL(rawURL);
      if (!url) throw new Error('Every retailer link must be a valid HTTPS URL. Remove or correct any invalid link.');
      const rawSourceURL = row.querySelector('[data-offer-field="sourceUrl"]').value.trim();
      const sourceUrl = rawSourceURL ? safeExternalURL(rawSourceURL) : '';
      if (rawSourceURL && !sourceUrl) throw new Error('Every original product-page URL must be a valid HTTPS URL.');
      const checkedAt = row.querySelector('[data-offer-field="priceCheckedAt"]').value || '';
      if (checkedAt && checkedAt > localDateString()) throw new Error('A retailer price-check date cannot be in the future.');
      offers.push({
        id: row.dataset.offerId || makeId(),
        retailer: tidyText(row.querySelector('[data-offer-field="retailer"]').value, 100) || hostnameLabel(url),
        sourceUrl,
        url,
        price: tidyText(row.querySelector('[data-offer-field="price"]').value, 40),
        priceCheckedAt: row.querySelector('[data-offer-field="priceCheckedAt"]').value || '',
        availability: row.querySelector('[data-offer-field="availability"]').value,
        affiliate: row.querySelector('[data-offer-field="affiliate"]').checked,
        primary: row.querySelector('[data-offer-field="primary"]').checked
      });
    });
    if (offers.length && !offers.some((offer) => offer.primary)) offers[0].primary = true;
    let chosen = false;
    offers.forEach((offer) => { offer.primary = Boolean(offer.primary && !chosen); if (offer.primary) chosen = true; });
    return offers;
  }

  function openDialog() {
    formDirty = false;
    $('product-dialog').showModal();
    document.body.classList.add('dialog-open');
    $('name').focus();
  }

  function closeDialog(force = false) {
    if (formDirty && !force && !window.confirm('Discard the unsaved changes in this product form?')) return false;
    $('product-dialog').close();
    document.body.classList.remove('dialog-open');
    formDirty = false;
    return true;
  }

  function resetForm() {
    $('product-form').reset();
    $('edit-id').value = '';
    selectedImage = '';
    originalImage = '';
    $('dialog-title').textContent = 'Add a product';
    $('dialog-subtitle').textContent = 'Enter details for the exact item you want to list.';
    $('save-product').textContent = 'Save product';
    $('remove-image').hidden = true;
    $('scrape-source-url').value = '';
    $('scrape-click-url').value = '';
    metadataSourceUrl = '';
    metadataImportedAt = '';
    $('scrape-feedback').textContent = 'Imports common page metadata and Product JSON-LD from supported public product pages. It can find titles, descriptions, product photos, brand, model, SKU/GTIN, specifications, ratings, price and availability when exposed. The free endpoint currently advertises up to 25 requests per day; retailers can block extraction or omit fields. Manual entry remains available.';
    renderOfferRows([]);
    formDirty = false;
    showPlaceholder();
  }

  function startAddProduct() {
    resetForm();
    $('range-scope-note').hidden = $('department').value !== 'range';
    openDialog();
  }

  function editProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product) return;
    $('edit-id').value = product.id;
    $('name').value = product.name;
    $('department').value = product.department;
    $('range-scope-note').hidden = product.department !== 'range';
    $('category').value = product.category;
    $('model').value = product.model;
    $('description').value = product.description;
    $('checklist').value = product.checklist;
    $('price').value = product.price;
    $('brand').value = product.brand;
    $('seller').value = product.seller || '';
    $('tags').value = (product.tags || []).join(', ');
    $('availability').value = product.availability || 'check';
    $('condition').value = product.condition || 'new';
    $('priceCheckedAt').value = product.priceCheckedAt || '';
    $('shippingNote').value = product.shippingNote || '';
    $('imageAlt').value = product.imageAlt || '';
    $('url').value = product.url || '';
    $('scrape-source-url').value = product.sourceUrl || '';
    metadataSourceUrl = product.sourceUrl || '';
    metadataImportedAt = product.scrapedAt || '';
    renderOfferRows(product.offers?.length ? product.offers : (product.url ? [{ retailer: product.seller || hostnameLabel(product.url), url: product.url, price: product.price, primary: true, affiliate: false }] : []));
    $('image').value = product.image && !product.image.startsWith('data:') && !product.image.startsWith('assets/') ? product.image : '';
    selectedImage = product.image.startsWith('data:') ? product.image : '';
    originalImage = product.image.startsWith('assets/') || product.image.startsWith('images/') ? product.image : '';
    $('active').value = String(product.active);
    $('featured').checked = product.featured;
    $('dialog-title').textContent = 'Edit product';
    $('dialog-subtitle').textContent = 'Update the product details, image, link or visibility.';
    $('save-product').textContent = 'Save changes';
    $('remove-image').hidden = !product.image;
    setImagePreview(product.image || '');
    openDialog();
  }

  function validateForm() {
    const offers = readOffersFromForm();
    const imageURL = $('image').value.trim();
    if (imageURL && !safeExternalURL(imageURL)) throw new Error('Image URL must be a valid HTTPS link.');
    if ($('active').value === 'true' && offers.length === 0) throw new Error('Add at least one valid HTTPS retailer/product link or save this item as a draft.');
    const checked = $('priceCheckedAt').value;
    if (checked && (!/^\d{4}-\d{2}-\d{2}$/.test(checked) || Number.isNaN(new Date(`${checked}T00:00:00`).getTime()) || checked > localDateString())) throw new Error('The price/availability check date cannot be in the future.');
    if (products.length >= MAX_PRODUCTS && !$('edit-id').value) throw new Error(`The catalog is limited to ${MAX_PRODUCTS} products.`);
  }

  function formToProduct() {
    validateForm();
    const name = tidyText($('name').value, 120);
    const department = $('department').value;
    const existingId = $('edit-id').value;
    const existing = products.find((item) => item.id === existingId);
    const offers = readOffersFromForm();
    const primaryOffer = offers.find((offer) => offer.primary) || offers[0];
    return {
      id: existingId || makeId(),
      name,
      department,
      category: tidyText($('category').value, 60),
      model: tidyText($('model').value, 80),
      brand: tidyText($('brand').value, 80),
      seller: tidyText($('seller').value, 100) || tidyText(primaryOffer?.retailer, 100),
      description: tidyText($('description').value, 900),
      checklist: tidyText($('checklist').value, 1200),
      tags: tidyText($('tags').value, 240).split(',').map((tag) => tidyText(tag, 32)).filter(Boolean).slice(0, 12),
      price: tidyText($('price').value, 40),
      availability: $('availability').value,
      condition: $('condition').value,
      priceCheckedAt: $('priceCheckedAt').value || '',
      shippingNote: tidyText($('shippingNote').value, 180),
      url: primaryOffer?.url || '',
      offers,
      sourceUrl: metadataSourceUrl || safeExternalURL($('scrape-source-url').value) || existing?.sourceUrl || '',
      scrapedAt: metadataImportedAt || existing?.scrapedAt || '',
      image: selectedImage || safeImageValue($('image').value) || originalImage,
      imageAlt: tidyText($('imageAlt').value, 160),
      active: $('active').value === 'true',
      featured: $('featured').checked,
      productResearch: existing?.productResearch,
      lastCatalogAudit: existing?.lastCatalogAudit || '',
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function cleanImportedText(value, max = 900) {
    return tidyText(String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), max);
  }

  function isPublicHttpUrl(value) {
    const safe = safeExternalURL(value);
    if (!safe) return '';
    try {
      const parsed = new URL(safe);
      const host = parsed.hostname.toLowerCase();
      if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '::1' || host === '[::1]') return '';
      if (/^(127\.|10\.|0\.|192\.168\.)/.test(host)) return '';
      const match = /^172\.(\d{1,2})\./.exec(host);
      if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return '';
      if (host === '169.254.169.254') return '';
      return parsed.href;
    } catch { return ''; }
  }

  function parseJsonLdBlob(raw, output = []) {
    if (raw == null) return output;
    if (Array.isArray(raw)) { raw.forEach((entry) => parseJsonLdBlob(entry, output)); return output; }
    if (typeof raw === 'object') {
      if (raw.html || raw.value) parseJsonLdBlob(raw.html || raw.value, output);
      else output.push(raw);
      return output;
    }
    const text = String(raw).trim();
    if (!text) return output;
    const scriptMatches = [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    const candidates = scriptMatches.length ? scriptMatches.map((match) => match[1].trim()) : [text];
    candidates.forEach((candidate) => {
      try { output.push(JSON.parse(candidate)); }
      catch {
        const first = candidate.indexOf('{');
        const last = candidate.lastIndexOf('}');
        if (first >= 0 && last > first) { try { output.push(JSON.parse(candidate.slice(first, last + 1))); } catch { /* Invalid structured data is ignored. */ } }
      }
    });
    return output;
  }

  function findProductSchema(raw) {
    const roots = parseJsonLdBlob(raw);
    const found = [];
    const visited = new Set();
    function walk(value, depth = 0) {
      if (!value || typeof value !== 'object' || depth > 12 || visited.has(value)) return;
      visited.add(value);
      if (Array.isArray(value)) { value.forEach((entry) => walk(entry, depth + 1)); return; }
      const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type'] || ''];
      if (types.some((type) => /(^|\/)(Product|ProductGroup|IndividualProduct)$/i.test(String(type)))) found.push(value);
      Object.values(value).forEach((entry) => { if (entry && typeof entry === 'object') walk(entry, depth + 1); });
    }
    roots.forEach((root) => walk(root));
    return found.find((item) => /Product/i.test((Array.isArray(item['@type']) ? item['@type'] : [item['@type']]).join(' '))) || found[0] || null;
  }

  function schemaText(value) {
    if (Array.isArray(value)) return schemaText(value[0]);
    if (typeof value === 'string' || typeof value === 'number') return cleanImportedText(value, 900);
    if (value && typeof value === 'object') return cleanImportedText(value.name || value['@id'] || value.value || '', 900);
    return '';
  }

  function schemaImage(value) {
    const candidates = Array.isArray(value) ? value : [value];
    for (const candidate of candidates) {
      const raw = typeof candidate === 'string' ? candidate : candidate && typeof candidate === 'object'
        ? (candidate.url || candidate.contentUrl || candidate['@id'] || '') : '';
      const imageURL = safeExternalURL(raw);
      if (imageURL) return imageURL;
    }
    return '';
  }

  function schemaOffer(product) {
    let offers = product?.offers || product?.offer || null;
    if (Array.isArray(offers)) offers = offers.find((item) => item && (item.price != null || item.lowPrice != null || item.availability)) || offers[0];
    if (offers && offers.offers && offers.price == null) {
      const nested = Array.isArray(offers.offers) ? offers.offers : [offers.offers];
      offers = nested.find((item) => item && (item.price != null || item.lowPrice != null || item.availability)) || nested[0] || offers;
    }
    let priceSpec = offers?.priceSpecification || {};
    if (Array.isArray(priceSpec)) priceSpec = priceSpec[0] || {};
    const currency = offers?.priceCurrency || priceSpec.priceCurrency || '';
    const low = offers?.lowPrice;
    const high = offers?.highPrice;
    let price = offers?.price ?? priceSpec.price ?? low ?? '';
    if (price === low && high != null && String(high) !== String(low)) price = `${low}–${high}`;
    const availabilityRaw = String(offers?.availability || '').toLowerCase();
    let availability = 'check';
    if (availabilityRaw.includes('instock') || availabilityRaw.includes('limitedavailability')) availability = 'in-stock';
    else if (availabilityRaw.includes('outofstock') || availabilityRaw.includes('soldout')) availability = 'out-of-stock';
    else if (availabilityRaw.includes('preorder')) availability = 'preorder';
    else if (availabilityRaw.includes('discontinued')) availability = 'discontinued';
    return { price: price !== '' ? `${currency ? `${currency} ` : ''}${price}` : '', availability, seller: schemaText(offers?.seller), condition: String(offers?.itemCondition || '').toLowerCase().includes('used') ? 'used' : (String(offers?.itemCondition || '').toLowerCase().includes('new') ? 'new' : 'unspecified') };
  }

  function schemaMeasure(value) {
    if (value == null) return '';
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    const amount = value.value ?? value.name ?? '';
    const unit = value.unitText || value.unitCode || '';
    return [amount, unit].filter(Boolean).join(' ');
  }

  function schemaSpecifications(product) {
    if (!product) return '';
    const fields = [
      ['Material', schemaText(product.material)], ['Color', schemaText(product.color)],
      ['Size', schemaText(product.size)], ['Weight', schemaMeasure(product.weight)],
      ['Dimensions', [schemaMeasure(product.width), schemaMeasure(product.height), schemaMeasure(product.depth)].filter(Boolean).join(' × ')],
      ['Model', schemaText(product.model)], ['MPN', schemaText(product.mpn)],
      ['SKU', schemaText(product.sku)], ['GTIN / UPC / EAN', schemaText(product.gtin13 || product.gtin14 || product.gtin12 || product.gtin8)],
      ['Manufacturer', schemaText(product.manufacturer)]
    ].filter(([, value]) => value);
    const aggregateRating = product.aggregateRating && typeof product.aggregateRating === 'object' ? product.aggregateRating : null;
    if (aggregateRating?.ratingValue != null) {
      const ratingValue = schemaText(aggregateRating.ratingValue);
      const bestRating = schemaText(aggregateRating.bestRating) || '5';
      const reviewCount = schemaText(aggregateRating.reviewCount || aggregateRating.ratingCount);
      fields.push(['Customer rating shown on source page', `${ratingValue}/${bestRating}${reviewCount ? ` (${reviewCount} ratings/reviews)` : ''}`]);
    }
    const extras = Array.isArray(product.additionalProperty) ? product.additionalProperty : (product.additionalProperty ? [product.additionalProperty] : []);
    extras.slice(0, 12).forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const label = schemaText(entry.name);
      const value = schemaMeasure(entry.value ?? entry.valueReference);
      if (label && value && !fields.some(([existing]) => existing.toLowerCase() === label.toLowerCase())) fields.push([label, value]);
    });
    return fields.map(([label, value]) => `${label}: ${value}`).join(' · ').slice(0, 1200);
  }

  function autoDepartment(text) {
    const value = String(text || '').toLowerCase();
    if (/shooting|range bag|ear protection|hearing protection|shooting glasses|target stand|shooting mat/.test(value)) return 'range';
    if (/hunting|game bag|field dressing|binocular|treestand|field clothing/.test(value)) return 'field';
    if (/survival|emergency|first aid|water storage|compass|navigation|preparedness/.test(value)) return 'ready';
    return 'camp';
  }

  function setImportedField(id, value) {
    const field = $(id);
    const cleaned = cleanImportedText(value, field?.maxLength > 0 ? field.maxLength : 900);
    if (field && cleaned && !field.value.trim()) {
      field.value = cleaned;
      return true;
    }
    return false;
  }

  function ensureOfferRowForImport(clickUrl, sourceUrl) {
    const host = $('affiliate-offers-list');
    const rows = [...host.querySelectorAll('.affiliate-offer-row')];
    let row = rows.find((entry) => entry.querySelector('[data-offer-field="url"]').value.trim() === clickUrl);
    if (!row) {
      const blankRow = rows.find((entry) => !entry.querySelector('[data-offer-field="url"]').value.trim());
      if (!blankRow && rows.length >= 12) throw new Error('This product already has the maximum of 12 retailer/source links. Remove one before adding another.');
      row = blankRow || addOfferRow({ primary: rows.length === 0 });
    }
    const retailerField = row.querySelector('[data-offer-field="retailer"]');
    const sourceField = row.querySelector('[data-offer-field="sourceUrl"]');
    const urlField = row.querySelector('[data-offer-field="url"]');
    sourceField.value = sourceUrl;
    if (!urlField.value.trim()) urlField.value = clickUrl;
    if (!retailerField.value.trim()) retailerField.value = hostnameLabel(sourceUrl);
    const affiliateField = row.querySelector('[data-offer-field="affiliate"]');
    if (clickUrl !== sourceUrl) affiliateField.checked = true;
    const primaryInputs = [...host.querySelectorAll('[data-offer-field="primary"]')];
    if (!primaryInputs.some((input) => input.checked)) row.querySelector('[data-offer-field="primary"]').checked = true;
    $('url').value = clickUrl;
    metadataSourceUrl = sourceUrl;
    formDirty = true;
    return row;
  }

  function importedMetaValue(value) {
    if (value == null) return '';
    if (typeof value === 'object') return cleanImportedText(value.value ?? value.text ?? value.name ?? value.url ?? '', 300);
    return cleanImportedText(value, 300);
  }

  function importedPrice(schemaPrice, data) {
    if (schemaPrice) return schemaPrice;
    const amount = importedMetaValue(data.productPriceFallback || data.productPriceMeta || data.productPriceItem || data.productPriceText);
    if (!amount) return '';
    const currency = importedMetaValue(data.productPriceCurrency);
    const cleanedAmount = amount.replace(/\s+/g, ' ').trim();
    return currency && !cleanedAmount.toUpperCase().includes(currency.toUpperCase()) ? `${currency} ${cleanedAmount}` : cleanedAmount;
  }

  async function fetchProductDetails() {
    const sourceUrl = isPublicHttpUrl($('scrape-source-url').value);
    const clickUrl = isPublicHttpUrl($('scrape-click-url').value) || sourceUrl;
    if (!sourceUrl) { $('scrape-feedback').textContent = 'Enter a valid public HTTPS product page. Private/local addresses are not supported.'; return; }
    if ($('scrape-click-url').value.trim() && !isPublicHttpUrl($('scrape-click-url').value)) { $('scrape-feedback').textContent = 'The customer/affiliate link must also be a valid public HTTPS URL.'; return; }

    let offerRow;
    try {
      offerRow = ensureOfferRowForImport(clickUrl, sourceUrl);
    } catch (error) {
      $('scrape-feedback').className = 'import-feedback error';
      $('scrape-feedback').textContent = error.message;
      return;
    }

    const sourceHost = new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, '');
    if (sourceHost === 'amzn.to' || /(^|\.)amazon\./.test(sourceHost)) {
      const retailer = hostnameLabel(sourceUrl);
      offerRow.querySelector('[data-offer-field="retailer"]').value = retailer;
      $('seller').value = $('seller').value.trim() || retailer;
      $('scrape-feedback').className = 'import-feedback';
      $('scrape-feedback').textContent = 'Amazon link added to this product. This importer does not copy Amazon product photos, descriptions or price data. Use Amazon-approved Product Advertising Content tools or assets and links you are authorized to publish; enter your own permitted product description and photo manually.';
      return;
    }

    const button = $('fetch-product-details');
    button.disabled = true;
    button.textContent = 'Fetching page…';
    $('scrape-feedback').className = 'import-feedback loading';
    $('scrape-feedback').textContent = 'Product link added. Reading page metadata and product structured data…';
    const apiURL = new URL('https://api.microlink.io/');
    apiURL.searchParams.set('url', sourceUrl);
    apiURL.searchParams.set('meta', 'true');
    apiURL.searchParams.set('data.productJsonLd.selectorAll', 'script[type="application/ld+json"]');
    apiURL.searchParams.set('data.productJsonLd.attr', 'html');
    apiURL.searchParams.set('data.productPriceCurrency.selector', 'meta[property="product:price:currency"], meta[property="og:price:currency"]');
    apiURL.searchParams.set('data.productPriceCurrency.attr', 'content');
    // Product price: try common structured/meta fields before the visible itemprop field.
    apiURL.searchParams.set('data.productPriceFallback.0.selector', 'meta[property="product:price:amount"]');
    apiURL.searchParams.set('data.productPriceFallback.0.attr', 'content');
    apiURL.searchParams.set('data.productPriceFallback.0.type', 'number');
    apiURL.searchParams.set('data.productPriceFallback.1.selector', 'meta[itemprop="price"]');
    apiURL.searchParams.set('data.productPriceFallback.1.attr', 'content');
    apiURL.searchParams.set('data.productPriceFallback.1.type', 'number');
    apiURL.searchParams.set('data.productPriceFallback.2.selector', '[itemprop="price"]');
    apiURL.searchParams.set('data.productPriceFallback.2.attr', 'text');
    apiURL.searchParams.set('data.productPriceFallback.2.type', 'number');
    // Many product pages expose item properties as either a meta content attribute or visible text.
    for (const [field, selector] of [['productSku', '[itemprop="sku"]'], ['productMpn', '[itemprop="mpn"]'], ['productBrand', '[itemprop="brand"]'], ['productMaterial', '[itemprop="material"]'], ['productColor', '[itemprop="color"]'], ['productSize', '[itemprop="size"]'], ['productModel', '[itemprop="model"]'], ['productGtin', '[itemprop="gtin13"], [itemprop="gtin12"], [itemprop="gtin14"]'], ['productManufacturer', '[itemprop="manufacturer"]']]) {
      apiURL.searchParams.set(`data.${field}.0.selector`, `meta${selector}`);
      apiURL.searchParams.set(`data.${field}.0.attr`, 'content');
      apiURL.searchParams.set(`data.${field}.1.selector`, selector);
      apiURL.searchParams.set(`data.${field}.1.attr`, 'text');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(apiURL.toString(), { method: 'GET', headers: { Accept: 'application/json' }, signal: controller.signal });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.status && payload.status !== 'success') {
        const code = payload.code || payload.data?.code || '';
        const message = payload.message || payload.data?.message || `Metadata service returned HTTP ${response.status}.`;
        if (response.status === 429 || code === 'ERATE') throw new Error('The free metadata service reached its daily request limit. The product link is still in the form; enter remaining details manually or retry after the quota resets.');
        if (response.status === 401 || response.status === 403 || code === 'EAUTH') throw new Error('The metadata service rejected this request. The free public endpoint may be temporarily unavailable or require authentication. The product link is still saved in the form; continue manually. Never paste a private API key into this public website.');
        if (code === 'EPROXYNEEDED') throw new Error('This retailer blocks the free metadata service. The product link is still in the form; enter details manually or use a permitted retailer feed/API.');
        throw new Error(`${message} The product link is still in the form; complete any missing details manually.`);
      }
      const data = payload.data || {};
      const schema = findProductSchema(data.productJsonLd || data.productJSONLD || data.jsonld);
      const schemaOfferData = schemaOffer(schema);
      const title = schemaText(schema?.name) || cleanImportedText(data.title || '', 120);
      const description = schemaText(schema?.description) || cleanImportedText(data.description || '', 900);
      const imageURL = schemaImage(schema?.image) || schemaImage(data.image) || '';
      const brand = schemaText(schema?.brand) || schemaText(schema?.manufacturer) || importedMetaValue(data.productBrand) || importedMetaValue(data.productManufacturer);
      const model = schemaText(schema?.model || schema?.mpn) || importedMetaValue(data.productModel) || importedMetaValue(data.productMpn);
      const sku = schemaText(schema?.sku) || importedMetaValue(data.productSku) || importedMetaValue(data.productGtin);
      const price = importedPrice(schemaOfferData.price, data);
      const baseSpecifications = schemaSpecifications(schema);
      const specificationText = [baseSpecifications,
        sku && !baseSpecifications.toLowerCase().includes('sku:') ? `SKU: ${sku}` : '',
        importedMetaValue(data.productMaterial) ? `Material: ${importedMetaValue(data.productMaterial)}` : '',
        importedMetaValue(data.productColor) ? `Color: ${importedMetaValue(data.productColor)}` : '',
        importedMetaValue(data.productSize) ? `Size: ${importedMetaValue(data.productSize)}` : ''
      ].filter(Boolean).join(' · ').slice(0, 1200);
      const retailer = schemaOfferData.seller || hostnameLabel(sourceUrl);
      const canonicalUrl = safeExternalURL(data.url || sourceUrl) || sourceUrl;
      let filled = 0;
      if (setImportedField('name', title)) filled++;
      if (setImportedField('description', description)) filled++;
      if (setImportedField('brand', brand)) filled++;
      if (setImportedField('model', model)) filled++;
      if (setImportedField('checklist', specificationText)) filled++;
      if (setImportedField('price', price)) filled++;
      if (schemaOfferData.condition !== 'unspecified' && $('condition').value === 'unspecified') $('condition').value = schemaOfferData.condition;
      if (price && !$('priceCheckedAt').value) $('priceCheckedAt').value = localDateString();
      if (schemaOfferData.availability !== 'check' && $('availability').value === 'check') $('availability').value = schemaOfferData.availability;
      if (schemaOfferData.seller && !$('seller').value.trim()) $('seller').value = schemaOfferData.seller;
      if (imageURL && !$('image').value && !selectedImage && !originalImage) {
        $('image').value = imageURL;
        $('imageAlt').value = $('imageAlt').value || title || 'Product image';
        setImagePreview(imageURL);
        filled++;
      }
      if (!$('category').value && schema?.category) setImportedField('category', schema.category);
      if (!$('edit-id').value && $('department').value === 'camp') $('department').value = autoDepartment(`${title} ${description} ${schema?.category || ''}`);
      $('range-scope-note').hidden = $('department').value !== 'range';
      offerRow.querySelector('[data-offer-field="retailer"]').value = offerRow.querySelector('[data-offer-field="retailer"]').value.trim() || retailer;
      if (price && !offerRow.querySelector('[data-offer-field="price"]').value.trim()) offerRow.querySelector('[data-offer-field="price"]').value = price;
      if (price && !offerRow.querySelector('[data-offer-field="priceCheckedAt"]').value) offerRow.querySelector('[data-offer-field="priceCheckedAt"]').value = localDateString();
      if (schemaOfferData.availability !== 'check' && offerRow.querySelector('[data-offer-field="availability"]').value === 'check') offerRow.querySelector('[data-offer-field="availability"]').value = schemaOfferData.availability;
      metadataSourceUrl = canonicalUrl || sourceUrl;
      metadataImportedAt = new Date().toISOString();
      formDirty = true;
      const misses = [];
      if (!title) misses.push('name');
      if (!description) misses.push('description');
      if (!imageURL) misses.push('image');
      if (!price) misses.push('price');
      const statusParts = [`Fetched ${filled} empty field(s) from ${hostnameLabel(sourceUrl)}.`];
      const quotaRemaining = response.headers.get('x-rate-limit-remaining');
      const quotaLimit = response.headers.get('x-rate-limit-limit');
      if (quotaRemaining !== null && quotaLimit !== null) statusParts.push(`Metadata requests remaining in this daily window: ${quotaRemaining} of ${quotaLimit}.`);
      if (schema) statusParts.push('Product structured data found.');
      else statusParts.push('No Product JSON-LD was found; page metadata and standard product fields were used.');
      if (misses.length) statusParts.push(`Not exposed by the page: ${misses.join(', ')}.`);
      statusParts.push('Review every imported field. The retailer link is retained, including affiliate tracking parameters. Confirm the link opens the intended product and only publish photos/text you are authorized to use.');
      $('scrape-feedback').className = 'import-feedback success';
      $('scrape-feedback').textContent = statusParts.join(' ');
      setStatus(`Product details imported from ${hostnameLabel(sourceUrl)}. Review details and image permissions before saving.`, 'success', true);
    } catch (error) {
      $('scrape-feedback').className = 'import-feedback error';
      $('scrape-feedback').textContent = error.name === 'AbortError'
        ? 'The metadata request timed out. This retailer may be slow or block automated reads. The product link is still in the form; enter the fields manually or retry the URL.'
        : `${error.message} The product editor is still available for manual entry.`;
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      button.innerHTML = '<span aria-hidden="true">↧</span> Fetch details';
    }
  }

  async function compressImage(file) {
    if (!file) throw new Error('Choose an image first.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use a JPG, PNG or WebP image.');
    if (file.size > MAX_IMAGE_UPLOAD) throw new Error('Choose an image smaller than 12 MB.');

    let bitmap;
    let temporaryURL = '';
    try {
      if (typeof createImageBitmap === 'function') {
        bitmap = await createImageBitmap(file);
      } else {
        temporaryURL = URL.createObjectURL(file);
        bitmap = new Image();
        bitmap.src = temporaryURL;
        await bitmap.decode();
      }
    } catch {
      if (temporaryURL) URL.revokeObjectURL(temporaryURL);
      throw new Error('This image could not be opened. Try saving it as JPG or PNG.');
    }

    try {
      const sourceWidth = bitmap.width || bitmap.naturalWidth;
      const sourceHeight = bitmap.height || bitmap.naturalHeight;
      if (!sourceWidth || !sourceHeight) throw new Error('This image has no readable dimensions.');
      const maxDimension = 900;
      const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.fillStyle = '#f4f1e8';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      let bestBlob = null;
      const formats = ['image/webp', 'image/jpeg'];
      const qualities = [0.78, 0.7, 0.62, 0.54, 0.46];
      for (const format of formats) {
        for (const quality of qualities) {
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, format, quality));
          if (!blob) continue;
          if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob;
          if (blob.size <= MAX_EMBEDDED_IMAGE) break;
        }
        if (bestBlob && bestBlob.size <= MAX_EMBEDDED_IMAGE) break;
      }
      if (!bestBlob) throw new Error('Could not compress this image. Try another photo.');
      if (bestBlob.size > MAX_EMBEDDED_IMAGE) throw new Error('This photo is still too large after compression. Choose a simpler or smaller image.');
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the compressed photo.'));
        reader.readAsDataURL(bestBlob);
      });
    } finally {
      bitmap.close?.();
      if (temporaryURL) URL.revokeObjectURL(temporaryURL);
    }
  }

  async function handleImageUpload(file) {
    if (!file) return;
    setStatus('Optimizing product photo…', 'warning', true);
    try {
      selectedImage = await compressImage(file);
      originalImage = '';
      $('image').value = '';
      $('image-file').value = '';
      $('remove-image').hidden = false;
      setImagePreview(selectedImage);
      const approxKB = Math.round((selectedImage.length * 0.75) / 1024);
      setStatus(`Photo ready (${approxKB} KB). It will be included in the products.json export.`, 'success');
    } catch (error) {
      setStatus(error.message, 'error');
      $('image-file').value = '';
    }
  }

  async function deleteProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product || !window.confirm(`Delete “${product.name}” from this browser's catalog draft?`)) return;
    products = products.filter((item) => item.id !== id);
    renderProducts();
    await saveDraft();
    setStatus('Product deleted from this browser draft. Export the catalog to publish the removal.', 'success');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportJSON() {
    const payload = { schemaVersion: 2, site: 'Trail & Terrain', exportedAt: new Date().toISOString(), products };
    const content = `${JSON.stringify(payload, null, 2)}\n`;
    const exportBytes = new Blob([content]).size;
    const sizeMB = exportBytes / (1024 * 1024);
    if (exportBytes > MAX_CATALOG_BYTES) {
      setStatus(`Export blocked: the catalog is ${sizeMB.toFixed(1)} MB. Keep products.json under 15 MB by using HTTPS image URLs instead of embedding many uploaded photos.`, 'error', true);
      return;
    }
    if (sizeMB > 10) setStatus(`Large catalog export (${sizeMB.toFixed(2)} MB). Upload may take longer.`, 'warning', true);
    else setStatus(`Export ready (${sizeMB.toFixed(2)} MB). Upload products.json to the repository root and commit.`, 'success', true);
    downloadFile('products.json', content, 'application/json');
  }

  function csvCell(value) {
    let text = String(value ?? '');
    // Prevent spreadsheet formula execution when a CSV is opened in Excel/Sheets.
    if (/^[\s\u0000]*[=+@\-]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCSV() {
    const headers = ['id', 'name', 'department', 'category', 'model', 'brand', 'seller', 'description', 'checklist', 'tags', 'price', 'availability', 'condition', 'priceCheckedAt', 'shippingNote', 'url', 'offers', 'sourceUrl', 'scrapedAt', 'image', 'imageAlt', 'active', 'featured', 'productResearch', 'lastCatalogAudit', 'createdAt', 'updatedAt'];
    const rows = [headers.join(',')];
    products.forEach((product) => {
      rows.push(headers.map((key) => {
        let value = product[key] ?? '';
        if (key === 'image' && String(value).startsWith('data:')) value = '';
        if (key === 'productResearch' && value && typeof value === 'object') value = JSON.stringify(value);
        if (Array.isArray(value)) value = key === 'offers' ? JSON.stringify(value) : value.join(', ');
        return csvCell(value);
      }).join(','));
    });
    downloadFile('products.csv', `${rows.join('\r\n')}\r\n`, 'text/csv;charset=utf-8');
    setStatus('CSV downloaded. Spreadsheet exports include image URLs, but not embedded uploaded photos. Use JSON for a complete backup.', 'success', true);
  }

  function parseCSV(text) {
    const rows = [];
    let row = [], value = '', quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted) {
        if (char === '"' && text[index + 1] === '"') { value += '"'; index += 1; }
        else if (char === '"') quoted = false;
        else value += char;
      } else if (char === '"' && value === '') quoted = true;
      else if (char === ',') { row.push(value); value = ''; }
      else if (char === '\n') { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
      else value += char;
    }
    if (quoted) throw new Error('CSV has an unmatched quotation mark.');
    if (value.length || row.length) { row.push(value.replace(/\r$/, '')); rows.push(row); }
    if (!rows.length) return [];
    const headerAliases = { pricecheckedat: 'priceCheckedAt', price_checked_at: 'priceCheckedAt', shippingnote: 'shippingNote', shipping_note: 'shippingNote', imagealt: 'imageAlt', image_alt: 'imageAlt', createdat: 'createdAt', updatedat: 'updatedAt', productresearch: 'productResearch', lastcatalogaudit: 'lastCatalogAudit', offers_json: 'offers', affiliatelinks: 'offers', affiliate_links: 'offers' };
    const headers = rows.shift().map((header) => {
      const lower = header.trim().toLowerCase();
      return headerAliases[lower] || lower;
    });
    return rows.filter((cells) => cells.some((cell) => cell.trim() !== '')).map((cells) => {
      const item = {};
      headers.forEach((header, index) => {
        let cell = cells[index] ?? '';
        // Reverse the leading apostrophe added by CSV export for spreadsheet formula safety.
        cell = cell.replace(/^'(?=[\s\u0000]*[=+@\-])/, '');
        item[header] = cell;
      });
      if (typeof item.offers === 'string' && item.offers.trim()) {
        try { item.offers = JSON.parse(item.offers); } catch { item.offers = []; }
      }
      if (typeof item.productResearch === 'string' && item.productResearch.trim()) {
        try { item.productResearch = JSON.parse(item.productResearch); } catch { item.productResearch = undefined; }
      }
      if (headers.includes('active')) item.active = ['true', '1', 'yes', 'on'].includes(String(item.active ?? '').trim().toLowerCase());
      else item.active = false;
      if (headers.includes('featured')) item.featured = ['true', '1', 'yes', 'on'].includes(String(item.featured).trim().toLowerCase());
      else item.featured = false;
      return item;
    });
  }

  function mergeImportedProducts(currentProducts, importResult, isCSVImport) {
    const merged = currentProducts.map((product) => ({ ...product }));
    let updated = 0;
    let added = 0;
    importResult.products.forEach((incoming, importIndex) => {
      const byId = merged.findIndex((item) => item.id === incoming.id);
      const byFingerprint = byId < 0 ? merged.findIndex((item) => item.department === incoming.department && item.name.toLowerCase() === incoming.name.toLowerCase() && item.model.toLowerCase() === incoming.model.toLowerCase()) : -1;
      const matchIndex = byId >= 0 ? byId : byFingerprint;
      if (matchIndex >= 0) {
        const previous = merged[matchIndex];
        const provided = new Set(importResult.providedFields[importIndex] || []);
        const fieldsToPreserveWhenOmitted = ['category','model','brand','seller','description','checklist','tags','price','availability','condition','priceCheckedAt','shippingNote','url','offers','sourceUrl','scrapedAt','image','imageAlt','active','featured','productResearch','lastCatalogAudit'];
        fieldsToPreserveWhenOmitted.forEach((field) => {
          if (!provided.has(field.toLowerCase())) incoming[field] = previous[field];
        });
        // CSV cannot contain an uploaded image's embedded data URL. Keep the existing image when merging a spreadsheet export.
        const embeddedImageWasOmitted = isCSVImport && (!provided.has('image') || !incoming.image);
        if (embeddedImageWasOmitted && String(previous.image || '').startsWith('data:image/')) {
          incoming.image = previous.image;
          if (!incoming.imageAlt) incoming.imageAlt = previous.imageAlt;
        }
        incoming.id = previous.id;
        incoming.createdAt = previous.createdAt;
        merged[matchIndex] = incoming;
        updated += 1;
      } else {
        merged.unshift(incoming);
        added += 1;
      }
    });
    if (merged.length > MAX_PRODUCTS) throw new Error(`Merge would exceed the ${MAX_PRODUCTS}-product limit.`);
    return { products: merged, added, updated };
  }

  async function importFile(file) {
    if (!file) return;
    try {
      if (file.size > MAX_CATALOG_BYTES) throw new Error('Import file must be 15 MB or smaller. Use image URLs instead of embedding many large photos.');
      const text = (await file.text()).replace(/^\uFEFF/, '');
      let input;
      if (file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv')) input = parseCSV(text);
      else input = JSON.parse(text);
      const result = normalizeList(input);
      const mode = $('import-mode').value;
      if (mode === 'merge') {
        const isCSVImport = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');
        const mergedResult = mergeImportedProducts(products, result, isCSVImport);
        if (!window.confirm(`Merge ${result.products.length} imported product(s) into your current draft? ${mergedResult.added} will be added and ${mergedResult.updated} matching item(s) updated.`)) return;
        products = mergedResult.products;
      } else {
        const replacingCSV = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');
        const photoWarning = replacingCSV ? '\n\nImportant: CSV files cannot preserve embedded photos. Use JSON to keep all uploaded images.' : '';
        if (!window.confirm(`Replace your current browser draft with ${result.products.length} imported product(s)? A backup of the current draft will be downloaded first. This does not change the live website until you export and upload products.json.${photoWarning}`)) return;
        if (products.length) downloadFile(`products-backup-before-import-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify({ schemaVersion: 2, site: 'Trail & Terrain', exportedAt: new Date().toISOString(), products }, null, 2) + '\n', 'application/json');
        products = result.products;
      }
      selectedIds.clear();
      renderProducts();
      await saveDraft();
      const skipped = result.skipped ? ` ${result.skipped} invalid row(s) were skipped.` : '';
      const warned = result.warnings.length ? ` ${result.warnings.length} unsafe product/image link(s) were cleared; review those rows before publishing.` : '';
      setStatus(`Imported catalog. ${products.length} product(s) are now in this browser draft.${skipped}${warned}`, result.skipped || result.warnings.length ? 'warning' : 'success', true);
    } catch (error) {
      setStatus(`Import failed: ${error.message}`, 'error', true);
    } finally {
      $('import-json').value = '';
    }
  }

  async function loadPublishedCatalog() {
    if (!window.confirm('Replace this browser draft with the currently published products.json from GitHub Pages? Any unexported edits in this browser will be discarded.')) return;
    try {
      const response = await fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Server returned ${response.status}`);
      const data = await response.json();
      const result = normalizeList(data);
      products = result.products;
      await deleteDatabaseDraft();
      renderProducts();
      setStatus(`Loaded ${products.length} published product(s). Add or edit products to create a new browser draft.`, 'success', true);
    } catch (error) {
      setStatus(`Could not load the live catalog: ${error.message}. Try importing products.json manually.`, 'error', true);
    }
  }

  async function initialize() {
    try {
      let draft = null;
      try { draft = await readDatabaseDraft(); } catch { /* Fall through to fallback stores. */ }
      if (!draft) {
        try {
          const fallback = localStorage.getItem(FALLBACK_KEY);
          if (fallback) draft = JSON.parse(fallback);
        } catch { /* Fall through to legacy/published data. */ }
      }
      if (!draft) {
        for (const key of LEGACY_KEYS) {
          try {
            const legacy = localStorage.getItem(key);
            if (legacy) { draft = { products: JSON.parse(legacy), savedAt: '' }; break; }
          } catch { /* Try next source. */ }
        }
      }

      if (draft) {
        const result = normalizeList(draft.products ?? draft);
        products = result.products;
        setStatus(`Restored ${products.length} product(s) from this browser's saved draft. Export products.json to publish changes.`, 'success', true);
      } else {
        const response = await fetch('products.json', { cache: 'no-store' });
        if (!response.ok) throw new Error(`Could not load products.json (${response.status}).`);
        const data = await response.json();
        products = normalizeList(data).products;
        setStatus(`Loaded ${products.length} product(s) from the published catalog. Add a product to start a local draft.`, 'success', true);
      }
    } catch (error) {
      products = [];
      setStatus(`Catalog could not be loaded: ${error.message} Import your products.json backup or check that the file exists beside manage.html.`, 'error', true);
    }
    renderProducts();
  }

  $('priceCheckedAt').max = localDateString();
  $('product-form').addEventListener('input', () => { formDirty = true; });
  $('product-form').addEventListener('change', () => { formDirty = true; });
  $('product-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const product = formToProduct();
      if (!product.name) throw new Error('Enter a product name.');
      const index = products.findIndex((item) => item.id === product.id);
      if (index >= 0) products[index] = product;
      else products.unshift(product);
      renderProducts();
      formDirty = false;
      closeDialog(true);
      resetForm();
      await saveDraft();
      setStatus('Product saved in this browser. Export products.json and upload it to GitHub to publish.', 'success', true);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  $('open-add').addEventListener('click', startAddProduct);
  $('empty-add').addEventListener('click', startAddProduct);
  $('cancel-edit').addEventListener('click', () => { if (closeDialog()) resetForm(); });
  $('close-dialog').addEventListener('click', () => { if (closeDialog()) resetForm(); });
  $('product-dialog').addEventListener('click', (event) => { if (event.target === $('product-dialog') && closeDialog()) resetForm(); });
  $('image').addEventListener('input', () => { selectedImage = ''; originalImage = ''; $('remove-image').hidden = true; setImagePreview(safeExternalURL($('image').value)); });
  $('department').addEventListener('change', () => {
    $('range-scope-note').hidden = $('department').value !== 'range';
    if (!$('image').value && !selectedImage) showPlaceholder();
  });
  $('image-file').addEventListener('change', (event) => handleImageUpload(event.target.files?.[0]));
  $('remove-image').addEventListener('click', () => { formDirty = true; selectedImage = ''; originalImage = ''; $('image').value = ''; $('image-file').value = ''; $('remove-image').hidden = true; showPlaceholder(); });
  $('add-affiliate-offer').addEventListener('click', () => {
    if ($('affiliate-offers-list').children.length >= 12) { setStatus('A product can have up to 12 retailer/source links.', 'error'); return; }
    addOfferRow({ primary: $('affiliate-offers-list').children.length === 0 }); formDirty = true;
  });
  $('fetch-product-details').addEventListener('click', fetchProductDetails);
  $('search-products').addEventListener('input', renderProducts);
  $('status-filter').addEventListener('change', renderProducts);
  $('sort-products').addEventListener('change', renderProducts);
  $('select-visible').addEventListener('change', () => {
    const filtered = getFilteredProducts();
    filtered.forEach((product) => $('select-visible').checked ? selectedIds.add(product.id) : selectedIds.delete(product.id));
    renderProducts();
  });
  $('bulk-show').addEventListener('click', () => runBulkAction('show'));
  $('bulk-hide').addEventListener('click', () => runBulkAction('hide'));
  $('bulk-delete').addEventListener('click', () => runBulkAction('delete'));
  $('bulk-clear').addEventListener('click', () => { selectedIds.clear(); renderProducts(); });
  document.querySelectorAll('[data-department]').forEach((button) => button.addEventListener('click', () => {
    departmentFilter = button.dataset.department;
    document.querySelectorAll('[data-department]').forEach((item) => item.classList.toggle('active', item === button));
    renderProducts();
  }));
  $('download-json').addEventListener('click', exportJSON);
  $('download-csv').addEventListener('click', exportCSV);
  $('import-json').addEventListener('change', (event) => importFile(event.target.files?.[0]));
  $('reload-live').addEventListener('click', loadPublishedCatalog);
  $('dismiss-status').addEventListener('click', () => { $('status').hidden = true; });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('search-products').focus(); }
    if (event.key === 'Escape' && $('product-dialog').open) { event.preventDefault(); if (closeDialog()) resetForm(); }
  });

  initialize();
})();
