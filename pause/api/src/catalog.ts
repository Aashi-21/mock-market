import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dayIndex } from "./dateUtil.js";
import type { Scenario } from "./types.js";

const dataPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../data/scenarios.json",
);

interface CatalogFile {
  timezone: string;
  scenarios: Scenario[];
}

let cached: CatalogFile | null = null;

export function loadCatalog(): CatalogFile {
  if (cached) return cached;
  const raw = JSON.parse(readFileSync(dataPath, "utf8")) as CatalogFile;
  cached = raw;
  return raw;
}

export function allScenarios(extra: Scenario[] = []): Scenario[] {
  return [...loadCatalog().scenarios, ...extra];
}

export function scenarioById(
  id: string,
  extra: Scenario[] = [],
): Scenario | undefined {
  return allScenarios(extra).find((s) => s.id === id);
}

export function dailyScenario(isoDate: string, extra: Scenario[] = []): Scenario {
  const list = allScenarios(extra);
  const idx = Math.abs(dayIndex(isoDate)) % list.length;
  return list[idx];
}
