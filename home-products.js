(() => {
  'use strict';
  const root = document.querySelector('#home-products');
  if (!root) return;
  const status = document.querySelector('#home-products-status');
  const DEPARTMENTS = { camp: 'Camping & Backpacking', field: 'Hunting & Field', range: 'Shooting Sports Accessories', ready: 'Survival & Preparedness' };
  const AVAILABILITY = { check: 'Check seller for current availability', 'in-stock': 'Marked in stock · verify with seller', 'out-of-stock': 'Marked out of stock', preorder: 'Pre-order · verify with seller', discontinued: 'Discontinued' };
  const CATEGORY_PHOTOS = {
    camp: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1000&q=82',
    field: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=82',
    range: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1000&q=82',
    ready: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1000&q=82'
  };
  const aliases = { camp: 'camp', camping: 'camp', 'camping & backpacking': 'camp', field: 'field', hunting: 'field', 'hunting & field': 'field', range: 'range', 'shooting sports': 'range', ready: 'ready', survival: 'ready', preparedness: 'ready' };
  const safeURL = (value) => { try { const url = new URL(String(value || '')); return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : ''; } catch { return ''; } };
  const safeImage = (value) => { const text = String(value || '').trim(); if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(text)) return text; const ext = safeURL(text); if (ext) return ext; return /^(?:assets|images)\/[a-z0-9._/-]+$/i.test(text) && !text.includes('..') ? text : ''; };
  const node = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
  function displayDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '';
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime()) || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  }
  function isStale(value) {
    if (!displayDate(value)) return true;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return date > today || (Date.now() - date.getTime()) > 30 * 24 * 60 * 60 * 1000;
  }
  function card(product) {
    const item = node('article', 'catalog-card catalog-card-enhanced');
    const imageWrap = node('div', 'catalog-image');
    const img = node('img');
    const fallbackImage = `assets/catalog-${product.department}.svg`;
    const productImage = safeImage(product.image);
    img.loading = 'lazy'; img.decoding = 'async';
    img.alt = productImage
      ? (product.imageAlt || product.name)
      : DEPARTMENTS[product.department] + ' category photo; illustrative only, not a photograph of ' + product.name + '.';
    img.src = productImage || CATEGORY_PHOTOS[product.department] || fallbackImage;
    img.addEventListener('error', () => {
      img.onerror = null;
      img.src = fallbackImage;
      img.alt = `${DEPARTMENTS[product.department]} category illustration; product photo unavailable.`;
    }, { once: true });
    imageWrap.append(img, node('span', 'catalog-type', product.featured ? 'Featured gear' : 'Selected product'));
    const body = node('div', 'catalog-body');
    const meta = node('div', 'catalog-meta'); meta.append(node('span', '', DEPARTMENTS[product.department]), node('span', '', product.category || 'Gear'));
    body.append(meta, node('h3', '', product.name), node('p', '', product.description || 'See the seller’s page for current details and specifications.'));
    const info = [product.brand ? `Brand: ${product.brand}` : '', product.model ? `Model: ${product.model}` : '', product.seller ? `Seller: ${product.seller}` : ''].filter(Boolean);
    if (info.length) body.append(node('small', 'catalog-note', info.join(' · ')));
    if (product.checklist) body.append(node('p', 'catalog-specs', product.checklist));
    body.append(node('span', `catalog-availability availability-${product.availability}`, AVAILABILITY[product.availability] || AVAILABILITY.check));
    if (product.condition && product.condition !== 'unspecified') body.append(node('small', 'catalog-note', `Condition: ${{ new: 'New', used: 'Used', refurbished: 'Refurbished' }[product.condition] || 'Not specified'}`));
    const pricedOffers = (product.offers || []).filter((offer) => String(offer.price || '').trim());
    const hasAnyPrice = Boolean(String(product.price || '').trim()) || pricedOffers.length > 0;
    const priceText = product.offers?.length > 1
      ? (pricedOffers.length ? 'Compare listed retailer prices below' : 'No retailer prices listed')
      : (String(product.price || '').trim() || pricedOffers[0]?.price || 'Price not listed');
    body.append(node('div', 'catalog-price', priceText));
    // Only show verification messaging when a price is actually shown.
    if (hasAnyPrice) {
      const offerChecksFresh = pricedOffers.length > 0
        ? pricedOffers.every((offer) => !isStale(offer.priceCheckedAt || product.priceCheckedAt))
        : !isStale(product.priceCheckedAt);
      const lastChecked = displayDate(product.priceCheckedAt);
      if (pricedOffers.length && offerChecksFresh) body.append(node('small', 'catalog-note', 'Listed retailer prices have recent check dates. Confirm the live price with each seller.'));
      else if (pricedOffers.length) body.append(node('small', 'catalog-note catalog-note-warning', 'Listed retailer prices may have changed. Confirm current prices with each seller.'));
      else if (lastChecked && offerChecksFresh) body.append(node('small', 'catalog-note', `Price last checked ${lastChecked}. Confirm the live price with the seller.`));
      else body.append(node('small', 'catalog-note catalog-note-warning', 'A price is listed but has not been recently verified. Confirm with the seller.'));
    }
    if (product.shippingNote) body.append(node('small', 'catalog-note', `Shipping note: ${product.shippingNote}`));
    const actions = node('div', 'catalog-actions');
    const offers = product.offers?.length ? product.offers : (product.url ? [{ retailer: product.seller || 'Retailer', url: product.url, price: product.price, affiliate: false }] : []);
    offers.slice(0, 12).forEach((offer) => {
      const link = node('a', 'catalog-offer-link', `Shop at ${offer.retailer || 'retailer'} ↗`);
      link.href = safeURL(offer.url); link.target = '_blank';
      link.rel = offer.affiliate ? 'sponsored nofollow noopener noreferrer' : 'noopener noreferrer';
      if (offer.price) link.append(node('span', 'offer-price-label', offer.price));
      if (offer.priceCheckedAt) link.append(node('small', 'offer-price-date', `Checked ${displayDate(offer.priceCheckedAt) || 'date not verified'}`));
      if (offer.affiliate) link.append(node('small', 'offer-affiliate-note', 'Affiliate link'));
      actions.append(link);
    });
    if (offers.length > 1) actions.prepend(node('small', 'offers-heading', 'Compare retailers'));
    const report = node('a', 'catalog-report-link', 'Report a listing issue');
    const reportParams = new URLSearchParams({ type: 'Incorrect product information', product: product.name, url: product.url });
    report.href = `help.html?${reportParams.toString()}#complaint-form`;
    actions.append(report); body.append(actions);
    item.append(imageWrap, body); return item;
  }
  fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' })
    .then((response) => { if (!response.ok) throw new Error(`Catalog unavailable (${response.status}).`); return response.json(); })
    .then((data) => {
      const list = Array.isArray(data) ? data : data?.products;
      if (!Array.isArray(list)) throw new Error('Catalog file format is invalid.');
      const active = list.filter((p) => p && typeof p === 'object' && p.active !== false && p.active !== 'false' && p.active !== 0 && p.status !== 'draft' && String(p.name || p.title || '').trim())
        .map((p) => {
          const offersRaw = Array.isArray(p.offers) ? p.offers : (Array.isArray(p.affiliateLinks) ? p.affiliateLinks : []);
          const offers = offersRaw.map((offer) => ({ retailer: String(offer?.retailer || offer?.seller || offer?.label || ''), url: safeURL(offer?.url || ''), price: String(offer?.price || ''), priceCheckedAt: String(offer?.priceCheckedAt || ''), affiliate: offer?.affiliate === true || offer?.affiliate === 'true' || offer?.affiliate === 1, primary: offer?.primary === true || offer?.primary === 'true' || offer?.primary === 1 })).filter((offer) => offer.url);
          const legacy = safeURL(p.url || p.productUrl || '');
          if (!offers.length && legacy) offers.push({ retailer: String(p.seller || p.retailer || 'Retailer'), url: legacy, price: String(p.price || ''), affiliate: false, primary: true });
          const primary = offers.find((offer) => offer.primary) || offers[0];
          if (primary) offers.forEach((offer) => { offer.primary = offer === primary; });
          return { ...p, offers, url: primary?.url || legacy, name: String(p.name || p.title || '').trim(), department: aliases[String(p.department || 'camp').toLowerCase()] || '', availability: ['check','in-stock','out-of-stock','preorder','discontinued'].includes(p.availability) ? p.availability : 'check', condition: ['new','used','refurbished','unspecified'].includes(p.condition) ? p.condition : 'unspecified', priceCheckedAt: String(p.priceCheckedAt || '').trim(), shippingNote: String(p.shippingNote || '').trim(), imageAlt: String(p.imageAlt || '').trim() };
        })
        .filter((p) => DEPARTMENTS[p.department] && (p.url || p.offers.length));
      if (active.length) {
        const departments = Object.keys(DEPARTMENTS);
        const buckets = Object.fromEntries(departments.map((department) => [
          department,
          active.filter((p) => p.department === department).sort((a, b) =>
            Number(Boolean(b.featured)) - Number(Boolean(a.featured))
          )
        ]));
        // Shuffle within each department, while keeping explicitly featured items first.
        for (const department of departments) {
          const featuredItems = buckets[department].filter((p) => p.featured);
          const regularItems = buckets[department].filter((p) => !p.featured);
          const shuffle = (items) => {
            for (let i = items.length - 1; i > 0; i -= 1) {
              const j = Math.floor(Math.random() * (i + 1));
              [items[i], items[j]] = [items[j], items[i]];
            }
            return items;
          };
          buckets[department] = [...shuffle(featuredItems), ...shuffle(regularItems)];
        }
        const rotation = [];
        let offset = 0;
        while (departments.some((department) => buckets[department][offset])) {
          departments.forEach((department) => {
            if (buckets[department][offset]) rotation.push(buckets[department][offset]);
          });
          offset += 1;
        }

        const pageSize = 4;
        const pageCount = Math.ceil(rotation.length / pageSize);
        let page = 0;
        let manuallyPaused = false;
        const rotationMs = 8000;
        const controls = node('div', 'home-product-controls');
        const previous = node('button', 'home-rotation-button', '← Previous');
        const pause = node('button', 'home-rotation-button home-rotation-pause', 'Ⅱ Pause');
        const next = node('button', 'home-rotation-button', 'Next →');
        const counter = node('span', 'home-rotation-count', '');
        previous.type = pause.type = next.type = 'button';
        previous.setAttribute('aria-label', 'Show previous products');
        next.setAttribute('aria-label', 'Show next products');
        pause.setAttribute('aria-pressed', 'false');
        counter.setAttribute('aria-live', 'polite');
        controls.append(previous, counter, pause, next);
        root.after(controls);

        const setPausedLabel = () => {
          pause.textContent = manuallyPaused ? '▶ Resume' : 'Ⅱ Pause';
          pause.setAttribute('aria-label', manuallyPaused ? 'Resume automatic product rotation' : 'Pause automatic product rotation');
          pause.setAttribute('aria-pressed', String(manuallyPaused));
        };
        const render = () => {
          const start = page * pageSize;
          const shown = rotation.slice(start, start + pageSize);
          root.replaceChildren(...shown.map(card));
          const end = Math.min(start + shown.length, rotation.length);
          counter.textContent = `Showing ${start + 1}–${end} of ${rotation.length} products · Set ${page + 1} of ${pageCount}`;
          status.textContent = 'A rotating selection from all active products, balanced across the four departments.';
          previous.disabled = pageCount < 2;
          next.disabled = pageCount < 2;
          pause.disabled = pageCount < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        };
        const move = (direction) => {
          page = (page + direction + pageCount) % pageCount;
          render();
        };
        previous.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));
        pause.addEventListener('click', () => {
          manuallyPaused = !manuallyPaused;
          setPausedLabel();
        });
        controls.addEventListener('mouseenter', () => { controls.dataset.hovered = 'true'; });
        controls.addEventListener('mouseleave', () => { delete controls.dataset.hovered; });
        root.addEventListener('mouseenter', () => { root.dataset.hovered = 'true'; });
        root.addEventListener('mouseleave', () => { delete root.dataset.hovered; });
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const autoRotate = () => {
          if (manuallyPaused || document.hidden || root.dataset.hovered === 'true' ||
              controls.dataset.hovered === 'true' || root.contains(document.activeElement) ||
              controls.contains(document.activeElement) || reduceMotion.matches) return;
          move(1);
        };
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) render();
        });
        window.setInterval(autoRotate, rotationMs);
        render();
        setPausedLabel();
      } else {
        const placeholder = node('div', 'empty-catalog');
        placeholder.append(node('span', 'eyebrow', 'YOUR PRODUCT CATALOG'), node('h2', '', 'Your selected gear will appear here.'), node('p', '', 'The product catalog is being prepared. Check the Gear Index for updates.'));
        root.replaceChildren(placeholder); status.textContent = 'Only products entered by the site owner are displayed.';
      }
    })
    .catch((error) => {
      status.textContent = 'The selected products could not be loaded.';
      const notice = node('div', 'empty-catalog');
      notice.append(node('span', 'eyebrow', 'CATALOG UNAVAILABLE'), node('h2', '', 'Products are temporarily unavailable.'), node('p', '', `${error.message} Please visit the Gear Index or try again later.`));
      root.replaceChildren(notice);
    });
})();
