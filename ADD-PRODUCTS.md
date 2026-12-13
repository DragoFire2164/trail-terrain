# Add a product from retailer and affiliate links

The product manager is designed around one exact item with multiple sellers. Each seller gets its own original product page and its own customer-facing link, so you can compare retailers and preserve different affiliate tracking URLs.

## Add the first retailer

1. Open `manage.html` and select **Add product**.
2. In **Product page to read**, paste the normal product-page URL from the retailer.
3. In **Customer link / affiliate tracking URL**, paste the exact deep link customers should click. This can be an affiliate URL containing tracking parameters. Leave it blank only when the normal product page is also the correct customer link.
4. Select **Fetch details**. The importer attempts to read public page metadata and Product JSON-LD. When available, it can fill the product title, description, product image, brand, model, SKU/MPN/GTIN, category, material, color, size, dimensions, weight, additional specifications, product rating/review count, price, currency, condition, seller and availability.
5. Review everything. Scraped prices and stock are snapshots; confirm them with the retailer. The importer only fills blank product fields so a second retailer's metadata does not overwrite the main product details.
6. Confirm the product photo and description are permitted for reuse. Scraping a page does not grant copyright or affiliate-program permission. Upload your own permitted photo or replace an image you cannot use.
7. Mark **Affiliate / tracking link** when the customer link is an affiliate or tracking URL. Choose the main link and save the product as a draft until it is reviewed.

## Add more retailers for the same exact product

1. Keep the same product open in the editor.
2. Change **Product page to read** to the second retailer's exact item page.
3. Put that retailer's affiliate/deep link in **Customer link / affiliate tracking URL**.
4. Select **Fetch details** again. This adds or updates that retailer's own link row and imports that retailer's price/availability when exposed. It does not overwrite product details already filled from the first retailer.
5. Repeat for other stores. A product supports up to 12 retailer/source links.

Each retailer row stores:
- Retailer name.
- Original product-page URL used to retrieve metadata.
- Customer-facing product/affiliate URL (tracking parameters are preserved).
- Price and date checked.
- Availability note.
- Affiliate/tracking disclosure flag.
- Main-link selection.

The public product card shows the retailer links separately. Affiliate links are labeled, and their anchors use `rel="sponsored nofollow"`.

## What the importer can and cannot retrieve

The importer uses Microlink's public metadata endpoint. Its free tier is currently advertised at up to 25 requests per day; quota and service details can change. Some retailers block automated reads or expose little/no structured product data. A successful request does not guarantee every field is available. The importer does not bypass anti-bot controls. When extraction fails, the product link remains in the editor and you can complete the fields manually or use an approved retailer/affiliate feed.

Amazon product pages are recorded as links, but the importer intentionally does not copy Amazon product photos, descriptions or price data. Use Amazon-approved product content and APIs only when eligible and permitted by the current program terms.

## Publishing

1. Save the product in the manager.
2. Export `products.json`.
3. Upload that JSON file to the root of your GitHub repository, replacing the existing `products.json`, and commit it.
4. Check the live product card and test every retailer link, including the affiliate tracking destination.

The catalog is a directory, not a checkout system. Customers purchase from the retailer. Price and availability are not live feeds. Use only content you own or are licensed/authorized to publish.
