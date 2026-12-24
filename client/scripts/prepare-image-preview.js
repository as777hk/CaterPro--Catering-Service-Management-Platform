const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");

const sourceDir = path.join(__dirname, "..", "preview-src");
const chunks = Array.from({ length: 7 }, (_, index) => {
  const filename = `part-${String(index + 1).padStart(2, "0")}.txt`;
  const fullPath = path.join(sourceDir, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing CaterPro preview source chunk: ${filename}`);
  }
  return fs.readFileSync(fullPath, "utf8").trim();
});
const encoded = chunks.join("");
if (encoded.length !== 47804) {
  throw new Error(`CaterPro preview source length mismatch: ${encoded.length}`);
}

const compressed = Buffer.from(encoded, "base64");
const digest = crypto.createHash("sha1").update(compressed).digest("hex");
const expectedDigest = "35daa2bb348fc7279d445352f6586c93f56f8904";
if (digest !== expectedDigest) {
  throw new Error(`CaterPro preview source integrity check failed: ${digest}`);
}

const html = zlib.gunzipSync(compressed);
const htmlText = html.toString("utf8");
if (!htmlText.includes("CaterPro") || !htmlText.includes("</html>")) {
  throw new Error("CaterPro preview HTML validation failed.");
}

const outputDir = path.join(__dirname, "..", "public", "caterpro-image-preview");
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, "index.html"), html);
console.log(`Prepared CaterPro image preview (${html.length} bytes, SHA-256 ${crypto.createHash("sha256").update(html).digest("hex")}).`);
