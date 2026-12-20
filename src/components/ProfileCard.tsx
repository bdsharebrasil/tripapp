import { LinearGradient } from "expo-linear-gradient";
import { Fragment, useState, type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient as GradienteSvg,
  Rect,
  Stop,
} from "react-native-svg";
import { Icon, Toque, tema, type Icone } from "./ui";

const AZUL_CELESTE = "#38BDF8";
const OLIVA = "#4D6B4A";
const ALTURA_CAPA = 112;

export type ProfileStat = { rotulo: string; valor: string };
export type ProfileLink = {
  rotulo: string;
  icone?: Icone;
  onClick: () => void;
};

type ProfileCardFullProps = {
  nome: string;
  cargo: string;
  bio?: string;
  stats: ProfileStat[];
  links?: ProfileLink[];
  avatar?: ReactNode;
  acaoSecundariaTexto?: string;
  aoAcaoSecundaria?: () => void;
  acaoPrimariaTexto?: string;
  aoAcaoPrimaria?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ProfileCardFull({
  nome,
  cargo,
  bio,
  stats,
  links = [],
  avatar,
  acaoSecundariaTexto,
  aoAcaoSecundaria,
  acaoPrimariaTexto,
  aoAcaoPrimaria,
  style,
}: ProfileCardFullProps) {
  const [larguraCapa, setLarguraCapa] = useState(0);
  const temAcaoSecundaria = !!acaoSecundariaTexto && !!aoAcaoSecundaria;
  const temAcaoPrimaria = !!acaoPrimariaTexto && !!aoAcaoPrimaria;

  return (
    <View style={[styles.cartao, style]}>
      <View style={styles.cartaoInterno}>
        <View
          style={styles.capa}
          onLayout={(e) => setLarguraCapa(e.nativeEvent.layout.width)}
        >
          {larguraCapa > 0 && (
            <Svg
              style={StyleSheet.absoluteFill}
              width={larguraCapa}
              height={ALTURA_CAPA}
            >
              <Defs>
                <GradienteSvg id="capa-perfil-base" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#18314D" />
                  <Stop offset="1" stopColor="#102338" />
                </GradienteSvg>
              </Defs>
              <Rect
                width={larguraCapa}
                height={ALTURA_CAPA}
                fill="url(#capa-perfil-base)"
              />
              <Circle
                cx={larguraCapa * 0.8}
                cy={ALTURA_CAPA * 0.25}
                r={ALTURA_CAPA * 0.92}
                fill={tema.destaque}
                fillOpacity={0.42}
              />
              <Circle
                cx={larguraCapa * 0.2}
                cy={ALTURA_CAPA * 1.08}
                r={ALTURA_CAPA * 1.05}
                fill={AZUL_CELESTE}
                fillOpacity={0.4}
              />
              <Circle
                cx={larguraCapa * 0.56}
                cy={ALTURA_CAPA * 0.96}
                r={ALTURA_CAPA * 0.56}
                fill={OLIVA}
                fillOpacity={0.34}
              />
            </Svg>
          )}
          <View style={styles.avatarExterno}>
            <View style={styles.avatarBorda}>
              <View style={styles.avatarInterno}>
                {avatar ?? (
                  <Text style={styles.iniciais}>{extrairIniciais(nome)}</Text>
                )}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.corpo}>
          <View style={styles.identidade}>
            <Text style={styles.nome} numberOfLines={1}>
              {nome}
            </Text>
            <Text style={styles.cargo} numberOfLines={1}>
              {cargo}
            </Text>
          </View>

          {bio ? <Text style={styles.bio}>{bio}</Text> : null}

          {stats.length > 0 && (
            <View style={styles.estatisticas}>
              {stats.map((item, indice) => (
                <Fragment key={item.rotulo}>
                  {indice > 0 && <View style={styles.divisor} />}
                  <View style={styles.estatistica}>
                    <Text style={styles.estatisticaValor}>{item.valor}</Text>
                    <Text style={styles.estatisticaRotulo} numberOfLines={1}>
                      {item.rotulo}
                    </Text>
                  </View>
                </Fragment>
              ))}
            </View>
          )}

          {links.length > 0 && (
            <View style={styles.linhaLinks}>
              {links.map((link) => (
                <Toque
                  key={link.rotulo}
                  accessibilityRole="button"
                  accessibilityLabel={link.rotulo}
                  onPress={link.onClick}
                  style={styles.chip}
                >
                  <Icon name={link.icone ?? "link"} size={16} color={AZUL_CELESTE} />
                  <Text style={styles.chipTexto} numberOfLines={1}>
                    {link.rotulo}
                  </Text>
                </Toque>
              ))}
            </View>
          )}

          {(temAcaoSecundaria || temAcaoPrimaria) && (
            <View style={styles.linhaAcoes}>
              {temAcaoSecundaria && (
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={acaoSecundariaTexto}
                  onPress={aoAcaoSecundaria}
                  style={styles.acaoSecundaria}
                >
                  <Text style={styles.acaoSecundariaTexto} numberOfLines={1}>
                    {acaoSecundariaTexto}
                  </Text>
                </Toque>
              )}
              {temAcaoPrimaria && (
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={acaoPrimariaTexto}
                  onPress={aoAcaoPrimaria}
                  style={styles.acaoPrimaria}
                >
                  <Text style={styles.acaoPrimariaTexto} numberOfLines={1}>
                    {acaoPrimariaTexto}
                  </Text>
                </Toque>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

export function ProfileCardCompact({
  nome,
  cargo,
  acaoTexto = "Ver",
  aoClicarAcao,
  style,
}: {
  nome: string;
  cargo: string;
  acaoTexto?: string;
  aoClicarAcao: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.compacto, style]}>
      <LinearGradient
        colors={["#214266", "#12263C"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.compactoAvatar}
      >
        <Text style={styles.compactoIniciais}>{extrairIniciais(nome)}</Text>
      </LinearGradient>

      <View style={styles.compactoInfo}>
        <Text style={styles.compactoNome} numberOfLines={1}>
          {nome}
        </Text>
        <Text style={styles.compactoCargo} numberOfLines={1}>
          {cargo}
        </Text>
      </View>

      <Toque
        accessibilityRole="button"
        accessibilityLabel={acaoTexto}
        onPress={aoClicarAcao}
        style={styles.compactoBotao}
      >
        <Text style={styles.compactoBotaoTexto}>{acaoTexto}</Text>
      </Toque>
    </View>
  );
}

function extrairIniciais(nome: string) {
  const partes = nome
    .replace(/Cmdt\./gi, "")
    .replace(/Cop\./gi, "")
    .trim()
    .split(" ")
    .filter(Boolean);
  if (partes.length >= 2)
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return "SB";
}

const styles = StyleSheet.create({
  cartao: {
    backgroundColor: tema.superficie,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: tema.borda,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  cartaoInterno: { borderRadius: 23, overflow: "hidden" },
  capa: { height: ALTURA_CAPA },
  avatarExterno: { position: "absolute", left: 18, bottom: -32, zIndex: 1 },
  avatarBorda: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 4,
    backgroundColor: tema.superficie,
  },
  avatarInterno: {
    flex: 1,
    borderRadius: 32,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B3A5C",
  },
  iniciais: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: tema.destaque,
  },
  corpo: {
    paddingHorizontal: 18,
    paddingTop: 42,
    paddingBottom: 18,
    gap: 12,
  },
  identidade: { gap: 2 },
  nome: {
    fontFamily: "Inter_700Bold",
    fontSize: 21,
    color: tema.texto,
  },
  cargo: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: tema.destaque,
  },
  bio: {
    fontSize: 12,
    lineHeight: 19,
    color: tema.suave,
  },
  estatisticas: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0A1422",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  estatistica: { flex: 1, alignItems: "center", gap: 2 },
  estatisticaValor: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: tema.texto,
  },
  estatisticaRotulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: tema.suave,
  },
  divisor: { width: 1, height: 28, backgroundColor: tema.borda },
  linhaLinks: { flexDirection: "row", alignItems: "center", gap: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  chipTexto: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: tema.texto,
  },
  linhaAcoes: { flexDirection: "row", gap: 10, paddingTop: 2 },
  acaoSecundaria: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#132437",
    borderWidth: 1,
    borderColor: tema.borda,
  },
  acaoSecundariaTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: tema.texto,
  },
  acaoPrimaria: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tema.destaque,
  },
  acaoPrimariaTexto: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    color: "#141106",
  },
  compacto: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  compactoAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  compactoIniciais: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: "#DCEAFE",
  },
  compactoInfo: { flex: 1, gap: 2 },
  compactoNome: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: tema.texto,
  },
  compactoCargo: { fontSize: 12, color: tema.suave },
  compactoBotao: {
    height: 48,
    marginLeft: 4,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#132437",
    borderWidth: 1,
    borderColor: tema.borda,
  },
  compactoBotaoTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: tema.texto,
  },
});
