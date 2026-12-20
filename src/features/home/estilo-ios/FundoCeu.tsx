import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";

export type StatusTempoVisual =
  | "limpo"
  | "parcial"
  | "nublado"
  | "chuva"
  | "tempestade"
  | "neblina"
  | "noite";

const PALETAS: Record<StatusTempoVisual, readonly [string, string]> = {
  limpo: ["#1B4D8C", "#0F294A"],
  parcial: ["#23456E", "#12243A"],
  nublado: ["#293545", "#141C26"],
  chuva: ["#1B344D", "#0E1B29"],
  tempestade: ["#2C2342", "#131324"],
  neblina: ["#2B3B47", "#141E26"],
  noite: ["#0E1B36", "#091122"],
};

function Nuvem({
  x,
  y,
  escala = 1,
  cor,
  opacidade,
}: {
  x: number;
  y: number;
  escala?: number;
  cor: string;
  opacidade: number;
}) {
  return (
    <Path
      d="M22 68C10 68 2 60 2 49c0-11 8-20 19-21C25 12 37 4 51 4c17 0 29 11 31 26 13 0 24 9 24 21 0 13-9 20-22 20H22Z"
      transform={`translate(${x} ${y}) scale(${escala})`}
      fill={cor}
      opacity={opacidade}
    />
  );
}

function CenaCeu({
  status,
  altura,
}: {
  status: StatusTempoVisual;
  altura: number;
}) {
  const diaClaro = status === "limpo" || status === "parcial";
  const noite = status === "noite";
  const nublado = ["parcial", "nublado", "chuva", "tempestade", "neblina"].includes(
    status,
  );
  const precipitacao = status === "chuva" || status === "tempestade";
  const corNuvem = status === "tempestade" ? "#A9A3BD" : "#DCEAFF";
  const gotas = Array.from({ length: 7 }, (_, i) => 238 + i * 18);

  return (
    <Svg
      width="100%"
      height={altura}
      viewBox="0 0 390 340"
      preserveAspectRatio="xMidYMin slice"
      style={StyleSheet.absoluteFill}
    >
      {diaClaro ? (
        <>
          <Circle cx={318} cy={72} r={51} fill="#FFD786" opacity={0.14} />
          <Circle cx={318} cy={72} r={34} fill="#FFD786" opacity={0.68} />
        </>
      ) : null}
      {noite ? (
        <>
          <Path
            d="M318 38a37 37 0 1 0 34 56 33 33 0 0 1-34-56Z"
            fill="#D9E7FF"
            opacity={0.82}
          />
          {[
            [252, 50],
            [286, 119],
            [355, 124],
            [370, 45],
          ].map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2} fill="#EAF2FF" opacity={0.8} />
          ))}
        </>
      ) : null}
      {nublado ? (
        <>
          <Nuvem
            x={status === "parcial" ? 244 : 218}
            y={status === "parcial" ? 94 : 80}
            escala={status === "parcial" ? 1.08 : 1.38}
            cor={corNuvem}
            opacidade={status === "parcial" ? 0.38 : 0.28}
          />
          {status === "nublado" || status === "neblina" ? (
            <Nuvem
              x={18}
              y={146}
              escala={1.28}
              cor={corNuvem}
              opacidade={0.18}
            />
          ) : null}
        </>
      ) : null}
      {precipitacao
        ? gotas.map((x, i) => (
            <Path
              key={x}
              d={`M${x} ${i % 2 ? 160 : 174}l-8 20`}
              stroke="#C7DDF5"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.55}
            />
          ))
        : null}
      {status === "tempestade" ? (
        <Path
          d="m295 157-18 29h14l-7 22 27-34h-15l8-17Z"
          fill="#FFE08A"
          opacity={0.84}
        />
      ) : null}
      {status === "neblina"
        ? [174, 193, 212].map((y) => (
            <Path
              key={y}
              d={`M24 ${y}c38-12 71 12 109 0s72 12 112 0 79 9 118-2`}
              stroke="#DCE8F2"
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.2}
            />
          ))
        : null}
    </Svg>
  );
}

export function resolverStatusTempo(params: {
  metar?: string | null;
  codigoClima?: number | null;
  hora?: number;
}): StatusTempoVisual {
  const raw = String(params.metar || "").toUpperCase();
  const hora = params.hora ?? new Date().getHours();
  const noite = hora < 5 || hora >= 19;

  if (/\b(TS|VCTS|CB)\b/.test(raw) || (params.codigoClima ?? 0) >= 95) {
    return "tempestade";
  }
  if (/\b(RA|DZ|SHRA|TSRA)\b/.test(raw) || (params.codigoClima ?? 0) >= 51) {
    return "chuva";
  }
  if (/\b(FG|BR|HZ|FU)\b/.test(raw) || [45, 48].includes(params.codigoClima ?? -1)) {
    return "neblina";
  }
  if (/\b(OVC|BKN00|VV)\b/.test(raw) || params.codigoClima === 3) {
    return "nublado";
  }
  if (/\b(SCT|FEW|BKN)\b/.test(raw) || [1, 2].includes(params.codigoClima ?? -1)) {
    return noite ? "noite" : "parcial";
  }
  return noite ? "noite" : "limpo";
}

export function FundoCeu({
  status = "parcial",
  corFundo = "#070C14",
  altura = 340,
}: {
  status?: StatusTempoVisual;
  corFundo?: string;
  altura?: number;
}) {
  const [topo, meio] = PALETAS[status];

  return (
    <View pointerEvents="none" style={[s.raiz, { backgroundColor: corFundo }]}>
      <View style={[s.faixaTopo, { height: altura }]}>
        <LinearGradient
          colors={[topo, meio, corFundo]}
          locations={[0, 0.58, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <CenaCeu status={status} altura={altura} />
        <LinearGradient
          colors={["rgba(7,12,20,0.12)", "rgba(7,12,20,0.0)", corFundo]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  raiz: { ...StyleSheet.absoluteFill },
  faixaTopo: { width: "100%", overflow: "hidden" },
});