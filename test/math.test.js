import { test } from "node:test";
import assert from "node:assert/strict";
import { abs, add, clamp, divide, max, min, multiply, subtract } from "../src/math.js";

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

test("max devuelve el mayor de dos números", () => {
  assert.equal(max(2, 3), 3);
  assert.equal(max(3, 2), 3);
  assert.equal(max(-2, -3), -2);
  assert.equal(max(4, 4), 4);
});

test("abs devuelve el valor absoluto", () => {
  assert.equal(abs(5), 5);
  assert.equal(abs(-5), 5);
  assert.equal(abs(0), 0);
});

test("min devuelve el menor de dos números", () => {
  assert.equal(min(2, 3), 2);
  assert.equal(min(3, 2), 2);
  assert.equal(min(-2, -3), -3);
  assert.equal(min(4, 4), 4);
});

test("clamp devuelve x dentro, debajo y encima del rango", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
  assert.equal(clamp(3, 3, 3), 3);
  assert.equal(clamp(9, 3, 3), 3);
});

test("clamp lanza RangeError si lo > hi", () => {
  assert.throws(() => clamp(5, 10, 0), RangeError);
});

test("divide casos normales, negativos y decimales", () => {
  assert.equal(divide(6, 3), 2);
  assert.equal(divide(-6, 3), -2);
  assert.equal(divide(-6, -3), 2);
  assert.equal(divide(1, 4), 0.25);
});

test("divide lanza RangeError al dividir entre cero", () => {
  assert.throws(() => divide(1, 0), { name: "RangeError", message: "división entre cero" });
  assert.throws(() => divide(1, -0), { name: "RangeError", message: "división entre cero" });
});
