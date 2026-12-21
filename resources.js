(() => {
  'use strict';
  const DATA_URL = 'resources.json';
  const grid = document.getElementById('resources-grid');
  if (!grid) return;
  const search = document.getElementById('resource-search');
  const sort = document.getElementById('resource-sort');
  const count = document.getElementById('resources-count');
  const empty = document.getElementById('resources-empty');
  const filters = [...document.querySelectorAll('[data-resource-filter]')];
  const categories = {
    all: 'All resources',
    camping: 'Camping',
    navigation: 'Navigation',
    hunting: 'Hunting & field',
    'shooting-safety': 'Shooting safety',
    preparedness: 'Preparedness & go-bags',
    'first-aid': 'First aid & training',
    equipment: 'Equipment care',
    other: 'Other'
  };
  let resources = [];
  let activeFilter = 'all';
  const safeUrl = (value) => {
    try { const url = new URL(String(value || '')); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const safeImage = (value) => { const v = String(value || '').trim(); if (/^data:image\/(?:png|jpe?g|webp);base64,/i.test(v) && v.length <= 5_000_000) return v; return safeUrl(v); };
  const text = (value, max = 1000) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
  const dateLabel = (value) => {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };
  function makeCard(item) {
    const card = document.createElement('article'); card.className = 'resource-card';
    const cover = document.createElement('div'); cover.className = 'resource-cover';
    const mark = document.createElement('span'); mark.className = 'resource-cover-mark'; mark.textContent = 'T&T'; cover.append(mark);
    const imageUrl = safeImage(item.image);
    if (imageUrl) { const img = document.createElement('img'); img.src = imageUrl; img.alt = text(item.imageAlt || item.title, 160); img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.addEventListener('error', () => img.remove(), { once: true }); cover.append(img); }
    card.append(cover);
    const body = document.createElement('div'); body.className = 'resource-body';
    const meta = document.createElement('div'); meta.className = 'resource-meta';
    const type = document.createElement('span'); type.className = 'resource-type'; type.textContent = text(item.type || 'Reference', 50);
    const date = document.createElement('span'); date.textContent = dateLabel(item.publishedAt || item.updatedAt || item.createdAt);
    meta.append(type, date); body.append(meta);
    const title = document.createElement('h2'); title.textContent = text(item.title, 160); body.append(title);
    const summary = document.createElement('p'); summary.textContent = text(item.summary || item.description, 380); body.append(summary);
    const tags = Array.isArray(item.tags) ? item.tags.slice(0, 6).map(t => text(t, 35)).filter(Boolean) : [];
    if (tags.length) { const tagRow = document.createElement('div'); tagRow.className = 'resource-tags'; tags.forEach(tag => { const span = document.createElement('span'); span.textContent = tag; tagRow.append(span); }); body.append(tagRow); }
    const source = document.createElement('div'); source.className = 'resource-source';
    const iconUrl = safeImage(item.sourceIcon);
    if (iconUrl) { const icon = document.createElement('img'); icon.src = iconUrl; icon.alt = ''; icon.loading = 'lazy'; icon.addEventListener('error', () => icon.remove(), { once: true }); source.append(icon); }
    const sourceText = document.createElement('span'); sourceText.textContent = text(item.sourceName || (() => { try { return new URL(item.url).hostname.replace(/^www\./, ''); } catch { return 'External resource'; } })(), 100); source.append(sourceText);
    if (item.affiliate === true) { const disclosure = document.createElement('span'); disclosure.className = 'resource-affiliate-label'; disclosure.textContent = 'Affiliate link'; source.append(disclosure); } body.append(source);
    const linkUrl = safeUrl(item.url);
    if (linkUrl) { const link = document.createElement('a'); link.className = 'resource-open'; link.href = linkUrl; link.target = '_blank'; link.rel = item.affiliate === true ? 'noopener noreferrer sponsored nofollow' : 'noopener noreferrer'; link.textContent = 'Open resource ↗'; body.append(link); }
    card.append(body); return card;
  }
  function render() {
    const q = text(search?.value, 120).toLowerCase();
    let visible = resources.filter(item => {
      if (item.active === false) return false;
      if (activeFilter !== 'all' && item.category !== activeFilter) return false;
      const haystack = [item.title, item.summary, item.description, item.sourceName, item.type, ...(item.tags || [])].join(' ').toLowerCase();
      return !q || haystack.includes(q);
    });
    if (sort?.value === 'title') visible.sort((a,b) => text(a.title).localeCompare(text(b.title)));
    else visible.sort((a,b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
    grid.replaceChildren(...visible.map(makeCard));
    if (count) count.textContent = `${visible.length} resource${visible.length === 1 ? '' : 's'}${resources.length !== visible.length ? ` · ${resources.length} published total` : ''}`;
    if (empty) {
      empty.hidden = visible.length > 0;
      const message = empty.querySelector('[data-resource-empty-message]');
      if (message) message.textContent = resources.length && !visible.length
        ? 'No resources match these filters. Clear the search or choose another topic.'
        : 'No information links have been published yet. The resource library is ready for manuals, official guidance, maps, tutorials and useful reference articles.';
    }
    grid.hidden = visible.length === 0;
  }
  filters.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.resourceFilter || 'all';
    filters.forEach(b => { const active = b === button; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
    render();
  }));
  search?.addEventListener('input', render); sort?.addEventListener('change', render);
  fetch(`${DATA_URL}?v=${Date.now()}`, { cache: 'no-store' }).then(response => {
    if (!response.ok) throw new Error(`Resource file returned HTTP ${response.status}`); return response.json();
  }).then(data => {
    if (!Array.isArray(data.resources)) throw new Error('resources.json does not contain a resources array');
    resources = data.resources.filter(item => item && item.active !== false && text(item.title) && safeUrl(item.url));
    // Hide topic buttons that currently have no published resources.
    // The button reappears automatically as soon as a resource is added for that category.
    filters.forEach(button => {
      const category = button.dataset.resourceFilter || 'all';
      button.hidden = category !== 'all' && !resources.some(item => item.category === category);
    });
    if (activeFilter !== 'all' && !resources.some(item => item.category === activeFilter)) activeFilter = 'all';
    const selectedButton = filters.find(button => (button.dataset.resourceFilter || 'all') === activeFilter);
    filters.forEach(button => button.setAttribute('aria-pressed', String(button === selectedButton)));
    render();
  }).catch(error => {
    resources = []; render();
    if (empty) { empty.hidden = false; const p = empty.querySelector('[data-resource-empty-message]'); if (p) p.textContent = `The resource directory could not load its data file (${error.message}). Check that resources.json is in the repository root.`; }
    if (count) count.textContent = 'Resource data unavailable';
  });
})();
