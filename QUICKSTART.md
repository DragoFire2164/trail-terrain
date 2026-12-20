# Trail & Terrain Quick Start

## Current site

- 103 product records: 102 active and one hidden until its broken destination is corrected.
- Four departments: Camping & Backpacking, Hunting & Field, Shooting Sports Accessories, and Survival & Preparedness.
- The homepage rotates four active products every eight seconds, with Previous, Next and Pause controls.
- The Resource Library contains 11 references, including official Arizona and federal resources.
- Product photos are not currently embedded. Cards use local department illustrations until an exact product photo may be published under the applicable rights and affiliate-program terms.

## First install or full replacement

1. Save the existing configured `support-config.js` from the live repository before replacing any files:
   https://raw.githubusercontent.com/DragoFire2164/trail-terrain/main/support-config.js
2. Extract the site files and restore that saved `support-config.js` in the repository root.
3. Upload the files to the root of the repository and commit to branch `main`.
4. In GitHub Pages settings, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Add or change products

1. Open `manage.html` on the published site.
2. Choose **Add product** or edit an existing record.
3. Paste the exact product page URL. Add the customer-facing affiliate link as the retailer offer URL, preserving its tracking parameters.
4. Complete and review the exact product name, brand, model, category, description, tags and permitted image.
5. For Amazon links, the importer saves the link but does not copy Amazon product descriptions, prices or images from the page. Enter permitted details manually or use an approved Amazon data source if your account is eligible.
6. Save the browser draft, export `products.json`, upload it to the repository root and commit.

The public homepage and Gear Index both read the root `products.json`. Browser drafts are local to the device and do not publish until the exported file is committed.

## Update the Resource Library

1. Open `resources-manager.html`.
2. Paste an official reference, manual, map or useful guide URL.
3. Review the title, publisher, summary and source link; write an original short summary rather than copying protected page text.
4. Choose a category and resource type, save, export `resources.json`, and commit it to the repository root.

## Important limits

- GitHub Pages is a static site. It does not process payments, orders, returns, customer accounts or live inventory.
- Prices and availability shown in the catalog are manually entered or imported snapshots, not live feeds. Visitors should confirm current details with the seller.
- Product photos, descriptions and other retailer-supplied content may be republished only when the relevant rights holder or affiliate program permits it.
- The product manager and resource manager store drafts in the visitor's browser. They are not secure login-protected admin systems.
- The public support email is in `support-config.js`; never put passwords or API secrets in that file.
