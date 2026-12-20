# Publish Trail & Terrain to GitHub Pages

## Normal updates

The site is published from the repository root on branch `main`. Changes committed to `main` are picked up by GitHub Pages automatically.

For ordinary product or resource updates:
1. Make the changes in the relevant source file or JSON data file.
2. Commit the updates to `main`.
3. Check the GitHub Actions **Validate Trail & Terrain** run.
4. Open the live page and hard-refresh with Ctrl+Shift+R if an older cached version appears.

## Full replacement only

Before a complete file replacement, preserve the existing configured support address:

https://raw.githubusercontent.com/DragoFire2164/trail-terrain/main/support-config.js

1. Save the live `support-config.js` file.
2. Upload the replacement site files to the repository root. Do not upload an enclosing folder.
3. Restore the saved `support-config.js` in the root.
4. Commit to branch `main`.
5. In Settings → Pages, confirm the source is **Deploy from a branch**, branch `main`, folder `/ (root)`.

Do not delete and replace the repository for normal updates.

## Verify after publishing

- `/` — homepage and rotating selected-product section
- `/shop.html` — searchable Gear Index (102 active listings)
- `/guides.html` — Field Notes
- `/resources.html` — Resource Library (11 references)
- `/manage.html` — product manager
- `/resources-manager.html` — resource manager
- `/help.html` — Help & Complaints
- `/products.json` — product data object
- `/resources.json` — resource data object
- `/support-config.js` — public support contact configuration; never place passwords or API secrets in this file

## Publishing products and resources

The product and resource managers save drafts in the current browser. Export the relevant JSON file, upload it to the repository root, and commit it to publish. Local drafts do not sync to GitHub automatically.

Product prices and availability are not live feeds. Amazon listing content is not copied by the page importer; only use Amazon product text, prices and images when authorized under the applicable Associates program and approved data methods.
