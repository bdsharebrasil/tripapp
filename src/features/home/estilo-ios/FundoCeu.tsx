import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

export type StatusTempoVisual =
  | "limpo"
  | "parcial"
  | "nublado"
  | "chuva"
  | "tempestade"
  | "neblina"
  | "noite";

const PALETAS: Record<StatusTempoVisual, readonly [string, string]> = {
  limpo: ["#1B4D8C", "#0F294A"],
  parcial: ["#23456E", "#12243A"],
  nublado: ["#293545", "#141C26"],
  chuva: ["#1B344D", "#0E1B29"],
  tempestade: ["#2C2342", "#131324"],
  neblina: ["#2B3B47", "#141E26"],
  noite: ["#0E1B36", "#091122"],
};

export function resolverStatusTempo(params: {
  metar?: string | null;
  codigoClima?: number | null;
  hora?: number;
}): StatusTempoVisual {
  const raw = String(params.metar || "").toUpperCase();
  const hora = params.hora ?? new Date().getHours();
  const noite = hora < 5 || hora >= 19;

  if (/\b(TS|VCTS|CB)\b/.test(raw) || (params.codigoClima ?? 0) >= 95) {
    return "tempestade";
  }
  if (/\b(RA|DZ|SHRA|TSRA)\b/.test(raw) || (params.codigoClima ?? 0) >= 51) {
    return "chuva";
  }
  if (/\b(FG|BR|HZ|FU)\b/.test(raw) || [45, 48].includes(params.codigoClima ?? -1)) {
    return "neblina";
  }
  if (/\b(OVC|BKN00|VV)\b/.test(raw) || params.codigoClima === 3) {
    return "nublado";
  }
  if (/\b(SCT|FEW|BKN)\b/.test(raw) || [1, 2].includes(params.codigoClima ?? -1)) {
    return noite ? "noite" : "parcial";
  }
  return noite ? "noite" : "limpo";
}

export function FundoCeu({
  status = "parcial",
  corFundo = "#070C14",
  altura = 340,
}: {
  status?: StatusTempoVisual;
  corFundo?: string;
  altura?: number;
}) {
  const [topo, meio] = PALETAS[status];

  return (
    <View pointerEvents="none" style={[s.raiz, { backgroundColor: corFundo }]}>
      <View style={[s.faixaTopo, { height: altura }]}>
        <LinearGradient
          colors={[topo, meio, corFundo]}
          locations={[0, 0.58, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={["rgba(7,12,20,0.12)", "rgba(7,12,20,0.0)", corFundo]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  raiz: { ...StyleSheet.absoluteFill },
  faixaTopo: { width: "100%", overflow: "hidden" },
});