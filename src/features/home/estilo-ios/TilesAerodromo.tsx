import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Text as SvgText } from "react-native-svg";
import { Toque } from "@/src/components/ui";
import { lerMetar } from "@/src/features/home/meteorologia";
import type { Clima } from "@/src/features/plano-voo/modelo";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { continuo, ios } from "./tokens";

const TAM_BUSSOLA = 72;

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
      <Text style={s.instrumentoTitulo}>{titulo}</Text>
      <Text style={s.nota} numberOfLines={1}>
        {nota}
      </Text>
    </View>
  );
}

function Boletim({
  rotulo,
  cor,
  borda,
  aoAbrir,
}: {
  rotulo: "METAR" | "TAF";
  cor: string;
  borda?: string;
  aoAbrir: () => void;
}) {
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={`Abrir mensagem ${rotulo}`}
      onPress={aoAbrir}
      style={[
        s.boletim,
        { backgroundColor: cor },
        borda && { borderWidth: 1, borderColor: borda },
      ]}
    >
      <Text style={s.boletimTexto}>{rotulo}</Text>
      <Simbolo nome="x" sf="chevron.right" size={12} color="#FFFFFF" />
    </Toque>
  );
}

/** Três instrumentos circulares compactos e acessos sempre visíveis ao METAR e TAF. */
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
    ? `${vento.direcao === "VRB" ? "Variável" : `${vento.direcao}°`}${
        vento.rajada ? ` · rajada ${vento.rajada}` : ""
      }`
    : "Sem leitura";

  return (
    <View style={s.painel}>
      <View style={s.cabecalho}>
        <Text style={s.tituloPainel}>Painel {icao}</Text>
        <Simbolo nome="wind" size={18} color={ios.ciano} />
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
          <Simbolo nome="eye" size={16} color={ios.ciano} />
          <Text style={s.valor}>{m.visibilidade ?? "—"}</Text>
          <Text style={s.unidadeGrande}>km</Text>
        </Instrumento>

        <Instrumento titulo="QNH" nota="Ajuste do altímetro">
          <Simbolo nome="gauge" size={16} color={ios.roxo} />
          <Text style={s.valor}>{qnh ?? "—"}</Text>
          <Text style={s.unidadeGrande}>hPa</Text>
        </Instrumento>
      </View>

      <View style={s.boletins}>
        <Boletim
          rotulo="METAR"
          cor="rgba(24,192,66,0.43)"
          borda="rgba(50,199,105,1)"
          aoAbrir={() => aoAbrirBoletim("METAR")}
        />
        <Boletim
          rotulo="TAF"
          cor="rgba(255,159,10,0.92)"
          aoAbrir={() => aoAbrirBoletim("TAF")}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  painel: { gap: 12 },
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tituloPainel: { fontSize: 20, fontWeight: "700", color: "#FFFFFF" },
  grade: { flexDirection: "row", gap: 8 },
  instrumento: { flex: 1, minWidth: 0, alignItems: "center", gap: 5 },
  circulo: {
    width: "100%",
    maxWidth: 136,
    aspectRatio: 1,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  circuloConteudo: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  instrumentoTitulo: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.35,
    color: "#FFFFFF",
  },
  bussola: { alignItems: "center", justifyContent: "center" },
  bussolaCentro: { position: "absolute", alignItems: "center" },
  valorMedio: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 22,
  },
  unidade: { fontSize: 10, fontWeight: "500", color: ios.rotuloSec },
  valor: { fontSize: 27, fontWeight: "700", color: "#FFFFFF", marginTop: 2 },
  unidadeGrande: {
    fontSize: 11,
    fontWeight: "500",
    color: ios.rotuloSec,
    marginTop: -2,
  },
  nota: { fontSize: 10, fontWeight: "500", color: ios.rotuloSec },
  boletins: { flexDirection: "row", gap: 10 },
  boletim: {
    flex: 1,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...continuo,
  },
  boletimTexto: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
});
