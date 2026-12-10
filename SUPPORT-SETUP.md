# Help & Complaints setup

The new `help.html` page includes FAQs and a complaint form. Because this site is hosted as a static GitHub Pages website, the form cannot store or receive submissions by itself.

## Configure the support inbox

1. Choose a public customer-support email address.
2. Open `support-config.js`.
3. Replace the empty value in `email: ''` with the address, for example `email: 'support@example.com'`.
4. Commit and publish the file with the rest of the website.
5. Test the form using an email account you control. Confirm that the user's email app opens, that the subject/body are correct, and that pressing Send delivers the message.

Product cards include a “Report a listing issue” link that pre-fills the product name and exact product URL in the Help form. The form uses a `mailto:` link. It does not send automatically, guarantee delivery, or store complaints in a dashboard. The visitor must have an email app configured and press Send. If reliable web form intake and a complaint management inbox are needed, connect a form provider or backend after reviewing its privacy policy and any fees.

## Complaint handling boundaries

Trail & Terrain is a product directory, not the merchant. The linked seller handles checkout, payments, orders, delivery, cancellations, warranties and refunds. The complaint form should be used for website problems, incorrect listings, broken links and general feedback. Shoppers with order issues should contact the seller that accepted their payment.

Do not request or collect card numbers, passwords, government ID numbers or other sensitive information in the form.
