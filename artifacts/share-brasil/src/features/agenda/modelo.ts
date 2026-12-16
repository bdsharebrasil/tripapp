export type VooConclusao = {
  id: string;
  data_agendada?: string;
  horario_previsto_agendamento?: string;
  status?: string;
  status_voo?: string;
  situacao_voo?: string;
  situacao?: string;
  concluido?: boolean;
  finalizado?: boolean;
  concluido_em?: string | null;
  finalizado_em?: string | null;
  encerrado_em?: string | null;
};

const normalizarStatus = (valor?: string) =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

const statusDaSolicitacao = (voo: VooConclusao) =>
  normalizarStatus(
    voo.status_voo || voo.situacao_voo || voo.situacao || voo.status,
  );

export function solicitacaoConcluida(voo: VooConclusao) {
  const status = statusDaSolicitacao(voo);
  if (/^(CANCEL|CANCELED|CANCELLED|RECUS|REJEIT|REPROV)/.test(status))
    return false;

  return (
    voo.concluido === true ||
    voo.finalizado === true ||
    Boolean(voo.concluido_em || voo.finalizado_em || voo.encerrado_em) ||
    /(^|_)(CONCLUID[OA]|FINALIZAD[OA]|ENCERRAD[OA]|REALIZAD[OA]|COMPLETED|DONE)(_|$)/.test(
      status,
    )
  );
}

function momentoConclusao(voo: VooConclusao) {
  const timestamps = [voo.concluido_em, voo.finalizado_em, voo.encerrado_em];
  for (const valor of timestamps) {
    if (!valor) continue;
    const instante = Date.parse(valor);
    if (Number.isFinite(instante)) return instante;
  }

  const data = String(voo.data_agendada || "").slice(0, 10);
  if (!data) return 0;
  const hora =
    String(voo.horario_previsto_agendamento || "").match(/\d{2}:\d{2}/)?.[0] ||
    "23:59";
  const instante = Date.parse(`${data}T${hora}:00`);
  return Number.isFinite(instante) ? instante : 0;
}

export function ultimasSolicitacoesConcluidas<T extends VooConclusao>(
  voos: readonly T[],
): T[] {
  return voos
    .filter(solicitacaoConcluida)
    .sort((a, b) => momentoConclusao(b) - momentoConclusao(a))
    .slice(0, 3);
}
