# Trail & Terrain website

A responsive static gear-guide and retailer referral website for camping, backpacking, hunting, shooting-sports accessories and outdoor preparedness.

## Files
- `index.html` — homepage
- `shop.html` — dynamic catalog rendered from `products.json`
- `manage.html` — browser-based product manager
- `products.json` — product and category data; add/edit entries here or use the manager
- `catalog.js` — catalog renderer and search/filter behavior
- `manage.js` — product editor, import/export
- `styles.css` — design and responsive layout
- `assets/` — logo, hero and category artwork

## Add a product
Open `manage.html`, add/edit products, download `products.json`, then upload that file to the root of the GitHub repository and commit it. Full instructions are in `ADD-PRODUCTS.md`.

## Static hosting note
This is GitHub Pages-compatible. The manager cannot write directly to GitHub because the site has no backend or GitHub credentials. It exports the catalog file for you to commit.

## Product policy
No firearms, ammunition or weapon components. Shooting-sports listings are limited to general accessories and protective/safety equipment. Retailer checkout, prices, stock, shipping and returns are controlled by linked retailers.
