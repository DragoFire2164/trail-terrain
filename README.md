# Trail & Terrain — static outdoor product directory

A GitHub Pages website where the owner adds the exact product listings they choose. The catalog ships empty. There are no sample products, sponsor blocks, affiliate accounts, paid placements or preselected sellers.

## Start here
- `QUICKSTART.md` — upload the site, configure GitHub Pages and manage products.

## Public pages
- `index.html` — storefront homepage and selected products
- `shop.html` — searchable, filterable gear index
- `guides.html` — outdoor field notes
- `about.html` — how the directory works
- `help.html` — support questions and complaint/report builder; product cards can prefill a report with the exact item
- `privacy.html`, `terms.html`, `disclosure.html` — site policies and link transparency
- `404.html` — custom not-found page
- `assets/social-card.png` — social sharing preview image

## Owner tools
- `manage.html` — product manager (local browser draft; no login and not a secure admin panel)
- `launch-plan.html` — publishing and operating notes (not indexed)

## Product workflow
1. Open `manage.html` on your live site.
2. Add products, images, product URLs, price notes, seller/brand details, availability, condition and tags.
3. Save. The working draft is stored in the browser/device used by the manager.
4. Export `products.json` and keep it as a backup.
5. Upload the exported file to the repository root, replacing the existing `products.json`, then commit. GitHub Pages publishes the new catalog.
6. Use `products-template.csv` for spreadsheet entry. JSON is the complete backup because it preserves compressed uploaded photos.

The product manager has no login and cannot write to GitHub automatically. Hiding `manage.html` from search engines is not access control. Anyone can open the manager page; their edits are saved only in their own browser. Only a person with GitHub repository write access can update the live site.

## Directory limitations
This is not checkout software. Customers leave Trail & Terrain to view/buy from the seller. Trail & Terrain does not collect payments, calculate taxes, handle inventory, fulfill orders, manage cancellations or issue refunds. Product links must go to the exact item page and use HTTPS.

Availability and price are manually entered labels. They are not live inventory or price feeds. Add a price/availability check date and ask visitors to confirm details with the seller. Use only images and text you own or have permission to publish.

## Help & complaints
`help.html` creates a complaint report in the visitor's browser. The owner can set a public inbox in `support-config.js`. The visitor must review and send the email; the site does not transmit or store reports automatically. For real order, payment, warranty or return issues, the customer must contact the seller that accepted their payment.

## Product scope
Camping, backpacking, hunting/field equipment, shooting-sports accessories and preparedness. No firearms, ammunition or weapon components are offered for sale through this directory.
