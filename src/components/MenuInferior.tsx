import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSegments, type Href } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Icon, Toque, type Icone } from "./ui";

type Props = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

type RotaTab = (typeof ORDEM_ROTAS)[number];

const ORDEM_ROTAS = [
  "agenda",
  "plano-voo",
  "index",
  "financeiro",
  "perfil",
] as const;

const ITENS: Record<
  RotaTab,
  { titulo: string; icone: Icone; accent: string }
> = {
  agenda: { titulo: "Meus voos", icone: "airplane", accent: "#38BDF8" },
  "plano-voo": { titulo: "Plano", icone: "map", accent: "#A78BFA" },
  index: { titulo: "Início", icone: "home", accent: "#2F70E8" },
  financeiro: { titulo: "Financeiro", icone: "wallet", accent: "#34D399" },
  perfil: { titulo: "Perfil", icone: "user", accent: "#F59E0B" },
};

const TEMAS = {
  dark: {
    barra: "#111B2B",
    borda: "rgba(255, 255, 255, 0.12)",
    bead: "#F5C542",
    textoAtivo: "#F5C542",
    iconeInativo: "#9AA3BC",
    textoInativo: "#C8D0E3",
    sombra: "#000000",
  },
  light: {
    barra: "#F5F2FA",
    borda: "rgba(26, 20, 32, 0.10)",
    bead: "#1A1420",
    textoAtivo: "#FFFFFF",
    iconeInativo: "#5D5470",
    textoInativo: "#4A425C",
    sombra: "#1A1420",
  },
} as const;

interface BarraMeniscusProps {
  rotasVisiveis: RotaTab[];
  ativa: string;
  tema?: "dark" | "light";
  onSelect: (nome: RotaTab) => void;
}

