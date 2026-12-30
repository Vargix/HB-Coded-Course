import assert from "node:assert/strict";
import { test } from "node:test";
import { initials } from "../lib/initials.ts";

test("initials use the first and the last name", () => {
  const plain = (name: string) => initials(name).replace("\u200c", "");
  assert.equal(plain("Requester A"), "RA");
  assert.equal(plain("  made  up person "), "MP");
  assert.equal(plain("Single"), "S");
  assert.equal(plain("Person (Test)"), "PT");
  assert.equal(plain("مقدم الطلب"), "ما");
  assert.equal(plain(" "), "");
});
