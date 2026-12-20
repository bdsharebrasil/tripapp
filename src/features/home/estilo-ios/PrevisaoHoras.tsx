import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { WeatherIcon } from "@/src/components/WeatherIcon";
import type { PrevisaoHora } from "@/src/features/home/previsaoDiaria";

export function PrevisaoHoras({ horas }: { horas: PrevisaoHora[] }) {
  return (
    <View style={s.linha}>
      {horas.map((hora, indice) => {
        const atual = indice === 0;
        return (
          <View key={hora.rotulo} style={[s.tile, atual && s.tileAtual]}>
            <Text style={[s.rotulo, atual && s.rotuloAtual]}>{hora.rotulo}</Text>
            <WeatherIcon codigo={hora.codigo} size={24} />
            <Text style={s.temperatura}>
              {hora.temperatura == null ? "—" : `${Math.round(hora.temperatura)}°`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: "row", gap: 8, marginTop: 18 },
  tile: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "rgba(9,16,38,0.5)",
  },
  tileAtual: {
    borderColor: "transparent",
    backgroundColor: "#3B7DE9",
  },
  rotulo: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255,255,255,0.7)",
  },
  rotuloAtual: { color: "#FFFFFF" },
  temperatura: { fontSize: 16, fontWeight: "700", color: "#FFFFFF" },
});
