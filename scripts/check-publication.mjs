#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Audit tracked files: ignored private workspace material is never read.
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const roots = new Set([".gitignore", "LICENSE.md", "README.md", "THIRD_PARTY_NOTICES.md", "index.html", "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts"]);
const allowed = (path) => roots.has(path)
  || path === ".github/workflows/pages.yml"
  || path === "data/hk-office-500.tsv"
  || /^assets\/screenshot-(map|typing)\.png$/.test(path)
  || /^src\/.+\.(ts|tsx|css|json)$/.test(path)
  || /^scripts\/[a-z0-9-]+\.mjs$/.test(path)
  || path === "public/fullDict.json"
  || /^public\/audio\/(mandarin|parts)\/([a-zA-Z0-9]+\.mp3|SOURCES\.json|README\.md)$/.test(path);
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16})\b/,
  /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{32,}\b/,
  /\/Users\/[A-Za-z0-9_.-]+\//,
];
let failed = false;
for (const path of files) {
  if (!allowed(path)) {
    console.error(`Unexpected public path: ${path}`);
    failed = true;
  }
  const content = readFileSync(path).toString("utf8");
  if (patterns.some((pattern) => pattern.test(content))) {
    // Report location only; never print matched sensitive content.
    console.error(`Possible sensitive content: ${path}`);
    failed = true;
  }
}
if (failed) process.exitCode = 1;
else console.log(`Publication audit passed: ${files.length} tracked files; allowlist and targeted sensitive-content checks.`);
