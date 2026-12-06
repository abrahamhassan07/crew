import { test } from "node:test";
import assert from "node:assert/strict";
import { durationLabel, serviceOptionLabel, servicePrice } from "../src/lib/jobService.ts";

test("job price from a service", () => {
  assert.equal(servicePrice({ price: 80, pricing_type: "Fixed" }, 120), 80);
  assert.equal(servicePrice({ price: 55, pricing_type: "Hourly" }, 90), 82.5);
  assert.equal(servicePrice({ price: 47.5, pricing_type: "Hourly" }, 45), 35.63);
  assert.equal(servicePrice({ price: 3, pricing_type: "Per m2" }, 60), null);
  assert.equal(servicePrice({ price: 90, pricing_type: "Per load" }, 60), null);
});

test("duration labels", () => {
  assert.equal(durationLabel(60), "1h");
  assert.equal(durationLabel(90), "1.5h");
  assert.equal(durationLabel(45), "45 min");
  assert.equal(durationLabel(75), "1h 15m");
});

test("service labels show how it's priced", () => {
  const base = { id: "1", name: "Lawn mow", duration_minutes: 60 };
  assert.equal(serviceOptionLabel({ ...base, price: 80, pricing_type: "Fixed" }), "Lawn mow · $80");
  assert.equal(serviceOptionLabel({ ...base, price: 55.5, pricing_type: "Hourly" }), "Lawn mow · $55.50/h");
});
