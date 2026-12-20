# harness-sandbox

Repo de pruebas del harness agéntico sobre Paseo. Las sesiones del harness abren PRs aquí.

## Funciones de src/math.js

- `add(a, b)`: suma dos números.
- `multiply(a, b)`: multiplica dos números.
- `subtract(a, b)`: resta b de a.
- `max(a, b)`: devuelve el mayor de dos números.
- `abs(n)`: devuelve el valor absoluto de un número. Ejemplo: `abs(-5)` → `5`.

## Tests

Requisito: Node.js 22 (la versión que usa la CI). No hay dependencias que instalar.

```bash
npm test
```

Ejecuta `node --test`, el test runner nativo de Node, sobre los tests de `test/`.
