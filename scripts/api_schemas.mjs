// JSON Schemas for the API contract, generated from the TypeScript types in
// lib/api/contract.ts (the single source of truth; docs/API.md). Never hand-edit
// schemas/api/*.json: change the types, then run this.
//
//   npm run api:schemas     write schemas/api/<Type>.json
//   npm run api:check       exit 1 if a committed schema differs from a fresh build
import fs from "node:fs";
import path from "node:path";

import { createGenerator } from "ts-json-schema-generator";

export const TYPES = [
  "ManualScanRequest",
  "ScanResponse",
  "ScanCapabilities",
  "ScanError",
  "GradedCatalog",
  "HistoryList",
  "HistoryDetail",
  "HistoryDeleted",
  "HistoryError",
  "WaitlistRequest",
  "WaitlistResponse",
  "WaitlistCapabilities",
];

const root = process.cwd();
const outDir = path.join(root, "schemas", "api");
const check = process.argv.includes("--check");

const generator = createGenerator({
  path: path.join(root, "lib", "api", "contract.ts"),
  tsconfig: path.join(root, "tsconfig.json"),
  expose: "export",
  topRef: true,
  jsDoc: "extended",
  skipTypeCheck: true,
  additionalProperties: false,
});

let stale = 0;
for (const type of TYPES) {
  const schema = generator.createSchema(type);
  const text = JSON.stringify(schema, null, 1) + "\n";
  const file = path.join(outDir, `${type}.json`);
  if (check) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) {
      console.log(`STALE: schemas/api/${type}.json (npm run api:schemas)`);
      stale += 1;
    }
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`wrote schemas/api/${type}.json`);
  }
}
if (check) {
  const extra = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => f.endsWith(".json") && !TYPES.includes(f.slice(0, -5))) : [];
  for (const f of extra) console.log(`UNKNOWN: schemas/api/${f} is not a contract type`);
  if (stale || extra.length) process.exit(1);
  console.log(`schemas/api: ${TYPES.length} schemas fresh`);
}
