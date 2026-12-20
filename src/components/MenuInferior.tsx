import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSegments, type Href } from "expo-router";
import {
  AccessibilityInfo,
  Keyboard,
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { Icon, Toque, type Icone } from "./ui";

const ORDEM_ROTAS = [
  "agenda",
  "plano-voo",
  "index",
  "financeiro",
  "perfil",
] as const;

type RotaTab = (typeof ORDEM_ROTAS)[number];

const ITENS: Record<RotaTab, { titulo: string; icone: Icone; accent: string }> =
  {
    agenda: { titulo: "Voos", icone: "airplane", accent: "#38BDF8" },
    "plano-voo": { titulo: "Plano", icone: "map", accent: "#A78BFA" },
    index: { titulo: "Início", icone: "home", accent: "#2F70E8" },
    financeiro: { titulo: "Financeiro", icone: "wallet", accent: "#34D399" },
    perfil: { titulo: "Perfil", icone: "user", accent: "#F59E0B" },
  };

const ALTURA = 78;

const PALETA = {
  plateHi: "#1b1529",
  plateLo: "#0c0814",
  iconeInativo: "#a79eb8",
  iconeAtivo: "#1a1420",
  cast: "rgba(0,0,0,.74)",
} as const;

const MOLA_TAP = {
  stiffness: 140,
  damping: 24,
  mass: 1,
  overshootClamping: true,
};
const MOLA_ARRASTE = {
  stiffness: 900,
  damping: 60,
  mass: 1,
  overshootClamping: true,
};

type Geo = {
  W: number;
  H: number;
  R: number;
  D: number;
  RB: number;
  S: number;
  pad: number;
  cell: number;
};

const GEO_VAZIO: Geo = { W: 0, H: ALTURA, R: 0, D: 0, RB: 0, S: 0, pad: 0, cell: 0 };

const AnimatedPath = Animated.createAnimatedComponent(Path);

function limitar(v: number, a: number, b: number) {
  "worklet";
  return v < a ? a : v > b ? b : v;
}

function slotDe(g: { pad: number; cell: number }, i: number) {
  "worklet";
  return g.pad + (i + 0.5) * g.cell;
}

function curvaAba(x: number, g: Geo, i: number) {
  "worklet";
  if (g.cell <= 0) return 0;
  const dx = Math.abs(x - slotDe(g, i));
  const t = limitar(1 - dx / (g.cell * 0.55), 0, 1);
  return t * t * (3 - 2 * t);
}

function forcaLiquida(alvo: number, x: number, cell: number, arrastando: boolean) {
  "worklet";
  return (
    limitar((alvo - x) / Math.max(cell * 0.5, 1), -1, 1) *
    (arrastando ? 0.5 : 1)
  );
}

function alcance(s: number, rb: number, by: number) {
  "worklet";
  return Math.sqrt(Math.max((s + rb) ** 2 - (s - by) ** 2, 1));
}

// Encaixe único: dois ombros tangentes e uma tigela que envolve a bolinha.
function caminhoSocket(g: Geo, bx: number, sL: number, sR: number) {
  "worklet";
  const W = g.W;
  const H = g.H;
  const R = g.R;
  const rb = g.RB;
  const by = 0;
  const lado = (s: number, sinal: number) => {
    const L = s + rb;
    const sx = bx + sinal * alcance(s, rb, by);
    return { sx, tx: sx + ((bx - sx) / L) * s, ty: s + ((by - s) / L) * s };
  };
  const A = lado(sL, -1);
  const B = lado(sR, 1);
  const a0 = Math.atan2(A.ty - by, A.tx - bx);
  const a1 = Math.atan2(B.ty - by, B.tx - bx);
  let varredura = ((a0 - a1) * 180) / Math.PI;
  while (varredura < 0) varredura += 360;
  const grande = varredura > 180 ? 1 : 0;
  const n = (v: number) => v.toFixed(2);
  return (
    `M0 ${n(R)}A${n(R)} ${n(R)} 0 0 1 ${n(R)} 0` +
    `L${n(limitar(A.sx, R, W - R))} 0` +
    `A${n(sL)} ${n(sL)} 0 0 1 ${n(A.tx)} ${n(A.ty)}` +
    `A${n(rb)} ${n(rb)} 0 ${grande} 0 ${n(B.tx)} ${n(B.ty)}` +
    `A${n(sR)} ${n(sR)} 0 0 1 ${n(limitar(B.sx, R, W - R))} 0` +
    `L${n(W - R)} 0A${n(R)} ${n(R)} 0 0 1 ${n(W)} ${n(R)}` +
    `L${n(W)} ${n(H - R)}A${n(R)} ${n(R)} 0 0 1 ${n(W - R)} ${n(H)}` +
    `L${n(R)} ${n(H)}A${n(R)} ${n(R)} 0 0 1 0 ${n(H - R)}Z`
  );
}

function calcularGeo(W: number, count: number): Geo {
  const H = ALTURA;
  const pad = limitar(W * 0.105, 26, 54);
  const cell = (W - 2 * pad) / count;
  const R = limitar(H * 0.2, 13, 20);
  const sala = pad + cell / 2 - R - 6;
  let D = Math.min(H * 0.68, cell * 0.78);
  for (let i = 0; i < 3; i++) {
    const hw = alcance(D * 0.22, D / 2 + 6, 0);
    if (hw <= sala) break;
    D *= sala / hw;
  }
  D = Math.max(Math.round(D), 30);
  return { W, H, R, D, RB: D / 2 + 6, S: D * 0.22, pad, cell };
}

function iconeDe(nome: RotaTab, cor: string, peso: number) {
  if (nome === "agenda") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16Z"
          fill={cor}
        />
      </Svg>
    );
  }
  return (
    <Icon name={ITENS[nome].icone} size={22} strokeWidth={peso} color={cor} />
  );
}

