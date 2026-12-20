import React, { useEffect, useState } from "react";
import { Keyboard, Platform, StyleSheet, Text, View } from "react-native";
import { useRouter, useSegments, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Toque, type Icone } from "./ui";
import { Simbolo } from "@/src/features/home/estilo-ios/Simbolo";

const ORDEM_ROTAS = [
  "agenda",
  "plano-voo",
  "index",
  "financeiro",
  "perfil",
] as const;

type RotaTab = (typeof ORDEM_ROTAS)[number];

const ITENS: Record<RotaTab, { titulo: string; icone: Icone }> = {
  agenda: { titulo: "Voos", icone: "airplane" },
  "plano-voo": { titulo: "Plano", icone: "map" },
  index: { titulo: "Início", icone: "home" },
  financeiro: { titulo: "Financeiro", icone: "wallet" },
  perfil: { titulo: "Perfil", icone: "user" },
};

const ALTURA_ABA = 62;
const COR_ATIVA = "#69A9FF";
const COR_INATIVA = "#9AA7B8";

function BarraNativa({
  ativa,
  onSelect,
}: {
  ativa: string;
  onSelect: (nome: RotaTab) => void;
}) {
  const insets = useSafeAreaInsets();
  const [teclado, setTeclado] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setTeclado(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setTeclado(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (teclado) return null;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Navegação principal"
      style={[
        s.barra,
        {
          height: ALTURA_ABA + insets.bottom,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {Platform.OS === "ios" ? (
        <BlurView
          intensity={70}
          tint="systemThinMaterialDark"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor:
              Platform.OS === "ios"
                ? "rgba(13,21,33,0.72)"
                : "#0D1521",
          },
        ]}
      />
      {ORDEM_ROTAS.map((nome) => {
        const item = ITENS[nome];
        const selecionada = nome === ativa;
        const cor = selecionada ? COR_ATIVA : COR_INATIVA;

        return (
          <Toque
            key={nome}
            accessibilityRole="tab"
            accessibilityLabel={item.titulo}
            accessibilityState={{ selected: selecionada }}
            haptico="selecao"
            onPress={() => onSelect(nome)}
            style={s.aba}
          >
            <Simbolo nome={item.icone} size={22} color={cor} peso="semibold" />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[s.rotulo, { color: cor }]}
            >
              {item.titulo}
            </Text>
          </Toque>
        );
      })}
    </View>
  );
}

export function MenuInferiorGlobal() {
  const router = useRouter();
  const segments: readonly string[] = useSegments();

  const raiz = String(segments[0] || "");
  const segunda = segments
    .slice(1)
    .find((segment) => Boolean(ITENS[String(segment) as RotaTab]));

  let selected = "";
  if (raiz === "(tabs)") {
    selected = segunda ? String(segunda) : segments.length === 1 ? "index" : "";
  } else if (
    [
      "diario-bordo",
      "novo-lancamento",
      "relatorio-viagem",
      "relatorio-voo",
    ].includes(raiz)
  ) {
    selected = "agenda";
  } else if (
    ["plano-voo", "preparacao-plano", "consulta-aerodromo"].includes(raiz)
  ) {
    selected = "plano-voo";
  } else if (
    ["perfil", "minhas-horas", "ferias"].includes(raiz)
  ) {
    selected = "perfil";
  } else if (raiz === "agenda" || raiz === "criar-agendamento") {
    selected = "agenda";
  }

  const handleSelect = (nome: RotaTab) => {
    if (nome === "index") {
      router.replace("/(tabs)" as Href);
    } else if (nome !== selected) {
      router.navigate(`/(tabs)/${nome}` as Href);
    }
  };

  return <BarraNativa ativa={selected || "index"} onSelect={handleSelect} />;
}

const s = StyleSheet.create({
  barra: {
    width: "100%",
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "stretch",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
    backgroundColor: "#0D1521",
  },
  aba: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 2,
    paddingTop: 6,
  },
  rotulo: {
    fontWeight: "600",
    fontSize: 10,
    lineHeight: 12,
    textAlign: "center",
  },
});
