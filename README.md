# Trail & Terrain

A static, owner-managed product directory for camping, hunting and field gear, shooting-sports accessories, and survival/preparedness products.

## What this site is
- A product directory, not an online checkout store.
- The catalog starts empty. Only products you add are shown after you publish them.
- No sponsors, affiliate accounts, paid placements, sample products or preselected retailers are included.
- Each listing can contain the exact product name/model, your description, price, image, brand/seller label and direct product URL.
- Checkout, inventory, fulfillment, shipping and returns are handled by the seller linked on each product page.
- The site does not sell firearms, ammunition or weapon components. Shooting sports is limited to general accessories and protective equipment.

## Help & complaints
- `help.html` provides FAQs and a complaint/report form for website issues, incorrect product details, broken links and general feedback.
- Configure a public support email in `support-config.js` before publishing. The form opens an email draft; visitors must review and send it themselves.
- GitHub Pages is static hosting: it cannot receive or store form submissions by itself. See `SUPPORT-SETUP.md`. Retailer orders, payments, shipping, cancellations and refunds must be handled by the seller.

## Manage products
1. Open `manage.html` on the live website.
2. Add/edit products. Drafts are saved in IndexedDB in that browser (with a localStorage fallback).
3. Export `products.json`. This is the complete backup and includes compressed photos uploaded through the manager.
4. Upload the exported `products.json` to the [GitHub repository](https://github.com/DragoFire2164/trail-terrain) root, replacing the previous file, and commit the change.
5. Refresh the public website.

CSV export is provided for spreadsheet editing, but embedded photo data is omitted from CSV. Use JSON to preserve uploaded photos.

## Important limitations
- The manager does not authenticate users or write directly to GitHub. It saves drafts only in the browser where it is used. Anyone can open the public manager page, but their edits stay in their own browser.
- The live site only changes after a user with GitHub repository access uploads/commits `products.json`.
- GitHub Pages does not provide an order database, shopping cart, payment processing or inventory sync.
- Use product photos and descriptions you own or have permission to publish. Verify current product specifications, pricing, availability and seller terms before listing.
