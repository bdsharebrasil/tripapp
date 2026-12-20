import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Toque } from "@/src/components/ui";
import { Simbolo } from "./Simbolo";

/** Clima local compacto alinhado à esquerda, como um painel diário. */
export function HeroClima({
  local,
  icao,
  data,
  temperatura,
  condicao,
  sensacao,
  maxima,
  minima,
  carregando,
  aoEditarLocal,
}: {
  local: string;
  icao: string;
  data: string;
  temperatura: number | null;
  condicao: string;
  sensacao: number | null;
  maxima: number | null;
  minima: number | null;
  carregando: boolean;
  aoEditarLocal: () => void;
}) {
  const detalhes = [
    sensacao != null && `Sensação ${Math.round(sensacao)}°`,
    maxima != null && `Máx ${Math.round(maxima)}°`,
    minima != null && `Mín ${Math.round(minima)}°`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={s.raiz}>
      <Toque
        accessibilityRole="button"
        accessibilityLabel="Alterar local da meteorologia"
        onPress={aoEditarLocal}
        style={s.localBtn}
      >
        <Simbolo nome="map" size={13} color="rgba(255,255,255,0.9)" />
        <Text style={s.local} numberOfLines={1}>
          {local} · {icao} · agora
        </Text>
      </Toque>
      <Text style={s.data}>{data}</Text>
      {carregando && temperatura == null ? (
        <ActivityIndicator color="#FFFFFF" size="large" style={s.espaco} />
      ) : (
        <Text
          style={s.temperatura}
          adjustsFontSizeToFit
          numberOfLines={1}
          accessibilityLabel={`Temperatura ${temperatura ?? "indisponível"} graus`}
        >
          {temperatura == null ? "—" : temperatura}
          {temperatura != null && <Text style={s.unidade}>°C</Text>}
        </Text>
      )}
      <Text style={s.condicao}>{condicao}</Text>
      {detalhes !== "" && <Text style={s.maxima}>{detalhes}</Text>}
    </View>
  );
}

const sombra = {
  textShadowColor: "rgba(0,0,0,0.18)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 2,
} as const;

const s = StyleSheet.create({
  raiz: { alignItems: "flex-start", paddingTop: 2, paddingBottom: 2 },
  localBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 3,
    maxWidth: "100%",
  },
  local: {
    fontSize: 14,
    fontWeight: "200",
    color: "rgba(255,255,255,0.9)",
    ...sombra,
  },
  data: {
    fontSize: 14,
    fontWeight: "200",
    color: "rgba(255,255,255,0.86)",
    marginLeft: 4,
    ...sombra,
  },
  espaco: { height: 60, marginTop: 4, alignSelf: "flex-start" },
  temperatura: {
    fontSize: 48,
    lineHeight: 54,
    fontWeight: "300",
    color: "#FFFFFF",
    marginLeft: 2,
    ...sombra,
  },
  unidade: { fontSize: 24, fontWeight: "400" },
  condicao: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
    ...sombra,
  },
  maxima: {
    fontSize: 14,
    fontWeight: "500",
    color: "rgba(255,255,255,0.86)",
    marginTop: 1,
    ...sombra,
  },
});
