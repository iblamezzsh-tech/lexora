import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { renderWorker } from "../scripts/service-worker.mjs";
import { iconPng } from "../scripts/pwa-icons.mjs";
test("PWA icons have expected PNG dimensions", () => {
  for (const size of [180, 192, 512]) {
    const png = iconPng(size);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
    assert.equal(png[25], 6);
  }
});
test("offline release worker serves prior hashed assets, waits for explicit activation, and keeps two generations", async () => {
  const events = new Map(),
    removed = [];
  let activated = false,
    claimed = false;
  const existing = new Map([
    ["lexora-shell-a", new Map()],
    ["lexora-shell-b", new Map()],
    ["lexora-shell-c", new Map([["https://lexora.test/_next/static/old.js", "old chunk"]])],
    ["lexora-shell-d", new Map([["/", "new shell"]])],
    ["unrelated", new Map()],
  ]);
  const caches = {
    open: async (name) => ({
      match: async (req) => existing.get(name)?.get(typeof req === "string" ? req : req.url),
      addAll: async () => {},
    }),
    keys: async () => [...existing.keys()],
    delete: async (name) => {
      removed.push(name);
      return existing.delete(name);
    },
    match: async (req) => {
      for (const m of existing.values()) {
        if (m.has(req.url)) return m.get(req.url);
      }
    },
  };
  const self = {
    location: { origin: "https://lexora.test" },
    addEventListener: (name, fn) => events.set(name, fn),
    skipWaiting: async () => {
      activated = true;
    },
    clients: {
      claim: async () => {
        claimed = true;
      },
    },
  };
  runInNewContext(renderWorker("lexora-shell-d", ["/", "/_next/static/new.js"]), {
    self,
    caches,
    URL,
    Promise,
    fetch: async () => {
      throw Error("offline");
    },
  });
  const event = (name, data = {}) =>
    new Promise((resolve, reject) =>
      events.get(name)({
        ...data,
        waitUntil: (p) => Promise.resolve(p).then(resolve, reject),
        respondWith: (p) => Promise.resolve(p).then(resolve, reject),
      }),
    );
  await event("install");
  assert.equal(activated, false);
  await event("message", { data: { type: "ACTIVATE_UPDATE" } });
  assert.equal(activated, true);
  await event("activate");
  assert.equal(claimed, true);
  assert.deepEqual(removed, ["lexora-shell-a"]);
  assert.equal(
    await event("fetch", {
      request: { method: "GET", url: "https://lexora.test/_next/static/old.js" },
    }),
    "old chunk",
  );
  assert.equal(
    await event("fetch", {
      request: { method: "GET", url: "https://lexora.test/", mode: "navigate" },
    }),
    "new shell",
  );
});
