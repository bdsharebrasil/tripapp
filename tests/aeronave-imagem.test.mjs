import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(
  new URL("../src/lib/aeronave-imagem.ts", import.meta.url),
  "utf8",
);
const javascript = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
});
const imagemModule = { exports: {} };
new Function("exports", "require", "module", javascript)(
  imagemModule.exports,
  (specifier) => {
    if (specifier === "./api")
      return { API_URL: "https://api.share-brasil.com" };
    throw new Error(`Import não esperado em aeronave-imagem: ${specifier}`);
  },
  imagemModule,
);
const { imagemAeronaveExigeAutenticacao, normalizarUrlImagemAeronave } =
  imagemModule.exports;

test("chaves R2 de aeronave usam a rota pública do Worker", () => {
  assert.equal(
    normalizarUrlImagemAeronave("avatar-aeronaves/PR-ABC/foto 1.jpg"),
    null,
  );
  assert.equal(
    normalizarUrlImagemAeronave("avatar-aeronaves/PR-ABC/foto_1.jpg"),
    "https://api.share-brasil.com/api/sharebrasil/aeronave-imagem?key=avatar-aeronaves%2FPR-ABC%2Ffoto_1.jpg",
  );
  assert.equal(
    normalizarUrlImagemAeronave("aeronaves/images/PR_ABC/foto.jpg"),
    "https://api.share-brasil.com/api/sharebrasil/aeronave-imagem?key=aeronaves%2Fimages%2FPR_ABC%2Ffoto.jpg",
  );
});

test("imagem pública do Worker dispensa autenticação e preserva URLs existentes", () => {
  const url =
    "https://api.share-brasil.com/api/sharebrasil/aeronave-imagem?key=a";
  assert.equal(normalizarUrlImagemAeronave(url), url);
  assert.equal(imagemAeronaveExigeAutenticacao(url), false);
  assert.equal(
    imagemAeronaveExigeAutenticacao(
      "https://api.share-brasil.com/api/privado/documento",
    ),
    true,
  );
});
