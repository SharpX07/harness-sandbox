function assertInteger(n) {
  if (!Number.isInteger(n)) {
    throw new TypeError(`Se esperaba un entero, se recibió: ${String(n)}`);
  }
}

/** Indica si un entero es par. */
export function isEven(n) {
  assertInteger(n);
  return n % 2 === 0;
}

/** Indica si un entero es impar. */
export function isOdd(n) {
  assertInteger(n);
  return n % 2 !== 0;
}
