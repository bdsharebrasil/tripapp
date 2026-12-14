import React from "react";
import { Icon, type Icone } from "@/src/components/ui";
import type { CodigoClima } from "@/src/features/home/meteorologia";

const ICONE_POR_CLIMA: Record<CodigoClima, { nome: Icone; cor: string }> = {
  "clear-day": { nome: "sun", cor: "#F7C96B" },
  "partly-cloudy-day": { nome: "cloud", cor: "#D9E7F5" },
  cloudy: { nome: "cloud", cor: "#B8C7D9" },
  overcast: { nome: "cloud", cor: "#91A4BA" },
  fog: { nome: "wind", cor: "#B8C7D9" },
  rain: { nome: "cloud", cor: "#71C5E8" },
  thunderstorms: { nome: "cloud", cor: "#B5A6F4" },
  "not-available": { nome: "cloud", cor: "#9AAEC4" },
};

export function WeatherIcon({
  codigo,
  size = 24,
}: {
  codigo: CodigoClima;
  size?: number;
}) {
  const { nome, cor } = ICONE_POR_CLIMA[codigo] ?? ICONE_POR_CLIMA["not-available"];
  return <Icon name={nome} size={size} color={cor} />;
}
