/** Suma dos números. */
export function add(a, b) {
  return a + b;
}

/** Multiplica dos números. */
export function multiply(a, b) {
  return a * b;
}

/** Resta b de a. */
export function subtract(a, b) {
  return a - b;
}

/** Devuelve el mayor de dos números. */
export function max(a, b) {
  return a > b ? a : b;
}

/**
 * Devuelve el menor de dos números.
 * @param {number} a
 * @param {number} b
 * @returns {number} El menor entre a y b.
 */
export function min(a, b) {
  return a < b ? a : b;
}
