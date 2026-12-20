# Trail & Terrain — static outdoor product directory

A GitHub Pages outdoor product directory with 103 product records across camping/backpacking, hunting/field, shooting-sports accessories and preparedness. At the December 20, 2026 catalog audit, 102 listings are active and one is temporarily hidden until its broken customer URL is corrected. The site has no sponsor placements or paid placements; listings and affiliate links are owner-managed.

## Start here
- `QUICKSTART.md` — upload the site, configure GitHub Pages and manage products.

## Public pages
- `index.html` — storefront homepage and selected products
- `shop.html` — searchable gear index with department and product-category filters
- `guides.html` — outdoor field notes
- `resources.html` — public reference library with official Arizona and federal sources
- `about.html` — how the directory works
- `help.html` — support questions and complaint/report builder; product cards can prefill a report with the exact item
- `privacy.html`, `terms.html`, `disclosure.html` — site policies and link transparency
- `404.html` — custom not-found page
- `assets/social-card.svg` — social sharing preview image; `assets/` also contains the logo, favicon, hero and department fallback artwork

## Owner tools
- `manage.html` — product manager (local browser draft; no login and not a secure admin panel)
- `resources-manager.html` — resource library editor (local browser draft; export `resources.json` to publish)
- `launch-plan.html` — publishing and operating notes (not indexed)

## Product workflow
1. Open `manage.html` on your live site.
2. Add products by pasting a product page URL into the Link-first import panel. For supported non-Amazon pages, the manager attempts to read public page metadata and Product JSON-LD. Amazon links are saved as customer-facing links; Amazon product text, prices and images are not copied by this page importer. Use manually entered permitted details or an approved Amazon data source if eligible.
3. Add multiple retailer/source links to the same product. Paste the exact customer-facing affiliate/tracking URL for each retailer, name the retailer, enter its price if verified, and mark affiliate links so the public card labels them and uses sponsored/nofollow link attributes.
4. Review every imported field before saving. Scraping does not grant rights to reuse photos or descriptions. Retailers may block extraction, omit fields or expose incomplete/outdated information; use permitted affiliate feeds/content and verify every listing manually.
5. Save. The working draft is stored in IndexedDB in the browser/device used by the manager.
6. Export `products.json` and keep it as a backup.
7. Upload the exported file to the repository root, replacing the existing `products.json`, then commit. GitHub Pages publishes the new catalog.
8. Use `products-template.csv` for spreadsheet entry. JSON is the complete backup because it preserves compressed uploaded photos and multiple retailer links.

The product manager has no login and cannot write to GitHub automatically. Use it only in a private browser on a device you control; it is an owner tool, not a secure admin panel. Hiding `manage.html` from search engines is not access control. Anyone can open the manager page; their edits are saved only in their own browser. Only a person with GitHub repository write access can update the live site.

## Directory limitations
This is not checkout software. Customers leave Trail & Terrain to view/buy from the seller. Trail & Terrain does not collect payments, calculate taxes, handle inventory, fulfill orders, manage cancellations or issue refunds. Product links must go to the exact item page and use HTTPS.

Availability and price are manually entered labels or values imported from publicly available page metadata at import time. They are not live inventory or price feeds. The link importer uses Microlink's public free metadata endpoint, currently advertised at up to 25 requests per day. Quotas and API behavior can change. The package does not place private API keys in public front-end code. If you need an authenticated plan or higher quota, put credentials behind a private server-side proxy rather than adding them to GitHub Pages JavaScript. Some sites block automated extraction or hide fields; do not bypass a block. Import is a convenience, not a guarantee of complete or correct data. Add a price/availability check date and ask visitors to confirm details with each seller. Use only images and text you own or have permission to publish. A product can have up to 12 `offers`, each containing `retailer`, optional original-page `sourceUrl`, customer-facing `url`, optional `price`, `priceCheckedAt`, `affiliate`, `primary` and `availability` fields. The top-level `url` remains a backwards-compatible primary link.

## Catalog research status
The live `products.json` has categories and search tags for every record. The December 20, 2026 product audit recorded manufacturer reference links for 29 entries; 73 still require manual exact-item/seller matching; one malformed Amazon destination is hidden. A manufacturer page can confirm a product family, but it does not prove the current Amazon offer is the same model, bundle or variant. See `PRODUCT-AUDIT-2026-12-20.md` for the full item-by-item status. Prices and stock are not live feeds.

## Help & complaints
`help.html` creates a complaint report in the visitor's browser. The owner can set a public inbox in `support-config.js`. The visitor must review and send the email; the site does not transmit or store reports automatically. For real order, payment, warranty or return issues, the customer must contact the seller that accepted their payment.

## Product scope
Camping, backpacking, hunting/field equipment, shooting-sports accessories and preparedness. No firearms, ammunition or weapon components are offered for sale through this directory.

## Product imagery

Product cards use locally stored department illustrations whenever an item photo is not available. These are category placeholders, not photographs of the exact item. Amazon product imagery is not copied into the public catalog through page scraping; use only product content and images permitted by the current Associates program or an approved feed/API.

## Resource library
The public Resource Library contains 11 references on Arizona hunting rules, wildlife viewing, desert hiking, weather hazards, fire restrictions, topographic maps, public-land camping, emergency kits and low-impact outdoor practices. Use `resources-manager.html` to add a reference, export `resources.json`, and commit it to the repository root. Write original summaries and use only images/text that may be republished.

## Automated validation
GitHub Actions runs `scripts/validate-site.mjs` on pushes and pull requests to `main`. It checks local page and asset references, JavaScript syntax, product and resource JSON structure, IDs, categories, HTTPS destinations, affiliate flags, the web manifest and sitemap paths. A pass does not replace live deployment or retailer-page checks.
