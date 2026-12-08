(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'tt-products-draft-v2';
  const depts = { camp: 'Camping', field: 'Hunting & Field', range: 'Shooting Sports', ready: 'Survival' };
  const fallbackImage = d => `assets/catalog-${d || 'camp'}.svg`;
  let products = [], dirty = false, departmentFilter = 'all';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const notify = (message, kind = 'success') => {
    $('status-text').textContent = message;
    $('status').className = `manager-alert ${kind}`;
    $('status').hidden = false;
  };
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(products)); dirty = true; }
    catch { notify('Browser storage is full. Export your catalog now to avoid losing changes.', 'error'); }
    updateStats();
  };
  const money = value => value ? esc(value) : '<span class="price-empty">Not set</span>';

  function visibleProducts() {
    const term = $('search-products').value.trim().toLowerCase();
    const status = $('status-filter').value;
    return products.filter(p => {
      const haystack = [p.name, p.description, p.category, p.retailer, p.department].join(' ').toLowerCase();
      return (departmentFilter === 'all' || p.department === departmentFilter) &&
        (status === 'all' || (status === 'published' ? p.active !== false : p.active === false)) &&
        (!term || haystack.includes(term));
    });
  }

  function updateStats() {
    $('stat-total').textContent = products.length;
    $('stat-published').textContent = products.filter(p => p.active !== false).length;
    $('stat-hidden').textContent = products.filter(p => p.active === false).length;
    $('count-all').textContent = products.length;
    $('stat-depts').textContent = new Set(products.map(p => p.department).filter(Boolean)).size;
  }

  function draw() {
    const filtered = visibleProducts();
    $('product-list').innerHTML = filtered.map(p => {
      const image = p.image || fallbackImage(p.department);
      const statusClass = p.active === false ? 'hidden' : 'published';
      const statusText = p.active === false ? 'Hidden' : 'Published';
      return `<tr>
        <td><div class="table-product"><img src="${esc(image)}" alt="" onerror="this.onerror=null;this.src='${fallbackImage(p.department)}'"><div><b>${esc(p.name)}</b><small>${esc(p.category || (p.type === 'collection' ? 'Collection' : 'Product'))} <span>·</span> ${esc(p.id)}</small></div></div></td>
        <td><span class="department-pill ${esc(p.department)}">${esc(depts[p.department] || 'Outdoor')}</span></td>
        <td class="price-cell">${money(p.price)}</td>
        <td class="retailer-cell">${esc(p.retailer || '—')}</td>
        <td><span class="status-pill ${statusClass}"><i></i>${statusText}</span></td>
        <td><div class="row-actions"><button class="row-action edit" data-edit="${esc(p.id)}" type="button">Edit</button><button class="row-action delete" data-delete="${esc(p.id)}" type="button" aria-label="Delete ${esc(p.name)}">•••</button></div></td>
      </tr>`;
    }).join('');
    $('empty-state').hidden = filtered.length !== 0;
    $('results-label').textContent = `Showing ${filtered.length} of ${products.length} listings`;
    $('product-list').querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => editProduct(button.dataset.edit)));
    $('product-list').querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => deleteProduct(button.dataset.delete)));
    updateStats();
  }

  function openDialog(editing = false) {
    $('product-dialog').showModal();
    document.body.classList.add('dialog-open');
    if (!editing) $('name').focus();
  }
  function closeDialog() {
    $('product-dialog').close();
    document.body.classList.remove('dialog-open');
  }
  function resetForm() {
    $('product-form').reset();
    $('edit-id').value = '';
    $('dialog-title').textContent = 'Add a product';
    $('save-product').innerHTML = 'Save product <span>→</span>';
    $('image-preview').innerHTML = '<div class="preview-placeholder"><span>▧</span><b>Product image</b><small>Preview appears here</small></div>';
  }
  function imagePreview() {
    const url = $('image').value.trim();
    const src = url || fallbackImage($('department').value);
    $('image-preview').innerHTML = `<img src="${esc(src)}" alt="Product image preview" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="preview-error" style="display:none">Image preview unavailable</div>`;
  }
  function editProduct(id) {
    const p = products.find(item => item.id === id);
    if (!p) return;
    $('edit-id').value = p.id;
    $('name').value = p.name || '';
    $('department').value = p.department || 'camp';
    $('category').value = p.category || '';
    $('description').value = p.description || '';
    $('checklist').value = p.checklist || '';
    $('price').value = p.price || '';
    $('retailer').value = p.retailer || '';
    $('url').value = p.url || '';
    $('image').value = p.image && !p.image.startsWith('assets/catalog-') ? p.image : '';
    $('type').value = p.type || 'product';
    $('active').value = String(p.active !== false);
    $('dialog-title').textContent = 'Edit product';
    $('save-product').innerHTML = 'Save changes <span>→</span>';
    imagePreview();
    openDialog(true);
  }
  function formData() {
    const name = $('name').value.trim(), url = $('url').value.trim(), image = $('image').value.trim();
    if (!/^https:\/\//i.test(url)) throw new Error('Product link must start with https://');
    if (image && !/^https:\/\//i.test(image)) throw new Error('Image link must start with https://');
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const existingId = $('edit-id').value;
    return {
      id: existingId || `${slug}-${Date.now().toString(36)}`,
      type: $('type').value, name, department: $('department').value,
      category: $('category').value.trim(), description: $('description').value.trim(),
      checklist: $('checklist').value.trim(), price: $('price').value.trim(),
      retailer: $('retailer').value.trim(), url, image: image || fallbackImage($('department').value),
      active: $('active').value === 'true', featured: false
    };
  }
  function deleteProduct(id) {
    const product = products.find(p => p.id === id);
    if (!product || !confirm(`Remove “${product.name}” from your catalog?`)) return;
    products = products.filter(p => p.id !== id);
    persist(); draw(); notify('Product removed from this browser draft. Export products.json to publish the change.');
  }
  function downloadCatalog() {
    const blob = new Blob([JSON.stringify(products, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'products.json'; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('products.json exported. Upload it to the root of your GitHub repository and commit the change.');
  }
  async function importCatalog(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.products;
      if (!Array.isArray(list)) throw new Error('This file does not contain a product list.');
      products = list; persist(); draw(); notify(`Imported ${products.length} listings into this browser.`);
    } catch (error) { notify(`Import failed: ${error.message}`, 'error'); }
    $('import-json').value = '';
  }
  async function loadPublished() {
    if (dirty && !confirm('Replace your current browser draft with the published catalog?')) return;
    try {
      const response = await fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load products.json');
      const data = await response.json();
      products = Array.isArray(data) ? data : data.products;
      localStorage.removeItem(KEY); dirty = false; draw(); notify('Published catalog reloaded.');
    } catch { notify('Could not reload the online catalog. Import products.json from your website folder instead.', 'error'); }
  }

  $('product-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const product = formData(), index = products.findIndex(p => p.id === product.id);
      if (index >= 0) products[index] = product; else products.unshift(product);
      persist(); draw(); closeDialog(); resetForm();
      notify('Product saved in this browser. Export products.json when you are ready to publish.');
    } catch (error) { notify(error.message, 'error'); }
  });
  $('open-add').addEventListener('click', () => { resetForm(); openDialog(); });
  $('empty-add').addEventListener('click', () => { resetForm(); openDialog(); });
  $('cancel-edit').addEventListener('click', () => { closeDialog(); resetForm(); });
  $('close-dialog').addEventListener('click', () => { closeDialog(); resetForm(); });
  $('product-dialog').addEventListener('click', event => { if (event.target === $('product-dialog')) { closeDialog(); resetForm(); } });
  $('image').addEventListener('input', imagePreview);
  $('department').addEventListener('change', () => { if (!$('image').value.trim()) imagePreview(); });
  $('search-products').addEventListener('input', draw);
  $('status-filter').addEventListener('change', draw);
  document.querySelectorAll('[data-department]').forEach(button => button.addEventListener('click', () => {
    departmentFilter = button.dataset.department;
    document.querySelectorAll('[data-department]').forEach(tab => tab.classList.toggle('active', tab === button));
    draw();
  }));
  $('download-json').addEventListener('click', downloadCatalog);
  $('import-json').addEventListener('change', event => importCatalog(event.target.files[0]));
  $('reload-live').addEventListener('click', loadPublished);
  $('dismiss-status').addEventListener('click', () => $('status').hidden = true);
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('search-products').focus(); }
    if (event.key === 'Escape' && $('product-dialog').open) { closeDialog(); resetForm(); }
  });

  async function init() {
    try {
      const draft = localStorage.getItem(KEY);
      if (draft) { products = JSON.parse(draft); dirty = true; notify('Browser draft restored. Export products.json to publish your changes.'); }
      else {
        const response = await fetch('products.json', { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const data = await response.json(); products = Array.isArray(data) ? data : data.products;
        notify('Published catalog loaded. Your edits are kept in this browser until exported.');
      }
    } catch {
      products = [];
      notify('Could not automatically load products.json. Use Import JSON to select your current catalog file.', 'error');
    }
    draw();
  }
  init();
})();
