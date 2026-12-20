import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkArchitecture } from "../scripts/check-architecture.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Same format as the CLI: `[regla] archivo → import`, cycles as `[ciclo] a → b → a`.
function format(v) {
  return v.rule === "ciclo" ? `[ciclo] ${v.cycle.join(" → ")}` : `[${v.rule}] ${v.from} → ${v.to}`;
}

test("la arquitectura del repo no tiene violaciones", () => {
  const violations = checkArchitecture(REPO_ROOT);
  assert.equal(
    violations.length,
    0,
    `Violaciones de arquitectura (${violations.length}):\n${violations.map(format).join("\n")}`,
  );
});
