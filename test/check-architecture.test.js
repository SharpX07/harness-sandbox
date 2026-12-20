import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkArchitecture } from "../scripts/check-architecture.mjs";

const SCRIPT = fileURLToPath(new URL("../scripts/check-architecture.mjs", import.meta.url));
const REPO_ROOT = path.resolve(path.dirname(SCRIPT), "..");
const tmpDirs = [];

function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbx11-"));
  tmpDirs.push(dir);
  for (const [name, content] of Object.entries(files)) {
    const p = path.join(dir, name);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
  return dir;
}

after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

test("limpio → []", () => {
  const dir = fixture({
    "src/a.js": 'import { b } from "./b.js";\nexport const a = b + 1;\n',
    "src/b.js": 'import fs from "node:fs";\nexport const b = 1;\n',
    "test/a.test.js": 'import { a } from "../src/a.js";\n',
  });
  assert.deepEqual(checkArchitecture(dir), []);
});

test("src importa test → src-importa-test", () => {
  const dir = fixture({
    "src/a.js": 'import { h } from "../test/helper.js";\n',
    "test/helper.js": "export const h = 1;\n",
  });
  assert.deepEqual(checkArchitecture(dir), [
    { rule: "src-importa-test", from: "src/a.js", to: "test/helper.js" },
  ]);
});

test("ciclo de 2 nodos", () => {
  const dir = fixture({
    "src/a.js": 'import "./b.js";\n',
    "src/b.js": 'import "./a.js";\n',
  });
  const v = checkArchitecture(dir);
  assert.equal(v.length, 1);
  assert.equal(v[0].rule, "ciclo");
  assert.deepEqual(v[0].cycle, ["src/a.js", "src/b.js", "src/a.js"]);
});

test("ciclo de 3 nodos", () => {
  const dir = fixture({
    "src/x.js": 'export * from "./y.js";\n',
    "src/y.js": 'const z = require("./z.js");\n',
    "src/z.js": 'export const m = import("./x.js");\n',
  });
  const v = checkArchitecture(dir);
  assert.equal(v.length, 1);
  assert.equal(v[0].rule, "ciclo");
  assert.deepEqual(v[0].cycle, ["src/x.js", "src/y.js", "src/z.js", "src/x.js"]);
});

test("import en comentario → []", () => {
  const dir = fixture({
    "src/a.js":
      '// import x from "../test/helper.js"\n/* import "./nope.js"; require("./nada") */\nexport const a = 1;\n',
  });
  assert.deepEqual(checkArchitecture(dir), []);
});

test("import relativo inexistente → sin-resolver", () => {
  const dir = fixture({ "src/a.js": 'import { q } from "./falta.js";\n' });
  assert.deepEqual(checkArchitecture(dir), [
    { rule: "sin-resolver", from: "src/a.js", to: "src/falta.js" },
  ]);
});

test("import inexistente bajo test/ → src-importa-test", () => {
  const dir = fixture({ "src/a.js": 'import "../test/nope.js";\n' });
  assert.deepEqual(checkArchitecture(dir), [
    { rule: "src-importa-test", from: "src/a.js", to: "test/nope.js" },
  ]);
});

test("resuelve x, x.js, x.mjs y x/index.js", () => {
  const dir = fixture({
    "src/a.js": 'import "./b";\nimport "./c";\nimport "./d";\n',
    "src/b.js": "",
    "src/c.mjs": "",
    "src/d/index.js": "",
  });
  assert.deepEqual(checkArchitecture(dir), []);
});

test("imports compactos (sin espacios) se detectan", () => {
  const dir = fixture({
    "src/a.js": 'import{b}from"./b.js";\n',
    "src/b.js": "import {a}from './a.js';\nexport{a}from'./a.js';\nexport*from\"./a.js\";\n",
    "src/c.js": 'import{h}from"../test/h.js";\n',
    "test/h.js": "",
  });
  const v = checkArchitecture(dir);
  assert.deepEqual(v.map((x) => x.rule).sort(), ["ciclo", "src-importa-test"]);
  assert.deepEqual(v.find((x) => x.rule === "ciclo").cycle, ["src/a.js", "src/b.js", "src/a.js"]);
  assert.deepEqual(v.find((x) => x.rule === "src-importa-test"), {
    rule: "src-importa-test",
    from: "src/c.js",
    to: "test/h.js",
  });
});

test("imports con espacios siguen detectándose", () => {
  const dir = fixture({
    "src/a.js": 'import x from "./b.js";\nimport "./b.js";\n',
    "src/b.js": 'import y from "./a.js";\n',
  });
  assert.equal(checkArchitecture(dir).filter((x) => x.rule === "ciclo").length, 1);
});

test("CLI: exit 0 en limpio", () => {
  const dir = fixture({ "src/a.js": "export const a = 1;\n" });
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Arquitectura OK: 0 violaciones en 1 archivos de src\//);
});

test("CLI: exit 1 con violación", () => {
  const dir = fixture({
    "src/a.js": 'import "../test/h.js";\n',
    "test/h.js": "",
  });
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\[src-importa-test\] src\/a\.js → test\/h\.js/);
});

test("CLI: exit 1 al ejecutarse por un symlink", (t) => {
  const dir = fixture({
    "src/a.js": 'import "../test/h.js";\n',
    "test/h.js": "",
  });
  const linkDir = fixture({});
  const link = path.join(linkDir, "check-link.mjs");
  try {
    fs.symlinkSync(SCRIPT, link);
  } catch (e) {
    t.skip(`no se pueden crear symlinks: ${e.code}`);
    return;
  }
  const r = spawnSync(process.execPath, [link, dir], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\[src-importa-test\]/);
});

test("raíz real del repo → []", () => {
  assert.deepEqual(checkArchitecture(REPO_ROOT), []);
});
