export type Perfil = {
  id: string;
  nome_completo?: string;
  nome_exibicao?: string;
  email?: string;
  email_envio?: string;
  foto_url?: string | null;
  telefone?: string;
  canac?: string;
  tipo_user?: string;
  departamento?: string;
  data_admissao?: string;
  data_nascimento?: string;
  cidade?: string;
  uf?: string;
};
export type Credencial = {
  id: string;
  tipo_habilitacao: string;
  data_validade: string | null;
};
export type PerfilCompleto = {
  perfil: Perfil;
  horas_voo_minutos?: { total: number; mes: number; ano: number } | null;
  metricas: {
    horas_totais?: number;
    voos_escalados?: number;
    ctm_abertos?: number;
  };
  tripulante?: {
    id?: string;
    tipo_licenca?: string;
    canac?: string;
    cht_qr_payload?: string | null;
    cht_qr_hash?: string | null;
    cht_pdf_key?: string | null;
    cht_emitida_em?: string | null;
    cma_classe?: string | null;
    cma_validade?: string | null;
    cht_atualizada_em?: string | null;
    cht_versao?: number;
  };
  habilitacoes?: Credencial[];
  cma?: { id: string; classe: string | null; validade: string | null } | null;
  resumo_ferias?: {
    dias_direito: number;
    dias_utilizados: number;
    dias_disponiveis: number;
  };
  ferias?: {
    id: string;
    data_inicio: string;
    data_fim: string;
    status: string;
  }[];
};
export const dataBr = (valor?: string | null) =>
  valor ? valor.slice(0, 10).split("-").reverse().join("/") : "—";
export const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const moeda = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function situacaoValidade(data?: string | null) {
  if (!data) return "Sem validade informada";
  return data.slice(0, 10) < hoje() ? "Vencido" : "Válido";
}

export type NivelValidade = "ok" | "alerta" | "critico" | "sem";
export type SituacaoCredencial = {
  nivel: NivelValidade;
  rotulo: string;
  prazo: string;
};

const prazoDias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;
const diasAte = (data: string) => {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  const [ha, hm, hd] = hoje().split("-").map(Number);
  return Math.round(
    (Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 86_400_000,
  );
};

export function situacaoCredencial(data?: string | null): SituacaoCredencial {
  if (!data) return { nivel: "sem", rotulo: "SEM VALIDADE", prazo: "" };
  const dias = diasAte(data);
  if (dias < 0)
    return {
      nivel: "critico",
      rotulo: "VENCIDO",
      prazo: `vencido há ${prazoDias(-dias)}`,
    };
  if (dias <= 15)
    return { nivel: "critico", rotulo: "URGENTE", prazo: prazoDias(dias) };
  if (dias <= 45)
    return {
      nivel: "alerta",
      rotulo: "VENCE EM BREVE",
      prazo: prazoDias(dias),
    };
  return { nivel: "ok", rotulo: "EM DIA", prazo: prazoDias(dias) };
}