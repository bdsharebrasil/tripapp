import { buscarClima } from "@/src/features/plano-voo/modelo";
import { lerPrevisaoDiaria, type CodigoClima } from "./meteorologia";

export type PrevisaoDia = {
  dia: string;
  temperatura: number | null;
  codigo: CodigoClima;
  hoje: boolean;
};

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
