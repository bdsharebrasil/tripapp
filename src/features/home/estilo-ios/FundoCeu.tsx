import React from "react";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { CodigoClima } from "@/src/features/home/meteorologia";

const FECHADO = new Set<CodigoClima>(["rain", "thunderstorms", "overcast", "fog"]);

/** Céu em degradê, no estilo do app Tempo: muda com a hora e a condição. */
export function FundoCeu({
  codigo,
  noite,
}: {
  codigo: CodigoClima;
  noite: boolean;
}) {
  const cores = noite
    ? (["#0B1226", "#14224A", "#23396B"] as const)
    : FECHADO.has(codigo)
      ? (["#3B4B60", "#566A80", "#7C8FA5"] as const)
      : (["#2A6BB8", "#4A90D9", "#86B9EA"] as const);
  return (
    <LinearGradient
      colors={cores}
      locations={[0, 0.55, 1]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
