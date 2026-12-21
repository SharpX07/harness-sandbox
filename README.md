# harness-sandbox

Repo de pruebas del harness agéntico sobre Paseo. Las sesiones del harness abren PRs aquí.

## Funciones de src/math.js

- `add(a, b)`: suma dos números.
- `multiply(a, b)`: multiplica dos números.
- `subtract(a, b)`: resta b de a.
- `max(a, b)`: devuelve el mayor de dos números.
- `min(a, b)`: devuelve el menor de dos números.
- `abs(n)`: devuelve el valor absoluto de un número. Ejemplo: `abs(-5)` → `5`.

## Tests

Requisito: Node.js 22 (la versión que usa la CI). No hay dependencias que instalar.

```bash
npm test
```

Ejecuta `node --test`, el test runner nativo de Node, sobre los tests de `test/`.

## Reglas de arquitectura

`npm test` verifica dos reglas sobre `src/` mediante `test/architecture.test.js`:

1. `src/` no importa nada de `test/`.
2. No hay ciclos de imports entre los módulos de `src/`.

Además se reporta como violación un import relativo de `src/` que no resuelve.

Para correr el checker solo:

```sh
node scripts/check-architecture.mjs
```

Sale con código 1 y una línea por violación en stderr (`[regla] archivo → import`) si hay alguna. Los límites conocidos (detección por regex, no por parser) están documentados en el [encabezado del script](scripts/check-architecture.mjs).
