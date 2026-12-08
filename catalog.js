(() => {
  const grid=document.querySelector('#gear-grid'); if(!grid) return;
  const search=document.querySelector('#gear-search');
  const filters=[...document.querySelectorAll('[data-filter]')];
  const count=document.querySelector('#result-count');
  const empty=document.querySelector('#no-results');
  let products=[], category=new URLSearchParams(location.search).get('category')||'all';
  const allowed=['camp','field','range','ready'];
  if(!['all',...allowed].includes(category)) category='all';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const deptName={camp:'Camping & Backpacking',field:'Hunting & Field',range:'Shooting Sports Accessories',ready:'Survival & Preparedness'};
  function render(){
    const q=(search?.value||'').trim().toLowerCase();
    const shown=products.filter(p=>p.active!==false&&(category==='all'||p.department===category)&&(!q||[p.name,p.category,p.description,p.retailer,p.department].join(' ').toLowerCase().includes(q)));
    grid.innerHTML=shown.map(p=>{
      const image=p.image||`assets/catalog-${p.department}.svg`;
      const imageHtml=image?`<img loading="lazy" src="${esc(image)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='assets/catalog-${p.department}.svg'">`:'';
      const kind=p.type==='product'?'Product':'Gear collection';
      const price=p.price?`<div class="catalog-price">${esc(p.price)}</div>`:'<div class="catalog-price">See retailer for current price</div>';
      const check=p.checklist?`<div class="catalog-check"><b>Before buying:</b> ${esc(p.checklist)}</div>`:'';
      const cta=p.type==='product'?'View product':'Browse collection';
      return `<article class="catalog-card"><div class="catalog-image">${imageHtml}<span class="catalog-type">${kind}</span></div><div class="catalog-body"><div class="catalog-meta"><span>${esc(deptName[p.department]||'Outdoor')}</span><span>${esc(p.category||'Gear')}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.description||'')}</p>${check}${price}<div class="catalog-actions"><a href="${esc(p.url||'#')}" target="_blank" rel="noopener noreferrer">${cta} <span>↗</span></a></div><small class="catalog-note">${esc(p.retailer||'Retailer link')} · retailer sets final price, stock and shipping</small></div></article>`;
    }).join('');
    if(count) count.textContent=`${shown.length} ${shown.length===1?'listing':'listings'}`;
    if(empty) empty.hidden=shown.length!==0;
    grid.hidden=shown.length===0;
  }
  filters.forEach(btn=>{btn.classList.toggle('active',btn.dataset.filter===category);btn.addEventListener('click',()=>{category=btn.dataset.filter;filters.forEach(b=>b.classList.toggle('active',b===btn));render();});});
  search?.addEventListener('input',render);
  fetch('products.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Catalog could not be loaded');return r.json();}).then(data=>{products=Array.isArray(data)?data:(data.products||[]);render();}).catch(()=>{count.textContent='Catalog file could not load. Check that products.json is in the same folder as shop.html.';grid.innerHTML='';});
})();
