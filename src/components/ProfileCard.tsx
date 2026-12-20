import { LinearGradient } from "expo-linear-gradient";
import { Fragment, type ReactNode } from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Icon, Toque, tema, type Icone } from "./ui";

const CHAMPAGNE = "#E8B84B";
const AZUL_CELESTE = "#4C9AFF";
const LOGO_SHARE_BRASIL =
  "https://cdn.builder.io/api/v1/image/assets%2Ff87caaba7ef14b05acc7833f61a60b61%2F86098ecb47df4d5998487df490978f19?format=webp&width=800&height=1200";
const ALTURA_CAPA = 116;

export type ProfileStat = { rotulo: string; valor: string };
export type ProfileLink = {
  rotulo: string;
  icone?: Icone;
  onClick: () => void;
  destaque?: boolean;
  estilo?: StyleProp<ViewStyle>;
};

type ProfileCardFullProps = {
  nome: string;
  cargo: string;
  bio?: string;
  stats: ProfileStat[];
  links?: ProfileLink[];
  avatar?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function ProfileCardFull({
  nome,
  cargo,
  bio,
  stats,
  links = [],
  avatar,
  style,
}: ProfileCardFullProps) {
  return (
    <View style={[styles.cartao, style]}>
      <View style={styles.cartaoInterno}>
        <View style={styles.capa}>
          <LinearGradient
            colors={["#14283E", "#0C1928", "#0B1520"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.capaBrilho} />
          <Image
            source={{ uri: LOGO_SHARE_BRASIL }}
            style={styles.logoCapa}
            resizeMode="contain"
            accessibilityLabel="Logo Share Brasil"
          />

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
              {links.map((link) => {
                const primario = Boolean(link.destaque);
                return (
                  <Toque
                    key={link.rotulo}
                    accessibilityRole="button"
                    accessibilityLabel={link.rotulo}
                    onPress={link.onClick}
                    style={[
                      styles.botao,
                      primario ? styles.botaoPrimario : styles.botaoSecundario,
                      link.estilo,
                    ]}
                  >
                    <Icon
                      name={link.icone ?? "external-link"}
                      size={16}
                      color={primario ? "#141106" : AZUL_CELESTE}
                    />
                    <Text
                      style={[
                        styles.botaoTexto,
                        primario && styles.botaoTextoPrimario,
                      ]}
                      numberOfLines={1}
                    >
                      {link.rotulo}
                    </Text>
                  </Toque>
                );
              })}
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
        colors={["#213C58", "#102133"]}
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
    backgroundColor: "#132230",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    shadowColor: "#02070D",
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  cartaoInterno: { borderRadius: 27, overflow: "hidden" },
  capa: { height: ALTURA_CAPA, backgroundColor: "#0D1A29" },
  capaBrilho: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(76, 154, 255, 0.05)",
  },
  logoCapa: {
    position: "absolute",
    right: 14,
    top: 8,
    width: 126,
    height: ALTURA_CAPA - 16,
    opacity: 0.9,
  },
  avatarExterno: { position: "absolute", left: 20, bottom: -34, zIndex: 2 },
  avatarBorda: {
    width: 76,
    height: 76,
    borderRadius: 26,
    padding: 3,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(232, 184, 75, 0.35)",
  },
  avatarInterno: {
    flex: 1,
    borderRadius: 23,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#19314A",
  },
  iniciais: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: CHAMPAGNE,
  },
  corpo: {
    paddingHorizontal: 20,
    paddingTop: 46,
    paddingBottom: 20,
    gap: 14,
  },
  identidade: { gap: 3 },
  nome: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    letterSpacing: -0.4,
    color: "#F4F7FA",
  },
  cargo: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.2,
    color: CHAMPAGNE,
  },
  bio: {
    fontSize: 13,
    lineHeight: 19,
    color: "#A9BACB",
  },
  estatisticas: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0B1520",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    paddingVertical: 13,
    paddingHorizontal: 8,
  },
  estatistica: { flex: 1, alignItems: "center", gap: 3 },
  estatisticaValor: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    letterSpacing: -0.3,
    color: "#F4F7FA",
  },
  estatisticaRotulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    letterSpacing: 0.4,
    color: "#7D93B0",
  },
  divisor: {
    width: StyleSheet.hairlineWidth,
    height: 30,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  linhaLinks: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  botao: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  botaoPrimario: {
    backgroundColor: CHAMPAGNE,
  },
  botaoSecundario: {
    backgroundColor: "#182B3E",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
  },
  botaoTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    letterSpacing: -0.1,
    color: "#F4F7FA",
  },
  botaoTextoPrimario: {
    fontFamily: "Inter_700Bold",
    color: "#141106",
  },
  compacto: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.09)",
  },
  compactoAvatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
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
    color: "#F4F7FA",
  },
  compactoCargo: { fontSize: 12, color: "#A9BACB" },
  compactoBotao: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1D3248",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
  },
  compactoBotaoTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: "#F4F7FA",
  },
});