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
    const url = safeExternalURL(rawURL);
    const rawImage = String(source.image || source.imageUrl || source.image_url || '').trim();
    const image = safeImageValue(rawImage);
    const warnings = [];
    if (rawURL && !url) warnings.push(`Row ${index + 1}: non-HTTPS or invalid product link was cleared.`);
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
        image,
        imageAlt: tidyText(source.imageAlt || source.image_alt || source.imagealt, 160),
        active,
        featured: source.featured === true || ['true', '1', 'yes', 'on'].includes(String(source.featured || '').trim().toLowerCase()),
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
      const searchFields = [product.name, product.description, product.category, product.brand, product.seller, product.department, product.model, product.id, product.checklist, product.price, ...(product.tags || [])].join(' ').toLowerCase();
      const departmentMatches = departmentFilter === 'all' || product.department === departmentFilter;
      const statusMatches = status === 'all'
        || (status === 'active' && product.active)
        || (status === 'hidden' && !product.active)
        || (status === 'review' && product.active && (!product.url || isPriceCheckStale(product.priceCheckedAt)));
      return departmentMatches && statusMatches && (!query || searchFields.includes(query));
    });
    const priceValue = (product) => {
      const match = String(product.price || '').replace(/,/g, '').match(/(?:^|[^\d])([0-9]+(?:\.[0-9]{1,2})?)(?:$|[^\d])/);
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
    if (Number.isNaN(date.getTime())) return true;
    return (Date.now() - date.getTime()) > 30 * 24 * 60 * 60 * 1000;
  }

  function updateStats() {
    $('stat-total').textContent = String(products.length);
    $('stat-published').textContent = String(products.filter((product) => product.active).length);
    $('stat-hidden').textContent = String(products.filter((product) => !product.active).length);
    $('count-all').textContent = String(products.length);
    $('stat-depts').textContent = String(new Set(products.map((product) => product.department)).size);
    $('stat-review').textContent = String(products.filter((product) => product.active && (!product.url || isPriceCheckStale(product.priceCheckedAt))).length);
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
      const reviewFlags = [!product.url ? 'Missing product link' : '', !product.priceCheckedAt ? 'Price not date-checked' : isPriceCheckStale(product.priceCheckedAt) ? 'Price check older than 30 days' : ''].filter(Boolean).join(' · ');
      return `<tr>
        <td data-label="Select" class="select-col"><input class="row-select" data-select="${id}" type="checkbox" aria-label="Select ${escapeHTML(product.name)}" ${selectedIds.has(product.id) ? 'checked' : ''}></td>
        <td data-label="Product"><div class="table-product"><img src="${image}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/catalog-${product.department}.svg'"><div><b>${escapeHTML(product.name)}</b><small>${escapeHTML(product.category || 'Uncategorized')}${product.model ? ` · ${escapeHTML(product.model)}` : ''}${product.featured ? ' · Featured' : ''}</small></div></div></td>
        <td data-label="Department"><span class="department-pill ${product.department}">${escapeHTML(DEPARTMENTS[product.department])}</span></td>
        <td data-label="Price" class="price-cell">${product.price ? escapeHTML(product.price) : '<span class="price-empty">Not set</span>'}${product.priceCheckedAt ? `<small class="needs-link">Checked ${escapeHTML(product.priceCheckedAt)}</small>` : ''}</td>
        <td data-label="Brand / seller" class="retailer-cell">${sellerBrand}</td>
        <td data-label="Availability"><span class="availability-pill ${escapeHTML(product.availability)}">${escapeHTML(AVAILABILITY_LABELS[product.availability] || 'Check seller')}</span></td>
        <td data-label="Status"><span class="status-pill ${statusClass}"><i></i>${statusText}</span>${reviewFlags ? `<small class="needs-link">${escapeHTML(reviewFlags)}</small>` : ''}</td>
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
    $('url').value = product.url;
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
    const url = $('url').value.trim();
    const imageURL = $('image').value.trim();
    if (url && !safeExternalURL(url)) throw new Error('Product page must be a valid HTTPS link.');
    if (imageURL && !safeExternalURL(imageURL)) throw new Error('Image URL must be a valid HTTPS link.');
    if ($('active').value === 'true' && !safeExternalURL(url)) throw new Error('Add a valid HTTPS product page link or save this item as a draft.');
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
    return {
      id: existingId || makeId(),
      name,
      department,
      category: tidyText($('category').value, 60),
      model: tidyText($('model').value, 80),
      brand: tidyText($('brand').value, 80),
      seller: tidyText($('seller').value, 100),
      description: tidyText($('description').value, 900),
      checklist: tidyText($('checklist').value, 1200),
      tags: tidyText($('tags').value, 240).split(',').map((tag) => tidyText(tag, 32)).filter(Boolean).slice(0, 12),
      price: tidyText($('price').value, 40),
      availability: $('availability').value,
      condition: $('condition').value,
      priceCheckedAt: $('priceCheckedAt').value || '',
      shippingNote: tidyText($('shippingNote').value, 180),
      url: safeExternalURL($('url').value),
      image: selectedImage || safeImageValue($('image').value) || originalImage,
      imageAlt: tidyText($('imageAlt').value, 160),
      active: $('active').value === 'true',
      featured: $('featured').checked,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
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
    const headers = ['id', 'name', 'department', 'category', 'model', 'brand', 'seller', 'description', 'checklist', 'tags', 'price', 'availability', 'condition', 'priceCheckedAt', 'shippingNote', 'url', 'image', 'imageAlt', 'active', 'featured', 'createdAt', 'updatedAt'];
    const rows = [headers.join(',')];
    products.forEach((product) => {
      rows.push(headers.map((key) => {
        let value = product[key] ?? '';
        if (key === 'image' && String(value).startsWith('data:')) value = '';
        if (Array.isArray(value)) value = value.join(', ');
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
    const headerAliases = { pricecheckedat: 'priceCheckedAt', price_checked_at: 'priceCheckedAt', shippingnote: 'shippingNote', shipping_note: 'shippingNote', imagealt: 'imageAlt', image_alt: 'imageAlt', createdat: 'createdAt', updatedat: 'updatedAt' };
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
        const fieldsToPreserveWhenOmitted = ['category','model','brand','seller','description','checklist','tags','price','availability','condition','priceCheckedAt','shippingNote','url','image','imageAlt','active','featured'];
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
