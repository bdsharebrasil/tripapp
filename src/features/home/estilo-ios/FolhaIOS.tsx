import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Toque } from "@/src/components/ui";
import { ios } from "./tokens";

/**
 * Sheet modal no padrão do iOS (pageSheet): barra com título central,
 * "Cancelar" à esquerda e ação em azul à direita.
 */
export function FolhaIOS({
  visivel,
  titulo,
  aoFechar,
  rotuloAcao = "Concluir",
  aoAcao,
  rotuloCancelar,
  desabilitarAcao = false,
  children,
}: {
  visivel: boolean;
  titulo: string;
  aoFechar: () => void;
  rotuloAcao?: string;
  aoAcao?: () => void;
  rotuloCancelar?: string;
  desabilitarAcao?: boolean;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const nativo = Platform.OS === "ios";
  return (
    <Modal
      visible={visivel}
      animationType="slide"
      presentationStyle={nativo ? "pageSheet" : "fullScreen"}
      onRequestClose={aoFechar}
    >
      <View style={[s.raiz, !nativo && { paddingTop: insets.top }]}>
        <View style={s.barra}>
          <View style={s.lado}>
            {!!rotuloCancelar && (
              <Toque accessibilityRole="button" onPress={aoFechar} hitSlop={10}>
                <Text style={s.cancelar}>{rotuloCancelar}</Text>
              </Toque>
            )}
          </View>
          <Text style={s.titulo} numberOfLines={1}>
            {titulo}
          </Text>
          <View style={[s.lado, { alignItems: "flex-end" }]}>
            <Toque
              accessibilityRole="button"
              disabled={desabilitarAcao}
              onPress={aoAcao ?? aoFechar}
              hitSlop={10}
            >
              <Text style={[s.acao, desabilitarAcao && { opacity: 0.4 }]}>
                {rotuloAcao}
              </Text>
            </Toque>
          </View>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.conteudo, { paddingBottom: insets.bottom + 24 }]}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: ios.folha },
  barra: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  lado: { width: 84 },
  titulo: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "600",
    color: ios.rotulo,
  },
  cancelar: { fontSize: 17, color: ios.azul },
  acao: { fontSize: 17, fontWeight: "600", color: ios.azul },
  conteudo: { padding: 16, gap: 16 },
});
