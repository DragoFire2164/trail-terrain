# Change log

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
