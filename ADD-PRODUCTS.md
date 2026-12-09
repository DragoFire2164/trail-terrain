# Add and manage your own products

## Add a product
1. Open `manage.html` on the live site.
2. Click **Add product**.
3. Enter the exact product name. Include the brand and model in the name when useful.
4. Choose one of the four departments: Camping, Hunting, Shooting Sports Accessories, or Survival.
5. Add a category, model/SKU, factual description and specifications.
6. Enter the displayed price exactly as you want it shown. Leave it blank if unknown.
7. Optionally enter the brand/seller label and the direct HTTPS page for that exact product.
8. Paste an HTTPS image URL or upload a JPG, PNG or WebP image you own or have permission to use. Uploaded images are resized/compressed and kept inside the exported JSON.
9. Choose **Active in catalog** to include the item when you publish, or **Save as draft** to keep it hidden. Check **Feature this product** to put it in the homepage featured area.
10. Click **Save product**. The manager saves a draft in this browser.

## Publish the catalog
1. Click **Export JSON**. The downloaded `products.json` contains all product data and compressed uploaded photos.
2. Open the GitHub repository.
3. Upload `products.json` to the repository root, replacing the existing file.
4. Commit the change.
5. Refresh the live site after GitHub Pages finishes deploying.

## Import and backups
- **Import JSON / CSV** replaces the current browser draft after confirmation. JSON is the full-fidelity backup.
- **Export CSV** is convenient for spreadsheets. Embedded uploaded photos are intentionally omitted from CSV; image URLs are retained.
- Keep a copy of the latest exported `products.json`. Browser drafts are device/browser-specific and are not automatically synced to GitHub.

## Important
- This is a product directory, not a checkout store. A product link sends the customer to the seller's site. Trail & Terrain does not process payment or orders.
- The product manager has no login and does not write to GitHub. Visitors can save edits only in their own browser; only someone with repository access can publish the live catalog. Do not enter passwords, payment information or customer data.
- Only use product images/text you own or have permission to use. Confirm item details, price and availability on the exact product page.
- The catalog is for outdoor equipment and general shooting-sports accessories only. No firearms, ammunition or weapon components.
