import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { Icon, type Icone } from "@/src/components/ui";
import { lerMetar, lerTaf } from "./meteorologia";
import type { Clima } from "@/src/features/plano-voo/modelo";

export function FundoMeteorologia() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={s.fundo}
    >
      <LinearGradient
        colors={["#397CC6", "#28578A", "#152D4B", "#090F19"]}
        locations={[0, 0.37, 0.68, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 450"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <RadialGradient id="luz" cx="78%" cy="29%" rx="56%" ry="46%">
            <Stop offset="0" stopColor="#F8DC96" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#F8DC96" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="400" height="450" fill="url(#luz)" />
        <Path
          d="M-5 154 Q45 111 92 109"
          stroke="#C0D9EF"
          strokeWidth={1.5}
          strokeDasharray="4 7"
          fill="none"
          opacity={0.45}
        />
        <Path
          d="M88 105 l10 -5 -3 6 9 5 -2 3 -10 -4 -5 6 -2 -1 2 -7 -6 -2 1 -2 Z"
          fill="#C0D9EF"
          opacity={0.45}
        />
        <Path
          d="M-20 268 V185 Q-5 167 16 170 Q29 133 63 150 Q84 151 96 177 Q130 175 130 208 Q150 220 128 248 Q120 268 96 268 Z"
          fill="#B6D2EA"
          opacity={0.17}
        />
        <Path
          d="M400 305 H332 Q302 305 302 278 Q302 254 322 249 Q326 214 355 218 Q377 218 385 235 Q398 228 415 242 V305Z"
          fill="#C4D7E2"
          opacity={0.14}
        />
      </Svg>
    </View>
  );
}

export function ResumoMeteorologia({
  dados,
  carregando,
}: {
  dados: Clima | null;
  carregando: boolean;
}) {
  const { width } = useWindowDimensions();
  const m = lerMetar(dados?.metar);
  const temperatura = m.temperatura ?? dados?.temperature_c ?? null;
  return (
    <View style={s.resumo}>
      <View style={s.linha}>
        <Icon name="map" size={16} color="#D8E7F7" />
        <Text style={s.local}>São Paulo · {dados?.loc || "SBMT"}</Text>
      </View>
      <View style={s.temperaturaLinha}>
        {carregando && !dados ? (
          <ActivityIndicator color="#FFF" size="large" />
        ) : (
          <>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[
                s.temperatura,
                { fontSize: Math.min(120, Math.max(84, width * 0.3)) },
              ]}
            >
              {temperatura ?? "—"}
            </Text>
            <Text style={s.unidade}>°C</Text>
          </>
        )}
      </View>
      <Text style={s.condicao}>
        {dados?.metar ? m.condicao.texto : "Meteorologia indisponível"}
      </Text>
      <Text style={s.sub}>
        {m.observado
          ? "METAR · dia " + m.observado
          : carregando
            ? "Consultando boletim..."
            : "Aguardando boletim do aeródromo"}
      </Text>
    </View>
  );
}

function Instrumento({
  icone,
  cor,
  valor,
  unidade,
  legenda,
  angulo,
}: {
  icone: Icone;
  cor: string;
  valor: string;
  unidade?: string;
  legenda: string;
  angulo?: number;
}) {
  return (
    <View style={s.instrumento}>
      <View style={s.aro}>
        <View style={s.mostrador}>
          <View
            style={
              angulo === undefined
                ? undefined
                : { transform: [{ rotate: angulo + "deg" }] }
            }
          >
            <Icon name={icone} size={22} color={cor} />
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit style={s.valor}>
            {valor}
          </Text>
          {!!unidade && <Text style={s.unidadePequena}>{unidade}</Text>}
        </View>
      </View>
      <Text style={s.legenda}>{legenda}</Text>
    </View>
  );
}

