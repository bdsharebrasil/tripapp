import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/home/previsaoDiaria.ts", import.meta.url),
  "utf8",
);
const module = { exports: {} };
let parametrosOpenMeteo;
const semana = {
  daily: {
    time: [
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ],
    temperature_2m_max: [27, 28, 29, 26, 25, 30, 31],
    temperature_2m_min: [17, 18, 19, 16, 15, 20, 21],
    weather_code: [0, 2, 3, 45, 61, 80, 95],
  },
};
new Function(
  "exports",
  "module",
  "require",
  ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  }),
)(module.exports, module, (specifier) => {
  if (specifier === "@/src/features/plano-voo/modelo") {
    return {
      buscarAerodromoRotaer: async (icao) =>
        icao === "SBMT"
          ? { coordinates: { lat: -23.5, lng: -46.6 } }
          : undefined,
      buscarClima: async () => ({}),
    };
  }
  if (specifier === "@/src/lib/api") {
    return {
      apiFetchOpenMeteo: async (params) => {
        parametrosOpenMeteo = params;
        return semana;
      },
    };
  }
  if (specifier === "./meteorologia") {
    return { lerPrevisaoDiaria: () => [] };
  }
  throw new Error(`Import inesperado: ${specifier}`);
});

const {
  buscarPrevisaoSemanal,
  codigoClimaOpenMeteo,
  normalizarPrevisaoSemanal,
} = module.exports;

test("normaliza sete dias com máximas, mínimas, condição e dia atual", () => {
  const dias = normalizarPrevisaoSemanal(
    {
      daily: {
        time: [
          "2026-12-20",
          "2026-12-21",
          "2026-12-22",
          "2026-12-23",
          "2026-12-24",
          "2026-12-25",
          "2026-12-26",
        ],
        temperature_2m_max: [27, 28, 29, 26, 25, 30, 31],
        temperature_2m_min: [17, 18, 19, 16, 15, 20, 21],
        weather_code: [0, 2, 3, 45, 61, 80, 95],
      },
    },
    "2026-12-20",
  );

  assert.equal(dias.length, 7);
  assert.deepEqual(dias[0], {
    data: "2026-12-20",
    dia: "20",
    temperatura: 27,
    minima: 17,
    codigo: "clear-day",
    hoje: true,
  });
  assert.equal(dias[1].codigo, "partly-cloudy-day");
  assert.equal(dias[2].codigo, "overcast");
  assert.equal(dias[3].codigo, "fog");
  assert.equal(dias[4].codigo, "rain");
  assert.equal(dias[6].codigo, "thunderstorms");
});

test("não apresenta uma semana se a resposta tiver menos de sete dias", () => {
  assert.throws(
    () =>
      normalizarPrevisaoSemanal({
        daily: {
          time: ["2026-12-20"],
          temperature_2m_max: [27],
          temperature_2m_min: [17],
          weather_code: [0],
        },
      }),
    /sete dias de previsão/,
  );
});

test("condições WMO desconhecidas não recebem ícone inventado", () => {
  assert.equal(codigoClimaOpenMeteo(999), "not-available");
});

test("consulta Open-Meteo usa coordenadas do ROTAER e pede exatamente sete dias", async () => {
  const dias = await buscarPrevisaoSemanal("SBMT");

  assert.equal(dias.length, 7);
  assert.equal(parametrosOpenMeteo.get("latitude"), "-23.5");
  assert.equal(parametrosOpenMeteo.get("longitude"), "-46.6");
  assert.equal(parametrosOpenMeteo.get("forecast_days"), "7");
  assert.equal(
    parametrosOpenMeteo.get("daily"),
    "weather_code,temperature_2m_max,temperature_2m_min",
  );
});
