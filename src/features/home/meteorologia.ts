/** Leitura conservadora de boletins ICAO para apresentação na Home.
 * Não determina autorização VFR/VMC nem converte TAF em previsão horária.
 */
export function lerMetar(raw?: string) {
  const texto = (raw || "").toUpperCase().replace(/=/g, "").split(/\b(?:RMK|BECMG|TEMPO|NOSIG)\b/)[0];
  const tokens = texto.trim().split(/\s+/);
  const hora = tokens.find(t => /^\d{6}Z$/.test(t));
  const grupoVento = tokens.find(t => /^(?:\d{3}|VRB)\d{2,3}(?:G\d{2,3})?KT$/.test(t));
  const vento = grupoVento?.match(/^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT$/);
  const temp = tokens.find(t => /^(?:M?\d{2})\/(?:M?\d{2}|\/\/)$/.test(t))?.split("/")[0];
  const qnh = tokens.find(t => /^Q\d{4}$/.test(t));
  const cavok = tokens.includes("CAVOK");
  const vis = tokens.find(t => /^\d{4}(?:NDV)?$/.test(t));
  const temperatura = temp ? Number(temp.replace("M", "-")) : null;
  const visibilidade = cavok || vis?.startsWith("9999") ? "≥10" : vis ? String(Number(vis.slice(0,4))/1000).replace(".", ",") : null;
  const condicao = condicaoBoletim(texto);
  return {
    temperatura, qnh: qnh ? qnh.slice(1) : null, visibilidade,
    vento: vento ? { direcao: vento[1], velocidade: Number(vento[2]), rajada: vento[3] ? Number(vento[3]) : null } : null,
    observado: hora ? hora.slice(0,2) + "/" + hora.slice(2,4) + ":" + hora.slice(4,6) + "Z" : null,
    condicao,
  };
}
export type CodigoClima =
  | "clear-day"
  | "partly-cloudy-day"
  | "cloudy"
  | "overcast"
  | "fog"
  | "rain"
  | "thunderstorms"
  | "not-available";

export function condicaoBoletim(raw: string): { texto: string; codigo: CodigoClima } {
  const t = raw.toUpperCase().replace(/=/g, "").split(/\bRMK\b/)[0].split(/\s+/);
  if (t.some(x => /^(?:[-+]|VC)?TS[A-Z]*$/.test(x))) return { texto: "Trovoadas", codigo: "thunderstorms" };
  if (t.some(x => /^(?:[-+]|VC)?(?:SH)?(?:RA|DZ)[A-Z]*$/.test(x))) return { texto: "Chuva", codigo: "rain" };
  if (t.some(x => /^(?:BR|FG|HZ|FZFG)$/.test(x))) return { texto: "Visibilidade reduzida", codigo: "fog" };
  if (t.some(x => /^OVC\d{3}/.test(x))) return { texto: "Encoberto", codigo: "overcast" };
  if (t.some(x => /^BKN\d{3}/.test(x))) return { texto: "Nublado", codigo: "cloudy" };
  if (t.some(x => /^(?:FEW|SCT)\d{3}/.test(x))) return { texto: "Parcialmente nublado", codigo: "partly-cloudy-day" };
  if (t.some(x => /^(?:CAVOK|SKC|CLR|NSC|NCD)$/.test(x))) return { texto: "Sem nuvens significativas", codigo: "clear-day" };
  return { texto: "Não informado", codigo: "not-available" };
}
/** Cada cartão corresponde a um período/grupo publicado, não a uma hora interpolada. */
export function lerTaf(raw?: string) {
  if (!raw) return [];
  const texto = raw.toUpperCase().replace(/[\r\n]+/g," ").trim();
  const marcadores = [...texto.matchAll(/\s+(FM\d{6}|(?:BECMG|TEMPO)\s+\d{4}\/\d{4}|PROB\d{2}\s+(?:TEMPO\s+)?\d{4}\/\d{4})\b/g)];
  const cortes = [0, ...marcadores.map(m => m.index!), texto.length];
  const grupos = cortes.slice(0,-1).map((inicio,i) => texto.slice(inicio,cortes[i+1]).trim());
  return grupos.flatMap((grupo, i) => {
    const janela = grupo.match(/\b(\d{2})(\d{2})\/(\d{2})(\d{2})\b/);
    const fm = grupo.match(/\bFM(\d{2})(\d{2})(\d{2})\b/);
    if (!janela && !fm) return [];
    const periodo = fm ? "Dia "+fm[1]+" · "+fm[2]+":"+fm[3]+"Z" : "Dia "+janela![1]+" "+janela![2]+"Z – "+janela![3]+" "+janela![4]+"Z";
    const tipo = i === 0 ? "Base" : grupo.match(/^(?:PROB\d{2}(?:\s+TEMPO)?|BECMG|TEMPO|FM)/)?.[0] || "Mudança";
    const condicao = condicaoBoletim(grupo);
    return [{ periodo, tipo, ...condicao }];
  });
}

/** Resumo diário usa somente temperaturas TX/TN publicadas no TAF. */
export function lerPrevisaoDiaria(raw?: string) {
  if (!raw) return [];
  const dias = new Map<string, { maxima: number[]; minima: number[] }>();
  for (const grupo of raw.toUpperCase().matchAll(/T([XN])(M?\d{2})\/(\d{2})\d{2}Z/g)) {
    const [, tipo, valor, dia] = grupo;
    const item = dias.get(dia) ?? { maxima: [], minima: [] };
    const temperatura = Number(valor.replace("M", "-"));
    if (tipo === "X") item.maxima.push(temperatura);
    else item.minima.push(temperatura);
    dias.set(dia, item);
  }
  const ordemCodigos = ["thunderstorms", "rain", "fog", "overcast", "cloudy", "partly-cloudy-day", "clear-day"] as const;
  const previsoes = lerTaf(raw);
  return [...dias.entries()].map(([dia, temperaturas]) => {
    const condicoesDoDia = previsoes.filter((item) =>
      item.periodo.includes(`Dia ${dia}`),
    );
    const condicao =
      ordemCodigos
        .map((codigo) => condicoesDoDia.find((item) => item.codigo === codigo))
        .find(Boolean) ?? previsoes[0];
    return {
      dia,
      temperatura:
        temperaturas.maxima.length > 0
          ? Math.max(...temperaturas.maxima)
          : temperaturas.minima.length > 0
            ? Math.min(...temperaturas.minima)
            : null,
      codigo: condicao?.codigo ?? condicaoBoletim(raw).codigo,
    };
  });
}
