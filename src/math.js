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

/** Devuelve el valor absoluto de un número. */
export function abs(n) {
  return n < 0 ? -n : n;
}

/** Devuelve el menor de dos números. */
export function min(a, b) {
  return a < b ? a : b;
}

/** Limita x al rango [lo, hi]; lanza RangeError si lo > hi. */
export function clamp(x, lo, hi) {
  if (lo > hi) {
    throw new RangeError("lo no puede ser mayor que hi");
  }
  return x < lo ? lo : x > hi ? hi : x;
}

/** Divide a entre b; lanza RangeError si b es cero. */
export function divide(a, b) {
  if (b === 0) {
    throw new RangeError("división entre cero");
  }
  return a / b;
}
