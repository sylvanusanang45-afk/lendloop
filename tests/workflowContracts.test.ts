import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function workflow(path: string) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as {
    nodes: Array<{ name: string; type: string; parameters: { jsCode?: string; options?: { rawBody?: boolean } } }>;
  };
}

test("n8n event workflow signs the exact Convex outbound route", () => {
  const exported = workflow("../n8n/workflows/01-event-notifications.json");
  const code = exported.nodes.find((node) => node.name === "Verify signature and deduplicate")?.parameters.jsCode ?? "";
  assert.match(code, /POST\.\/webhook\/lendloop-events/);
  assert.match(code, /binary\?\.data\?\.data/);
  assert.equal(exported.nodes.find((node) => node.name === "LendLoop event webhook")?.parameters.options?.rawBody, true);
});

test("n8n overdue workflow signs both Convex HTTP action routes", () => {
  const exported = workflow("../n8n/workflows/02-daily-overdue-reminders.json");
  const fetchCode = exported.nodes.find((node) => node.name === "Sign overdue fetch request")?.parameters.jsCode ?? "";
  const writebackCode = exported.nodes.find((node) => node.name === "Sign reminder writeback")?.parameters.jsCode ?? "";
  assert.match(fetchCode, /POST\.\/n8n\/overdue/);
  assert.match(writebackCode, /POST\.\/n8n\/reminder/);
});
