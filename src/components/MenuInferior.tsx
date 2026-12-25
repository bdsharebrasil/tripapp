
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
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

const ALTURA_ABA = 60;
const TAMANHO_BOLHA = 48;
const FUNDO_APP = "#070C14";
const AZUL_INDICADOR = "#2F80ED";
const AZUL_DESTAQUE = "#69A9FF";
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
  const [larguraBarra, setLarguraBarra] = useState(0);

  const indiceAtivo = Math.max(
    0,
    ORDEM_ROTAS.findIndex((r) => r === ativa),
  );
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTeclado(true));
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setTeclado(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const larguraAba = larguraBarra > 0 ? larguraBarra / ORDEM_ROTAS.length : 0;

  useEffect(() => {
    if (larguraAba <= 0) return;
    const alvo = indiceAtivo * larguraAba + (larguraAba - TAMANHO_BOLHA) / 2;
    Animated.spring(translateX, {
      toValue: alvo,
      useNativeDriver: true,
      damping: 18,
      stiffness: 220,
      mass: 0.8,
    }).start();
  }, [indiceAtivo, larguraAba, translateX]);

  if (teclado) return null;

  const aoLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== larguraBarra) setLarguraBarra(w);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[s.wrapper, { paddingBottom: insets.bottom }]}
    >
      <View
        accessibilityRole="tablist"
        accessibilityLabel="Navegação principal"
        onLayout={aoLayout}
        style={[s.barra, { height: ALTURA_ABA }]}
      >
        {Platform.OS === "ios" ? (
          <BlurView
            intensity={75}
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
                  ? "rgba(12, 22, 38, 0.84)"
                  : "#0C1626",
            },
          ]}
        />

        {/* Bolha azul elevada (Magic Indicator) */}
        {larguraAba > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              s.bolhaContainer,
              { transform: [{ translateX }] },
            ]}
          >
            <View style={s.anelRecorte}>
              <View style={s.bolhaAzul}>
                <Simbolo
                  nome={ITENS[ORDEM_ROTAS[indiceAtivo]].icone}
                  size={21}
                  color="#FFFFFF"
                  peso="semibold"
                />
              </View>
            </View>
          </Animated.View>
        )}

        {ORDEM_ROTAS.map((nome) => {
          const item = ITENS[nome];
          const selecionada = nome === ativa;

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
              <View style={s.iconeSlot}>
                {!selecionada && (
                  <Simbolo
                    nome={item.icone}
                    size={21}
                    color={COR_INATIVA}
                    peso="semibold"
                  />
                )}
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  s.rotulo,
                  { color: selecionada ? AZUL_DESTAQUE : COR_INATIVA },
                ]}
              >
                {item.titulo}
              </Text>
            </Toque>
          );
        })}
      </View>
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
  } else if (["perfil", "minhas-horas", "ferias"].includes(raiz)) {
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
  wrapper: {
    width: "100%",
    backgroundColor: "#0C1626",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(105, 169, 255, 0.22)",
  },
  barra: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    overflow: "visible",
  },
  bolhaContainer: {
    position: "absolute",
    top: -(TAMANHO_BOLHA / 2) - 4,
    width: TAMANHO_BOLHA + 10,
    height: TAMANHO_BOLHA + 10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  anelRecorte: {
    width: TAMANHO_BOLHA + 8,
    height: TAMANHO_BOLHA + 8,
    borderRadius: (TAMANHO_BOLHA + 8) / 2,
    backgroundColor: FUNDO_APP,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  bolhaAzul: {
    width: TAMANHO_BOLHA,
    height: TAMANHO_BOLHA,
    borderRadius: TAMANHO_BOLHA / 2,
    backgroundColor: AZUL_INDICADOR,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: AZUL_INDICADOR,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
  },
  aba: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 8,
    gap: 3,
    zIndex: 3,
  },
  iconeSlot: {
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  rotulo: {
    fontWeight: "600",
    fontSize: 10,
    lineHeight: 12,
    textAlign: "center",
  },
});