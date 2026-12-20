import { readFile, writeFile } from "node:fs/promises";

const PRODUCTS_PATH = "products.json";
const MARKETPLACE = "www.amazon.com";
const PARTNER_TAG = process.env.AMAZON_ASSOCIATES_TAG;
const CLIENT_ID = process.env.AMAZON_CREATORS_CLIENT_ID;
const CLIENT_SECRET = process.env.AMAZON_CREATORS_CLIENT_SECRET;
const CREDENTIAL_VERSION = process.env.AMAZON_CREATORS_CREDENTIAL_VERSION || "3.1";

const TOKEN_ENDPOINTS = {
  "3.1": "https://api.amazon.com/auth/o2/token",
  "3.2": "https://api.amazon.co.uk/auth/o2/token",
  "3.3": "https://api.amazon.co.jp/auth/o2/token"
};

function requireConfiguration() {
  const missing = [];
  if (!CLIENT_ID) missing.push("AMAZON_CREATORS_CLIENT_ID");
  if (!CLIENT_SECRET) missing.push("AMAZON_CREATORS_CLIENT_SECRET");
  if (!PARTNER_TAG) missing.push("AMAZON_ASSOCIATES_TAG");
  if (!TOKEN_ENDPOINTS[CREDENTIAL_VERSION]) {
    throw new Error(`Unsupported credential version "${CREDENTIAL_VERSION}". Use 3.1, 3.2, or 3.3.`);
  }
  if (missing.length) {
    throw new Error(`Missing GitHub Actions secrets: ${missing.join(", ")}. Add them under Settings → Secrets and variables → Actions.`);
  }
}

async function requestJson(url, options, label) {
  const delays = [1000, 2500, 5000];
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(30000)
    });
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { data = { raw }; }

    if (response.ok) return data;
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= delays.length) {
      throw new Error(`${label} failed (${response.status}): ${JSON.stringify(data).slice(0, 1200)}`);
    }
    const retryAfter = Number(response.headers.get("retry-after"));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 30000)
      : delays[attempt];
    console.warn(`${label} returned ${response.status}; retrying in ${delay}ms.`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

async function getAccessToken() {
  const data = await requestJson(TOKEN_ENDPOINTS[CREDENTIAL_VERSION], {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      scope: "creatorsapi::default"
    })
  }, "Amazon Creators API token request");

  if (!data.access_token) throw new Error("Amazon token response did not contain an access_token.");
  return data.access_token;
}

function extractAsin(product) {
  const candidates = [product.url, product.sourceUrl, ...(Array.isArray(product.offers) ? product.offers.map((offer) => offer?.url) : [])];
  for (const value of candidates) {
    const text = String(value || "");
    const match = text.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:[/?]|$)/i);
    if (match) return match[1].toUpperCase();
  }
  return "";
}

function imageUrl(item) {
  const primary = item?.images?.primary || {};
  return primary.large?.url || primary.medium?.url || primary.small?.url || "";
}

function chunks(items, size) {
  const groups = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}

async function getItems(token, asins) {
  return requestJson("https://creatorsapi.amazon/catalog/v1/getItems", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "x-marketplace": MARKETPLACE
    },
    body: JSON.stringify({
      itemIds: asins,
      itemIdType: "ASIN",
      marketplace: MARKETPLACE,
      partnerTag: PARTNER_TAG,
      languagesOfPreference: ["en_US"],
      resources: ["images.primary.large", "images.primary.medium", "images.primary.small"]
    })
  }, `Amazon GetItems (${asins.join(", ")})`);
}

async function main() {
  requireConfiguration();

  const raw = await readFile(PRODUCTS_PATH, "utf8");
  const catalog = JSON.parse(raw);
  if (!Array.isArray(catalog.products)) throw new Error("products.json does not contain a products array.");

  const rows = catalog.products
    .map((product, index) => ({ product, index, asin: extractAsin(product) }))
    .filter(({ product, asin }) => product.active !== false && product.active !== "false" && asin);

  if (!rows.length) {
    console.log("No active Amazon products with a valid ASIN were found. Nothing to refresh.");
    return;
  }

  const token = await getAccessToken();
  const imageByAsin = new Map();
  const groups = chunks(rows, 10);

  for (let i = 0; i < groups.length; i += 1) {
    const batch = groups[i];
    const response = await getItems(token, batch.map((row) => row.asin));
    const items = response.itemResults?.items || response.itemsResult?.items || [];
    for (const item of items) {
      if (item?.asin) imageByAsin.set(String(item.asin).toUpperCase(), imageUrl(item));
    }
    const errors = response.errors || response.itemResults?.errors || [];
    for (const error of errors) {
      console.warn(`Amazon did not return an item: ${error.code || "unknown"} — ${error.message || "no message"}`);
    }
    console.log(`Processed Amazon image batch ${i + 1}/${groups.length}.`);
    if (i < groups.length - 1) await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  const refreshedAt = new Date().toISOString();
  let updated = 0;
  let missing = 0;
  for (const row of rows) {
    const nextImage = imageByAsin.get(row.asin) || "";
    // Clear stale image links when the API no longer returns an image for an ASIN.
    if (row.product.image !== nextImage) updated += 1;
    row.product.image = nextImage;
    if (!nextImage) missing += 1;
  }

  catalog.amazonImageRefresh = {
    provider: "Amazon Creators API",
    marketplace: MARKETPLACE,
    refreshedAt,
    intervalHours: 10,
    activeProductsChecked: rows.length,
    imagesReturned: rows.length - missing,
    imagesUnavailable: missing
  };
  catalog.exportedAt = refreshedAt;

  await writeFile(PRODUCTS_PATH, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    refreshedAt,
    productsChecked: rows.length,
    imagesReturned: rows.length - missing,
    imagesUnavailable: missing,
    imageFieldsChanged: updated
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
