TRAIL & TERRAIN — COMPLETE GITHUB PAGES REBUILD
================================================

This ZIP is a complete repository-root website package. Extract the ZIP and
upload the CONTENTS of this folder to the root of:
https://github.com/DragoFire2164/trail-terrain

It includes:
- All public HTML pages and 404 page
- All CSS, JavaScript and SVG/image assets
- Product manager and multi-retailer affiliate-link importer
- Product catalog renderer (shop and homepage)
- The two products supplied by the site owner in products.json
- Help & complaints page and email handoff code
- Privacy, terms and affiliate disclosures
- Sitemap, robots.txt, web manifest and .nojekyll
- Setup, publishing and data-format documentation

IMPORTANT — PRESERVE THE EXISTING SUPPORT EMAIL
------------------------------------------------
The current public support-config.js in the live GitHub repository was not
available for retrieval when this rebuild was assembled. The ZIP therefore
contains the template support-config.js from the prior source package.

Before deleting/replacing the repository root, save your EXISTING live file:
https://raw.githubusercontent.com/DragoFire2164/trail-terrain/main/support-config.js

After extracting this ZIP, replace the ZIP's support-config.js with that saved
live file. This preserves the support email you already configured. Do NOT
publish the blank template over your working support email.

PRODUCTS
--------
The included products.json contains the two product records supplied by the
owner. Their prices remain blank because no price was supplied. The Amazon
tracking URLs are marked as affiliate links based on the Associates tag in the
URLs. Product links and image URLs have not been invented.

PUBLISH
-------
1. Save your existing support-config.js using the link above.
2. Extract the ZIP.
3. Replace the extracted support-config.js with your saved live copy.
4. Open the GitHub repository and delete the old root files/folders.
5. Upload ALL extracted files and folders, preserving the directory structure.
6. Commit the upload to the main branch.
7. GitHub Pages must deploy from main / (root).
8. Wait for the Pages deployment to complete, then hard-refresh the site.

LIVE PAGES
----------
Storefront: https://dragofire2164.github.io/trail-terrain/
Products:   https://dragofire2164.github.io/trail-terrain/shop.html
Manager:    https://dragofire2164.github.io/trail-terrain/manage.html
Help:       https://dragofire2164.github.io/trail-terrain/help.html

PRODUCT MANAGER LIMITATION
--------------------------
The manager uses browser-local drafts. Export products.json and upload it to
the repository root to publish catalog changes. It does not directly write to
GitHub. Keep private data, passwords and payment information out of this
static site. The site does not process orders or payments.

PRODUCT IMPORTER LIMITATION
---------------------------
Product URL metadata extraction is best-effort. Retailers may block requests,
require approved APIs, or prohibit reuse of product images/descriptions.
Review imported fields and confirm permission to display content before
publishing. Prices and inventory are not automatically kept synchronized.
