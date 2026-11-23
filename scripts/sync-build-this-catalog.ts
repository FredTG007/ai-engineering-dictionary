/** Writes internal/build-this.json from the buildThis cards in the term files (the reverse of apply-build-this.ts), so edits made in the entries are kept. */
import fs from "node:fs";
import matter from "gray-matter";
const dir = "dictionary";
const out: Record<string, unknown> = {};
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) out[f.replace(/\.md$/, "")] = matter(fs.readFileSync(`${dir}/${f}`, "utf8")).data.buildThis;
fs.writeFileSync("internal/build-this.json", JSON.stringify(out, null, 2) + "\n");
console.log(Object.keys(out).length);
