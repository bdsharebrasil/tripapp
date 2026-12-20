import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

type FolderColor = "blue" | "orange";
type FolderSize = "sm" | "md" | "lg";

type FolderProps = {
  color?: FolderColor;
  size?: FolderSize;
  label?: string;
  onPress?: () => void;
};

const dimensoes = {
  sm: {
    lado: 96,
    raio: 24,
    abaLargura: 36,
    abaAltura: 12,
    abaRaio: 8,
    ponte: 8,
    corpoAltura: 36,
    papeisInset: 20,
    papeisTopo: 8,
    papelTopo: 4,
    papelAltura: 64,
    conteudoPadding: 10,
    conteudoEspaco: 4,
    elevacaoFrente: -3,
    elevacaoTras: -4,
    rotuloFonte: 9,
    rotuloMargem: 8,
    rotuloPaddingVertical: 2,
    rotuloPaddingHorizontal: 6,
  },
  md: {
    lado: 128,
    raio: 32,
    abaLargura: 48,
    abaAltura: 16,
    abaRaio: 8,
    ponte: 10,
    corpoAltura: 48,
    papeisInset: 24,
    papeisTopo: 12,
    papelTopo: 6,
    papelAltura: 96,
    conteudoPadding: 12,
    conteudoEspaco: 4,
    elevacaoFrente: -3,
    elevacaoTras: -5,
    rotuloFonte: 10,
    rotuloMargem: 12,
    rotuloPaddingVertical: 2,
    rotuloPaddingHorizontal: 6,
  },
  lg: {
    lado: 160,
    raio: 40,
    abaLargura: 64,
    abaAltura: 22,
    abaRaio: 12,
    ponte: 13,
    corpoAltura: 64,
    papeisInset: 32,
    papeisTopo: 16,
    papelTopo: 8,
    papelAltura: 120,
    conteudoPadding: 16,
    conteudoEspaco: 6,
    elevacaoFrente: -4,
    elevacaoTras: -6,
    rotuloFonte: 12,
    rotuloMargem: 16,
    rotuloPaddingVertical: 4,
    rotuloPaddingHorizontal: 8,
  },
} as const;

const cores = {
  blue: {
    gradiente: ["#60a5fa", "#3b82f6"] as const,
    aba: "rgba(147, 197, 253, 0.5)",
    papelTras: "rgba(219, 234, 254, 0.6)",
    papelFrente: "#eff6ff",
    papelBorda: "#bfdbfe",
    linha: "rgba(147, 197, 253, 0.4)",
    rotulo: "rgba(255, 255, 255, 0.8)",
    rotuloTexto: "#1E3A8A",
  },
  orange: {
    gradiente: ["#fb923c", "#f97316"] as const,
    aba: "rgba(253, 186, 116, 0.5)",
    papelTras: "rgba(255, 237, 213, 0.6)",
    papelFrente: "#fff7ed",
    papelBorda: "#fed7aa",
    linha: "rgba(251, 146, 60, 0.4)",
    rotulo: "rgba(255, 255, 255, 0.8)",
    rotuloTexto: "#7C2D12",
  },
} as const;

const LARGURAS_LINHA = ["75%", "50%", "66%"] as const;
const mola = { stiffness: 300, damping: 22 };

type PapelTraseiroProps = {
  progresso: SharedValue<number>;
  inclinacao: number;
  inclinacaoLevantado: number;
  elevacao: number;
  topo: number;
  altura: number;
  cor: string;
};

