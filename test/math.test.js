import { test } from "node:test";
import assert from "node:assert/strict";
import { add, multiply, subtract } from "../src/math.js";

test("add suma dos números", () => {
  assert.equal(add(2, 3), 5);
});

test("multiply multiplica dos números", () => {
  assert.equal(multiply(2, 3), 6);
});

test("multiply con cero y negativos", () => {
  assert.equal(multiply(5, 0), 0);
  assert.equal(multiply(-2, 3), -6);
  assert.equal(multiply(-2, -3), 6);
});

test("subtract resta dos números", () => {
  assert.equal(subtract(5, 3), 2);
  assert.equal(subtract(3, 5), -2);
  assert.equal(subtract(-2, -3), 1);
});
