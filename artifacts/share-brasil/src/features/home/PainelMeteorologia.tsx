import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { Icon, Toque, type Icone } from "@/src/components/ui";
import { WeatherIcon } from "@/src/components/WeatherIcon";
import { lerMetar, lerPrevisaoDiaria } from "./meteorologia";
import type { Clima } from "@/src/features/plano-voo/modelo";
import type { PrevisaoDia } from "./previsaoDiaria";

const QNH_IMAGEM = require("@/assets/images/qnh-velocimetro.webp");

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

const LIMITE_SOL_C = 25;

const GOTAS = Array.from({ length: 14 }, (_, i) => ({
  posicao: `${(i * 37) % 100}%`,
  duracao: 900 + ((i * 131) % 600),
  atraso: (i * 173) % 1200,
}));

function usarLoop(duracao: number, atraso = 0) {
  const progresso = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animacao = Animated.loop(
      Animated.timing(progresso, {
        toValue: 1,
        duration: duracao,
        delay: atraso,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animacao.start();
    return () => animacao.stop();
  }, [progresso, duracao, atraso]);
  return progresso;
}

function Gota({
  posicao,
  duracao,
  atraso,
}: {
  posicao: string;
  duracao: number;
  atraso: number;
}) {
  const progresso = usarLoop(duracao, atraso);
  return (
    <Animated.View
      style={[
        s.gota,
        {
          left: posicao,
          opacity: progresso.interpolate({
            inputRange: [0, 0.1, 0.9, 1],
            outputRange: [0, 0.6, 0.6, 0],
          }),
          transform: [
            {
              translateY: progresso.interpolate({
                inputRange: [0, 1],
                outputRange: [-20, 200],
              }),
            },
          ],
        },
      ]}
    />
  );
}

function EfeitoSol() {
  const pulso = usarLoop(4000);
  return (
    <Animated.View
      style={[
        s.sol,
        {
          opacity: pulso.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0.6, 1, 0.6],
          }),
        },
      ]}
    >
      <Svg width={200} height={200}>
        <Defs>
          <RadialGradient id="solGlow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#FCE8A6" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#FCE8A6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={100} cy={100} r={100} fill="url(#solGlow)" />
      </Svg>
    </Animated.View>
  );
}

function Aviao({ largura }: { largura: number }) {
  const progresso = usarLoop(12000);
  return (
    <Animated.View
      style={[
        s.aviao,
        {
          transform: [
            {
              translateX: progresso.interpolate({
                inputRange: [0, 1],
                outputRange: [-40, largura + 40],
              }),
            },
          ],
        },
      ]}
    >
      <Icon name="airplane" size={16} color="#FFFFFF" />
    </Animated.View>
  );
}

function EfeitoClima({
  temperatura,
  largura,
}: {
  temperatura: number | null;
  largura: number;
}) {
  if (temperatura == null) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={s.efeitos}
    >
      {temperatura >= LIMITE_SOL_C ? (
        <EfeitoSol />
      ) : (
        GOTAS.map((gota) => <Gota key={gota.posicao} {...gota} />)
      )}
      <Aviao largura={largura} />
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
      <EfeitoClima temperatura={temperatura} largura={width} />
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
                { fontSize: Math.min(64, Math.max(44, width * 0.16)) },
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
    </View>
  );
}

