import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Toque } from "@/src/components/ui";
import { continuo } from "./tokens";

/** UISegmentedControl: trilho cinza com seletor deslizante. */
export function ControleSegmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
}: {
  opcoes: { chave: T; rotulo: string }[];
  valor: T;
  aoMudar: (chave: T) => void;
}) {
  const [largura, setLargura] = useState(0);
  const indice = Math.max(
    0,
    opcoes.findIndex((o) => o.chave === valor),
  );
  const segmento = largura > 0 ? (largura - 4) / opcoes.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(indice * segmento, { damping: 22, stiffness: 260 });
  }, [indice, segmento, x]);

  const seletor = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      style={s.trilho}
      onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
    >
      {segmento > 0 && (
        <Animated.View style={[s.seletor, { width: segmento }, seletor]} />
      )}
      {opcoes.map((o) => {
        const ativo = o.chave === valor;
        return (
          <Toque
            key={o.chave}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
            onPress={() => aoMudar(o.chave)}
            style={s.opcao}
          >
            <Text style={[s.texto, ativo && s.textoAtivo]}>{o.rotulo}</Text>
          </Toque>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  trilho: {
    flexDirection: "row",
    height: 34,
    padding: 2,
    borderRadius: 10,
    backgroundColor: "rgba(118,118,128,0.30)",
    ...continuo,
  },
  seletor: {
    position: "absolute",
    top: 2,
    left: 2,
    bottom: 2,
    borderRadius: 8,
    backgroundColor: "#636366",
    ...continuo,
  },
  opcao: { flex: 1, alignItems: "center", justifyContent: "center" },
  texto: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.88)" },
  textoAtivo: { fontWeight: "600", color: "#FFFFFF" },
});
