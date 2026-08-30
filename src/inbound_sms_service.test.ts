import test from "node:test";
import assert from "node:assert/strict";
import { decidePayment } from "./inbound_sms_service.js";

test("approves a small explicit approval and sends larger values to review", () => {
  const base = { from: "+15551234567", text: "APPROVE", payment_id: "pay_1", amount_cents: 2400 };
  assert.equal(decidePayment(base), "approved");
  assert.equal(decidePayment({ ...base, amount_cents: 50001 }), "review");
  assert.equal(decidePayment({ ...base, text: "stop" }), "review");
});
