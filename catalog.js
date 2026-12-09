(() => {
  const grid=document.querySelector('#gear-grid'); if(!grid)return;
  const search=document.querySelector('#gear-search'),filters=[...document.querySelectorAll('[data-filter]')],count=document.querySelector('#result-count'),empty=document.querySelector('#no-results');
  let products=[],category=new URLSearchParams(location.search).get('category')||'all';
  const allowed=['camp','field','range','ready']; if(!['all',...allowed].includes(category))category='all';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dept={camp:'Camping & Backpacking',field:'Hunting & Field',range:'Shooting Sports Accessories',ready:'Survival & Preparedness'};
  function render(){
    const q=(search?.value||'').trim().toLowerCase();
    const shown=products.filter(p=>p.active!==false&&(category==='all'||p.department===category)&&(!q||[p.name,p.category,p.description,p.brand,p.department].join(' ').toLowerCase().includes(q)));
    grid.innerHTML=shown.map(p=>{
      const img=p.image||`assets/catalog-${p.department||'camp'}.svg`;
      const price=p.price?`<div class="catalog-price">${esc(p.price)}</div>`:'<div class="catalog-price">Price not listed</div>';
      const link=p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">View exact product <span>↗</span></a>`:`<span class="catalog-no-link">Product link not added</span>`;
      const specs=p.checklist?`<div class="catalog-check"><b>Details:</b> ${esc(p.checklist)}</div>`:'';
      const brand=p.brand?`<small class="catalog-note">Brand / seller: ${esc(p.brand)}</small>`:'';
      const model=p.model?`<small class="catalog-note">Model / SKU: ${esc(p.model)}</small>`:'';
      return `<article class="catalog-card"><div class="catalog-image"><img loading="lazy" src="${esc(img)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='assets/catalog-${esc(p.department||'camp')}.svg'"><span class="catalog-type">Specific product</span></div><div class="catalog-body"><div class="catalog-meta"><span>${esc(dept[p.department]||'Outdoor')}</span><span>${esc(p.category||'Gear')}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.description||'')}</p>${specs}${price}<div class="catalog-actions">${link}</div>${brand}${model}</div></article>`;
    }).join('');
    if(count)count.textContent=`${shown.length} ${shown.length===1?'product':'products'}`;
    if(empty){empty.hidden=shown.length!==0;empty.innerHTML='<div class="empty-catalog"><span class="eyebrow">YOUR PRODUCT CATALOG</span><h2>No products added yet.</h2><p>Open the product manager to add the exact items you want to feature. No sponsors or preset products are included.</p><a class="button" href="manage.html">Add your first product ↗</a></div>';}
    grid.hidden=shown.length===0;
  }
  filters.forEach(b=>{b.classList.toggle('active',b.dataset.filter===category);b.addEventListener('click',()=>{category=b.dataset.filter;filters.forEach(x=>x.classList.toggle('active',x===b));render();});});
  search?.addEventListener('input',render);
  fetch('products.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{products=Array.isArray(data)?data:(data.products||[]);render();}).catch(()=>{if(count)count.textContent='Could not load products.json. Check that it is in the website root.';});
})();