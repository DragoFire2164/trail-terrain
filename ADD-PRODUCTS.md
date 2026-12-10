# Add products in Trail & Terrain

1. Open `manage.html` on your site. It is an owner utility, but it has no login; edits stay in the current browser and do not affect the live catalog by themselves.
2. Click **Add product**.
3. Enter the exact name and choose the correct department.
4. Add category, model/SKU, manufacturer/brand, seller, factual description, verified specs and search tags.
5. Add the exact HTTPS product page. An active listing requires this link; incomplete items can remain drafts.
6. Enter the displayed price and date you last checked the price/availability. Availability is a manually entered note, not a live inventory feed.
7. Upload an image you own or have permission to use, or paste a secure HTTPS image URL. Add alt text for accessibility.
8. Select condition, availability and any neutral shipping note. Seller shipping terms can change; the seller's page is authoritative.
9. Choose Active or Draft and optionally feature it on the homepage. Save.
10. Export `products.json`, keep a backup, upload it to the repository root and commit to publish.

## Editing safely
- Use **Copy** to create a hidden draft of an existing product.
- Use **Hide** to remove a listing from the public catalog without deleting it.
- Use **Delete** only when you want to remove it from the working draft; export the updated catalog to publish the removal.
- Import **Merge** to update matching items; **Replace** first downloads a copy of the current draft.
- JSON preserves uploaded images; CSV is for text/spreadsheet work. Blank or missing Active values import as hidden drafts for safety. Merge-importing a CSV preserves images already attached to matching products. Replacing the full catalog from CSV cannot restore embedded photos; use JSON for a full replacement.

No sponsor or retailer accounts are built in. You enter the exact items, sources, prices and URLs yourself. This is a directory, not checkout software.

## Keeping listings current
- Use the **Needs Review** filter to find active listings whose price/availability check is missing or older than 30 days.
- Recheck exact price, shipping and availability on the seller page before updating the check date.
- Customers can use **Report a listing issue** on a product card; it pre-fills the Help form with that product name and URL.
