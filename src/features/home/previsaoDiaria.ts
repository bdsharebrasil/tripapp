import {
  buscarAerodromoRotaer,
  buscarClima,
} from "@/src/features/plano-voo/modelo";
import { apiFetchOpenMeteo } from "@/src/lib/api";
import { lerPrevisaoDiaria, type CodigoClima } from "./meteorologia";

export type PrevisaoDia = {
  dia: string;
  data?: string;
  temperatura: number | null;
  minima?: number | null;
  codigo: CodigoClima;
  hoje: boolean;
};

type DadosDiarios = {
  time?: unknown;
  temperature_2m_max?: unknown;
  temperature_2m_min?: unknown;
  weather_code?: unknown;
};

function registro(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

function numeroOuNulo(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

export function codigoClimaOpenMeteo(valor: unknown): CodigoClima {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return "not-available";
  }
  if (valor === 0) return "clear-day";
  if (valor === 1 || valor === 2) return "partly-cloudy-day";
  if (valor === 3) return "overcast";
  if (valor === 45 || valor === 48) return "fog";
  if ((valor >= 51 && valor <= 67) || (valor >= 80 && valor <= 82)) {
    return "rain";
  }
  if (valor >= 95 && valor <= 99) return "thunderstorms";
  return "not-available";
}

export function normalizarPrevisaoSemanal(
  resposta: unknown,
  hoje = new Date().toISOString().slice(0, 10),
): PrevisaoDia[] {
  const diario = registro(registro(resposta)?.daily) as DadosDiarios | null;
  const datas = diario?.time;
  const maximas = diario?.temperature_2m_max;
  const minimas = diario?.temperature_2m_min;
  const codigos = diario?.weather_code;
  if (
    !Array.isArray(datas) ||
    !Array.isArray(maximas) ||
    !Array.isArray(minimas) ||
    !Array.isArray(codigos) ||
    datas.length < 7 ||
    maximas.length < 7 ||
    minimas.length < 7 ||
    codigos.length < 7
  ) {
    throw new Error("A resposta não contém os sete dias de previsão.");
  }

  const dataHoje = datas.includes(hoje) ? hoje : datas[0];
  return datas.slice(0, 7).map((data, indice) => {
    if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      throw new Error("A resposta contém uma data de previsão inválida.");
    }
    return {
      data,
      dia: data.slice(-2),
      temperatura: numeroOuNulo(maximas[indice]),
      minima: numeroOuNulo(minimas[indice]),
      codigo: codigoClimaOpenMeteo(codigos[indice]),
      hoje: data === dataHoje,
    };
  });
}

/**
 * Consulta o TAF do aeródromo e retorna somente os valores TX/TN publicados.
 * O dia de referência é UTC, como os grupos de validade da mensagem ICAO.
 */
export async function buscarPrevisaoDiaria(
  icao: string,
): Promise<PrevisaoDia[]> {
  const clima = await buscarClima(icao);
  const diaUtc = String(new Date().getUTCDate()).padStart(2, "0");

  return lerPrevisaoDiaria(clima.taf).map((item) => ({
    ...item,
    hoje: item.dia === diaUtc,
  }));
}

export type PrevisaoHora = {
  rotulo: string;
  temperatura: number | null;
  codigo: CodigoClima;
};

export type ClimaAgora = {
  sensacao: number | null;
  horas: PrevisaoHora[];
};

type DadosHorarios = {
  time?: unknown;
  temperature_2m?: unknown;
  weather_code?: unknown;
};

export function normalizarClimaAgora(resposta: unknown): ClimaAgora {
  const atual = registro(registro(resposta)?.current);
  const horario = registro(registro(resposta)?.hourly) as DadosHorarios | null;
  const datas = horario?.time;
  const temperaturas = horario?.temperature_2m;
  const codigos = horario?.weather_code;
  if (
    !atual ||
    typeof atual.time !== "string" ||
    !Array.isArray(datas) ||
    !Array.isArray(temperaturas) ||
    !Array.isArray(codigos)
  ) {
    throw new Error("A resposta não contém a meteorologia atual.");
  }

  const inicioHora = `${atual.time.slice(0, 13)}:00`;
  const inicio = datas.findIndex(
    (data) => typeof data === "string" && data >= inicioHora,
  );
  const horas: PrevisaoHora[] = [
    {
      rotulo: "Agora",
      temperatura: numeroOuNulo(atual.temperature_2m),
      codigo: codigoClimaOpenMeteo(atual.weather_code),
    },
  ];
  if (inicio >= 0) {
    for (const passo of [3, 6, 9]) {
      const indice = inicio + passo;
      const data = datas[indice];
      if (typeof data !== "string") break;
      horas.push({
        rotulo: `${Number(data.slice(11, 13))}h`,
        temperatura: numeroOuNulo(temperaturas[indice]),
        codigo: codigoClimaOpenMeteo(codigos[indice]),
      });
    }
  }
  return { sensacao: numeroOuNulo(atual.apparent_temperature), horas };
}

async function coordenadasDoAerodromo(icao: string) {
  const aerodromo = await buscarAerodromoRotaer(icao);
  const coordenadas = aerodromo?.coordinates;
  if (!coordenadas) {
    throw new Error(`O ROTAER não publicou coordenadas para ${icao}.`);
  }
  return coordenadas;
}

/** Busca sete dias de máximas e mínimas para as coordenadas publicadas no ROTAER. */
export async function buscarPrevisaoSemanal(
  icao: string,
): Promise<PrevisaoDia[]> {
  const coordenadas = await coordenadasDoAerodromo(icao);
  const parametros = new URLSearchParams({
    latitude: String(coordenadas.lat),
    longitude: String(coordenadas.lng),
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
    temperature_unit: "celsius",
    timezone: "auto",
  });
  const resposta = await apiFetchOpenMeteo<unknown>(parametros);
  return normalizarPrevisaoSemanal(resposta);
}

/** Sensação térmica atual e temperaturas horárias para o painel de meteorologia. */
export async function buscarClimaAgora(icao: string): Promise<ClimaAgora> {
  const coordenadas = await coordenadasDoAerodromo(icao);
  const parametros = new URLSearchParams({
    latitude: String(coordenadas.lat),
    longitude: String(coordenadas.lng),
    current: "temperature_2m,apparent_temperature,weather_code",
    hourly: "temperature_2m,weather_code",
    forecast_days: "2",
    temperature_unit: "celsius",
    timezone: "auto",
  });
  const resposta = await apiFetchOpenMeteo<unknown>(parametros);
  return normalizarClimaAgora(resposta);
}
