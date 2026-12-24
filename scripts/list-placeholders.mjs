// Lists every piece of information still marked todo("…") in src/data.
import { readdirSync, readFileSync } from "node:fs";
const dir = new URL("../src/data/", import.meta.url);
let count = 0;
for (const file of readdirSync(dir)) {
  readFileSync(new URL(file, dir), "utf8").split("\n").forEach((line, i) => {
    for (const m of line.matchAll(/todo\("((?:[^"\\]|\\.)*)"/g)) { console.log(`src/data/${file}:${i + 1}  ${m[1]}`); count++; }
    if (/stack: null/.test(line)) { console.log(`src/data/${file}:${i + 1}  Technologies du projet (stack: null)`); count++; }
    if (/level: "unconfirmed"/.test(line)) { console.log(`src/data/${file}:${i + 1}  Niveau à confirmer : ${line.match(/name: "([^"]+)"/)?.[1] ?? ""}`); count++; }
  });
}
console.log(count ? `\n${count} information(s) à confirmer.` : "Rien à confirmer.");
