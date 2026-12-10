# Trail & Terrain — GitHub Pages quick start

## Publish this website package

1. Download and extract the ZIP on your computer.
2. Open the repository upload page: https://github.com/DragoFire2164/trail-terrain/upload/main
3. Upload the **contents** of the extracted folder, keeping the `assets/` folder intact. Do not upload only the ZIP or the outer folder.
4. Commit the changes to `main`.
5. In the repository, open **Settings → Pages** and confirm **Deploy from a branch**, `main`, and `/ (root)`.
6. After the Pages deployment completes, open the website and hard-refresh with `Ctrl + F5`.

The root of the repository must contain `index.html`, `products.json`, `styles.css`, the JavaScript files and the `assets/` folder.

## Main pages

- Storefront: https://dragofire2164.github.io/trail-terrain/
- Gear index: https://dragofire2164.github.io/trail-terrain/shop.html
- Product manager: https://dragofire2164.github.io/trail-terrain/manage.html
- Help & complaints: https://dragofire2164.github.io/trail-terrain/help.html

## Add and publish products

1. Open the Product Manager in the same browser/device each time.
2. Add the exact item, photo, factual description, seller, price note, availability note and direct HTTPS product link.
3. Save. This creates a browser-local draft; it does not alter the public site.
4. Export `products.json` and keep a backup.
5. Upload that file to the repository root, replacing the existing `products.json`, then commit.
6. The homepage and Gear Index read the published `products.json` file.

For CSV spreadsheets, use **Merge** if you want to update matching items while preserving uploaded photos. CSV cannot contain embedded photos; use JSON for full backups and full catalog replacements.

## Support configuration

Before inviting complaints, add a real public support email to `support-config.js` and commit that file. The Help form prepares a `mailto:` email draft for the visitor to review and send; GitHub Pages does not store or transmit the report. Until a support email is configured, visitors can copy or download their report only.

## Limitations

- The Product Manager has no login. `noindex` is not access control. Product drafts are local to the browser/device, and only a GitHub collaborator can publish changes.
- This is a product directory, not an online checkout. It does not accept payments, manage orders, ship products, issue refunds or synchronize stock.
- Product price and availability are manually checked notes, not live feeds.
- Add only products and images you have permission to publish. Shooting-sports listings are accessories/protective equipment only; do not list firearms, ammunition or weapon components.
