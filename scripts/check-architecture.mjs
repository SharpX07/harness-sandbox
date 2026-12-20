#!/usr/bin/env node
/**
 * check-architecture.mjs — dependency-free architecture checker (SBX-11, RFC SBX-10 option A).
 *
 * Reglas:
 *   1. src-importa-test: ningún archivo de src/ puede importar algo bajo test/.
 *   2. ciclo: no puede haber ciclos de imports entre módulos de src/ (DFS);
 *      cada ciclo se reporta una vez con su ruta completa.
 *   Además: un import relativo desde src/ que no resuelve se reporta como `sin-resolver`.
 *
 * Detecta: `import … from`, `export … from`, `import "x"`, `import("literal")`,
 * `require("literal")`. Ignora comentarios y specifiers no relativos (node:*, paquetes).
 * Resuelve `x`, `x.js`, `x.mjs` y `x/index.js`.
 *
 * Uso CLI: node scripts/check-architecture.mjs [root]
 *   root por defecto = carpeta padre de scripts/. Exit 1 con una línea por violación
 *   en stderr; exit 0 con resumen en stdout.
 * Campo `to` de cada violación: siempre una ruta relativa a root con "/". En
 * `sin-resolver` es la ruta que tendría el import (p. ej. "./falta.js" desde src/a.js →
 * "src/falta.js"). Un import sin resolver cuya ruta cae bajo test/ se reporta como
 * `src-importa-test`.
 * API: import { checkArchitecture } from "./check-architecture.mjs" (función pura).
 *
 * Límites conocidos (regex, NO un parser):
 *   - Falso positivo: cualquier string literal con texto de import cuenta como import
 *     real: un template literal, un string multilínea o incluso un string de una línea
 *     como 'import "./x"'.
 *   - Falso negativo: `import(variable)` / `require(variable)` no se detectan.
 *   - No entiende alias de paths (tsconfig paths, import maps, package "imports") ni TypeScript.
 *   - Los regex literals que contengan comillas o `//` pueden confundir el quitado de comentarios.
 *   - Solo analiza archivos .js/.mjs/.cjs bajo src/.
 *   - Solo se analizan specifiers relativos (los que empiezan por "."). Los absolutos
 *     (`/x`), `node:*` y los paquetes se ignoran.
 *   - Ciclos: el checker falla si existe al menos un ciclo, pero NO garantiza listarlos
 *     todos. Solo reporta los ciclos que el DFS encuentra como back edge; p. ej. con
 *     a→b→c→a y además a→c, reporta a→b→c→a pero no a→c→a. Además deduplica por conjunto
 *     de nodos, así que ciclos distintos sobre los mismos nodos se reportan una sola vez.
 *
 * Solo módulos node:*; cero dependencias.
 */
import { readdirSync, readFileSync, existsSync, statSync, realpathSync } from "node:fs";
import { join, dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const EXT = /\.[cm]?js$/;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : EXT.test(e.name) ? [join(dir, e.name)] : [],
    );
}

// Quita comentarios respetando strings/template literals (no entiende regex literals).
function stripComments(s) {
  let out = "";
  let i = 0;
  let q = null;
  while (i < s.length) {
    const c = s[i];
    const n = s[i + 1];
    if (q) {
      out += c;
      if (c === "\\") { out += n ?? ""; i += 2; continue; }
      if (c === q) q = null;
      i++;
      continue;
    }
    if (c === "/" && n === "/") { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") q = c;
    out += c;
    i++;
  }
  return out;
}

const PATTERNS = [
  /\b(?:import|export)\b[^;'"`]*?\bfrom\s*["']([^"']+)["']/g, // import x from / export * from (también compacto: import{a}from"x")
  /\bimport\s*["']([^"']+)["']/g, // import "x"
  /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g, // import("x") literal
  /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g, // require("x")
];

function specifiers(file) {
  const code = stripComments(readFileSync(file, "utf8"));
  return [...new Set(PATTERNS.flatMap((re) => [...code.matchAll(re)].map((m) => m[1])))];
}

function resolveSpec(from, spec) {
  const base = resolve(dirname(from), spec);
  for (const c of [base, base + ".js", base + ".mjs", join(base, "index.js")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

/**
 * `to` is always a path relative to root (for `sin-resolver`, the path the import would have).
 * @param {string} root
 * @returns {Array<{rule: "src-importa-test"|"ciclo"|"sin-resolver", from: string, to: string, cycle?: string[]}>}
 */
export function checkArchitecture(root) {
  return analyze(root).violations;
}

function analyze(root) {
  root = resolve(root);
  const SRC = join(root, "src");
  const TEST = join(root, "test");
  const rel = (p) => relative(root, p).split(sep).join("/");
  const inDir = (p, dir) => p === dir || p.startsWith(dir + sep);
  const violations = [];
  const graph = new Map(); // archivo src -> [archivos src]

  for (const file of walk(SRC)) {
    const deps = [];
    for (const spec of specifiers(file)) {
      if (!spec.startsWith(".")) continue; // node:*, paquetes
      const target = resolveSpec(file, spec);
      if (!target) {
        const missing = resolve(dirname(file), spec);
        violations.push({
          rule: inDir(missing, TEST) ? "src-importa-test" : "sin-resolver",
          from: rel(file),
          to: rel(missing),
        });
        continue;
      }
      if (inDir(target, TEST)) {
        violations.push({ rule: "src-importa-test", from: rel(file), to: rel(target) });
      }
      if (inDir(target, SRC)) deps.push(target);
    }
    graph.set(file, deps);
  }

  // DFS con colores; cada ciclo se reporta una vez (por conjunto de nodos).
  const state = new Map(); // 1 = en pila, 2 = terminado
  const stack = [];
  const seen = new Set();
  const dfs = (n) => {
    state.set(n, 1);
    stack.push(n);
    for (const m of graph.get(n) ?? []) {
      if (state.get(m) === 1) {
        const nodes = stack.slice(stack.indexOf(m));
        const key = nodes.map(rel).sort().join("|");
        if (!seen.has(key)) {
          seen.add(key);
          const cycle = [...nodes, m].map(rel);
          violations.push({ rule: "ciclo", from: cycle[0], to: cycle[1], cycle });
        }
      } else if (!state.get(m)) dfs(m);
    }
    stack.pop();
    state.set(n, 2);
  };
  for (const n of graph.keys()) if (!state.get(n)) dfs(n);

  return { violations, srcFiles: graph.size };
}

function formatViolation(v) {
  return v.rule === "ciclo" ? `[ciclo] ${v.cycle.join(" → ")}` : `[${v.rule}] ${v.from} → ${v.to}`;
}

function isEntryPoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
  const { violations, srcFiles } = analyze(root);
  if (violations.length) {
    console.error(violations.map(formatViolation).join("\n"));
    process.exit(1);
  }
  console.log(`Arquitectura OK: 0 violaciones en ${srcFiles} archivos de src/`);
}
