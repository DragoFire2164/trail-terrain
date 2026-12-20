# Validation Report — December 20, 2026

## Latest automated result

GitHub Actions workflow: **Validate Trail & Terrain**  
Result: **Passed**  
Run: [50611984378](https://github.com/DragoFire2164/trail-terrain/actions/runs/50611984378)

The successful run checked the repository state at commit `41f13c2a2f6ad3cecfb68fc5784369694af47654`.

- 13 HTML pages checked for local references.
- 6 CSS files checked for local image/font references.
- 11 JavaScript files passed Node syntax checks.
- `products.json` parsed and passed its product ID, department, HTTPS URL, image and affiliate-flag checks.
- 103 product records were found; 102 are active.
- `resources.json` parsed and all 11 resource records passed ID, category and HTTPS URL checks.
- The PWA manifest and sitemap paths were checked.
- All referenced local HTML/CSS files and assets passed the path checks.

## Current catalog notes

- One product remains hidden until its malformed Amazon destination is corrected.
- Amazon product images are currently blank in the data file. Public cards use local department illustrations instead of presenting category art as exact product photos.
- Prices and stock are not live feeds.
- Product-page and marketplace exact-item matching still requires owner review. See `PRODUCT-AUDIT-2026-12-20.md`.

## Not covered by automated validation

The workflow does not prove that GitHub Pages has finished deploying or that every external retailer/resource website is reachable. It does not test email behavior on every device, external checkout, product suitability, or current retailer prices and inventory. Check the live site and seller pages separately before relying on them.

The validation workflow runs on pushes and pull requests targeting `main`, and can be started manually from the Actions tab.
