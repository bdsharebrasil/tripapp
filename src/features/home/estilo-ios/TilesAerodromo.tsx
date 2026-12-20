import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Text as SvgText } from "react-native-svg";
import { Toque, type Icone } from "@/src/components/ui";
import { lerMetar } from "@/src/features/home/meteorologia";
import type { Clima } from "@/src/features/plano-voo/modelo";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { continuo, ios } from "./tokens";

const TAM_BUSSOLA = 96;

function Bussola({ graus }: { graus: number | null }) {
  const c = TAM_BUSSOLA / 2;
  const r = c - 3;
  const marcas = Array.from({ length: 36 }, (_, i) => i * 10);
  const ponto = (ang: number, raio: number) => ({
    x: c + raio * Math.sin((ang * Math.PI) / 180),
    y: c - raio * Math.cos((ang * Math.PI) / 180),
  });
  const agulha = graus == null ? null : ponto(graus, r - 14);
  const cauda = graus == null ? null : ponto(graus + 180, 10);
  return (
    <Svg width={TAM_BUSSOLA} height={TAM_BUSSOLA}>
      {marcas.map((a) => {
        const longa = a % 90 === 0;
        const p1 = ponto(a, r);
        const p2 = ponto(a, r - (longa ? 8 : 4));
        return (
          <Line
            key={a}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={longa ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.32)"}
            strokeWidth={longa ? 1.6 : 1}
          />
        );
      })}
      {(["N", "E", "S", "O"] as const).map((l, i) => {
        const p = ponto(i * 90, r - 17);
        return (
          <SvgText
            key={l}
            x={p.x}
            y={p.y + 3.5}
            fontSize={9.5}
            fontWeight="600"
            fill="rgba(255,255,255,0.78)"
            textAnchor="middle"
          >
            {l}
          </SvgText>
        );
      })}
      {agulha && cauda && (
        <>
          <Line
            x1={cauda.x}
            y1={cauda.y}
            x2={agulha.x}
            y2={agulha.y}
            stroke="#FFFFFF"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Circle cx={agulha.x} cy={agulha.y} r={3.4} fill={ios.ciano} />
        </>
      )}
    </Svg>
  );
}

function Tile({
  icone,
  titulo,
  children,
}: {
  icone: Icone;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <Vidro style={s.tile}>
      <View style={s.tileTopo}>
        <Simbolo nome={icone} size={12} color={ios.rotuloSec} />
        <Text style={s.tileTitulo}>{titulo}</Text>
      </View>
      {children}
    </Vidro>
  );
}

function Boletim({
  rotulo,
  cor,
  aoAbrir,
}: {
  rotulo: "METAR" | "TAF";
  cor: string;
  aoAbrir: () => void;
}) {
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={`Abrir mensagem ${rotulo}`}
      onPress={aoAbrir}
      style={[s.boletim, { backgroundColor: cor }]}
    >
      <Text style={s.boletimTexto}>{rotulo}</Text>
      <Simbolo nome="x" sf="chevron.right" size={12} color="#FFFFFF" />
    </Toque>
  );
}

/** Grade 2×2 de instrumentos do aeródromo + acesso ao METAR e ao TAF. */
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
  const graus = vento && /^\d+$/.test(vento.direcao) ? Number(vento.direcao) : null;
  const qnh = m.qnh ?? (dados?.qnh_hpa != null ? String(dados.qnh_hpa) : null);

  return (
    <View style={s.grade}>
      <Tile icone="navigation" titulo="VENTO">
        <View style={s.bussola}>
          <Bussola graus={graus} />
          <View style={s.bussolaCentro} pointerEvents="none">
            <Text style={s.valorMedio}>{vento ? vento.velocidade : "—"}</Text>
            <Text style={s.unidade}>kt</Text>
          </View>
        </View>
        <Text style={s.nota} numberOfLines={1}>
          {vento
            ? `${vento.direcao === "VRB" ? "Variável" : `de ${vento.direcao}°`}${vento.rajada ? ` · rajada ${vento.rajada}` : ""}`
            : "Sem leitura"}
        </Text>
      </Tile>

      <Tile icone="eye" titulo="VISIBILIDADE">
        <Text style={s.valor}>{m.visibilidade ?? "—"}</Text>
        <Text style={s.unidadeGrande}>km</Text>
        <Text style={s.nota}>
          {m.visibilidade === "≥10" ? "Visibilidade ampla" : "Do METAR"}
        </Text>
      </Tile>

      <Tile icone="gauge" titulo="QNH">
        <Text style={s.valor}>{qnh ?? "—"}</Text>
        <Text style={s.unidadeGrande}>hPa</Text>
        <Text style={s.nota}>Ajuste do altímetro</Text>
      </Tile>

      <Tile icone="file-text" titulo={`BOLETINS ${icao}`}>
        <View style={s.boletins}>
          <Boletim rotulo="METAR" cor="rgba(48,209,88,0.9)" aoAbrir={() => aoAbrirBoletim("METAR")} />
          <Boletim rotulo="TAF" cor="rgba(255,159,10,0.92)" aoAbrir={() => aoAbrirBoletim("TAF")} />
        </View>
        <Text style={s.nota}>
          {dados?.metar ? "Toque para ler a mensagem" : "Indisponível"}
        </Text>
      </Tile>
    </View>
  );
}

const s = StyleSheet.create({
  grade: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { width: "48.2%", minHeight: 168, padding: 14, justifyContent: "space-between" },
  tileTopo: { flexDirection: "row", alignItems: "center", gap: 5 },
  tileTitulo: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    color: ios.rotuloSec,
    flexShrink: 1,
  },
  bussola: { alignItems: "center", justifyContent: "center", marginVertical: 2 },
  bussolaCentro: { position: "absolute", alignItems: "center" },
  valorMedio: { fontSize: 22, fontWeight: "600", color: "#FFFFFF", lineHeight: 24 },
  unidade: { fontSize: 11, fontWeight: "500", color: ios.rotuloSec },
  valor: { fontSize: 40, fontWeight: "500", color: "#FFFFFF", marginTop: 12 },
  unidadeGrande: { fontSize: 17, fontWeight: "500", color: ios.rotuloSec, marginTop: -4 },
  nota: { fontSize: 13, fontWeight: "500", color: ios.rotuloSec },
  boletins: { gap: 8, marginTop: 8 },
  boletim: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...continuo,
  },
  boletimTexto: { fontSize: 15, fontWeight: "700", color: "#FFFFFF", letterSpacing: 0.5 },
});
