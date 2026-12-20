import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Icon } from "@/src/components/ui";
import { signIn } from "@/src/lib/session";

const CORES = {
  midnight: "#090F1A",
  surface: "#111B2B",
  surfaceElevated: "#172338",
  border: "rgba(255, 255, 255, 0.12)",
  gold: "#E0B45A",
  goldInk: "#141106",
  bgGoldSoft: "rgba(224, 180, 90, 0.12)",
  bgSuccessSoft: "rgba(52, 211, 153, 0.12)",
  statusSuccess: "#34D399",
  bgErrorSoft: "rgba(248, 113, 113, 0.14)",
  statusError: "#F87171",
  textPrimary: "#F4F6FA",
  textSecondary: "#A8B3C7",
  textMuted: "#738099",
};

interface LoginScreenProps {
  servidorConfigurado: boolean;
  autenticando: boolean;
  loginConcluido: boolean;
  erroLogin?: string | null;
  biometriaHabilitada?: boolean;
  heroSource?: number | { uri: string };
  logoSource?: number | { uri: string };
  aoEntrar: (emailCompleto: string, senha: string) => void | Promise<void>;
  aoConcluirDecolagem: () => void;
  aoSolicitarBiometria?: (emailCompleto: string, senha: string) => Promise<boolean>;
}

function normalizarEmailShareBrasil(valor: string): string {
  const limpo = valor.trim().toLowerCase();
  if (!limpo) return "";
  return limpo.includes("@") ? limpo : `${limpo}@share-brasil.com`;
}

