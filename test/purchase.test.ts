import { test } from "vitest";
import assert from "node:assert/strict";
import { quote } from "../server/purchase.ts";
const now = new Date("2030-01-01Z");
const future = new Date("2031-01-01Z");
test("price uses whole minor units at purchase, including the final seat", () => {
  assert.equal(quote(3, 3, future, 1999, now), 5997);
});
for (const count of [0, -1, 1.5, NaN, Infinity]) {
  test("reject ticket count " + count, () =>
    assert.throws(() => quote(count, 5, future, 100, now), /whole number/),
  );
}
test("reject insufficient capacity", () =>
  assert.throws(() => quote(2, 1, future, 250, now), /seats/));
test("sales close exactly at start", () =>
  assert.throws(() => quote(1, 2, now, 100, now), /started/));
