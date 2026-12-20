import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Toque } from "@/src/components/ui";
import { Simbolo } from "./Simbolo";

/** Cabeçalho centralizado: local, temperatura grande, condição e máxima. */
export function HeroClima({
  local,
  icao,
  temperatura,
  condicao,
  maxima,
  carregando,
  aoEditarLocal,
}: {
  local: string;
  icao: string;
  temperatura: number | null;
  condicao: string;
  maxima: number | null;
  carregando: boolean;
  aoEditarLocal: () => void;
}) {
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
          {local}
        </Text>
      </Toque>
      <Text style={s.icao}>{icao}</Text>
      {carregando && temperatura == null ? (
        <ActivityIndicator color="#FFFFFF" size="large" style={s.espaco} />
      ) : (
        <Text
          style={s.temperatura}
          adjustsFontSizeToFit
          numberOfLines={1}
          accessibilityLabel={`Temperatura ${temperatura ?? "indisponível"} graus`}
        >
          {temperatura == null ? "—" : `${temperatura}°`}
        </Text>
      )}
      <Text style={s.condicao}>{condicao}</Text>
      {maxima != null && <Text style={s.maxima}>Máx {maxima}°</Text>}
    </View>
  );
}

const sombra = {
  textShadowColor: "rgba(0,0,0,0.18)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
} as const;

const s = StyleSheet.create({
  raiz: { alignItems: "center", paddingTop: 12, paddingBottom: 8 },
  localBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    maxWidth: "88%",
  },
  local: { fontSize: 28, fontWeight: "500", color: "#FFFFFF", ...sombra },
  icao: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1,
    color: "rgba(255,255,255,0.72)",
    marginTop: 2,
  },
  espaco: { height: 104, marginTop: 4 },
  temperatura: {
    fontSize: 98,
    lineHeight: 104,
    fontWeight: "200",
    color: "#FFFFFF",
    marginLeft: 14, // compensa o grau para centralizar o número
    ...sombra,
  },
  condicao: { fontSize: 20, fontWeight: "500", color: "#FFFFFF", ...sombra },
  maxima: {
    fontSize: 20,
    fontWeight: "500",
    color: "rgba(255,255,255,0.86)",
    marginTop: 2,
    ...sombra,
  },
});