export function PainelMeteorologia({
  dados,
  carregando,
}: {
  dados: Clima | null;
  carregando: boolean;
}) {
  const m = lerMetar(dados?.metar);
  const previsao = lerTaf(dados?.taf);
  const temperatura = m.temperatura ?? dados?.temperature_c ?? null;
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
  const qnh = m.qnh ?? (dados?.qnh_hpa != null ? String(dados.qnh_hpa) : null);
  return (
    <View style={s.painel}>
      <View style={s.tituloLinha}>
        <Text style={s.titulo}>Previsão TAF</Text>
        <Text style={s.sub}>UTC</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.previsoes}
      >
        <View style={[s.previsao, s.agora]}>
          <Text style={s.previsaoTempo}>Observado</Text>
          <Icon name={m.condicao.icone} color="#FFE19A" size={25} />
          <Text style={s.previsaoValor}>
            {temperatura == null ? "—" : temperatura + "°"}
          </Text>
        </View>
        {previsao.map((item, i) => (
          <View key={i} style={s.previsao}>
            <Text style={s.previsaoTempo}>{item.tipo}</Text>
            <Icon
              name={item.icone}
              color={item.icone === "activity" ? "#FBC44C" : "#CFDAEA"}
              size={24}
            />
            <Text style={s.previsaoCondicao}>{item.texto}</Text>
            <Text style={s.periodo}>{item.periodo}</Text>
          </View>
        ))}
        {!previsao.length && (
          <View style={[s.previsao, { width: 170 }]}>
            <Text style={s.previsaoCondicao}>
              {carregando ? "Consultando TAF" : "Sem previsão TAF disponível"}
            </Text>
          </View>
        )}
      </ScrollView>
      <View style={s.tituloLinha}>
        <Text style={s.titulo}>Painel {dados?.loc || "SBMT"}</Text>
        <View style={s.fonte}>
          <Text style={s.fonteTexto}>
            {dados?.metar ? "METAR" : "SEM DADOS"}
          </Text>
        </View>
      </View>
      <View style={s.instrumentos}>
        <Instrumento
          icone="navigation"
          cor="#38BED2"
          valor={
            vento
              ? String(vento.velocidade) +
                (vento.rajada ? "G" + vento.rajada : "")
              : "—"
          }
          unidade="kt"
          legenda={
            vento
              ? "VENTO " + vento.direcao + (vento.direcao === "VRB" ? "" : "°")
              : "VENTO"
          }
        />
        <Instrumento
          icone="eye"
          cor="#62B2F7"
          valor={m.visibilidade ?? "—"}
          unidade="km"
          legenda="VISIBILIDADE"
        />
        <Instrumento
          icone="activity"
          cor="#C5B3FF"
          valor={qnh ?? "—"}
          unidade="hPa"
          legenda="QNH"
        />
      </View>
      <View style={s.boletim}>
        <Text style={s.boletimTitulo}>METAR</Text>
        <Text selectable style={s.raw}>
          {dados?.metar || "Boletim indisponível."}
        </Text>
        <View style={s.divisor} />
        <Text style={s.boletimTitulo}>TAF</Text>
        <Text selectable style={s.raw}>
          {dados?.taf || "Boletim indisponível."}
        </Text>
        <View style={s.divisor} />
        <Text style={s.nota}>
          {m.observado ? "Observação UTC · dia " + m.observado + " · " : ""}
          Consulte os boletins oficiais antes do voo.
        </Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  fundo: {
    position: "absolute",
    top: -12,
    left: 0,
    right: 0,
    height: 465,
    overflow: "hidden",
  },
  resumo: {
    paddingTop: 27,
    paddingBottom: 30,
    minHeight: 255,
    justifyContent: "center",
  },
  linha: { flexDirection: "row", alignItems: "center", gap: 5 },
  local: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#D8E7F7" },
  temperaturaLinha: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 113,
    marginTop: 1,
  },
  temperatura: {
    fontFamily: "Inter_400Regular",
    color: "#FFF",
    letterSpacing: -7,
    includeFontPadding: false,
  },
  unidade: {
    fontFamily: "Inter_400Regular",
    fontSize: 35,
    color: "#D9E6F0",
    marginTop: 14,
    marginLeft: 4,
  },
  condicao: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    color: "#FFF",
    letterSpacing: -0.5,
  },
  sub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "#ABBBCF",
    marginTop: 4,
  },
  painel: { gap: 16, marginTop: 30 },
  tituloLinha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  titulo: { color: "#F6F8FC", fontFamily: "Inter_700Bold", fontSize: 19 },
  previsoes: { gap: 10, paddingRight: 2 },
  previsao: {
    width: 118,
    minHeight: 113,
    padding: 12,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    borderRadius: 20,
    backgroundColor: "#121C2B",
    borderWidth: 1,
    borderColor: "#243044",
  },
  agora: { width: 77, backgroundColor: "#337FC4", borderColor: "#337FC4" },
  previsaoTempo: {
    color: "#C4D4E8",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  previsaoValor: {
    color: "#FFFFFF",
    fontSize: 19,
    fontFamily: "Inter_700Bold",
  },
  previsaoCondicao: {
    color: "#E8F0FA",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  periodo: {
    color: "#A0B0C4",
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  fonte: {
    borderRadius: 30,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#142A34",
    borderWidth: 1,
    borderColor: "#254D59",
  },
  fonteTexto: {
    color: "#8BD2E5",
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  instrumentos: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  instrumento: { flex: 1, minWidth: 0, alignItems: "center", gap: 10 },
  aro: {
    width: "100%",
    maxWidth: 105,
    aspectRatio: 1,
    borderRadius: 999,
    padding: 6,
    backgroundColor: "#172133",
    borderWidth: 1,
    borderColor: "#253147",
  },
  mostrador: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: "#111A2B",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: 5,
  },
  valor: { fontFamily: "Inter_700Bold", fontSize: 17, color: "#F6F8FC" },
  unidadePequena: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    color: "#A3B1C6",
  },
  legenda: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: "#9AAEC4",
    textAlign: "center",
  },
  boletim: {
    backgroundColor: "#080D14",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#202833",
    gap: 7,
  },
  boletimTitulo: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1,
    color: "#86A4C5",
  },
  raw: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    lineHeight: 19,
    color: "#DCE5F0",
  },
  divisor: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#263141",
    marginVertical: 4,
  },
  nota: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    lineHeight: 16,
    color: "#92A5BD",
  },
});
