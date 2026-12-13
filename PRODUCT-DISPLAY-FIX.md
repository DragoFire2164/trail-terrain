# Trail & Terrain — Product display repair

This patch uses the exact `products.json` catalog supplied by the owner (2 product records).

## What was checked
- JSON parses successfully and contains 2 products.
- Both products are active.
- Departments `range` and `camp` are supported by the Trail & Terrain catalog renderer.
- Both records contain valid HTTPS product links and one retailer offer.
- Both records are accepted by the current `catalog.js` normalizer.
- A local browser-render test produced 2 product cards.

## Files in this patch
- `products.json` — the supplied products, with Amazon affiliate disclosure flags set to true because the links contain `tag=dragofire2164-20`; seller labels and image alt text filled where absent. Prices remain blank because none were supplied.
- `catalog.js` — the product renderer with clearer load/validation errors and an explicit cache-busted data request.
- `shop.html` — references the cache-busted renderer.
- `home-products.js` and `index.html` — homepage product loader and cache-busted reference.
- Other site files and assets are retained from the price-label-fix affiliate-import build to keep a matched deployment set.

## Install
Upload the contents of this folder to the repository root and commit. Keep `support-config.js` from your current live repository if it contains your customer-support email; this package was built from the supplied project snapshot and may not contain the current live email setting.

Then open `/trail-terrain/shop.html` with a hard refresh (Ctrl+Shift+R). The result counter should report `2 products loaded`.