function Instrumento({
  icone,
  imagem,
  cor,
  valor,
  unidade,
  legenda,
  angulo,
}: {
  icone?: Icone;
  imagem?: ImageSourcePropType;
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
            {imagem ? (
              <Image source={imagem} style={s.imagemInstrumento} />
            ) : (
              icone && <Icon name={icone} size={22} color={cor} />
            )}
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
  previsaoDiaria,
}: {
  dados: Clima | null;
  carregando: boolean;
  previsaoDiaria: PrevisaoDia[] | null;
}) {
  const [boletimAberto, setBoletimAberto] = useState<"METAR" | "TAF" | null>(null);
  const m = lerMetar(dados?.metar);
  const previsao: PrevisaoDia[] = previsaoDiaria?.length
    ? previsaoDiaria
    : lerPrevisaoDiaria(dados?.taf).map((item) => ({ ...item, hoje: false }));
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
        <Text style={s.titulo}>Próximos dias</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.previsoes}
      >
        {previsao.map((item) => {
          const hoje = item.hoje;
          return (
            <View key={item.dia} style={[s.previsao, hoje && s.agora]}>
              <Text style={[s.previsaoTempo, hoje && s.previsaoTempoAgora]}>
                {hoje ? "Hoje" : `Dia ${item.dia}`}
              </Text>
              <WeatherIcon codigo={item.codigo} size={28} />
              <Text style={s.previsaoValor}>
                {item.temperatura == null ? "—" : item.temperatura + "°"}
              </Text>
            </View>
          );
        })}
        {!previsao.length && (
          <View style={[s.previsao, { width: 138 }]}>
            <Text style={s.periodo}>
              {carregando ? "Consultando TAF…" : "Sem temperatura publicada"}
            </Text>
          </View>
        )}
      </ScrollView>
      <View style={[s.tituloLinha, s.tituloPainel]}>
        <Text style={s.titulo}>Painel {dados?.loc || "SBMT"}</Text>
        <View style={s.acoesBoletim}>
          <Toque
            accessibilityRole="button"
            accessibilityLabel="Abrir mensagem METAR"
            onPress={() => setBoletimAberto("METAR")}
            style={s.acaoBoletim}
          >
            <Icon name="cloud" size={17} color="#8BD2E5" />
          </Toque>
          <Toque
            accessibilityRole="button"
            accessibilityLabel="Abrir mensagem TAF"
            onPress={() => setBoletimAberto("TAF")}
            style={s.acaoBoletim}
          >
            <Icon name="file-text" size={17} color="#8BD2E5" />
          </Toque>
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
          imagem={QNH_IMAGEM}
          cor="#C5B3FF"
          valor={qnh ?? "—"}
          unidade="hPa"
          legenda="QNH"
        />
      </View>
      <Modal
        transparent
        animationType="fade"
        visible={boletimAberto !== null}
        onRequestClose={() => setBoletimAberto(null)}
      >
        <View style={s.modalFundo}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar boletim"
            onPress={() => setBoletimAberto(null)}
            style={StyleSheet.absoluteFill}
          />
          <View style={s.modalBoletim}>
            <View style={s.modalTopo}>
              <Text style={s.titulo}>
                {boletimAberto} · {dados?.loc || "SBMT"}
              </Text>
              <Toque
                accessibilityRole="button"
                accessibilityLabel="Fechar boletim"
                onPress={() => setBoletimAberto(null)}
                style={s.fecharBoletim}
              >
                <Icon name="x" size={19} color="#DCE5F0" />
              </Toque>
            </View>
            <Text selectable style={s.raw}>
              {boletimAberto === "METAR"
                ? dados?.metar || "Boletim METAR indisponível."
                : dados?.taf || "Boletim TAF indisponível."}
            </Text>
            <Text style={s.nota}>Confira o boletim oficial antes do voo.</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const s = StyleSheet.create({
  fundo: {
    position: "absolute",
    top: -12,
    left: 0,
    right: 0,
    height: 420,
    overflow: "hidden",
  },
  resumo: {
    alignItems: "flex-start",
    paddingTop: 25,
    paddingRight: 0,
    paddingBottom: 8,
    paddingLeft: 24,
    marginLeft: -17,
    marginRight: -17,
    marginTop: -11,
    marginBottom: -11,
    justifyContent: "center",
  },
  efeitos: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  sol: { position: "absolute", top: -60, right: -60 },
  gota: {
    position: "absolute",
    top: 0,
    width: 1.5,
    height: 14,
    borderRadius: 1,
    backgroundColor: "#BFDDF5",
  },
  aviao: { position: "absolute", top: 18, left: 0, opacity: 0.8 },
  linha: { flexDirection: "row", alignItems: "center", gap: 5 },
  local: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#D8E7F7" },
  temperaturaLinha: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 68,
    marginTop: 0,
  },
  temperatura: {
    fontFamily: "Inter_400Regular",
    color: "#FFF",
    letterSpacing: -4,
    includeFontPadding: false,
  },
  unidade: {
    fontFamily: "Inter_400Regular",
    fontSize: 24,
    color: "#D9E6F0",
    marginTop: 9,
    marginLeft: 4,
  },
  condicao: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: "#FFF",
    letterSpacing: -0.5,
  },
  sub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "#ABBBCF",
    marginTop: 4,
  },
  painel: { gap: 10, marginTop: 14 },
  tituloLinha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  tituloPainel: {
    marginTop: 8,
    marginBottom: 8,
    paddingTop: 2,
    paddingBottom: 2,
  },
  titulo: { color: "#F6F8FC", fontFamily: "Inter_700Bold", fontSize: 16 },
  previsoes: { gap: 8, paddingRight: 2 },
  previsao: {
    width: 74,
    minHeight: 96,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    borderRadius: 16,
    backgroundColor: "#0F1826",
    borderWidth: 1,
    borderColor: "#2A3850",
  },
  agora: { backgroundColor: "#337FC4", borderColor: "#5AA0E0" },
  previsaoTempo: {
    color: "#C4D4E8",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  previsaoTempoAgora: { color: "#FFFFFF", fontFamily: "Inter_700Bold" },
  previsaoValor: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  previsaoCondicao: {
    color: "#E8F0FA",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  periodo: {
    color: "#A0B0C4",
    fontSize: 9,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  fonte: {
    borderRadius: 30,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: "#142A34",
    borderWidth: 1,
    borderColor: "#254D59",
  },
  fonteTexto: {
    color: "#8BD2E5",
    fontFamily: "Inter_600SemiBold",
    fontSize: 9,
  },
  acoesBoletim: { flexDirection: "row", alignItems: "center", gap: 6 },
  acaoBoletim: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "#142A34",
    borderWidth: 1,
    borderColor: "#254D59",
  },
  instrumentos: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  instrumento: { flex: 1, minWidth: 0, alignItems: "center", gap: 5 },
  aro: {
    width: "100%",
    maxWidth: 82,
    aspectRatio: 1,
    borderRadius: 999,
    padding: 4,
    backgroundColor: "#172133",
    borderWidth: 1,
    borderColor: "#253147",
  },
  imagemInstrumento: { width: 30, height: 30 },
  mostrador: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: "#111A2B",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: 5,
  },
  valor: { fontFamily: "Inter_700Bold", fontSize: 14, color: "#F6F8FC" },
  unidadePequena: {
    fontFamily: "Inter_400Regular",
    fontSize: 9,
    color: "#A3B1C6",
  },
  legenda: {
    fontFamily: "Inter_500Medium",
    fontSize: 8,
    color: "#9AAEC4",
    textAlign: "center",
  },
  boletim: {
    backgroundColor: "#080D14",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "#202833",
    gap: 5,
  },
  boletimTitulo: {
    fontFamily: "Inter_700Bold",
    fontSize: 9,
    letterSpacing: 1,
    color: "#86A4C5",
  },
  raw: {
    fontFamily: "Inter_500Medium",
    fontSize: 9,
    lineHeight: 13,
    color: "#DCE5F0",
  },
  divisor: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#263141",
    marginVertical: 4,
  },
  nota: {
    fontFamily: "Inter_400Regular",
    fontSize: 9,
    lineHeight: 13,
    color: "#92A5BD",
  },
  modalFundo: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(3, 8, 18, 0.76)",
  },
  modalBoletim: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#101A2B",
    borderWidth: 1,
    borderColor: "#31425A",
  },
  modalTopo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  fecharBoletim: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "#1B2940",
  },
});
