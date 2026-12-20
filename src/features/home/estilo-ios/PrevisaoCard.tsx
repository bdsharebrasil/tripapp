import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { WeatherIcon } from "@/src/components/WeatherIcon";
import type { PrevisaoDia } from "@/src/features/home/previsaoDiaria";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { ios } from "./tokens";

/** Cartão "Próximos dias" no estilo dos widgets do app Tempo. */
export function PrevisaoCard({
  dias,
  carregando,
}: {
  dias: PrevisaoDia[];
  carregando: boolean;
}) {
  return (
    <Vidro>
      <View style={s.cabecalho}>
        <Simbolo nome="calendar" size={13} color={ios.rotuloSec} />
        <Text style={s.titulo}>PRÓXIMOS DIAS</Text>
      </View>
      <View style={s.linha} />
      {dias.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.dias}
        >
          {dias.map((d) => (
            <View key={d.dia} style={s.dia}>
              <Text style={[s.rotulo, d.hoje && s.rotuloHoje]}>
                {d.hoje ? "Hoje" : `Dia ${d.dia}`}
              </Text>
              <WeatherIcon codigo={d.codigo} size={28} />
              <Text style={s.temp}>
                {d.temperatura == null ? "—" : `${d.temperatura}°`}
              </Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <Text style={s.vazio}>
          {carregando ? "Consultando TAF…" : "Sem temperatura publicada no TAF."}
        </Text>
      )}
    </Vidro>
  );
}

const s = StyleSheet.create({
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  titulo: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    color: ios.rotuloSec,
  },
  linha: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  dias: { paddingHorizontal: 8, paddingVertical: 12 },
  dia: { width: 64, alignItems: "center", gap: 8 },
  rotulo: { fontSize: 15, fontWeight: "500", color: ios.rotuloSec },
  rotuloHoje: { color: "#FFFFFF", fontWeight: "600" },
  temp: { fontSize: 20, fontWeight: "600", color: "#FFFFFF" },
  vazio: {
    fontSize: 15,
    color: ios.rotuloSec,
    paddingHorizontal: 14,
    paddingVertical: 18,
  },
});
