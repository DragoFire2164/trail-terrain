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

## Add products from multiple retailer and affiliate links

1. Open Product Manager and choose **Add product**.
2. Paste the clean retailer item URL into **Product page to read**.
3. Paste the exact affiliate/deep link into **Customer link / affiliate tracking URL**. Leave it blank only when the normal product URL is also the customer-facing link.
4. Select **Fetch details**. Supported pages may fill the exact product name, description, main image, brand, model, SKU/MPN/GTIN, category, specifications, source-page rating/review metadata, price and availability.
5. Verify the imported information and rights to use photos/text before saving. Unsupported or blocked pages remain editable manually.
6. For another store selling the same exact item, repeat the import with that store's product URL and its own affiliate link. Each source is kept in a separate retailer row; up to 12 are supported per item.
7. Mark commission links as affiliate/tracking links. The public listing labels them and shows a separate button for each retailer.
8. Save, export `products.json`, upload it to the repository root and commit to publish.

The free Microlink metadata endpoint is currently advertised at up to 25 requests/day. Extraction is not guaranteed; some retailers restrict automated access or do not expose product data. Amazon product content is not scraped by this importer—use Amazon-approved content/API tools. Scraping is not permission to republish a retailer's image or text. Review and verify every imported field.


## Support configuration

Before inviting complaints, add a real public support email to `support-config.js` and commit that file. The Help form prepares a `mailto:` email draft for the visitor to review and send; GitHub Pages does not store or transmit the report. Until a support email is configured, visitors can copy or download their report only.

## Limitations

- The Product Manager has no login. `noindex` is not access control. Product drafts are local to the browser/device, and only a GitHub collaborator can publish changes.
- This is a product directory, not an online checkout. It does not accept payments, manage orders, ship products, issue refunds or synchronize stock.
- Product price and availability are manually checked notes, not live feeds.
- Add only products and images you have permission to publish. Shooting-sports listings are accessories/protective equipment only; do not list firearms, ammunition or weapon components.


## Importing products and adding affiliate links

- Open Product Manager and paste the publicly accessible product page into the link importer.
- If your affiliate platform gives you a different tracking URL, put that in the separate customer-link field. The customer-facing URL is preserved as entered, including tracking parameters.
- Review title, description, image, model/SKU, price and availability. The importer reads publicly exposed metadata and Product JSON-LD; it cannot guarantee fields the retailer does not publish.
- Under Retailer & Affiliate Sources, add several retailer URLs for the same item. Mark each link as affiliate when it may earn a commission. Choose the primary link.
- Use only retailer images/descriptions that the retailer or affiliate program permits you to republish. Imported metadata is not a content license.
- The free Microlink metadata service currently provides a limited daily request quota. Some domains may block automated fetching.

### Retailer-specific restriction
For Amazon product pages, this importer only adds the retailer link and does not copy Amazon product photos, descriptions or price data. Use Amazon-approved content tools and assets under the current Associates policies. For other retailers, use their permitted product data feeds or content permissions; a public page being readable does not grant reuse rights.
