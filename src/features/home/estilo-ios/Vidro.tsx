import React from "react";
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { Toque } from "@/src/components/ui";
import { continuo, ios } from "./tokens";

/** Material translúcido (blur) no estilo dos cartões do iOS. */
export function Vidro({
  children,
  style,
  raio = 22,
  intensidade = 45,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  raio?: number;
  intensidade?: number;
}) {
  const nativo = Platform.OS === "ios";
  return (
    <View
      style={[
        {
          borderRadius: raio,
          overflow: "hidden",
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: ios.vidroBorda,
          ...continuo,
        },
        style,
      ]}
    >
      {nativo && (
        <BlurView
          intensity={intensidade}
          tint="systemThinMaterialDark"
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: nativo
              ? "rgba(255,255,255,0.05)"
              : "rgba(16,28,48,0.62)",
          },
        ]}
      />
      {children}
    </View>
  );
}

/** Botão circular de vidro (barra superior). */
export function BotaoVidro({
  children,
  onPress,
  label,
  tamanho = 40,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
  tamanho?: number;
}) {
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
    >
      <Vidro raio={tamanho / 2} style={{ width: tamanho, height: tamanho }}>
        <View style={s.centro}>{children}</View>
      </Vidro>
    </Toque>
  );
}

const s = StyleSheet.create({
  centro: { flex: 1, alignItems: "center", justifyContent: "center" },
});
