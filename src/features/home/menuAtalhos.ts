import type { Href } from "expo-router";
import type { Icone } from "@/src/components/ui";

export interface MenuAtalho {
  id: string;
  rotulo: string;
  apoio: string;
  icone: Icone;
  path: Href;
  cor: string;
  corSuave: string;
}

export const ATALHOS_KEY = "tripshare.home.shortcuts.v1";

export const ATALHOS: MenuAtalho[] = [
  {
    id: "diario",
    rotulo: "Diário",
    apoio: "Registros de voo",
    icone: "book-open",
    path: "/(tabs)/diario",
    cor: "#3171D8",
    corSuave: "rgba(96, 165, 250, 0.16)",
  },
  {
    id: "plano",
    rotulo: "Plano de voo",
    apoio: "Planejar rota",
    icone: "navigation",
    path: "/(tabs)/plano-voo",
    cor: "#167D78",
    corSuave: "rgba(45, 212, 191, 0.16)",
  },
  {
    id: "agenda",
    rotulo: "Agenda de voos",
    apoio: "Voos e escala",
    icone: "calendar",
    path: "/(tabs)/agenda",
    cor: "#7952C8",
    corSuave: "rgba(167, 139, 250, 0.16)",
  },
  {
    id: "despesas",
    rotulo: "Relatórios",
    apoio: "Despesas",
    icone: "file-text",
    path: "/(tabs)/despesa-viagem",
    cor: "#EA580C",
    corSuave: "rgba(251, 146, 60, 0.16)",
  },
  {
    id: "financeiro",
    rotulo: "Financeiro",
    apoio: "Extratos",
    icone: "wallet",
    path: "/(tabs)/financeiro",
    cor: "#118b5eff",
    corSuave: "rgba(52, 211, 153, 0.16)",
  },
  {
    id: "manutencao",
    rotulo: "Manutenção",
    apoio: "Ocorrências",
    icone: "tool",
    path: "/manutencao",
    cor: "#bd3d0bff",
    corSuave: "rgba(251, 113, 133, 0.16)",
  },
  {
    id: "ferias",
    rotulo: "Férias",
    apoio: "Programação",
    icone: "sun",
    path: "/ferias",
    cor: "#B7791F",
    corSuave: "rgba(251, 191, 36, 0.16)",
  },
  {
    id: "perfil",
    rotulo: "Meu perfil",
    apoio: "Dados pessoais",
    icone: "user",
    path: "/(tabs)/perfil",
    cor: "#3F6B83",
    corSuave: "rgba(125, 211, 252, 0.16)",
  },
];

export const PADRAO_IDS = ["diario", "plano", "despesas", "financeiro"];

export const CORES_ATALHO: Record<string, readonly [string, string]> = {
  diario: ["#78B8FF", "#2864CD"],
  plano: ["#4EE0CF", "#0D746F"],
  agenda: ["#B9A3FF", "#7546C7"],
  despesas: ["#FFB27A", "#E45A18"],
  financeiro: ["#7EE6B3", "#0E885B"],
  manutencao: ["#FFA994", "#BE3820"],
  ferias: ["#FFE074", "#BF7410"],
  perfil: ["#81D9FF", "#2E718E"],
};

export function menusPorIds(ids: readonly unknown[]): MenuAtalho[] {
  const vistos = new Set<string>();
  return ids
    .flatMap((id) => {
      if (typeof id !== "string" || vistos.has(id)) return [];
      const atalho = ATALHOS.find((item) => item.id === id);
      if (!atalho) return [];
      vistos.add(id);
      return [atalho];
    })
    .slice(0, 4);
}
