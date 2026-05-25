const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const publicDir = path.join(root, "public");
const srcClientDir = path.join(root, "src", "client");
const frontendDir = path.join(root, "frontend");

copyDirectory(publicDir, frontendDir);
copyFile(path.join(srcClientDir, "styles.css"), path.join(frontendDir, "styles.css"));
copyFile(path.join(srcClientDir, "script.js"), path.join(frontendDir, "script.js"));

[
  "index.html",
  "styles.css",
  "script.js",
  "config.js",
  path.join("assets", "logo.png")
].forEach((file) => {
  const target = path.join(frontendDir, file);
  if (!fs.existsSync(target)) {
    throw new Error(`Build failed: missing ${file}`);
  }
});

console.log("PICK ME frontend build complete.");

function copyDirectory(from, to) {
  if (!fs.existsSync(from)) {
    throw new Error(`Build failed: missing ${path.relative(root, from)}`);
  }

  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

function copyFile(from, to) {
  if (!fs.existsSync(from)) {
    throw new Error(`Build failed: missing ${path.relative(root, from)}`);
  }

  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}
