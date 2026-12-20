# Change log

## December 20, 2026 — resource library, homepage rotation and validation

- Expanded the public Resource Library from one entry to 11 references, adding Arizona Game & Fish, National Park Service, National Weather Service, Arizona interagency fire restrictions, USGS, BLM, FEMA/Ready.gov and Leave No Trace sources.
- Corrected two tracked Amazon offers that were not marked as affiliate links, so their public links receive the affiliate disclosure and sponsored/nofollow attributes.
- Fixed the Gear Index result count so pre-filtered links keep showing the filtered count after catalog load.
- Improved homepage and Gear Index image fallback alt text so local department illustrations are not described as exact product photographs.
- Fixed social-preview references that pointed to a nonexistent PNG instead of the existing SVG, added missing social metadata to Field Notes and Resource Library, and refreshed cached CSS/JavaScript versions.
- Updated the web manifest theme color and owner documentation for the current 103-record catalog, 102 active products and 11 resource entries.
- Removed the canceled scheduled Amazon image refresh workflow and script. Product images remain empty until permitted product images are available; local department illustrations are used as placeholders.
- Added `scripts/validate-site.mjs` and a GitHub Actions workflow to validate HTML/CSS paths, JavaScript syntax, catalog JSON, HTTPS destinations, affiliate flags, the sitemap and web manifest. The validation run passed on the updated policy pages.
- Clarified the About, Privacy and Affiliate Disclosure pages: Amazon product pages are not sent through Microlink, and category illustrations are not exact product photos.
- Hid empty Resource Library topic filters until a resource exists for that topic.

## December 20, 2026 — catalog, assets and code cleanup

- Categorized all 103 product records and added product-family search tags, brand/model metadata where identifiable, accessible image alt text and neutral category-level descriptions where descriptions were missing.
- Added an internal `productResearch` audit record to each listing. 29 records have a manufacturer reference; 73 still need exact marketplace listing/ASIN matching; one malformed product URL was hidden pending repair.
- Added an item-by-item report at `PRODUCT-AUDIT-2026-12-20.md`; no unverified ratings, review counts, safety certifications or live-stock claims were invented.
- Added the missing `assets/` brand, favicon, hero, social-preview and department placeholder artwork used throughout the site.
- Added product-category filtering alongside department, availability, search and sorting on the Gear Index.
- Consolidated homepage YouTube control into the existing external `youtube-embed.js` module, removed duplicate inline player code, and made the sound control wait for player readiness.
- Updated public social-preview and freshness version references.



## Catalog manager refresh

- Rebuilt product editor labels and workflow around exact items chosen by the owner.
- Added model/SKU, featured-homepage toggle, and clear active/hidden listing settings.
- Added CSV import/export alongside full JSON import/export. JSON retains uploaded product photos.
- Added HTTPS validation for product and image links and safer import normalization.
- Added department aliases when importing, unique IDs, import size limits and product count limits.
- Added browser draft persistence through IndexedDB with localStorage fallback and legacy-draft migration support.
- Added compressed image upload, preview and remove-photo control, plus a browser fallback for image decoding.
- Added a homepage product section that displays featured items or the three most recently added visible products.
- Updated the public catalog for search, department filters, exact product links, empty states and active listings only.
- Clarified that the manager is not password-protected, does not write directly to GitHub and does not process orders/payments.
- Removed preset retailer/sponsor assumptions; `products.json` starts empty.

## Reliability and accuracy pass

- Clarified that active/hidden status applies to the current browser draft until the JSON is published.
- Preserved local asset images when editing an existing product without changing its photo.
- Added warnings when imported product/image links are unsafe or unsupported.
- Protected CSV exports from common spreadsheet formula execution and preserved round-trip product text on import.
- Fixed homepage ordering so the newest visible products appear first when no products are featured.
- Added a direct shortcut to the known GitHub repository in the publish panel.
- Added `.nojekyll` for straightforward GitHub Pages static-file publishing.

## Help, complaints and manager usability update
- Added a public Help & Complaints page with FAQ, issue categories, validated complaint report builder, reference number, copy/download controls and optional email-draft handoff.
- Added support inbox configuration through `support-config.js`; it is intentionally blank until the owner enters a real address.
- Added static-hosting disclosure: GitHub Pages does not store complaint submissions; a configured email draft must be reviewed and sent by the visitor.
- Added Help & Complaints links to public navigation and product manager.
- Added manager sorting, product duplication, quick visibility toggles, bulk selection/actions and merge import.
- Added missing-product-link indicators and active-item link counts.
- Added public catalog sorting by name, price and featured/newest.
- Updated privacy, launch and publishing documentation.


## Final completeness pass
- Added direct product-card report links that prefill the Help & Complaints form with the exact product name and seller URL.
- Added stale/future price-check warnings consistently to home and catalog product cards.
- Added a Needs Review filter in the manager for active listings with missing or stale price/availability check dates.
- Fixed CSV round-trip field-name handling for camelCase columns and blank/missing status columns.
- Merge-importing a CSV now preserves existing embedded product photos; replace imports explain that CSV cannot carry embedded images.
- Changed price-check date validation to use the visitor’s local calendar date and reject impossible/future dates.
- Tightened HTTPS URL validation and corrected owner-page crawler handling; the manager remains noindex but is not protected by robots.txt or a login.
- Added a dedicated social-sharing preview image, final publishing quick start and stricter safe-default CSV visibility behavior.

## Affiliate-link importer update

- Link-first product import uses Microlink metadata and Product JSON-LD where available.
- Extracts title, description, image, brand, model, SKU/MPN/GTIN, category, product properties, rating/review information, seller, price and availability where exposed.
- Supports up to 12 retailers per exact product, storing each source page URL separately from its customer-facing affiliate/tracking URL.
- Preserves affiliate tracking query parameters and marks commission links for public disclosure.
- Amazon links are retained but Amazon listing content is not scraped; use authorized Amazon content/API tools.
- Corrected the current free metadata-endpoint quota note to up to 25 requests/day, subject to service changes.

## December 13, 2026 — Missing-price display fix

- Product cards now say `Price not listed` (or `No retailer prices listed`) when no price was entered.
- Price-verification warnings are hidden when no price exists.
- Price review flags in Product Manager only apply when a price is actually entered.
- The same pricing behavior is used on the homepage and product catalog.

## Complete root rebuild bundle

- Consolidated the latest product-display repair, price-display behavior,
  multi-retailer affiliate importer, help/complaints page and manager into one
  clean root-level package.
- Replaced the previous sample/empty product catalog with the two product
  records supplied by the site owner.
- Marked Amazon offers as affiliate links where the Associates tracking tag is
  present; retained blank prices rather than inventing them.
- Added explicit full-reset publishing steps and a warning to preserve the
  existing configured support email file before deleting repository contents.