export function LoginScreen({
  servidorConfigurado,
  autenticando,
  loginConcluido,
  erroLogin,
  biometriaHabilitada = false,
  heroSource,
  logoSource,
  aoEntrar,
  aoConcluirDecolagem,
  aoSolicitarBiometria,
}: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const senhaInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [decolando, setDecolando] = useState(false);

  const progressoVoo = useRef(new Animated.Value(0)).current;
  const concluidoRef = useRef(false);

  useEffect(() => {
    if (erroLogin && erroLogin.trim().length > 0) {
      setDecolando(false);
      concluidoRef.current = false;
      progressoVoo.setValue(0);
      return;
    }

    if (loginConcluido && !autenticando && !concluidoRef.current) {
      concluidoRef.current = true;
      setDecolando(true);

      void Haptics.selectionAsync();

      Animated.timing(progressoVoo, {
        toValue: 1,
        duration: 850,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          aoConcluirDecolagem();
        }
      });
    }
  }, [autenticando, loginConcluido, erroLogin, aoConcluirDecolagem, progressoVoo]);

  const bloqueado = autenticando || decolando;
  const emailCompleto = normalizarEmailShareBrasil(usuario);

  const handleSubmit = () => {
    if (bloqueado) return;
    const alvo = emailCompleto || usuario.trim();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void aoEntrar(alvo, senha);
  };

  const handleBiometria = async () => {
    if (bloqueado || !aoSolicitarBiometria) return;
    const alvo = emailCompleto || usuario.trim();
    if (!alvo || !senha) return;
    const ok = await aoSolicitarBiometria(alvo, senha);
    if (ok) {
      void aoEntrar(alvo, senha);
    }
  };

  const aviaoTranslateX = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 420],
  });
  const aviaoTranslateY = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -480],
  });
  const aviaoScale = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });
  const aviaoRotate = progressoVoo.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: ["0deg", "-14deg", "-14deg"],
  });

  const formOpacity = progressoVoo.interpolate({
    inputRange: [0, 0.42, 1],
    outputRange: [1, 0, 0],
  });
  const marcaTranslateY = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -60],
  });
  const cardTranslateY = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 80],
  });
  const telaOpacity = progressoVoo.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [1, 1, 0.15],
  });

  const badgeTranslateX = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 189],
  });
  const badgeTranslateY = progressoVoo.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -216],
  });
  const badgeOpacity = progressoVoo.interpolate({
    inputRange: [0, 0.15, 0.85, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <View style={s.root}>
      <Animated.View style={[s.fill, { opacity: telaOpacity }]}>
        {/* Hero / Fundo com efeito de decolagem */}
        <Animated.View
          pointerEvents="none"
          style={[
            s.heroWrap,
            {
              height: decolando ? 480 : 310,
              transform: [
                { translateX: aviaoTranslateX },
                { translateY: aviaoTranslateY },
                { scale: aviaoScale },
                { rotate: aviaoRotate },
              ],
            },
          ]}
        >
          {heroSource ? (
            <Image
              source={heroSource}
              resizeMode="cover"
              style={s.fill}
              accessibilityLabel="Jato executivo Share Brasil decolando"
            />
          ) : (
            <LinearGradient
              colors={["#162642", "#0D1729", CORES.midnight]}
              style={s.fill}
            />
          )}
          <LinearGradient
            colors={[
              "rgba(9, 15, 26, 0.15)",
              "rgba(9, 15, 26, 0.65)",
              CORES.midnight,
            ]}
            style={s.fill}
          />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={s.fill}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              s.scrollContent,
              {
                paddingTop: insets.top + 92,
                paddingBottom: insets.bottom + 28,
              },
            ]}
          >
            {/* Marca */}
            <Animated.View
              style={[
                s.brandWrap,
                {
                  opacity: formOpacity,
                  transform: [{ translateY: marcaTranslateY }],
                },
              ]}
            >
              <View style={s.logoBox}>
                {logoSource ? (
                  <Image
                    source={logoSource}
                    resizeMode="contain"
                    style={s.logoImg}
                    accessibilityLabel="Logotipo Share Brasil"
                  />
                ) : (
                  <Icon name="airplane" size={34} color={CORES.midnight} />
                )}
              </View>
              <Text style={s.brandTitle}>Share Brasil</Text>
              <Text style={s.brandSubtitle}>
                ADMINISTRADORA DE COTAS DE AERONAVES
              </Text>
            </Animated.View>

            {/* Card de Login */}
            <Animated.View
              style={[
                s.card,
                {
                  opacity: formOpacity,
                  transform: [{ translateY: cardTranslateY }],
                },
              ]}
            >
              <View style={s.cardHeader}>
                <Text style={s.cardTitle}>Tripulação Share Brasil</Text>
               
              </View>

              <View
                style={[
                  s.statusBanner,
                  servidorConfigurado ? s.statusOk : s.statusWarn,
                ]}
              >
                <Icon
                  name={servidorConfigurado ? "shield" : "warning"}
                  size={16}
                  color={
                    servidorConfigurado ? CORES.statusSuccess : CORES.gold
                  }
                />
               
              </View>

              {/* Usuário */}
              <View style={s.fieldGroup}>
                <Text style={s.label}>Usuário Share Brasil</Text>
                <View style={s.inputBox}>
                  <Icon name="mail" size={18} color={CORES.gold} />
                  <TextInput
                    value={usuario}
                    onChangeText={setUsuario}
                    editable={!bloqueado}
                    placeholder="nome.sobrenome"
                    placeholderTextColor={CORES.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => senhaInputRef.current?.focus()}
                    style={s.input}
                  />
                  {!usuario.includes("@") && (
                    <View style={s.domainPill}>
                      <Text style={s.domainPillText}>@share-brasil.com</Text>
                    </View>
                  )}
                </View>
                <Text style={s.helper}>
                  {usuario.trim().length === 0
                    ? "ex.: nome.sobrenome@share-brasil.com"
                    : `Login com: ${emailCompleto}`}
                </Text>
              </View>

              {/* Senha */}
              <View style={s.fieldGroup}>
                <Text style={s.label}>Senha</Text>
                <View style={s.inputBox}>
                  <Icon name="lock" size={18} color={CORES.gold} />
                  <TextInput
                    ref={senhaInputRef}
                    value={senha}
                    onChangeText={setSenha}
                    editable={!bloqueado}
                    placeholder="••••••••"
                    placeholderTextColor={CORES.textMuted}
                    secureTextEntry={!mostrarSenha}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    style={s.input}
                  />
                  <Pressable
                    onPress={() => setMostrarSenha((prev) => !prev)}
                    hitSlop={10}
                    accessibilityLabel={
                      mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                    }
                  >
                    <Icon
                      name={mostrarSenha ? "eye-off" : "eye"}
                      size={18}
                      color={CORES.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              {erroLogin ? (
                <View style={s.errorBox}>
                  <Text style={s.errorText}>{erroLogin}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleSubmit}
                disabled={bloqueado}
                style={({ pressed }) => [
                  s.primaryBtn,
                  bloqueado && s.btnDisabled,
                  pressed && !bloqueado && s.btnPressed,
                ]}
              >
                <Text style={s.primaryBtnText}>
                  {decolando
                    ? "Decolando..."
                    : autenticando
                      ? "Autenticando..."
                      : "Entrar no Portal"}
                </Text>
              </Pressable>

              {biometriaHabilitada &&
                aoSolicitarBiometria &&
                usuario.trim().length > 0 &&
                senha.length > 0 && (
                  <Pressable
                    onPress={() => void handleBiometria()}
                    disabled={bloqueado}
                    style={({ pressed }) => [
                      s.secondaryBtn,
                      bloqueado && s.btnDisabled,
                      pressed && !bloqueado && s.btnPressed,
                    ]}
                  >
                    <Icon name="fingerprint" size={19} color={CORES.gold} />
                    <Text style={s.secondaryBtnText}>
                      Confirmar com biometria / Face ID
                    </Text>
                  </Pressable>
                )}
            </Animated.View>

            <Animated.View style={[s.footerNote, { opacity: formOpacity }]}>
              <Icon name="shield" size={13} color={CORES.textMuted} />
              <Text style={s.footerText}>
                Sessão protegida via SecureStore / Keychain · Supabase Auth
              </Text>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>

      {/* Badge flutuante durante a decolagem */}
      {decolando && (
        <Animated.View
          pointerEvents="none"
          style={[
            s.takeoffBadge,
            {
              opacity: badgeOpacity,
              transform: [
                { translateX: badgeTranslateX },
                { translateY: badgeTranslateY },
              ],
            },
          ]}
        >
          <Icon name="airplane" size={20} color={CORES.gold} />
          <Text style={s.takeoffText}>Decolando para o portal...</Text>
        </Animated.View>
      )}

      {/* Overlay de autenticação */}
      {autenticando && !decolando && (
        <View style={s.loaderOverlay}>
          <View style={s.loaderCard}>
            <ActivityIndicator size="large" color={CORES.gold} />
            <Text style={s.loaderText}>Autenticando tripulante</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CORES.midnight,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  heroWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  brandWrap: {
    alignItems: "center",
    marginBottom: 22,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  brandTitle: {
    marginTop: 14,
    fontSize: 30,
    fontWeight: "700",
    color: CORES.textPrimary,
  },
  brandSubtitle: {
    marginTop: 2,
    fontSize: 11,
    letterSpacing: 0.7,
    color: CORES.gold,
  },
  card: {
    width: "100%",
    maxWidth: 520,
    borderRadius: 24,
    padding: 20,
    backgroundColor: "rgba(17, 27, 43, 0.96)",
    borderWidth: 1,
    borderColor: CORES.border,
    gap: 14,
  },
  cardHeader: {
    gap: 4,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: CORES.textPrimary,
  },
  cardDescription: {
    fontSize: 12.5,
    lineHeight: 18,
    color: CORES.textSecondary,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusOk: {
    backgroundColor: CORES.bgSuccessSoft,
    borderColor: "rgba(52, 211, 153, 0.38)",
  },
  statusWarn: {
    backgroundColor: CORES.bgGoldSoft,
    borderColor: "rgba(224, 180, 90, 0.38)",
  },
  statusText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "600",
    color: CORES.textSecondary,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: CORES.surfaceElevated,
    borderWidth: 1,
    borderColor: CORES.border,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: CORES.textPrimary,
    paddingVertical: 12,
  },
  domainPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(9, 15, 26, 0.75)",
  },
  domainPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: CORES.gold,
  },
  helper: {
    fontSize: 11.5,
    color: CORES.textMuted,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: CORES.bgErrorSoft,
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.45)",
  },
  errorText: {
    fontSize: 12.5,
    color: CORES.statusError,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: CORES.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: CORES.goldInk,
  },
  secondaryBtn: {
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CORES.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: CORES.textPrimary,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  btnPressed: {
    transform: [{ scale: 0.99 }],
  },
  footerNote: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: CORES.textMuted,
  },
  takeoffBadge: {
    position: "absolute",
    alignSelf: "center",
    top: "46%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: "rgba(17, 27, 43, 0.94)",
    borderWidth: 1,
    borderColor: "rgba(224, 180, 90, 0.7)",
    elevation: 16,
  },
  takeoffText: {
    fontSize: 14,
    fontWeight: "600",
    color: CORES.textPrimary,
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(9, 15, 26, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  loaderCard: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 20,
    backgroundColor: CORES.surface,
    borderWidth: 1,
    borderColor: CORES.border,
    alignItems: "center",
    gap: 12,
  },
  loaderText: {
    fontSize: 14,
    fontWeight: "600",
    color: CORES.textPrimary,
  },
});

const DOMINIO_EMAIL = "@share-brasil.com";

function mensagemErroLogin(causa: unknown): string {
  const mensagem = causa instanceof Error ? causa.message.toLowerCase() : "";
  if (/network|fetch|timeout|failed to connect/.test(mensagem)) {
    return "Sem conexão. Verifique sua internet e tente de novo.";
  }
  if (
    /invalid login|invalid.*credential|wrong password|user not found|usuario_ou_senha/.test(
      mensagem,
    )
  ) {
    return "Usuário ou senha incorretos.";
  }
  return "Não foi possível entrar. Confira seus dados e tente novamente.";
}

export default function LoginRoute() {
  const router = useRouter();
  const [autenticando, setAutenticando] = useState(false);
  const [loginConcluido, setLoginConcluido] = useState(false);
  const [erroLogin, setErroLogin] = useState<string | null>(null);

  const aoEntrar = async (emailCompleto: string, senha: string) => {
    setErroLogin(null);
    setAutenticando(true);
    try {
      await signIn(emailCompleto.replace(DOMINIO_EMAIL, ""), senha);
      setLoginConcluido(true);
    } catch (causa) {
      setErroLogin(mensagemErroLogin(causa));
    } finally {
      setAutenticando(false);
    }
  };

  return (
    <LoginScreen
      servidorConfigurado
      autenticando={autenticando}
      loginConcluido={loginConcluido}
      erroLogin={erroLogin}
      heroSource={require("../assets/images/hero-login.png")}
      logoSource={require("../assets/images/share-logo.png")}
      aoEntrar={aoEntrar}
      aoConcluirDecolagem={() => router.replace("/(tabs)")}
    />
  );
}
