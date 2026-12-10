# Validation report — Trail & Terrain affiliate importer

## Checks completed for this package

- `node --check` run on all first-party JavaScript files.
- Parsed `products.json` and `site.webmanifest` as JSON and `sitemap.xml` as XML.
- Confirmed the starter catalog is empty and contains no sample products or preloaded affiliate links.
- Checked page links, stylesheet references, script references, image assets and static IDs across the HTML pages.
- Reviewed the importer for valid HTTPS URL handling, tracking-query preservation, per-retailer source URLs, the 12-retailer limit, Amazon-specific content handling, import fallback behavior and manual photo upload.
- Verified the manager and public catalog use the same version-2 product fields and per-retailer offer structure.
- Updated the retailer importer to handle Product JSON-LD, Open Graph/page metadata, multiple image candidates, aggregate price ranges and product rating/review metadata when provided by the source page.

## Live-service and browser limits

- Retailer scraping is not guaranteed: a site may block automated reads, expose no product schema or return incomplete/stale information. Import is a convenience, not a product-data guarantee.
- The current Microlink free endpoint is advertised at up to 25 requests/day; service quotas and terms can change.
- Amazon product content is not scraped by this importer. Use only Amazon-approved content/API access in accordance with its current program terms.
- A live external retailer scrape and GitHub Pages deployment were not verified as part of this static package check. Test a few retailer links after publishing and manually review every imported field.

## Publishing and security limits

- The package has not been pushed to GitHub. Upload the extracted package contents to the repository root and commit.
- `manage.html` is a static owner utility without login. Its local draft is stored in the current browser. It is not a secure admin panel. Only repository write access can publish a catalog.
- Export `products.json` and upload it to the repository root to publish product changes.
- The website is a product directory, not checkout software. It does not collect payments, place retailer orders, fulfill products, issue refunds or synchronize retailer inventory.
- Use only product photos, descriptions and data you own or are authorized to republish. Price and availability must be checked with the retailer.