type AbaProps = {
  nome: RotaTab;
  indice: number;
  geo: SharedValue<Geo>;
  x: SharedValue<number>;
  arrastando: SharedValue<boolean>;
  ativoIdx: SharedValue<number>;
  selecionada: boolean;
  onPress: () => void;
};

function Aba({
  nome,
  indice,
  geo,
  x,
  arrastando,
  ativoIdx,
  selecionada,
  onPress,
}: AbaProps) {
  const meta = ITENS[nome];

  const estiloFrame = useAnimatedStyle(() => {
    const t = curvaAba(x.value, geo.value, indice);
    return { transform: [{ translateY: (-t * geo.value.H) / 2 }] };
  });
  const estiloInativo = useAnimatedStyle(() => ({
    opacity: 1 - curvaAba(x.value, geo.value, indice),
  }));
  const estiloAtivo = useAnimatedStyle(() => ({
    opacity: curvaAba(x.value, geo.value, indice),
  }));
  const estiloRotulo = useAnimatedStyle(() => {
    const t = curvaAba(x.value, geo.value, indice);
    const mostra = arrastando.value || ativoIdx.value === indice ? 1 : 0;
    return {
      opacity: t * mostra,
      transform: [{ translateY: (1 - t) * 7 }],
    };
  });

  return (
    <Toque
      haptico="selecao"
      accessibilityRole="tab"
      accessibilityLabel={meta.titulo}
      accessibilityState={{ selected: selecionada }}
      onPress={onPress}
      style={s.aba}
    >
      <Animated.View style={[s.frameIcone, estiloFrame]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, s.centro, estiloInativo]}
        >
          {iconeDe(nome, PALETA.iconeInativo, 1.9)}
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, s.centro, estiloAtivo]}>
          {iconeDe(nome, PALETA.iconeAtivo, 2.4)}
        </Animated.View>
      </Animated.View>
      <Animated.Text
        numberOfLines={1}
        style={[s.rotulo, { color: meta.accent }, estiloRotulo]}
      >
        {meta.titulo}
      </Animated.Text>
    </Toque>
  );
}

