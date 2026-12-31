import { test } from "node:test";
import assert from "node:assert/strict";
import { currentlyWith, foStages, applyAction, canView, type Action } from "../lib/workflow.ts";
import { createSeed } from "./sample-data.ts";
import type { FoRequest } from "../lib/types.ts";

const { users, requests } = createSeed();
const user = (id: string) => users.find((u) => u.id === id)!;
const request = (n: number) => requests.find((r) => r.id === `FO-${String(n).padStart(5, "0")}`)!;
const act = (r: FoRequest, id: string, action: Action) => applyAction(r, action, user(id), users, "2026-12-27T00:00:00Z");

test("a request goes from draft to closed", () => {
  let r = request(12);
  const steps: [string, Action, string][] = [
    ["u1", { type: "submit" }, "supervisor_review"],
    ["u4", { type: "approve" }, "awaiting_assignment"],
    ["u6", { type: "assign", engineerId: "u8" }, "under_assessment"],
    ["u8", { type: "approve", comment: "ok" }, "fo_approval"],
    ["u6", { type: "approve" }, "execution"],
    ["u8", { type: "close" }, "closed"],
  ];
  for (const [who, action, expected] of steps) {
    r = act(r, who, action)!;
    assert.equal(r.status, expected);
  }
  assert.equal(r.activity.length, steps.length);
});

test("supervisor and engineer rejections return to the requester", () => {
  assert.equal(act(request(4), "u4", { type: "reject", comment: "x" })!.status, "returned");
  const r = act(request(3), "u7", { type: "reject", comment: "x" })!;
  assert.equal(r.status, "returned");
  assert.equal(act(r, "u2", { type: "submit" })!.status, "supervisor_review");
});

test("an FO Supervisor rejection goes back to the engineer, who can decide again", () => {
  const r = act(request(8), "u6", { type: "reject", comment: "x" })!;
  assert.equal(r.status, "reassessment");
  assert.equal(act(r, "u7", { type: "approve", comment: "x" })!.status, "fo_approval");
  assert.equal(act(r, "u7", { type: "reject", comment: "x" })!.status, "returned");
});

test("the wrong person cannot act", () => {
  assert.equal(act(request(4), "u5", { type: "approve" }), null);
  assert.equal(act(request(4), "u1", { type: "approve" }), null);
  assert.equal(act(request(3), "u8", { type: "approve", comment: "x" }), null);
  assert.equal(act(request(5), "u6", { type: "assign", engineerId: "u1" }), null);
  assert.equal(act(request(11), "u6", { type: "close" }), null);
});

test("a rejection and an assessment need text", () => {
  assert.equal(act(request(4), "u4", { type: "reject", comment: "" }), null);
  assert.equal(act(request(3), "u7", { type: "approve" }), null);
});

test("each user type sees only its own requests", () => {
  const seen = (id: string) => requests.filter((r) => canView(r, user(id))).length;
  assert.equal(seen("u1"), 7);
  assert.equal(seen("u2"), 5);
  assert.equal(seen("u4"), 6);
  assert.equal(seen("u6"), 11);
  assert.equal(seen("u8"), 1);
});

test("the FO Team chart covers every stage that waits for the FO Team", () => {
  const waiting = (Object.keys(currentlyWith) as (keyof typeof currentlyWith)[]).filter((s) => currentlyWith[s]?.startsWith("fo_"));
  assert.deepEqual([...foStages].sort(), waiting.sort());
});
