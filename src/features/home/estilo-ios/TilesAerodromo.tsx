import React, { useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Line, Polygon, Text as SvgText } from "react-native-svg";
import { Toque } from "@/src/components/ui";
import { lerMetar } from "@/src/features/home/meteorologia";
import type { Clima } from "@/src/features/plano-voo/modelo";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { continuo, ios } from "./tokens";

const VB = 100;

function Bussola({ graus }: { graus: number | null }) {
  const c = VB / 2;
  const rAnel = 47;
  const marcas = Array.from({ length: 12 }, (_, i) => i * 30);
  const ponto = (ang: number, raio: number) => ({
    x: c + raio * Math.sin((ang * Math.PI) / 180),
    y: c - raio * Math.cos((ang * Math.PI) / 180),
  });

  let seta: string | null = null;
  if (graus != null) {
    const ponta = ponto(graus, 36);
    const base = ponto(graus, rAnel);
    const rad = (graus * Math.PI) / 180;
    const dx = Math.cos(rad) * 6;
    const dy = Math.sin(rad) * 6;
    seta = `${ponta.x},${ponta.y} ${base.x + dx},${base.y + dy} ${base.x - dx},${base.y - dy}`;
  }

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      {marcas.map((a) => {
        const cardeal = a % 90 === 0;
        const p1 = ponto(a, rAnel);
        const p2 = ponto(a, rAnel - (cardeal ? 6 : 3));
        return (
          <Line
            key={a}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={
              cardeal ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)"
            }
            strokeWidth={cardeal ? 2 : 1.2}
          />
        );
      })}
      {(["N", "L", "S", "O"] as const).map((l, i) => {
        const p = ponto(i * 90, 29);
        return (
          <SvgText
            key={l}
            x={p.x}
            y={p.y + 3.5}
            fontSize={10}
            fontWeight="700"
            fill={l === "N" ? "#FF6B6B" : "rgba(255,255,255,0.7)"}
            textAnchor="middle"
          >
            {l}
          </SvgText>
        );
      })}
      {seta && <Polygon points={seta} fill={ios.ciano} />}
    </Svg>
  );
}

function Instrumento({
  titulo,
  nota,
  children,
}: {
  titulo: string;
  nota: string;
  children: React.ReactNode;
}) {
  return (
    <View style={s.instrumento}>
      <Vidro raio={999} style={s.circulo}>
        <View style={s.circuloConteudo}>{children}</View>
      </Vidro>
      <Text style={s.instrumentoTitulo} numberOfLines={1}>
        {titulo}
      </Text>
      <Text style={s.nota} numberOfLines={1}>
        {nota}
      </Text>
    </View>
  );
}

function Boletim({
  rotulo,
  fundo,
  borda,
  corTexto,
  aoAbrir,
}: {
  rotulo: "METAR" | "TAF";
  fundo: string;
  borda: string;
  corTexto: string;
  aoAbrir: () => void;
}) {
  const escala = useRef(new Animated.Value(1)).current;

  const animarPress = (ativo: boolean) => {
    Animated.spring(escala, {
      toValue: ativo ? 0.94 : 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: escala }] }}>
      <Toque
        accessibilityRole="button"
        accessibilityLabel={`Abrir mensagem ${rotulo}`}
        onPressIn={() => animarPress(true)}
        onPressOut={() => animarPress(false)}
        onPress={aoAbrir}
        style={[
          s.boletim,
          { backgroundColor: fundo, borderColor: borda },
        ]}
      >
        <Text style={[s.boletimTexto, { color: corTexto }]}>{rotulo}</Text>
        <Simbolo nome="x" sf="chevron.right" size={10} color={corTexto} />
      </Toque>
    </Animated.View>
  );
}

