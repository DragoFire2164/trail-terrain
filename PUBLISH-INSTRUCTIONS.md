# Publish your product changes

The product manager is a static website tool. It cannot write directly into GitHub.

1. Open `manage.html` on your site.
2. Add or edit your specific products.
3. Select **Export products.json**.
4. Open your GitHub repository.
5. Upload the exported `products.json` to the repository's root directory, replacing the old file.
6. Commit the changes.
7. Refresh `shop.html` after GitHub Pages updates.

The manager autosaves a draft only in the browser where you used it. Keep your exported `products.json` as a backup.
