import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(
  new URL("../src/lib/aerodromos-proximos.ts", import.meta.url),
  "utf8",
);
const module = { exports: {} };
new Function(
  "exports",
  "module",
  ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  }),
)(module.exports, module);
const { aerodromoMaisProximo } = module.exports;

test("seleciona o aeródromo mais próximo das coordenadas", () => {
  assert.equal(aerodromoMaisProximo(-23.509, -46.637).codigo, "SBMT");
  assert.equal(aerodromoMaisProximo(-15.871, -47.918).codigo, "SBBR");
  assert.equal(aerodromoMaisProximo(-22.91, -43.163).codigo, "SBRJ");
});
