import { test } from "node:test";
import assert from "node:assert/strict";
import { isEven, isOdd } from "../src/parity.js";

test("isEven con cero, positivos y negativos", () => {
  assert.equal(isEven(0), true);
  assert.equal(isEven(2), true);
  assert.equal(isEven(-4), true);
  assert.equal(isEven(3), false);
  assert.equal(isEven(-3), false);
});

test("isOdd con cero, positivos y negativos", () => {
  assert.equal(isOdd(0), false);
  assert.equal(isOdd(3), true);
  assert.equal(isOdd(-3), true);
  assert.equal(isOdd(2), false);
  assert.equal(isOdd(-4), false);
});

const invalid = [1.5, NaN, Infinity, "2", null, undefined];

test("isEven lanza TypeError con no enteros", () => {
  for (const v of invalid) {
    assert.throws(() => isEven(v), TypeError);
  }
});

test("isOdd lanza TypeError con no enteros", () => {
  for (const v of invalid) {
    assert.throws(() => isOdd(v), TypeError);
  }
});