function BarraMeniscus({
  rotasVisiveis,
  ativa,
  onSelect,
}: {
  rotasVisiveis: RotaTab[];
  ativa: string;
  onSelect: (nome: RotaTab) => void;
}) {
  const insets = useSafeAreaInsets();
  const [teclado, setTeclado] = useState(false);
  const [reduzir, setReduzir] = useState(false);
  const [geoJS, setGeoJS] = useState<Geo | null>(null);

  const count = Math.max(1, rotasVisiveis.length);
  const indiceInicio = Math.max(0, rotasVisiveis.indexOf("index" as RotaTab));
  const ultimoIndice = useRef(indiceInicio);
  const encontrado = rotasVisiveis.findIndex((r) => r === ativa);
  if (encontrado >= 0) ultimoIndice.current = encontrado;
  const indiceAtivo = ultimoIndice.current;
  const cores = rotasVisiveis.map((r) => ITENS[r].accent);

  const geo = useSharedValue<Geo>(GEO_VAZIO);
  const x = useSharedValue(0);
  const alvo = useSharedValue(0);
  const arrastando = useSharedValue(false);
  const ativoIdx = useSharedValue(indiceAtivo);
  const visivel = useSharedValue(0);
  const inicioX = useRef(0);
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
      setTeclado(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setTeclado(false),
    );
    return () => {
      ativo = false;
      motion.remove();
      show.remove();
      hide.remove();
    };
  }, []);

  const irPara = (i: number) => {
    ativoIdx.value = i;
    const g = geo.value;
    if (g.cell <= 0) return;
    const destino = slotDe(g, i);
    if (Math.abs(alvo.value - destino) < 0.5) return;
    alvo.value = destino;
    x.value = reduzir ? destino : withSpring(destino, MOLA_TAP);
  };

  useEffect(() => {
    if (!geoJS) return;
    const primeiraVez = visivel.value === 0;
    const larguraMudou = geo.value.W !== geoJS.W;
    geo.value = geoJS;
    ativoIdx.value = indiceAtivo;
    if (primeiraVez || larguraMudou) {
      const destino = slotDe(geoJS, indiceAtivo);
      alvo.value = destino;
      x.value = destino;
      visivel.value = 1;
      return;
    }
    irPara(indiceAtivo);
  }, [geoJS, indiceAtivo]);

  const aoEscolher = (nome: RotaTab) => {
    irPara(rotasVisiveis.indexOf(nome));
    onSelect(nome);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesto) =>
          Math.abs(gesto.dx) > 8 && Math.abs(gesto.dx) > Math.abs(gesto.dy) * 1.4,
        onPanResponderGrant: () => {
          inicioX.current = x.value;
          arrastando.value = true;
        },
        onPanResponderMove: (_, gesto) => {
          const g = geo.value;
          if (g.cell <= 0) return;
          const p = limitar(
            inicioX.current + gesto.dx,
            slotDe(g, 0),
            slotDe(g, count - 1),
          );
          alvo.value = p;
          x.value = reduzir ? p : withSpring(p, MOLA_ARRASTE);
        },
        onPanResponderRelease: () => {
          arrastando.value = false;
          const g = geo.value;
          if (g.cell <= 0) return;
          const idx = limitar(
            Math.round((alvo.value - g.pad - g.cell / 2) / g.cell),
            0,
            count - 1,
          );
          irPara(idx);
          const rota = rotasRef.current[idx];
          if (rota) onSelect(rota);
        },
        onPanResponderTerminate: () => {
          arrastando.value = false;
          irPara(ativoIdx.value);
        },
      }),
    [count, reduzir, onSelect],
  );

  const animacaoCaminho = useAnimatedProps(() => {
    const g = geo.value;
    const q = forcaLiquida(alvo.value, x.value, g.cell, arrastando.value);
    const mag = Math.abs(q);
    const sL = limitar(g.S * (1 + 0.06 * mag + 0.4 * q), g.S * 0.55, g.S * 2.1);
    const sR = limitar(g.S * (1 + 0.06 * mag - 0.4 * q), g.S * 0.55, g.S * 2.1);
    return { d: caminhoSocket(g, x.value, sL, sR) };
  });

  const estiloBolinha = useAnimatedStyle(() => {
    const g = geo.value;
    if (g.cell <= 0) return { opacity: 0 };
    const q = forcaLiquida(alvo.value, x.value, g.cell, arrastando.value);
    const sx = 1 + 0.06 * Math.min(Math.abs(q), 1);
    const cor = interpolateColor(
      x.value,
      cores.map((_, i) => slotDe(g, i)),
      cores,
    );
    return {
      width: g.D,
      height: g.D,
      borderRadius: g.D / 2,
      opacity: visivel.value,
      backgroundColor: cor,
      shadowColor: cor,
      transform: [
        { translateX: x.value - g.D / 2 },
        { translateY: -g.D / 2 },
        { scaleX: sx },
        { scaleY: 1 / sx },
      ],
    };
  });

  if (teclado) return null;

  const aoLayout = (e: LayoutChangeEvent) => {
    const W = Math.round(e.nativeEvent.layout.width);
    if (W < 40) return;
    setGeoJS((anterior) =>
      anterior?.W === W ? anterior : calcularGeo(W, count),
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        s.wrapper,
        { bottom: Math.max(12, insets.bottom) },
      ]}
    >
      <View style={s.dock} onLayout={aoLayout}>
        <View pointerEvents="none" style={s.chao} />
        <Svg
          width={geoJS?.W ?? 0}
          height={ALTURA}
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id="menisco-plate" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={PALETA.plateHi} />
              <Stop offset="1" stopColor={PALETA.plateLo} />
            </LinearGradient>
            <LinearGradient id="menisco-rim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.6} />
              <Stop offset="1" stopColor="#ffffff" stopOpacity={0.06} />
            </LinearGradient>
          </Defs>
          <AnimatedPath
            animatedProps={animacaoCaminho}
            fill="url(#menisco-plate)"
            stroke="url(#menisco-rim)"
            strokeWidth={1}
          />
        </Svg>

        <Animated.View pointerEvents="none" style={[s.bolinha, estiloBolinha]} />

        <View
          accessibilityRole="tablist"
          accessibilityLabel="Seções"
          style={[s.trilha, { paddingHorizontal: geoJS?.pad ?? 0 }]}
          {...panResponder.panHandlers}
        >
          {rotasVisiveis.map((nome, i) => (
            <Aba
              key={nome}
              nome={nome}
              indice={i}
              geo={geo}
              x={x}
              arrastando={arrastando}
              ativoIdx={ativoIdx}
              selecionada={nome === ativa}
              onPress={() => aoEscolher(nome)}
            />
          ))}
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
      onSelect={handleSelect}
    />
  );
}

const s = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 1000,
    elevation: 1000,
  },
  dock: {
    height: ALTURA,
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  chao: {
    position: "absolute",
    top: "46%",
    bottom: "6%",
    left: "7%",
    right: "7%",
    borderRadius: 999,
    backgroundColor: PALETA.plateLo,
    shadowColor: PALETA.cast,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 22,
  },
  bolinha: {
    position: "absolute",
    left: 0,
    top: 0,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.42)",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 26,
  },
  trilha: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
  },
  aba: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  frameIcone: {
    width: 26,
    height: 26,
  },
  centro: {
    alignItems: "center",
    justifyContent: "center",
  },
  rotulo: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.6,
  },
});