function PapelTraseiro({
  progresso,
  inclinacao,
  inclinacaoLevantado,
  elevacao,
  topo,
  altura,
  cor,
}: PapelTraseiroProps) {
  const estilo = useAnimatedStyle(() => {
    const p = progresso.value;
    return {
      transform: [
        { translateY: elevacao * p },
        { translateY: altura / 2 },
        { rotate: `${inclinacao + (inclinacaoLevantado - inclinacao) * p}deg` },
        { translateY: -altura / 2 },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.papelTraseiro, { top: topo, height: altura, backgroundColor: cor }, estilo]}
    />
  );
}

export function Folder({ color = "blue", size = "lg", label, onPress }: FolderProps) {
  const c = cores[color];
  const d = dimensoes[size];
  const progresso = useSharedValue(0);

  const estiloFrente = useAnimatedStyle(() => ({
    transform: [{ translateY: d.elevacaoFrente * progresso.value }],
  }));

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      onPressIn={() => {
        progresso.value = withSpring(1, mola);
      }}
      onPressOut={() => {
        progresso.value = withSpring(0, mola);
      }}
      style={[styles.pasta, { width: d.lado, height: d.lado, borderRadius: d.raio }]}
    >
      <LinearGradient
        colors={c.gradiente}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.papeis, { left: d.papeisInset, right: d.papeisInset, top: d.papeisTopo }]}>
        <PapelTraseiro
          progresso={progresso}
          inclinacao={4}
          inclinacaoLevantado={6}
          elevacao={d.elevacaoTras}
          topo={d.papelTopo}
          altura={d.papelAltura}
          cor={c.papelTras}
        />
        <PapelTraseiro
          progresso={progresso}
          inclinacao={-4}
          inclinacaoLevantado={-6}
          elevacao={d.elevacaoTras}
          topo={d.papelTopo}
          altura={d.papelAltura}
          cor={c.papelTras}
        />
        <Animated.View
          style={[
            styles.papelFrente,
            {
              height: d.papelAltura,
              backgroundColor: c.papelFrente,
              borderTopColor: c.papelBorda,
            },
            estiloFrente,
          ]}
        >
          <View
            style={{
              paddingTop: d.conteudoPadding,
              paddingHorizontal: d.conteudoPadding,
              gap: d.conteudoEspaco,
            }}
          >
            {LARGURAS_LINHA.map((largura) => (
              <View key={largura} style={[styles.linha, { width: largura, backgroundColor: c.linha }]} />
            ))}
          </View>
        </Animated.View>
      </View>

      <View style={styles.aba}>
        <View style={styles.linhaAba}>
          <View
            style={{
              width: d.abaLargura,
              height: d.abaAltura,
              borderTopLeftRadius: d.abaRaio,
              backgroundColor: c.aba,
            }}
          />
          <View
            style={{
              width: d.ponte,
              height: d.abaAltura,
              borderTopRightRadius: d.ponte,
              backgroundColor: c.aba,
            }}
          />
          <Svg width={d.ponte} height={d.ponte}>
            <Path
              d={`M0 0 L0 ${d.ponte} L${d.ponte} ${d.ponte} A${d.ponte} ${d.ponte} 0 0 1 0 0 Z`}
              fill={c.aba}
            />
          </Svg>
        </View>
        <View style={{ height: d.corpoAltura, borderTopRightRadius: 12, backgroundColor: c.aba }} />
      </View>

      {!!label && (
        <View
          style={[
            styles.rotulo,
            {
              left: d.rotuloMargem,
              bottom: d.rotuloMargem,
              maxWidth: d.lado - d.rotuloMargem * 2,
              backgroundColor: c.rotulo,
              paddingVertical: d.rotuloPaddingVertical,
              paddingHorizontal: d.rotuloPaddingHorizontal,
            },
          ]}
        >
          <Text numberOfLines={1} style={[styles.rotuloTexto, { fontSize: d.rotuloFonte, color: c.rotuloTexto }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pasta: {
    overflow: "hidden",
    borderTopWidth: 2,
    borderTopColor: "rgba(255, 255, 255, 0.3)",
  },
  papeis: { position: "absolute" },
  papelTraseiro: {
    position: "absolute",
    left: 0,
    right: 0,
    borderRadius: 16,
  },
  papelFrente: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderRadius: 12,
    borderTopWidth: 1,
  },
  linha: { height: 4, borderRadius: 2 },
  aba: { position: "absolute", left: 0, right: 0, bottom: 0 },
  linhaAba: { flexDirection: "row", alignItems: "flex-end" },
  rotulo: { position: "absolute", borderRadius: 999 },
  rotuloTexto: { fontFamily: "Inter_600SemiBold" },
});
