#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const target = process.argv[2];
if (!target) {
  console.error("Usage: npm run validate:dataset -- path/to/dataset.json");
  process.exit(1);
}

const dataset = JSON.parse(readFileSync(target, "utf8"));
const moduleUrl = pathToFileURL(
  new URL("../src/features/holdover-advisory/data/validate-dataset.ts", import.meta.url).pathname,
).href;

const { validateDataset } = await import(moduleUrl);
const issues = validateDataset(dataset);
if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`${issue.path}: ${issue.message}`);
  }
  process.exit(1);
}

console.log(`Dataset ${dataset.datasetId ?? "(unnamed)"} passed schema validation.`);
console.log("Operational use remains unauthorized.");
