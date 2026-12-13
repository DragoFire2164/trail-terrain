(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DATA_FILE = 'resources.json';
  const STORAGE_KEY = 'trailTerrainResourcesDraftV1';
  const MAX_RESOURCES = 1000;
  let resources = [];
  let editingId = null;
  let loading = false;

  const clean = (value, limit = 1200) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, limit);
  const validHttps = (value) => {
    try {
      const url = new URL(String(value || '').trim());
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      const host = url.hostname.toLowerCase();
      if (host === 'localhost' || host.endsWith('.local') || host === '0.0.0.0' || host === '127.0.0.1' || host === '::1') return '';
      if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return '';
      return url.href;
    } catch { return ''; }
  };
  const safeImage = (value) => { const v = String(value || '').trim(); if (/^data:image\/(?:png|jpe?g|webp);base64,/i.test(v) && v.length <= 5_000_000) return v; return validHttps(v); };
  const makeId = () => (window.crypto?.randomUUID ? crypto.randomUUID() : `res-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const showStatus = (message, kind = 'info') => {
    const el = $('resource-manager-status'); if (!el) return;
    el.textContent = message; el.className = `resource-manager-status ${kind}`;
  };
  const saveDraft = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, savedAt: new Date().toISOString(), resources }));
      $('resource-draft-status').textContent = `Local draft saved · ${resources.length} resource${resources.length === 1 ? '' : 's'}`;
    } catch (error) {
      showStatus(`Could not save this browser draft: ${error.message}. Export resources.json to keep a backup.`, 'error');
    }
  };
  const toExport = () => ({ schemaVersion: 1, site: 'Trail & Terrain', exportedAt: new Date().toISOString(), resources });
  const download = (filename, content, type) => {
    const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const hostLabel = (url) => { try { return new URL(url).hostname.replace(/^www\./i, ''); } catch { return ''; } };
  const metaText = (value) => typeof value === 'string' ? value : (value && typeof value === 'object' ? (value.name || value.text || value.value || '') : '');
  const normalizeResource = (raw) => {
    const url = validHttps(raw.url || raw.sourceUrl);
    const title = clean(raw.title || raw.name, 160);
    if (!url || !title) return null;
    return {
      id: clean(raw.id, 100) || makeId(),
      title,
      url,
      sourceName: clean(raw.sourceName || raw.publisher || raw.siteName || hostLabel(url), 100),
      summary: clean(raw.summary || raw.description, 420),
      description: clean(raw.description || raw.summary, 1800),
      image: safeImage(raw.image || raw.imageUrl || ''),
      imageAlt: clean(raw.imageAlt || title, 180),
      sourceIcon: safeImage(raw.sourceIcon || ''),
      category: ['camping','navigation','hunting','shooting-safety','preparedness','equipment','other'].includes(raw.category) ? raw.category : 'other',
      type: ['Official guide','Manual / documentation','Article','Video','Safety information','Map / tool','Reference','Other'].includes(raw.type) ? raw.type : 'Reference',
      tags: Array.isArray(raw.tags) ? raw.tags.map(tag => clean(tag, 35)).filter(Boolean).slice(0, 12) : String(raw.tags || '').split(',').map(tag => clean(tag, 35)).filter(Boolean).slice(0, 12),
      author: clean(raw.author, 100),
      publishedAt: clean(raw.publishedAt || raw.datePublished, 50),
      affiliate: raw.affiliate === true,
      active: raw.active !== false,
      createdAt: clean(raw.createdAt, 50) || new Date().toISOString(),
      updatedAt: clean(raw.updatedAt, 50) || clean(raw.createdAt, 50) || new Date().toISOString()
    };
  };
  function resetForm() {
    editingId = null; $('resource-form').reset(); $('resource-active').checked = true;
    $('resource-editing-label').textContent = 'NEW RESOURCE'; $('resource-save').textContent = 'Add resource'; $('resource-affiliate').checked = false;
    $('resource-image-preview').hidden = true; $('resource-image-empty').hidden = false;
    $('resource-id').value = ''; $('resource-manager-status').textContent = 'Paste a link to fetch available page details, or enter the information manually.';
  }
  function fillForm(item) {
    editingId = item.id; $('resource-id').value = item.id;
    $('resource-title').value = item.title; $('resource-url').value = item.url;
    $('resource-source').value = item.sourceName; $('resource-summary').value = item.summary;
    $('resource-description').value = item.description; $('resource-image').value = item.image;
    $('resource-image-alt').value = item.imageAlt; $('resource-category').value = item.category;
    $('resource-type').value = item.type; $('resource-tags').value = item.tags.join(', ');
    $('resource-author').value = item.author; $('resource-published').value = item.publishedAt;
    $('resource-affiliate').checked = item.affiliate === true; $('resource-active').checked = item.active !== false;
    $('resource-editing-label').textContent = 'EDIT RESOURCE'; $('resource-save').textContent = 'Save changes';
    updateImagePreview(item.image); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function updateImagePreview(value) {
    const url = safeImage(value);
    if (!url) { $('resource-image-preview').hidden = true; $('resource-image-empty').hidden = false; return; }
    const img = $('resource-image-preview-img'); img.src = url; img.alt = clean($('resource-image-alt').value || $('resource-title').value, 180);
    img.onerror = () => { $('resource-image-preview').hidden = true; $('resource-image-empty').hidden = false; };
    img.onload = () => { $('resource-image-preview').hidden = false; $('resource-image-empty').hidden = true; };
  }
  function renderList() {
    const query = clean($('resource-list-search').value, 120).toLowerCase();
    const filter = $('resource-list-filter').value;
    const visible = resources.filter(item => (filter === 'all' || item.category === filter) && (!query || [item.title,item.sourceName,item.url,item.summary,...item.tags].join(' ').toLowerCase().includes(query)));
    const list = $('resource-manager-list'); list.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement('div'); empty.className = 'resource-admin-notice';
      empty.textContent = resources.length ? 'No resources match this search.' : 'No resource links yet. Paste an information link above to create your first entry.';
      list.append(empty);
    }
    visible.forEach(item => {
      const row = document.createElement('article'); row.className = 'resource-manager-item';
      const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.src = safeImage(item.image) || 'assets/catalog-ready.svg'; row.append(img);
      const info = document.createElement('div'); info.className = 'item-info';
      const name = document.createElement('b'); name.textContent = item.title; info.append(name);
      const small = document.createElement('small'); small.textContent = `${item.sourceName} · ${item.type} · ${item.active ? 'Published when exported' : 'Hidden'}`; info.append(small);
      const url = document.createElement('small'); url.textContent = item.url; info.append(url); row.append(info);
      const actions = document.createElement('div'); actions.className = 'item-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = 'Edit'; edit.addEventListener('click', () => fillForm(item));
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.textContent = item.active ? 'Hide' : 'Show'; toggle.addEventListener('click', () => { item.active = !item.active; item.updatedAt = new Date().toISOString(); saveDraft(); renderList(); });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'danger'; remove.textContent = 'Delete'; remove.addEventListener('click', () => { if (!confirm(`Delete “${item.title}” from this browser draft?`)) return; resources = resources.filter(r => r.id !== item.id); if (editingId === item.id) resetForm(); saveDraft(); renderList(); });
      actions.append(edit,toggle,remove); row.append(actions); list.append(row);
    });
    $('resource-list-count').textContent = `${visible.length} shown · ${resources.length} total`;
  }
  async function fetchMetadata() {
    const url = validHttps($('resource-url').value);
    if (!url) { showStatus('Enter a valid public HTTPS link. Private, local and non-HTTPS addresses are not supported.', 'error'); return; }
    const button = $('resource-fetch'); button.disabled = true; button.textContent = 'Fetching…';
    showStatus('Reading public page metadata. This may take a few seconds…', 'loading');
    const api = new URL('https://api.microlink.io/'); api.searchParams.set('url', url); api.searchParams.set('meta','true'); api.searchParams.set('screenshot','false'); api.searchParams.set('palette','false'); api.searchParams.set('audio','false'); api.searchParams.set('video','false'); api.searchParams.set('iframe','false');
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(api.toString(), { headers: { Accept: 'application/json' }, signal: controller.signal });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || (payload.status && payload.status !== 'success')) {
        const code = payload.code || payload.data?.code || '';
        if (response.status === 429 || code === 'ERATE') throw new Error('The free metadata service has reached its request limit. Continue by entering details manually.');
        if (code === 'EPROXYNEEDED') throw new Error('This source blocks automated metadata retrieval. The link is still saved in the form; enter the title and summary manually.');
        throw new Error(payload.message || `Metadata service returned HTTP ${response.status}. Enter details manually if needed.`);
      }
      const data = payload.data || {};
      const image = safeImage(data.image?.url || data.image || '');
      const setIfBlank = (id, value) => { const field = $(id); if (!field.value.trim() && value) field.value = clean(value, field.maxLength || 1500); };
      setIfBlank('resource-title', metaText(data.title || data.og?.title));
      setIfBlank('resource-summary', metaText(data.description || data.og?.description));
      setIfBlank('resource-description', metaText(data.description || data.og?.description));
      setIfBlank('resource-source', metaText(data.publisher) || metaText(data.siteName) || metaText(data.author) || new URL(url).hostname.replace(/^www\./,''));
      setIfBlank('resource-image', image);
      setIfBlank('resource-image-alt', metaText(data.image?.alt) || metaText(data.title) || 'Resource cover image');
      setIfBlank('resource-author', metaText(data.author));
      setIfBlank('resource-published', data.date || data.datePublished || '');
      updateImagePreview($('resource-image').value);
      showStatus(`Imported available page details from ${hostLabel(url)}. Review the text and image-use permissions before saving. Missing fields can be entered manually.`, 'success');
    } catch (error) {
      showStatus(error.name === 'AbortError' ? 'The metadata request timed out. This site may be slow or block automated reads. Enter the details manually.' : error.message, 'error');
    } finally { clearTimeout(timeout); button.disabled = false; button.textContent = 'Fetch details'; }
  }
  function saveResource(event) {
    event.preventDefault();
    const url = validHttps($('resource-url').value); const title = clean($('resource-title').value, 160);
    if (!url) { showStatus('A valid HTTPS information link is required.', 'error'); $('resource-url').focus(); return; }
    if (!title) { showStatus('Add a resource title before saving.', 'error'); $('resource-title').focus(); return; }
    const previous = resources.find(item => item.id === editingId);
    const item = normalizeResource({
      id: editingId || makeId(), title, url,
      sourceName: $('resource-source').value,
      summary: $('resource-summary').value,
      description: $('resource-description').value,
      image: $('resource-image').value,
      imageAlt: $('resource-image-alt').value,
      category: $('resource-category').value,
      type: $('resource-type').value,
      tags: $('resource-tags').value,
      author: $('resource-author').value,
      publishedAt: $('resource-published').value,
      affiliate: $('resource-affiliate').checked,
      active: $('resource-active').checked,
      createdAt: previous?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    if (!item) { showStatus('The resource could not be validated. Check its HTTPS URL and title.', 'error'); return; }
    if (previous) resources = resources.map(r => r.id === previous.id ? { ...item, createdAt: previous.createdAt } : r);
    else { if (resources.length >= MAX_RESOURCES) { showStatus(`The local resource limit is ${MAX_RESOURCES}.`, 'error'); return; } resources.unshift(item); }
    saveDraft(); renderList(); resetForm(); showStatus(previous ? 'Resource updated in this browser draft.' : 'Resource added to this browser draft.', 'success');
  }
  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const list = Array.isArray(parsed) ? parsed : parsed.resources;
        if (!Array.isArray(list)) throw new Error('Expected a resources array.');
        const incoming = list.map(normalizeResource).filter(Boolean);
        if (!confirm(`Merge ${incoming.length} valid resource(s) into this browser draft? Matching URLs will be updated.`)) return;
        const map = new Map(resources.map(item => [item.url, item]));
        incoming.forEach(item => map.set(item.url, { ...map.get(item.url), ...item }));
        resources = [...map.values()].slice(0, MAX_RESOURCES); saveDraft(); renderList();
        showStatus(`Imported ${incoming.length} resource(s). Export resources.json and upload it to GitHub to publish.`, 'success');
      } catch (error) { showStatus(`Import failed: ${error.message}`, 'error'); }
    };
    reader.readAsText(file);
  }
  async function loadInitial() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved); if (Array.isArray(draft.resources)) { resources = draft.resources.map(normalizeResource).filter(Boolean); $('resource-draft-status').textContent = `Local browser draft restored · ${resources.length} resource(s)`; renderList(); return; }
      }
    } catch { /* ignore a damaged local draft and try published data */ }
    try {
      const response = await fetch(`${DATA_FILE}?v=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json(); resources = Array.isArray(data.resources) ? data.resources.map(normalizeResource).filter(Boolean) : [];
      $('resource-draft-status').textContent = `Loaded ${resources.length} published resource(s). Changes remain local until exported.`;
    } catch (error) { resources = []; $('resource-draft-status').textContent = `No published resource file loaded (${error.message}). Add links manually or import a backup.`; }
    renderList();
  }
  $('resource-form').addEventListener('submit', saveResource);
  $('resource-fetch').addEventListener('click', fetchMetadata);
  $('resource-image').addEventListener('input', event => updateImagePreview(event.target.value));
  $('resource-image-file').addEventListener('change', async event => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { showStatus('Choose a JPG, PNG or WebP image.', 'error'); return; }
    if (file.size > 12 * 1024 * 1024) { showStatus('Choose an image smaller than 12 MB.', 'error'); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d'); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close?.();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82));
      if (!blob || blob.size > 1_500_000) throw new Error('The optimized image is still too large. Try a smaller photo.');
      const dataUrl = await new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(blob); });
      $('resource-image').value = dataUrl; updateImagePreview(dataUrl);
      showStatus('Image resized and added to this browser draft. Export resources.json to preserve it.', 'success');
    } catch (error) { showStatus(error.message || 'Could not read that image.', 'error'); }
  });
  $('resource-list-search').addEventListener('input', renderList); $('resource-list-filter').addEventListener('change', renderList);
  $('resource-cancel').addEventListener('click', resetForm);
  $('resource-export').addEventListener('click', () => { download(DATA_FILE, JSON.stringify(toExport(), null, 2) + '\n', 'application/json'); showStatus('Downloaded resources.json. Upload it to your GitHub repository root to publish.', 'success'); });
  $('resource-export-csv').addEventListener('click', () => {
    const fields = ['title','url','sourceName','summary','description','image','category','type','tags','author','publishedAt','affiliate','active'];
    const q = value => `"${String(value ?? '').replace(/"/g,'""')}"`;
    const rows = [fields.map(q).join(','), ...resources.map(item => fields.map(field => q(field === 'image' && String(item[field] || '').startsWith('data:') ? '' : (Array.isArray(item[field]) ? item[field].join('; ') : item[field]))).join(','))];
    download('resources.csv', rows.join('\r\n') + '\r\n', 'text/csv;charset=utf-8'); showStatus('Downloaded resources.csv.', 'success');
  });
  $('resource-import').addEventListener('change', event => { const file = event.target.files?.[0]; if (file) importJSON(file); event.target.value = ''; });
  $('resource-clear-draft').addEventListener('click', () => {
    if (!confirm('Clear this browser draft? This does not delete the published resources.json file. Export a backup first if you need it.')) return;
    resources = []; localStorage.removeItem(STORAGE_KEY); resetForm(); renderList(); $('resource-draft-status').textContent = 'Browser draft cleared.'; showStatus('Draft cleared. The published website is unchanged until you upload a new resources.json.', 'success');
  });
  loadInitial();
})();
