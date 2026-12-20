import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Toque } from "@/src/components/ui";
import { Simbolo } from "./Simbolo";

/** Clima local compacto alinhado à esquerda, como um painel diário. */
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
          {local} · {icao}
        </Text>
      </Toque>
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
    fontWeight: "600",
    color: "rgba(255,255,255,0.9)",
    ...sombra,
  },
  espaco: { height: 60, marginTop: 4, alignSelf: "flex-start" },
  temperatura: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "300",
    color: "#FFFFFF",
    marginLeft: 2,
    ...sombra,
  },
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
