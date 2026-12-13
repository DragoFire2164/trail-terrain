# Trail & Terrain Quick Start

## First install

1. Save your existing live `support-config.js` from:
   https://raw.githubusercontent.com/DragoFire2164/trail-terrain/main/support-config.js
2. Extract this package and replace the included `support-config.js` with your saved live file.
3. Upload all extracted contents to the repository root and commit to `main`.
4. In GitHub Pages settings, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Product workflow

1. Open `manage.html` on the published site.
2. Add a product by pasting its retailer product URL.
3. Add a valid affiliate URL for that retailer in its offer entry.
4. Use **Fetch details** where retailer metadata is accessible.
5. Review title, photo, description, brand, model, price and offer URL; correct anything inaccurate.
6. Save, export `products.json`, and upload that file to the repository root.
7. Commit the change. The homepage and gear index read the same root `products.json`.

## Current catalog

The included `products.json` contains the two products supplied by the owner. Both are active and have valid HTTPS retailer URLs. Prices are intentionally blank and display as **Price not listed** / **No retailer prices listed**.

## Important limits

- Browser-local manager drafts are not live until exported and committed to GitHub.
- The static GitHub Pages site does not process payments, orders, refunds or customer accounts.
- Retailer metadata import is best-effort; some stores block browser-side extraction.
- Only republish product images/descriptions when the retailer or rights holder permits it.
