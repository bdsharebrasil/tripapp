import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { WeatherIcon } from "@/src/components/WeatherIcon";
import type { PrevisaoDia } from "@/src/features/home/previsaoDiaria";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { ios } from "./tokens";

/** Cartão "Próximos dias" no estilo dos widgets do app Tempo. */
export function PrevisaoCard({
  dias,
  carregando,
  erro,
  fonte,
}: {
  dias: PrevisaoDia[];
  carregando: boolean;
  erro?: string;
  fonte: "Open-Meteo" | "TAF";
}) {
  const { width } = useWindowDimensions();
  const larguraDia = Math.max(42, Math.min(64, (Math.min(width, 720) - 48) / 7));

  return (
    <Vidro>
      <View style={s.cabecalho}>
        <Simbolo nome="calendar" size={13} color={ios.rotuloSec} />
        <Text style={s.titulo}>Previsão semanal</Text>
      </View>
      <View style={s.linha} />
      {dias.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.dias}
        >
          {dias.map((d) => {
            const data = d.data ? new Date(`${d.data}T12:00:00`) : null;
            const diaSemana = data
              ? ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][
                  data.getDay()
                ]
              : `Dia ${d.dia}`;
            return (
              <View
                key={d.data ?? d.dia}
                style={[s.dia, { width: larguraDia }]}
              >
                <Text style={[s.rotulo, d.hoje && s.rotuloHoje]}>
                  {d.hoje ? "Hoje" : diaSemana}
                </Text>
                <WeatherIcon
                  codigo={d.codigo}
                  size={larguraDia < 52 ? 21 : 26}
                />
                <View style={s.temperaturas}>
                  <Text style={s.temp}>
                    {d.temperatura == null ? "—" : `${Math.round(d.temperatura)}°`}
                  </Text>
                  {d.minima != null && (
                    <Text style={s.minima}>{Math.round(d.minima)}°</Text>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={s.vazio}>
          {carregando
            ? "Consultando previsão…"
            : erro || "Previsão semanal indisponível."}
        </Text>
      )}
      {!carregando && dias.length > 0 && (
        <Text style={s.fonte}>
          {fonte === "Open-Meteo"
            ? "Fonte: Open-Meteo · open-meteo.com"
            : "Fonte: TAF · validade operacional"}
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
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  linha: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  dias: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  dia: { alignItems: "center", gap: 6 },
  rotulo: {
    fontSize: 11,
    fontWeight: "500",
    color: ios.rotuloSec,
    textAlign: "center",
  },
  rotuloHoje: { color: "#FFFFFF", fontWeight: "600" },
  temperaturas: { alignItems: "center", gap: 1 },
  temp: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
  minima: { fontSize: 11, fontWeight: "500", color: ios.rotuloSec },
  vazio: {
    fontSize: 15,
    color: ios.rotuloSec,
    paddingHorizontal: 14,
    paddingVertical: 18,
  },
  fonte: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    fontSize: 10,
    color: ios.rotuloTer,
  },
});
