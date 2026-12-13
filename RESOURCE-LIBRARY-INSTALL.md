# Add the Resource Library tab to Trail & Terrain

This is an **add-on patch** for the existing `trail-terrain` GitHub Pages repository. It is not a full-site replacement. Do not delete the repository or upload this ZIP as a ZIP file.

## Install the patch

1. Extract this ZIP on your computer.
2. Open the extracted `trail-terrain-resource-library-patch` folder.
3. Open the existing repository: <https://github.com/DragoFire2164/trail-terrain>.
4. Choose **Add file → Upload files**.
5. Upload the extracted files and folders, keeping the folder structure flat at the repository root.
6. Commit the changes to the `main` branch.

The patch adds `resources.html`, `resources-manager.html`, `resources.js`, `resources-manager.js`, `resources.css` and `resources.json`, adds a **Resources** tab to the existing site navigation, links the resource manager from the product manager sidebar, and updates the sitemap.

## Important: files deliberately not included

This patch does **not** replace or delete `products.json`, `support-config.js`, `github-freshness.js`, your images, stylesheets, product catalog scripts or existing product manager scripts. Your current products, support email configuration and hidden GitHub freshness checker remain in place.

## Use the new tab

- Public information library: `https://dragofire2164.github.io/trail-terrain/resources.html`
- Resource link manager: `https://dragofire2164.github.io/trail-terrain/resources-manager.html`

In the manager, paste an HTTPS information link and choose **Fetch details**. It imports available public title, description, image, publisher, author and date metadata. Review the fields, choose a department and type, add tags, and save. Add an original summary or upload an image you are allowed to use when metadata is missing.

Click **Export resources.json**, then upload that one file to the repository root and commit it. This publishes the links in the public Resources tab. Product data remains in `products.json` and is not mixed with the information library.

## Important limits

- Public metadata extraction is best-effort. Some sites block requests or omit details. Manual entry always remains available.
- Only use text and images you have permission to republish. Linking to the original page does not grant image or text reuse rights.
- Mark a link as an affiliate link when you may earn a commission; it will be labeled on the public card.
- Resource drafts are stored in the current browser and do not sync between devices. Export JSON for backup and publishing.
- The manager has no sign-in or server-side database. Keep its URL private; only a person with repository write access can publish the exported data to GitHub Pages.
