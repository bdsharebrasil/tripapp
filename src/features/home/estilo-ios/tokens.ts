/** Cores de sistema do iOS (modo escuro) e helpers de forma. */
export const ios = {
  azul: "#0A84FF",
  verde: "#30D158",
  laranja: "#FF9F0A",
  vermelho: "#FF453A",
  roxo: "#BF5AF2",
  ciano: "#64D2FF",
  amarelo: "#FFD60A",
  cinza: "#8E8E93",
  rotulo: "#FFFFFF",
  rotuloSec: "rgba(235,235,245,0.64)",
  rotuloTer: "rgba(235,235,245,0.32)",
  separador: "rgba(84,84,88,0.65)",
  folha: "#1C1C1E",
  grupo: "#2C2C2E",
  vidroBorda: "rgba(255,255,255,0.16)",
} as const;

/** "Squircle" do iOS: cantos contínuos em vez de arcos simples. */
export const continuo = { borderCurve: "continuous" } as const;