/** Três instrumentos circulares discretos e acessos compactos ao METAR e TAF. */
export function TilesAerodromo({
  dados,
  icao,
  aoAbrirBoletim,
}: {
  dados: Clima | null;
  icao: string;
  aoAbrirBoletim: (tipo: "METAR" | "TAF") => void;
}) {
  const m = lerMetar(dados?.metar);
  const vento =
    m.vento ??
    (dados?.wind?.speed_kt != null
      ? {
          direcao: dados.wind.variable
            ? "VRB"
            : String(dados.wind.direction_deg ?? "—"),
          velocidade: dados.wind.speed_kt,
          rajada: dados.wind.gust_kt ?? null,
        }
      : null);
  const graus =
    vento && /^\d+$/.test(vento.direcao) ? Number(vento.direcao) : null;
  const qnh =
    m.qnh ?? (dados?.qnh_hpa != null ? String(dados.qnh_hpa) : null);
  const notaVento = vento
    ? `${vento.direcao === "VRB" ? "VRB" : `${vento.direcao}°`}${
        vento.rajada ? ` · ${vento.rajada}kt` : ""
      }`
    : "Sem leitura";

  return (
    <View style={s.painel}>
      <View style={s.cabecalho}>
        <View style={s.tituloRow}>
          <Text style={s.tituloPainel}>Painel {icao}</Text>
          <Simbolo nome="wind" size={18} color={ios.ciano} />
        </View>

        <View style={s.boletins}>
          <Boletim
            rotulo="METAR"
            fundo="rgba(50, 199, 105, 0.16)"
            borda="rgba(50, 199, 105, 0.55)"
            corTexto="#6EE79B"
            aoAbrir={() => aoAbrirBoletim("METAR")}
          />
          <Boletim
            rotulo="TAF"
            fundo="rgba(255, 159, 10, 0.18)"
            borda="rgba(255, 159, 10, 0.62)"
            corTexto="#FFBE55"
            aoAbrir={() => aoAbrirBoletim("TAF")}
          />
        </View>
      </View>

      <View style={s.grade}>
        <Instrumento titulo="VENTO" nota={notaVento}>
          <View style={s.bussola}>
            <Bussola graus={graus} />
            <View style={s.bussolaCentro} pointerEvents="none">
              <Text style={s.valorMedio}>
                {vento ? vento.velocidade : "—"}
              </Text>
              <Text style={s.unidade}>kt</Text>
            </View>
          </View>
        </Instrumento>

        <Instrumento
          titulo="VISIBILIDADE"
          nota={m.visibilidade === "≥10" ? "Ampla" : "Do METAR"}
        >
          <Simbolo nome="eye" size={12} color={ios.ciano} />
          <Text style={s.valor}>{m.visibilidade ?? "—"}</Text>
          <Text style={s.unidadeMini}>km</Text>
        </Instrumento>

        <Instrumento titulo="QNH" nota="Altímetro">
          <Simbolo nome="gauge" size={12} color={ios.roxo} />
          <Text style={s.valor}>{qnh ?? "—"}</Text>
          <Text style={s.unidadeMini}>hPa</Text>
        </Instrumento>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  painel: { gap: 10 },
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  tituloRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tituloPainel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  grade: { flexDirection: "row", gap: 8 },
  instrumento: { flex: 1, minWidth: 0, alignItems: "center", gap: 4 },
  circulo: {
    width: "100%",
    maxWidth: 104,
    aspectRatio: 1,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  circuloConteudo: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  instrumentoTitulo: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
    color: "rgba(255,255,255,0.88)",
  },
  bussola: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  bussolaCentro: { position: "absolute", alignItems: "center" },
  valorMedio: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 18,
  },
  unidade: {
    fontSize: 10,
    fontWeight: "600",
    color: ios.rotuloSec,
    lineHeight: 11,
  },
  valor: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 17,
    marginTop: 1,
  },
  unidadeMini: {
    fontSize: 9,
    fontWeight: "500",
    color: ios.rotuloSec,
    lineHeight: 11,
  },
  nota: {
    fontSize: 9.5,
    fontWeight: "500",
    color: ios.rotuloSec,
    textAlign: "center",
  },
  boletins: { flexDirection: "row", alignItems: "center", gap: 6 },
  boletim: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    ...continuo,
  },
  boletimTexto: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
