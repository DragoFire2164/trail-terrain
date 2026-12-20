# Publish Trail & Terrain to GitHub Pages

## Preserve your working support address first

Download the existing configured file before replacing the repository:
https://raw.githubusercontent.com/DragoFire2164/trail-terrain/main/support-config.js

Use that file to replace the ZIP's `support-config.js` after extracting. This
keeps the support email that is already on your live site.

## Full clean replacement

1. Download and extract the complete ZIP.
2. Restore the saved `support-config.js` into the extracted root.
3. Open https://github.com/DragoFire2164/trail-terrain
4. Delete the old files and folders from the repository root (or upload the
   new files as replacements if you are not doing a clean reset).
5. Upload every file and folder from the extracted package. Do not upload the
   outer ZIP or an enclosing folder. `index.html`, `products.json`, and all
   root HTML files must be at repository root.
6. Commit to branch `main`.
7. Open repository Settings → Pages. Set source to **Deploy from a branch**,
   branch `main`, folder `/ (root)`.
8. Wait for the Pages workflow to finish. Then hard-refresh with Ctrl+Shift+R.

## Verify after publishing

- `/` — home page
- `/shop.html — searchable gear index (102 active listings)
- `/manage.html` — product manager
- `/help.html` — help & complaints
- `/resources.html` — curated public information library
- `/products.json` — should return a JSON object with `products` array
- `/resources.json` — should return a JSON object with `resources` array
- `/support-config.js` — should show your configured public support address;
  do not share passwords or private credentials in this public file.

## Publishing new products

Use the manager to save products, export `products.json`, upload it to the
repository root, and commit. GitHub Pages is static; it does not sync local
browser drafts automatically.
