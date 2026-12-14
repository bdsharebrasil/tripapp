import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(
  new URL("../src/features/home/meteorologia.ts", import.meta.url),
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
const { lerMetar, lerTaf, lerPrevisaoDiaria } = module.exports;
test("consulta meteorológica pública não exige token de sessão", async () => {
  const modelo = await readFile(
    new URL("../src/features/plano-voo/modelo.ts", import.meta.url),
    "utf8",
  );
  assert.match(
    modelo,
    /`\/api\/v1\/weather\/\$\{encodeURIComponent\(icao\)\}`\s*,\s*\{\s*auth:\s*false\s*\}/,
  );
});
test("METAR apresenta temperatura, vento, visibilidade e QNH publicados", () => {
  const m = lerMetar("METAR SBMT 101800Z 14008KT 9999 SCT025 24/17 Q1018=");
  assert.equal(m.temperatura, 24);
  assert.equal(m.visibilidade, "≥10");
  assert.equal(m.qnh, "1018");
  assert.deepEqual(m.vento, { direcao: "140", velocidade: 8, rajada: null });
  assert.equal(m.observado, "10/18:00Z");
  assert.equal(m.condicao.texto, "Parcialmente nublado");
});
test("METAR real do SBMT apresenta temperatura e vento publicados", () => {
  const m = lerMetar(
    "METAR SBMT 111200Z 34006KT 280V030 9999 BKN020 25/20 Q1015=",
  );
  assert.equal(m.temperatura, 25);
  assert.equal(m.vento.direcao, "340");
  assert.equal(m.vento.velocidade, 6);
  assert.equal(m.qnh, "1015");
});
test("METAR sem dados não fabrica números", () => {
  const m = lerMetar(undefined);
  for (const chave of [
    "temperatura",
    "visibilidade",
    "qnh",
    "vento",
    "observado",
  ])
    assert.equal(m[chave], null);
});
test("observação não incorpora trovoada prevista em tendência", () => {
  const m = lerMetar(
    "METAR SBMT 101800Z VRB03KT CAVOK M02/M05 Q1009 TEMPO 3000 TSRA BKN012CB",
  );
  assert.equal(m.temperatura, -2);
  assert.equal(m.visibilidade, "≥10");
  assert.equal(m.vento.direcao, "VRB");
  assert.equal(m.condicao.texto, "Sem nuvens significativas");
});
test("TAF usa períodos publicados e conserva PROB TEMPO", () => {
  const p = lerTaf(
    "TAF SBMT 101630Z 1018/1118 14008KT 9999 SCT020 PROB30 TEMPO 1020/1023 4000 TSRA BKN020CB FM110200 09005KT CAVOK",
  );
  assert.equal(p.length, 3);
  assert.equal(p[0].tipo, "Base");
  assert.equal(p[1].tipo, "PROB30 TEMPO");
  assert.equal(p[1].texto, "Trovoadas");
  assert.equal(p[2].periodo, "Dia 11 · 02:00Z");
  assert.deepEqual(lerTaf(undefined), []);
});
test("previsão diária resume dia, temperatura TX e ícone sem detalhes extras", () => {
  const dias = lerPrevisaoDiaria(
    "TAF SBMT 111200Z 1112/1124 30010KT CAVOK TX30/1117Z TN22/1124Z",
  );
  assert.deepEqual(dias, [{ dia: "11", temperatura: 30, codigo: "clear-day" }]);
});
test("previsão diária não inventa temperatura quando o TAF não publica TX/TN", () => {
  assert.deepEqual(
    lerPrevisaoDiaria("TAF SBMT 111200Z 1112/1124 30010KT CAVOK"),
    [],
  );
});
