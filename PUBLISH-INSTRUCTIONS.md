# Publish Trail & Terrain updates

## Publish product changes
1. Open `https://dragofire2164.github.io/trail-terrain/manage.html`.
2. Add/edit products. Save to the local browser draft.
3. Click **Export products.json**. Keep a copy as a backup.
4. Click **Upload to GitHub** in the manager (or open the repository upload page).
5. Upload `products.json` at the repository root, replacing the existing file. Do not put it in a subfolder.
6. Commit the change. Wait for the Pages deployment to complete, then hard-refresh the home and Gear Index pages.

## Publish website updates
Upload all files and folders in this package to the repository root, keeping the directory structure intact. `index.html`, `products.json`, `styles.css`, and the JavaScript files belong beside one another. Keep the `assets/` directory.

## Backups and imports
- `products.json` is the complete backup and includes embedded uploaded photos.
- CSV is for spreadsheet editing. Embedded photos are omitted from CSV. Merge-importing a CSV preserves the photo already stored on a matching product; replacing the catalog with CSV cannot restore embedded photos, so use JSON for a full replacement.
- Import mode **Replace** downloads a backup of the current draft before replacing it; **Merge** updates matches and adds new items.
- Browser drafts do not sync between browsers or devices.

## GitHub Pages settings
Use **Deploy from a branch**, branch `main`, folder `/ (root)`, unless the repository has intentionally been configured differently.

## Support setup
Set a public support email in `support-config.js` before inviting people to submit complaints. The form prepares a mail draft; the visitor must send it. GitHub Pages does not store submissions. The complaint report should not be used for retailer orders, refunds or payment disputes.

## Troubleshooting
- If the catalog does not load, check that the root `products.json` is valid JSON.
- If products are missing, confirm their `active` value is `true` and each has a valid HTTPS `url`.
- If an uploaded photo is missing, re-upload it and export JSON again; CSV does not preserve embedded photos.
- If the manager shows an old local draft, use **Reload published catalog** only after exporting a backup; it discards that browser's unexported edits.
- This manager is not protected by a login. Do not treat its page URL or `noindex` setting as access control.
