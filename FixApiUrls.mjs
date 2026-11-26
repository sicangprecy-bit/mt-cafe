// Run ONCE from your project folder (the one that contains "src"):
//
//     node fix-api-urls.mjs
//
// Replaces every hard-coded http://localhost:5000 in src/ with API_ORIGIN
// from src/config.ts and adds the import. Safe to run again.

import fs from "fs";
import path from "path";

const SRC = path.join(process.cwd(), "src");
const CONFIG = path.join(SRC, "config");

if (!fs.existsSync(SRC)) {
  console.error('Cannot find a "src" folder. Run this from your project root.');
  process.exit(1);
}

if (!fs.existsSync(CONFIG + ".ts")) {
  console.error("Put config.ts inside src/ first, then run this again.");
  process.exit(1);
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") yield* walk(full);
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
      yield full;
    }
  }
}

let changed = 0;

for (const file of walk(SRC)) {
  if (path.resolve(file) === path.resolve(CONFIG + ".ts")) continue;

  const original = fs.readFileSync(file, "utf8");
  if (!original.includes("http://localhost:5000")) continue;

  let text = original;

  // "http://localhost:5000/api/customer/orders" -> `${API_ORIGIN}/api/customer/orders`
  text = text.replace(
    /"http:\/\/localhost:5000\/api\/([^"]*)"/g,
    (_, rest) => "`${API_ORIGIN}/api/" + rest + "`"
  );
  // "http://localhost:5000/api" -> `${API_ORIGIN}/api`
  text = text.replace(
    /"http:\/\/localhost:5000\/api"/g,
    "`${API_ORIGIN}/api`"
  );
  // "http://localhost:5000" -> API_ORIGIN
  text = text.replace(/"http:\/\/localhost:5000"/g, "API_ORIGIN");

  if (text.includes("http://localhost:5000")) {
    console.warn("Check by hand (still has localhost):", path.relative(SRC, file));
  }

  if (!/import\s*\{[^}]*\bAPI_ORIGIN\b[^}]*\}\s*from/.test(text)) {
    let rel = path
      .relative(path.dirname(file), CONFIG)
      .split(path.sep)
      .join("/");
    if (!rel.startsWith(".")) rel = "./" + rel;

    const importLine = `import { API_ORIGIN } from "${rel}";`;

    // insert after the last complete import statement
    const importRe = /^import[\s\S]*?from\s+["'][^"']+["'];?[ \t]*\r?$/gm;
    let end = 0;
    let m;
    while ((m = importRe.exec(text))) end = m.index + m[0].length;

    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    text = text.slice(0, end) + eol + importLine + text.slice(end);
  }

  fs.writeFileSync(file, text);
  changed += 1;
  console.log("updated", path.relative(SRC, file));
}

console.log(`\nDone. ${changed} file(s) updated.`);
