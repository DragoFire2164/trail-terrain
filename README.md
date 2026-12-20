# Trail & Terrain — static outdoor product directory

A GitHub Pages outdoor product directory with 103 product records across camping/backpacking, hunting/field, shooting-sports accessories and preparedness. At the December 20, 2026 catalog audit, 102 listings are active and one is temporarily hidden until its broken customer URL is corrected. The site has no sponsor placements or paid placements; listings and affiliate links are owner-managed.

## Start here
- `QUICKSTART.md` — upload the site, configure GitHub Pages and manage products.

## Public pages
- `index.html` — storefront homepage and selected products
- `shop.html` — searchable gear index with department and product-category filters
- `guides.html` — outdoor field notes
- `about.html` — how the directory works
- `help.html` — support questions and complaint/report builder; product cards can prefill a report with the exact item
- `privacy.html`, `terms.html`, `disclosure.html` — site policies and link transparency
- `404.html` — custom not-found page
- `assets/social-card.svg` — social sharing preview image; `assets/` also contains the logo, favicon, hero and department fallback artwork

## Owner tools
- `manage.html` — product manager (local browser draft; no login and not a secure admin panel)
- `launch-plan.html` — publishing and operating notes (not indexed)

## Product workflow
1. Open `manage.html` on your live site.
2. Add products by pasting a product page URL into the Link-first import panel. The manager uses Microlink's metadata API to attempt to retrieve page title, description, image, publisher and any Product JSON-LD exposed by the page. You can also enter everything manually.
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

## Automatic Amazon image refresh

The repository includes a GitHub Actions workflow that requests fresh product-image links directly from the Amazon Creators API. It runs on a ten-hour schedule (00:00, 10:00 and 20:00 UTC) and can also be started manually from the Actions tab. It updates only image links in `products.json`; it does not change product names, descriptions, prices, affiliate links, categories or tags.

### One-time setup

1. Confirm your Associates account is enrolled in the US marketplace and has access to the Amazon Creators API.
2. In this repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add these three secrets:
   - `AMAZON_CREATORS_CLIENT_ID` — your Creators API credential ID.
   - `AMAZON_CREATORS_CLIENT_SECRET` — your Creators API credential secret.
   - `AMAZON_ASSOCIATES_TAG` — your US tracking ID, currently `dragofire2164-20`.
4. Under **Settings → Secrets and variables → Actions → Variables**, optionally add `AMAZON_CREATORS_CREDENTIAL_VERSION` with the credential version shown in Associates Central. For North America credentials this is normally `3.1`; the workflow defaults to `3.1`.
5. Open **Actions → Refresh Amazon product images → Run workflow** for the first refresh.

The client ID and secret are used only by the server-side GitHub Actions runner. Do not put them in HTML, JavaScript, `products.json`, or any public repository file. The script asks Amazon for batches of up to ten ASINs and clears an image link when Amazon no longer returns an image for that item. The store falls back to its local department placeholder in that case.

**Important:** GitHub Actions cannot successfully refresh until the three repository secrets are added and the Creators API account is approved. The workflow uses Amazon's official API only; it does not scrape Amazon product pages or use another image source.
