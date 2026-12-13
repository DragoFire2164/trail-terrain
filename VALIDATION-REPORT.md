# Validation Report — Complete Rebuild

This report describes checks performed on the files included in this archive.

- ZIP directory is rooted correctly (no enclosing project folder).
- Product JSON parses and contains the two product records supplied by the owner.
- Both product records are active, have supported department codes and HTTPS product URLs.
- Amazon Associate tracking tag `dragofire2164-20` is present in both offer URLs and those offers are marked as affiliate links.
- Prices remain blank; no prices were fabricated.
- Every local HTML/CSS/JS/SVG asset reference was checked for an existing target.
- All JavaScript files pass `node --check`.
- HTML files have matching parser-visible document structure and unique IDs.
- Sitemap XML and web manifest parse successfully.
- Archive integrity check passes.

Not verified in this environment: live GitHub Pages deployment, retailer-side
metadata extraction for every retailer, email-client behavior on every device,
and payment/checkout (not part of this static catalog site).

Support email note: the configured live `support-config.js` could not be
retrieved. Preserve the copy already in the user's GitHub repository when
performing the clean replacement.
