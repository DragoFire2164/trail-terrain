(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'tt-my-products-draft-v3';
  const depts = { camp:'Camping', field:'Hunting & Field', range:'Shooting Sports', ready:'Survival' };
  let products = [], dirty = false, departmentFilter = 'all', selectedImage = '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const notify = (message, kind='success') => { $('status-text').textContent=message; $('status').className=`manager-alert ${kind}`; $('status').hidden=false; };
  const persist = () => { try { localStorage.setItem(KEY,JSON.stringify(products)); dirty=true; } catch { notify('Browser storage is full. Export your products now. Try smaller photos.','error'); } updateStats(); };
  const money = value => value ? esc(value) : '<span class="price-empty">Not entered</span>';
  function visibleProducts(){
    const term=$('search-products').value.trim().toLowerCase(), status=$('status-filter').value;
    return products.filter(p=>{const hay=[p.name,p.description,p.category,p.brand,p.department,p.model].join(' ').toLowerCase();return (departmentFilter==='all'||p.department===departmentFilter)&&(status==='all'||(status==='published'?p.active!==false:p.active===false))&&(!term||hay.includes(term));});
  }
  function updateStats(){ $('stat-total').textContent=products.length; $('stat-published').textContent=products.filter(p=>p.active!==false).length; $('stat-hidden').textContent=products.filter(p=>p.active===false).length; $('count-all').textContent=products.length; $('stat-depts').textContent=new Set(products.map(p=>p.department).filter(Boolean)).size; }
  function draw(){
    const filtered=visibleProducts();
    $('product-list').innerHTML=filtered.map(p=>{
      const image=p.image||`assets/catalog-${p.department||'camp'}.svg`, statusClass=p.active===false?'hidden':'published', statusText=p.active===false?'Draft':'Visible';
      return `<tr><td><div class="table-product"><img src="${esc(image)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(p.category||'Product')}${p.model?' · '+esc(p.model):''} · ${esc(p.id)}</small></div></div></td><td><span class="department-pill ${esc(p.department)}">${esc(depts[p.department]||'Outdoor')}</span></td><td class="price-cell">${money(p.price)}</td><td class="retailer-cell">${esc(p.brand||'—')}</td><td><span class="status-pill ${statusClass}"><i></i>${statusText}</span></td><td><div class="row-actions"><button class="row-action edit" data-edit="${esc(p.id)}" type="button">Edit</button><button class="row-action delete" data-delete="${esc(p.id)}" type="button" aria-label="Delete ${esc(p.name)}">Delete</button></div></td></tr>`;
    }).join('');
    $('empty-state').hidden=filtered.length!==0; $('results-label').textContent=`Showing ${filtered.length} of ${products.length} products`;
    $('product-list').querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>editProduct(b.dataset.edit)));
    $('product-list').querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>deleteProduct(b.dataset.delete)));
    updateStats();
  }
  function openDialog(){ $('product-dialog').showModal(); document.body.classList.add('dialog-open'); }
  function closeDialog(){ $('product-dialog').close(); document.body.classList.remove('dialog-open'); }
  function resetForm(){
    $('product-form').reset(); $('edit-id').value=''; selectedImage='';
    $('dialog-title').textContent='Add a product'; $('save-product').innerHTML='Save product <span>→</span>';
    $('image-preview').innerHTML='<div class="preview-placeholder"><span>▧</span><b>Product photo</b><small>Upload a photo or paste an image URL</small></div>';
  }
  function setPreview(src){
    const safe=src||`assets/catalog-${$('department').value||'camp'}.svg`;
    $('image-preview').innerHTML=`<img src="${esc(safe)}" alt="Product image preview" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="preview-error" style="display:none">Image preview unavailable</div>`;
  }
  function imagePreview(){ if(selectedImage) setPreview(selectedImage); else setPreview($('image').value.trim()); }
  async function compressImage(file){
    if(!file || !file.type.startsWith('image/')) throw new Error('Choose a JPG, PNG or WebP image.');
    if(file.size>8*1024*1024) throw new Error('Photo must be smaller than 8 MB.');
    const url=URL.createObjectURL(file);
    try {
      const img=new Image(); img.src=url; await img.decode();
      const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/jpeg',0.78);
    } finally { URL.revokeObjectURL(url); }
  }
  function editProduct(id){
    const p=products.find(x=>x.id===id); if(!p)return;
    $('edit-id').value=p.id; $('name').value=p.name||''; $('department').value=p.department||'camp'; $('category').value=p.category||''; $('model').value=p.model||'';
    $('description').value=p.description||''; $('checklist').value=p.checklist||''; $('price').value=p.price||''; $('brand').value=p.brand||p.retailer||''; $('url').value=p.url||'';
    $('image').value=p.image&&!p.image.startsWith('data:')&&!p.image.startsWith('assets/')?p.image:'';
    selectedImage=p.image&&p.image.startsWith('data:')?p.image:''; $('active').value=String(p.active!==false);
    $('dialog-title').textContent='Edit product'; $('save-product').innerHTML='Save changes <span>→</span>'; imagePreview(); openDialog();
  }
  function formData(){
    const name=$('name').value.trim(), url=$('url').value.trim(), imageUrl=$('image').value.trim();
    if(url&&!/^https:\/\//i.test(url)) throw new Error('Product link must start with https://');
    if(imageUrl&&!/^https:\/\//i.test(imageUrl)) throw new Error('Image URL must start with https://');
    const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const id=$('edit-id').value||`${slug}-${Date.now().toString(36)}`;
    return {id,name,department:$('department').value,category:$('category').value.trim(),model:$('model').value.trim(),description:$('description').value.trim(),checklist:$('checklist').value.trim(),price:$('price').value.trim(),brand:$('brand').value.trim(),url,image:selectedImage||imageUrl||`assets/catalog-${$('department').value}.svg`,active:$('active').value==='true',featured:false};
  }
  function deleteProduct(id){const p=products.find(x=>x.id===id);if(!p||!confirm(`Delete “${p.name}” from your product list?`))return;products=products.filter(x=>x.id!==id);persist();draw();notify('Product deleted from this browser draft. Export products.json to publish.');}
  function downloadCatalog(){const blob=new Blob([JSON.stringify(products,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='products.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('products.json downloaded. Upload it to the root of your GitHub repository and commit.');}
  async function importCatalog(file){if(!file)return;try{const data=JSON.parse(await file.text()),list=Array.isArray(data)?data:data.products;if(!Array.isArray(list))throw new Error('No product list found.');products=list.map(p=>({...p,brand:p.brand||p.retailer||'',type:'product'}));persist();draw();notify(`Imported ${products.length} products into this browser.`);}catch(e){notify(`Import failed: ${e.message}`,'error');}$('import-json').value='';}
  async function loadPublished(){if(dirty&&!confirm('Replace this browser draft with the published products.json?'))return;try{const r=await fetch(`products.json?refresh=${Date.now()}`,{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();products=Array.isArray(data)?data:(data.products||[]);localStorage.removeItem(KEY);dirty=false;draw();notify('Published product list reloaded.');}catch{notify('Could not reload online products.json. Use Import JSON to load it from your files.','error');}}
  $('product-form').addEventListener('submit',e=>{e.preventDefault();try{const p=formData(),i=products.findIndex(x=>x.id===p.id);if(i>=0)products[i]=p;else products.unshift(p);persist();draw();closeDialog();resetForm();notify('Product saved in this browser. Export products.json to publish it.');}catch(err){notify(err.message,'error');}});
  $('open-add').addEventListener('click',()=>{resetForm();openDialog();}); $('empty-add').addEventListener('click',()=>{resetForm();openDialog();});
  $('cancel-edit').addEventListener('click',()=>{closeDialog();resetForm();}); $('close-dialog').addEventListener('click',()=>{closeDialog();resetForm();});
  $('product-dialog').addEventListener('click',e=>{if(e.target===$('product-dialog')){closeDialog();resetForm();}});
  $('image').addEventListener('input',()=>{selectedImage='';imagePreview();}); $('department').addEventListener('change',imagePreview);
  $('image-file').addEventListener('change',async e=>{try{selectedImage=await compressImage(e.target.files[0]);$('image').value='';imagePreview();notify('Photo added. It will be included in products.json when you export.');}catch(err){notify(err.message,'error');e.target.value='';}});
  $('search-products').addEventListener('input',draw); $('status-filter').addEventListener('change',draw);
  document.querySelectorAll('[data-department]').forEach(b=>b.addEventListener('click',()=>{departmentFilter=b.dataset.department;document.querySelectorAll('[data-department]').forEach(x=>x.classList.toggle('active',x===b));draw();}));
  $('download-json').addEventListener('click',downloadCatalog); $('import-json').addEventListener('change',e=>importCatalog(e.target.files[0])); $('reload-live').addEventListener('click',loadPublished); $('dismiss-status').addEventListener('click',()=>$('status').hidden=true);
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){$('search-products').focus();}if(e.key==='Escape'&&$('product-dialog').open){closeDialog();resetForm();}});
  async function init(){try{const draft=localStorage.getItem(KEY);if(draft){products=JSON.parse(draft);dirty=true;notify('Your saved browser draft was restored. Export products.json to publish your changes.');}else{const r=await fetch('products.json',{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();products=Array.isArray(data)?data:(data.products||[]);notify('No products are preloaded. Add the exact products you choose.');}}catch{products=[];notify('Could not load products.json. Import it or check the website files.','error');}draw();}
  init();
})();