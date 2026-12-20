import { JSDOM, VirtualConsole } from "jsdom";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { criarServidorQA } from "./fixtures-web.mjs";

const { server, url } = await criarServidorQA();
const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (error) => errors.push(error));
virtualConsole.on("error", (...args) => errors.push(new Error(args.join(" "))));

const waitFor = async (condition, label, document) => {
  for (let attempt = 0; attempt < 150; attempt += 1) {
    if (condition()) return;
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  throw new Error(
    `Tempo excedido: ${label}\n${document.body.textContent.slice(0, 3000)}\n${errors.map((error) => error.message).join("\n")}`,
  );
};

let dom;
try {
  dom = await JSDOM.fromURL(url, {
    resources: "usable",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      window.fetch = (input, init) =>
        fetch(
          new URL(
            typeof input === "string" ? input : input.url,
            window.location.href,
          ),
          init,
        );
      for (const key of [
        "TextEncoder",
        "TextDecoder",
        "Request",
        "Response",
        "Headers",
        "AbortController",
        "Blob",
      ]) {
        window[key] = globalThis[key];
      }
      Object.defineProperty(window, "crypto", { value: webcrypto });
      window.matchMedia = () => ({
        matches: false,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
      });
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
      window.scrollTo = () => {};
      window.HTMLElement.prototype.scrollTo = () => {};
      window.alert = () => {};
      window.confirm = () => true;
      window.URL.createObjectURL = () => "blob:qa";
      window.URL.revokeObjectURL = () => {};
      window.FontFace = class {
        async load() {
          return this;
        }
      };
      window.document.fonts = {
        add() {},
        delete() {},
        load: async () => [{}],
        ready: Promise.resolve(),
      };
    },
  });

  const document = dom.window.document;
  const text = () => document.body.textContent;
  await waitFor(
    () =>
      text().includes("PRÓXIMO AGENDAMENTO") &&
      text().includes("QA-TESTE") &&
      text().includes("Confirmado"),
    "dashboard Expo autenticado",
    document,
  );
  await waitFor(() => /DATA\d{2}\/\d{2}\/\d{4}/.test(text()), "data do voo", document);

  assert.match(text(), /DATA\d{2}\/\d{2}\/\d{4}/);
  assert.ok(text().includes("SBCY") && text().includes("SBBR"));
  assert.ok(text().includes("PREVISTO · UTC12:00"));
  assert.ok(text().includes("PAX4"));
  await waitFor(
    () =>
      text().includes("METAR") &&
      text().includes("TAF") &&
      text().includes("Fonte: Open-Meteo"),
    "boletins e previsão semanal",
    document,
  );
  assert.ok(text().includes("Previsão semanal"));
  const respostas = [...dom.window.qaResponses];
  for (const path of [
    "/api/colaborador/perfil",
    "/api/colaborador/meus-voos",
    "/api/financeiro/relatorios-despesa-viagem/minhas",
  ]) {
    assert.ok(
      respostas.some((resposta) => resposta.path === path && resposta.status === 200),
      `mock não respondeu HTTP 200 para ${path}: ${JSON.stringify(respostas)}`,
    );
  }
  assert.ok(
    !text().includes("Alguns dados não puderam ser atualizados"),
    `dashboard exibiu erro parcial; respostas: ${JSON.stringify(respostas)}`,
  );
  const menuButton = document.querySelector(
    '[aria-label="Abrir menu do aplicativo"]',
  );
  assert.ok(menuButton, "botão do menu geral está visível");
  menuButton.click();
  await waitFor(
    () =>
      text().includes("Todos os menus") &&
      text().includes("Consulta de aeródromo") &&
      text().includes("Diário de bordo") &&
      text().includes("Manutenção"),
    "menu geral com todos os módulos",
    document,
  );
  assert.equal(
    errors.length,
    0,
    errors.map((error) => error.message).join("\n"),
  );
  console.log(
    "PASS: dashboard Expo renderiza data, rota, solicitação e pax sem inventar dados METAR.",
  );
} finally {
  dom?.window.close();
  server.close();
}
