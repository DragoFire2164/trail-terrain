import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const ROOT = process.cwd();
const SITE_BASE = "https://dragofire2164.github.io/trail-terrain/";
const DEPARTMENTS = new Set(["camp", "field", "range", "ready"]);
const RESOURCE_CATEGORIES = new Set(["camping", "navigation", "hunting", "shooting-safety", "preparedness", "equipment", "other"]);
const errors = [];
const warnings = [];

async function walk(directory = "") {
  const full = path.join(ROOT, directory);
  const entries = await readdir(full, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const relative = path.posix.join(directory.replaceAll(path.sep, "/"), entry.name);
    if (entry.isDirectory()) result.push(...await walk(relative));
    else if (entry.isFile()) result.push(relative);
  }
  return result;
}

function isHttps(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function localTarget(rawValue, sourceFile) {
  const raw = String(rawValue || "").trim();
  if (!raw || raw.startsWith("#") || /^(?:data:|mailto:|tel:|javascript:|blob:|https?:|\/\/)/i.test(raw)) return null;
  let url;
  try {
    url = new URL(raw, `https://local.invalid/${sourceFile}`);
  } catch {
    return null;
  }
  let pathname = decodeURIComponent(url.pathname);
  pathname = pathname.replace(/^\/trail-terrain\//, "").replace(/^\/+/, "");
  if (!pathname || pathname.endsWith("/")) pathname += "index.html";
  return path.posix.normalize(pathname);
}

function checkLocalReference(raw, sourceFile, files, kind) {
  const target = localTarget(raw, sourceFile);
  if (!target) return;
  if (target === ".." || target.startsWith("../") || path.posix.isAbsolute(target)) {
    errors.push(`${sourceFile}: ${kind} escapes the site root: ${raw}`);
    return;
  }
  if (!files.has(target)) errors.push(`${sourceFile}: missing local ${kind}: ${raw} → ${target}`);
}

async function main() {
  const files = new Set(await walk());
  const htmlFiles = [...files].filter(file => file.endsWith(".html"));
  const cssFiles = [...files].filter(file => file.endsWith(".css"));
  const jsFiles = [...files].filter(file => /\.(?:js|mjs|cjs)$/.test(file));

  for (const htmlFile of htmlFiles) {
    const html = await readFile(path.join(ROOT, htmlFile), "utf8");
    const attributes = /\b(?:href|src|poster)=["']([^"']+)["']/gi;
    let match;
    while ((match = attributes.exec(html))) checkLocalReference(match[1], htmlFile, files, "HTML reference");
  }

  for (const cssFile of cssFiles) {
    const css = await readFile(path.join(ROOT, cssFile), "utf8");
    const urls = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
    let match;
    while ((match = urls.exec(css))) checkLocalReference(match[2], cssFile, files, "CSS asset");
  }

  for (const jsFile of jsFiles) {
    const result = spawnSync(process.execPath, ["--check", jsFile], { cwd: ROOT, encoding: "utf8" });
    if (result.status !== 0) {
      errors.push(`${jsFile}: JavaScript syntax check failed\n${result.stderr || result.stdout}`);
    }
  }

  let productCount = 0;
  let activeCount = 0;
  const productData = JSON.parse(await readFile(path.join(ROOT, "products.json"), "utf8"));
  if (!Array.isArray(productData.products)) {
    errors.push("products.json: expected an object containing a products array.");
  } else {
    productCount = productData.products.length;
    const ids = new Set();
    for (const [index, product] of productData.products.entries()) {
      const label = product.name || `row ${index + 1}`;
      if (!product.id) errors.push(`products.json: ${label} has no id.`);
      else if (ids.has(product.id)) errors.push(`products.json: duplicate product id ${product.id}.`);
      else ids.add(product.id);
      if (!String(product.name || "").trim()) errors.push(`products.json: ${label} has no name.`);
      if (!DEPARTMENTS.has(product.department)) errors.push(`products.json: ${label} has an unsupported department.`);
      if (!String(product.category || "").trim()) errors.push(`products.json: ${label} has no category.`);
      if (product.active !== false) {
        activeCount += 1;
        if (!isHttps(product.url)) errors.push(`products.json: active product ${label} has no valid HTTPS primary URL.`);
        const offers = Array.isArray(product.offers) ? product.offers : [];
        for (const offer of offers) {
          if (!isHttps(offer.url)) errors.push(`products.json: ${label} has an invalid retailer URL.`);
          if (/amazon\.com/i.test(offer.url || "") && /[?&]tag=dragofire2164-20(?:&|$)/i.test(offer.url || "") && offer.affiliate !== true) {
            errors.push(`products.json: tracked Amazon offer for ${label} is not marked as an affiliate link.`);
          }
        }
      }
      if (product.image && !isHttps(product.image) && !/^data:image\/(?:jpeg|png|webp);base64,/i.test(product.image) && !/^(?:assets|images)\//.test(product.image)) {
        errors.push(`products.json: ${label} has an unsupported image value.`);
      }
    }
  }

  const resourceData = JSON.parse(await readFile(path.join(ROOT, "resources.json"), "utf8"));
  if (!Array.isArray(resourceData.resources)) {
    errors.push("resources.json: expected an object containing a resources array.");
  } else {
    const ids = new Set();
    for (const [index, item] of resourceData.resources.entries()) {
      const label = item.title || `row ${index + 1}`;
      if (!item.id) errors.push(`resources.json: ${label} has no id.`);
      else if (ids.has(item.id)) errors.push(`resources.json: duplicate resource id ${item.id}.`);
      else ids.add(item.id);
      if (!String(item.title || "").trim()) errors.push(`resources.json: ${label} has no title.`);
      if (item.active !== false && !isHttps(item.url)) errors.push(`resources.json: active resource ${label} has no valid HTTPS URL.`);
      if (!RESOURCE_CATEGORIES.has(item.category)) errors.push(`resources.json: ${label} has an unsupported category.`);
    }
  }

  const manifest = JSON.parse(await readFile(path.join(ROOT, "site.webmanifest"), "utf8"));
  if (!manifest.name || !manifest.start_url || !Array.isArray(manifest.icons)) errors.push("site.webmanifest: required PWA fields are missing.");

  const sitemap = await readFile(path.join(ROOT, "sitemap.xml"), "utf8");
  for (const [, location] of sitemap.matchAll(/<loc>(.*?)<\/loc>/gi)) {
    const url = new URL(location);
    if (url.origin !== new URL(SITE_BASE).origin) continue;
    const localPath = url.pathname.replace(/^\/trail-terrain\//, "").replace(/^\/+/, "") || "index.html";
    const target = localPath.endsWith("/") ? `${localPath}index.html` : localPath;
    if (!files.has(target)) errors.push(`sitemap.xml: missing local page ${location}`);
  }

  if (errors.length) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    errors.forEach(error => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log("Trail & Terrain validation passed.");
  console.log(`HTML pages checked: ${htmlFiles.length}`);
  console.log(`CSS files checked: ${cssFiles.length}`);
  console.log(`JavaScript files syntax-checked: ${jsFiles.length}`);
  console.log(`Product records: ${productCount} (${activeCount} active)`);
  console.log(`Resource records: ${resourceData.resources.length}`);
  console.log("Local HTML/CSS references, catalog URLs, affiliate flags, JSON and sitemap paths are valid.");
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
