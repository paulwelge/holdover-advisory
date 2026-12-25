#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const source = process.argv[2];
const destination = process.argv[3] ?? "var/holdover-import/dataset.json";

if (!source) {
  console.error("Usage: npm run import:dataset -- path/to/verified-dataset.json [output.json]");
  process.exit(1);
}

const dataset = JSON.parse(readFileSync(source, "utf8"));

if (dataset.operationalUseAuthorized !== false) {
  console.error("Refusing import: operationalUseAuthorized must be false.");
  process.exit(1);
}

if (dataset.verificationStatus !== "verified") {
  console.error("Refusing import: only a dataset marked verified can be staged.");
  process.exit(1);
}

if (!dataset.verification?.reviewer || !dataset.verification?.sourceDocumentSha256) {
  console.error("Refusing import: reviewer and source document hash are required.");
  process.exit(1);
}

mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`Staged dataset at ${destination}.`);
console.log("The pilot module continues to use the placeholder until a host store is pointed at a validated dataset.");
console.log("This import does not authorize operational use.");
