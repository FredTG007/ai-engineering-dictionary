import assert from "node:assert/strict";
import { test } from "node:test";
import { UNKNOWN_CLIENT, clientIp } from "./clientIp";

test("prefers the headers Vercel sets itself", () => {
  assert.equal(clientIp({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "10.0.0.1" }), "203.0.113.7");
  assert.equal(clientIp({ "x-vercel-forwarded-for": "203.0.113.8", "x-forwarded-for": "10.0.0.1" }), "203.0.113.8");
});

test("otherwise takes the first x-forwarded-for hop, then the socket address", () => {
  assert.equal(clientIp({ "x-forwarded-for": "203.0.113.9, 70.41.3.18, 150.172.238.178" }), "203.0.113.9");
  assert.equal(clientIp({ "x-forwarded-for": ["203.0.113.10", "10.0.0.1"] }), "203.0.113.10");
  assert.equal(clientIp({}, "::1"), "::1");
});

test("the same IPv6 address in different case is one client", () => {
  assert.equal(clientIp({ "x-real-ip": "2001:DB8::1" }), clientIp({ "x-real-ip": "2001:db8::1" }));
});

test("with no address at all, callers share one bucket instead of going unlimited", () => {
  assert.equal(clientIp({}), UNKNOWN_CLIENT);
  assert.equal(clientIp({ "x-forwarded-for": " , " }, ""), UNKNOWN_CLIENT);
});