function BarraMeniscus({
  rotasVisiveis,
  ativa,
  tema = "dark",
  onSelect,
}: BarraMeniscusProps) {
  const insets = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);
  const [reduzir, setReduzir] = useState(false);
  const [larguraTrilha, setLarguraTrilha] = useState(0);
  const [arrastando, setArrastando] = useState(false);

  const pal = TEMAS[tema];
  const count = Math.max(1, rotasVisiveis.length);
  const indiceAtivo = Math.max(
    0,
    rotasVisiveis.findIndex((r) => r === ativa),
  );

  const beadX = useRef(new Animated.Value(0)).current;
  const beadScale = useRef(new Animated.Value(1)).current;
  const dragStartX = useRef(0);
  const larguraRef = useRef(0);
  const rotasRef = useRef(rotasVisiveis);
  rotasRef.current = rotasVisiveis;

  useEffect(() => {
    let ativo = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (ativo) setReduzir(v);
    });
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduzir,
    );
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboard(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboard(false),
    );
    return () => {
      ativo = false;
      motion.remove();
      show.remove();
      hide.remove();
    };
  }, []);

  const larguraCelula = larguraTrilha > 0 ? larguraTrilha / count : 0;

  useEffect(() => {
    if (larguraCelula <= 0 || arrastando) return;
    const alvo = indiceAtivo * larguraCelula;
    if (reduzir) {
      beadX.setValue(alvo);
      return;
    }
    Animated.spring(beadX, {
      toValue: alvo,
      stiffness: 140,
      damping: 20,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [indiceAtivo, larguraCelula, arrastando, reduzir, beadX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderGrant: () => {
          setArrastando(true);
          beadX.stopAnimation((val) => {
            dragStartX.current = val;
          });
          if (!reduzir) {
            Animated.timing(beadScale, {
              toValue: 1.06,
              duration: 140,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderMove: (_, g) => {
          const maxX = Math.max(0, larguraRef.current * (count - 1));
          const proximo = Math.max(0, Math.min(maxX, dragStartX.current + g.dx));
          beadX.setValue(proximo);
        },
        onPanResponderRelease: (_, g) => {
          const cell = larguraRef.current;
          const maxX = Math.max(0, cell * (count - 1));
          const solto = Math.max(0, Math.min(maxX, dragStartX.current + g.dx));
          const idx =
            cell > 0
              ? Math.max(0, Math.min(count - 1, Math.round(solto / cell)))
              : 0;
          const alvo = idx * cell;

          Animated.parallel([
            Animated.spring(beadX, {
              toValue: alvo,
              stiffness: 140,
              damping: 20,
              useNativeDriver: true,
            }),
            Animated.spring(beadScale, {
              toValue: 1,
              stiffness: 140,
              damping: 20,
              useNativeDriver: true,
            }),
          ]).start(() => setArrastando(false));

          const rotaEscolhida = rotasRef.current[idx];
          if (rotaEscolhida) onSelect(rotaEscolhida);
        },
        onPanResponderTerminate: () => {
          setArrastando(false);
          beadScale.setValue(1);
        },
      }),
    [beadScale, beadX, count, onSelect, reduzir],
  );

  if (keyboard) return null;

  const itemAtivo = ITENS[(ativa as RotaTab) in ITENS ? (ativa as RotaTab) : "index"];

  const onLayoutTrilha = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setLarguraTrilha(w);
    larguraRef.current = w / count;
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        s.wrapper,
        { bottom: Math.max(12, insets.bottom), zIndex: 1000, elevation: 1000 },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          s.bar,
          {
            backgroundColor: pal.barra,
            borderColor: pal.borda,
            shadowColor: pal.sombra,
          },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Ambient wash sutil com a cor da aba ativa */}
        <View
          pointerEvents="none"
          style={[
            s.ambientWash,
            { backgroundColor: `${itemAtivo.accent}22` },
          ]}
        />

        <View onLayout={onLayoutTrilha} style={s.track}>
          {larguraCelula > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                s.bead,
                {
                  width: larguraCelula,
                  transform: [{ translateX: beadX }, { scale: beadScale }],
                },
              ]}
            >
              <View
                style={[
                  s.beadInner,
                  {
                    backgroundColor: pal.bead,
                    borderColor: "#FFE28A",
                  },
                ]}
              />
            </Animated.View>
          )}

          {rotasVisiveis.map((nome) => {
            const meta = ITENS[nome];
            const isAtiva = nome === ativa;
            return (
              <Toque
                key={nome}
                haptico="selecao"
                accessibilityRole="tab"
                accessibilityLabel={meta.titulo}
                accessibilityState={{ selected: isAtiva }}
                aria-selected={isAtiva}
                onPress={() => onSelect(nome)}
                style={s.tab}
              >
                <View style={s.tabContent}>
                  <View style={s.iconeFrame}>
                    {nome === "agenda" ? (
                      <Svg width={22} height={22} viewBox="0 0 24 24">
                        <Path
                          d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16Z"
                          fill={isAtiva ? "#111B2B" : pal.iconeInativo}
                        />
                      </Svg>
                    ) : (
                      <Icon
                        name={meta.icone}
                        size={20}
                        strokeWidth={isAtiva ? 2.4 : 1.9}
                        color={isAtiva ? "#111B2B" : pal.iconeInativo}
                      />
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      s.label,
                      {
                        color: isAtiva ? pal.textoAtivo : pal.textoInativo,
                      },
                    ]}
                  >
                    {meta.titulo}
                  </Text>
                </View>
              </Toque>
            );
          })}
        </View>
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
    ["diario-bordo", "novo-lancamento", "relatorio-viagem", "relatorio-voo"].includes(
      raiz,
    )
  ) {
    selected = "agenda";
  } else if (
    ["plano-voo", "preparacao-plano", "consulta-aerodromo"].includes(raiz)
  ) {
    selected = "plano-voo";
  } else if (raiz === "perfil" || raiz === "minhas-horas" || raiz === "ferias") {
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

  return (
    <BarraMeniscus
      rotasVisiveis={[...ORDEM_ROTAS]}
      ativa={selected}
      tema="dark"
      onSelect={handleSelect}
    />
  );
}

export function MenuInferior({ state }: Props) {
  const router = useRouter();

  const rotasVisiveis = ORDEM_ROTAS.filter((nome) =>
    state.routes.some((r) => r.name === nome),
  );

  const selected = state.routes[state.index]?.name ?? "";
  const visible = ITENS[selected as RotaTab] ? selected : "";

  const handleSelect = (nome: RotaTab) => {
    if (nome === "index") {
      router.replace("/(tabs)" as Href);
    } else if (nome !== selected) {
      router.navigate(`/(tabs)/${nome}` as Href);
    }
  };

  return (
    <BarraMeniscus
      rotasVisiveis={rotasVisiveis}
      ativa={visible}
      tema="dark"
      onSelect={handleSelect}
    />
  );
}

const s = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 12,
    right: 12,
  },
  bar: {
    overflow: "hidden",
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  ambientWash: {
    ...StyleSheet.absoluteFill,
    borderRadius: 999,
  },
  track: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    height: 58,
  },
  bead: {
    position: "absolute",
    top: 1,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
  },
  beadInner: {
    width: 42,
    height: 42,
    alignSelf: "center",
    borderRadius: 21,
    borderWidth: 1.5,
  },
  tab: {
    flex: 1,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  tabContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    paddingHorizontal: 4,
  },
  iconeFrame: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 9.5,
    lineHeight: 12,
  },
});