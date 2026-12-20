import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Toque, type Icone } from "@/src/components/ui";
import { Simbolo } from "./Simbolo";
import { continuo, ios } from "./tokens";

export type AtalhoIOS = {
  id: string;
  rotulo: string;
  apoio: string;
  icone: Icone;
  cores: readonly [string, string];
  aoPressionar: () => void;
};

/** Ícones de app (squircle com degradê) + botão "Editar" em texto azul. */
export function AtalhosIOS({
  itens,
  aoEditar,
}: {
  itens: AtalhoIOS[];
  aoEditar: () => void;
}) {
  return (
    <View>
      <View style={s.cabecalho}>
        <Text style={s.titulo}>Atalhos</Text>
        <Toque
          accessibilityRole="button"
          accessibilityLabel="Configurar atalhos da tela inicial"
          onPress={aoEditar}
          hitSlop={10}
          style={s.botaoEditar}
        >
          <Simbolo nome="settings" size={16} color={ios.amarelo} />
        </Toque>
      </View>
      <View style={s.linha}>
        {itens.map((a) => (
          <Toque
            key={a.id}
            accessibilityRole="button"
            accessibilityLabel={`${a.rotulo} - ${a.apoio}`}
            onPress={a.aoPressionar}
            style={s.item}
          >
            <LinearGradient
              colors={a.cores}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={s.icone}
            >
              <Simbolo nome={a.icone} size={28} color="#FFFFFF" />
            </LinearGradient>
            <Text style={s.rotulo} numberOfLines={1}>
              {a.rotulo}
            </Text>
          </Toque>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cabecalho: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  titulo: { fontSize: 22, fontWeight: "700", color: "#FFFFFF" },
  botaoEditar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,214,10,0.12)",
  },
  linha: { flexDirection: "row", gap: 10 },
  item: { flex: 1, alignItems: "center", gap: 7 },
  icone: {
    width: 56,
    height: 56,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.28)",
    ...continuo,
  },
  rotulo: {
    fontSize: 11,
    fontWeight: "500",
    color: ios.rotulo,
    textAlign: "center",
  },
});
