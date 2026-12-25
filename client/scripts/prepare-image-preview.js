const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const sourceDir = path.join(root, "preview-src");
const outputDir = path.join(root, "public");

const chunks = Array.from({ length: 16 }, (_, index) => {
  const filename = `image-part-${String(index + 1).padStart(2, "0")}.txt`;
  const fullPath = path.join(sourceDir, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing CaterPro image preview source chunk: ${filename}`);
  }
  return fs.readFileSync(fullPath, "utf8").trim();
});

const encoded = chunks.join("");
if (encoded.length !== 47424) {
  throw new Error(`CaterPro source length mismatch: ${encoded.length}`);
}

const compressed = Buffer.from(encoded, "base64");
const sourceSha1 = crypto.createHash("sha1").update(compressed).digest("hex");
const expectedSha1 = "42908df163d01e1d24db10869486679e594b1ee1";
if (sourceSha1 !== expectedSha1) {
  throw new Error(`CaterPro source integrity check failed: ${sourceSha1}`);
}

const html = zlib.gunzipSync(compressed);
const htmlSha256 = crypto.createHash("sha256").update(html).digest("hex");
if (html.length !== 167237 || htmlSha256 !== "7124c507beaf25b82e76264d3c715207bfc693611a1c444d4dfedfafb1e9c086") {
  throw new Error(`CaterPro HTML validation failed: ${html.length} bytes, ${htmlSha256}`);
}
const htmlText = html.toString("utf8");
if (!htmlText.includes("<title>CaterPro – Interactive Visual Preview</title>") || !htmlText.includes("</html>")) {
  throw new Error("CaterPro HTML title or document validation failed.");
}

const requiredAssets = [
  "hero-banquet.jpg",
  "hero-feast-card.jpg",
  "logo.svg",
  "menu-appetizers-platter.jpg",
  "menu-desserts-drinks.jpg",
  "pkg-birthday-feast.jpg",
  "pkg-corporate-buffet.jpg",
  "pkg-family-dawat.jpg",
  "pkg-holud-tasting.jpg",
  "pkg-outdoor-bbq.jpg",
  "pkg-wedding-kacchi.jpg",
  "avatars/admin.svg",
  "avatars/customer1.svg",
  "avatars/customer2.svg",
  "avatars/customer3.svg",
  "avatars/default-user.svg",
  "avatars/manager1.svg",
  "avatars/manager2.svg"
];
for (const asset of requiredAssets) {
  const assetPath = path.join(outputDir, "images", asset);
  if (!fs.existsSync(assetPath)) {
    throw new Error(`Missing bundled CaterPro image asset: images/${asset}`);
  }
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, "index.html"), html);
console.log(`Prepared production homepage: ${html.length} bytes; ${requiredAssets.length} local image assets verified; SHA-256 ${htmlSha256}.`);
