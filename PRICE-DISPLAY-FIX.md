# Price display behavior

The public product cards distinguish between a missing price and a price that was entered but may be out of date.

- If no product-level price or retailer offer price exists, the card displays **Price not listed** (or **No retailer prices listed** when multiple retailer links exist).
- When no price exists, the storefront does not display price-check or stale-price warnings.
- If a price is entered without a valid recent check date, the card explains that the entered price has not been recently verified.
- If a price and valid check date are supplied, the card shows the date and advises customers to confirm the live price with the seller.
- The Product Manager's review count and review filter do not treat a missing price as a stale price. A missing product link remains a review issue.

Retailer links remain available even when no price is supplied. The site does not invent, estimate, or fetch a price for the listing after it has been saved.
