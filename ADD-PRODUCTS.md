# Add products to Trail & Terrain

1. Open your published site and go to `/manage.html`.
2. Choose **Add product**. Fill in the name, department, description, retailer and product link. Add an image URL if you have permission to display that image.
3. Save. The product appears in the dashboard and is saved as a draft in this browser.
4. When ready, choose **Export products.json**.
5. Upload the exported `products.json` to the root of `DragoFire2164/trail-terrain` on GitHub, replacing the old file, then commit.
6. GitHub Pages will update the public catalog after deployment.

## Dashboard controls
- Search by product name, description, category or retailer.
- Filter by department and published/hidden status.
- Edit or delete a listing from its row.
- Import a previously exported `products.json` to restore a catalog draft.
- Choose **Reload published catalog** to discard a local draft and load the current live JSON.

## Important
This is a static GitHub Pages site. The manager cannot write directly to GitHub or upload images by itself. It saves drafts in the current browser and exports a JSON file for you to commit. Prices and inventory must be checked with the retailer. Use only images you're allowed to display. Shooting-sports listings are limited to general accessories and protective equipment; no firearms, ammunition or weapon components.
