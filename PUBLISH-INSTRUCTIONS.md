# Publish your product changes to GitHub Pages

The product manager saves a private draft in the browser. It cannot change the live GitHub repository by itself.

1. Open `https://dragofire2164.github.io/trail-terrain/manage.html`.
2. Add, edit or hide the products you choose.
3. Click **Export JSON** and save the downloaded `products.json`.
4. Open the [Trail & Terrain GitHub repository](https://github.com/DragoFire2164/trail-terrain) (the manager also has an **Open GitHub** shortcut).
5. Use **Add file → Upload files**.
6. Upload the exported `products.json` into the repository's top-level folder (same level as `index.html`).
7. Confirm it will replace the existing `products.json`, then commit the change.
8. After GitHub Pages deploys the commit, refresh the home page and Gear Index.

Do not upload `products.json` inside a subfolder. The site requests it from the repository root.

## Backups and imports
- Keep each exported JSON file as a backup. It contains product details and uploaded/compressed photos.
- CSV export is for spreadsheet work; embedded photo data is omitted.
- If you switch browsers or computers, import your saved JSON file into the manager. IndexedDB drafts do not sync between devices.

## Troubleshooting
- If the manager says it cannot load `products.json`, confirm the file exists at the repository root and contains valid JSON.
- If changes do not appear, make sure the commit replaced the root `products.json`, wait for the Pages deployment to finish, then hard-refresh the browser.
- If a photo does not appear, use an HTTPS image URL or upload the photo again through the manager.


## Configure help and complaints
1. Open `support-config.js` and set `email` to a real public support inbox you control. Do not use a private personal mailbox unless you intend it to be public.
2. Commit the file.
3. Test `help.html` from a browser with an email app configured. Submit a test, open the email draft, confirm the recipient/subject/body, and press Send.
4. Remember: the form does not send automatically or store submissions on GitHub Pages. See `SUPPORT-SETUP.md`.
