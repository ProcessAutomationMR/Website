import assert from "node:assert/strict";
import { createCORSHeaders, isOriginAllowed } from "./cors.ts";

const config = {
  allowedMethods: "POST, OPTIONS",
  allowedHeaders: "Content-Type, Authorization, X-Client-Info, Apikey, X-CSRF-Token",
  maxAge: "86400",
};

const allowed = [
  "https://www.gbmmenuiserie.com",
  "https://gbmmenuiserie.com",
  "https://www.gbm-menuiserie.fr",
  "https://gbm-menuiserie.fr",
];

for (const origin of allowed) {
  assert.equal(isOriginAllowed(origin, false), true, origin);
  const headers = createCORSHeaders(origin, config, false);
  assert.equal(headers["Access-Control-Allow-Origin"], origin);
  assert.equal(headers["Vary"], "Origin");
  assert.equal(headers["Access-Control-Allow-Methods"], "POST, OPTIONS");
  assert.equal(headers["Access-Control-Max-Age"], "86400");
}

const blocked = createCORSHeaders("https://evil.example", config, false);
assert.equal("Access-Control-Allow-Origin" in blocked, false);
assert.equal(blocked["Vary"], "Origin");
assert.notEqual(blocked["Access-Control-Allow-Origin"], "https://gbm-menuiserie.fr");

assert.equal(isOriginAllowed("http://localhost:5173", false), false);
assert.equal(isOriginAllowed("http://localhost:5173", true), true);
assert.equal(isOriginAllowed("https://preview.webcontainer-api.io", false), false);
assert.equal(isOriginAllowed("https://preview.webcontainer-api.io", true), true);
assert.equal(isOriginAllowed("", false), false);

console.log("cors tests passed");
